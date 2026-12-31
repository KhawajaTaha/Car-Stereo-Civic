/* Eagle Eye sensor box for a classic ESP32 (ESP32-WROOM-32 / DevKit V1).
   ESP32-S2, S3, C3 and C6 have no Bluetooth Classic and will not work.

   It only listens. Every car wire passes through a PC817 optocoupler, so the ESP32
   never touches 12 V. See ../WIRING.md for the circuit.

   Sends one line, 4 times a second:  EE1,rpm,headlights,highBeam,left,right,hazard
   Open the Arduino Serial Monitor at 115200 to see the same lines over USB. */
#include "BluetoothSerial.h"

#if !defined(CONFIG_BT_ENABLED) || !defined(CONFIG_BLUEDROID_ENABLED) || !defined(CONFIG_BT_SPP_ENABLED)
#error "Choose the board 'ESP32 Dev Module'. This box needs Bluetooth Classic."
#endif

// Set a line to false if you did not connect that wire. The dashboard then shows it as unknown, not "off".
const bool HAVE_HEADLIGHT = true;
const bool HAVE_HIGH_BEAM = true;
const bool HAVE_TURN      = true;

const int PIN_HEADLIGHT = 32;
const int PIN_HIGH_BEAM = 33;
const int PIN_LEFT      = 25;
const int PIN_RIGHT     = 26;
const int PIN_TACH      = 27;

const uint32_t PULSES_PER_REV = 2;      // 4-cylinder engine: 2 ignition pulses per turn. Adjust if rpm reads double or half.
const uint32_t SEND_MS = 250;
const uint32_t TURN_HOLD_MS = 800;      // Bridges the dark half of a blink.
const uint32_t MIN_PULSE_US = 1500;     // Ignores electrical noise. 8000 rpm is 3750 us.

BluetoothSerial bt;

portMUX_TYPE lock = portMUX_INITIALIZER_UNLOCKED;
volatile uint32_t firstEdge = 0, lastEdge = 0, edges = 0;
bool tachSeen = false;

void IRAM_ATTR onTach() {
  uint32_t now = micros();
  portENTER_CRITICAL_ISR(&lock);
  if (now - lastEdge >= MIN_PULSE_US) {
    if (edges == 0) firstEdge = now;
    lastEdge = now;
    edges++;
  }
  portEXIT_CRITICAL_ISR(&lock);
}

// Average over all pulses since the last call. -1 means no tach wire has ever been detected.
int readRpm() {
  static int lastRpm = 0;
  static uint32_t lastGood = 0;
  portENTER_CRITICAL(&lock);
  uint32_t n = edges, span = lastEdge - firstEdge;
  if (n > 1) { edges = 1; firstEdge = lastEdge; }   // Keep the last edge as the start of the next window.
  portEXIT_CRITICAL(&lock);
  if (n > 1 && span > 0) {
    uint32_t rpm = (uint32_t)((uint64_t)(n - 1) * 60000000ULL / span / PULSES_PER_REV);
    if (rpm <= 8000) { lastRpm = (int)rpm; lastGood = millis(); tachSeen = true; }
  } else if (millis() - lastGood > 700) {
    lastRpm = 0;                                     // Engine stopped.
    portENTER_CRITICAL(&lock);
    edges = 0;
    portEXIT_CRITICAL(&lock);
  }
  return tachSeen ? lastRpm : -1;
}

// The optocoupler pulls the pin LOW while the car wire is active.
bool active(int pin) { return digitalRead(pin) == LOW; }

// A steady input: true only after 40 ms without change.
struct Steady {
  int pin; bool value, last; uint32_t since;
  bool read() {
    bool now = active(pin);
    if (now != last) { last = now; since = millis(); }
    if (millis() - since >= 40) value = last;
    return value;
  }
};
Steady headlight = {PIN_HEADLIGHT}, highBeam = {PIN_HIGH_BEAM}, leftLamp = {PIN_LEFT}, rightLamp = {PIN_RIGHT};

uint32_t leftUntil = 0, rightUntil = 0, hazardUntil = 0;
bool pending(uint32_t until) { return (int32_t)(until - millis()) > 0; }

char field(bool known, bool on) { return !known ? '-' : on ? '1' : '0'; }

void setup() {
  Serial.begin(115200);
  for (int pin : {PIN_HEADLIGHT, PIN_HIGH_BEAM, PIN_LEFT, PIN_RIGHT, PIN_TACH}) pinMode(pin, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(PIN_TACH), onTach, FALLING);
  bt.begin("EagleEye-Bridge");
}

void loop() {
  bool low = headlight.read(), high = highBeam.read(), l = leftLamp.read(), r = rightLamp.read();
  uint32_t now = millis();
  if (l) leftUntil = now + TURN_HOLD_MS;
  if (r) rightUntil = now + TURN_HOLD_MS;
  if (l && r) hazardUntil = now + TURN_HOLD_MS;      // Both lamps lit at the same moment means hazards.

  static uint32_t lastSend = 0;
  if (now - lastSend >= SEND_MS) {
    lastSend = now;
    int rpm = readRpm();
    char rpmText[8], line[40];
    if (rpm < 0) strcpy(rpmText, "-"); else snprintf(rpmText, sizeof rpmText, "%d", rpm);
    snprintf(line, sizeof line, "EE1,%s,%c,%c,%c,%c,%c\n", rpmText,
             field(HAVE_HEADLIGHT, low || high), field(HAVE_HIGH_BEAM, high),
             field(HAVE_TURN, pending(leftUntil)), field(HAVE_TURN, pending(rightUntil)), field(HAVE_TURN, pending(hazardUntil)));
    Serial.print(line);
    if (bt.hasClient()) bt.print(line);
  }
  delay(5);
}
