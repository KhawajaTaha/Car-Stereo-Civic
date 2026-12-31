# Wiring guide, Civic 2005

**Pehle ye parhein.** Neeche ke rang internet ke forums aur aam stereo harness se liye gaye hain, Honda ke manual se nahi. Model, saal aur mulk ke hisaab se rang badalte hain, aur purani gaari mein pehle bhi kisi ne taar badle ho sakte hain. **Har taar ko multimeter se check kiye baghair na jorein.** Agar multimeter istemal nahi aata to ye kaam auto electrician se karwayein aur usay ye page dikhayein.

- Kaam se pehle battery ka minus (−) terminal khol dein. Sirf test karte waqt lagayein.
- **Peele cover wale connector airbag (SRS) ke hain. Unhein kabhi na chherein.**
- Har naye +12 V taar par 1 A fuse lagayein.

## Kis feature ko kaunsa taar chahiye

| Dashboard par | Kya chahiye |
|---|---|
| Speed | Kuch nahi. Sirf stereo ka GPS antenna laga ho |
| Maps, Music, Radio, Phone, Apps, volume, play/next | Kuch nahi |
| RPM, coolant, battery voltage | Bluetooth OBD2 adapter (ELM327, **Bluetooth Classic**, BLE nahi). Koi taar nahi kaatna |
| Indicators, lights, high beam, hazard | Neeche wala ESP32 sensor box |

OBD2 adapter pehle try karein. 2005 Civic ka har model OBD2 par jawab nahi deta. Khareedne se pehle dukaan par gaari mein laga kar dekh lein.

### Fuse box (label S5A-J0)

Fuse box ke dhakkan par ye label ho to:

| Fuse | Ampere | Kis ka |
|---|---|---|
| 8 | 7.5 A | Stereo |
| 10 | 7.5 A | Meter |
| 17 | 15 A | Engine |
| 18 | 15 A | Lighter |
| 19 | 7.5 A | Indicators |

Fuse hamesha label wale ampere ka lagayein. Bara fuse taar ko garam hone se nahi bachata.

## 1. Stereo ke peeche ke taar

Android stereo ke harness mein aam tor par ye rang hote hain. Stereo ke upar lage sticker ko in rangon par tarjeeh dein.

| Rang | Kaam | Multimeter par kaise pehchanein |
|---|---|---|
| Peela (B+) | Hamesha 12 V | Chabi band ho tab bhi 12 V |
| Laal (ACC) | Chabi wala 12 V | Chabi ACC par 12 V, band karne par 0 |
| Kaala (GND) | Ground | Gaari ki body ke sath continuity |
| Orange/safed (ILL) | Dashboard light | Parking light on karne par 12 V |
| Blue | Radio antenna power | Stereo ka output hai. Is mein 12 V na dein |
| Blue/safed | Amplifier remote | Stereo ka output hai. Is mein 12 V na dein |
| KEY1, KEY2 | Steering ke buttons | Agar steering par buttons nahi to khali chhorein |
| BACK / REVERSE | Reverse camera | Reverse gear mein 12 V |
| Safed, grey, green, purple ke jore | 4 speakers | Kaali patti wala taar minus hota hai. Ground se **na** jorein |

Agar stereo chabi band karne par settings bhool jata hai to peela aur laal ulta lage hain.

## 2. Gaari ke wo taar jo sensor box ko chahiye

| Signal | Rang (check karein) | Kahan | Type |
|---|---|---|---|
| Left indicator | Green/laal | Steering column, turn switch | + |
| Right indicator | Green/peela | Steering column, turn switch | + |
| Headlight | Blue/laal | Headlight switch | − |
| Parking light (headlight ki jagah asaan option) | Laal/kaala | Fuse box ke peeche | + |
| High beam | **Pakka rang nahi mila.** Multimeter se dhoondein | Headlight switch | pata nahi |
| RPM (tach) | Blue | Engine bay, battery ke paas test plug, ya dash ke neeche | pulse |

**Type kaise pata karein.** Multimeter ka kaala probe body par, laal probe taar par:
- **+ type:** cheez ON karne par 12 V, OFF par 0.
- **− type:** cheez ON karne par 0, OFF par 12 V.

## 3. ESP32 sensor box

Saman: ESP32 DevKit V1 (**ESP32-WROOM-32**. S3 ya C3 nahi chalega), 5 × PC817 optocoupler, 5 × 2.2 kΩ, 5 × 1N4148 diode, 1 × 4.7 kΩ, 12 V se 5 V buck converter (car charger wala bhi chalega), 1 A fuse.

Har signal ka circuit ek jaisa hai. PC817 par gol nishan pin 1 hai.

```text
 + type wala taar                        − type wala taar

 car wire ──[2.2k]──► PC817 pin 1        fused ACC 12 V ──[2.2k]──► PC817 pin 1
 car ground ────────► PC817 pin 2        car wire ────────────────► PC817 pin 2

 Dono mein:  1N4148 ki patti wali side pin 1 par, doosri side pin 2 par
             PC817 pin 4 ──► ESP32 GPIO
             PC817 pin 3 ──► ESP32 GND
```

| Signal | ESP32 pin |
|---|---|
| Headlight ya parking light | GPIO 32 |
| High beam | GPIO 33 |
| Left | GPIO 25 |
| Right | GPIO 26 |
| RPM | GPIO 27, aur GPIO 27 se 3V3 ke beech 4.7 kΩ |

Power: ACC (chabi wala 12 V) → 1 A fuse → buck converter → ESP32 ka **VIN/5V** aur GND. ACC se lene par gaari band ho to battery kharch nahi hoti.

Hazard ke liye alag taar nahi chahiye. Dono indicators ek sath jalen to box khud samajh jata hai.

### Program daalna

1. Arduino IDE mein "esp32 by Espressif" board package install karein aur board **ESP32 Dev Module** chunein.
2. `EagleEyeBridge/EagleEyeBridge.ino` kholein. Jo taar nahi joray unke `HAVE_...` ko `false` kar dein.
3. Upload karein, phir Serial Monitor 115200 par kholein. `EE1,-,0,0,0,0,0` jaisi line aani chahiye.
4. **Gaari mein lagane se pehle table par test karein:** GPIO 25 ko taar se GND par touch karein. Left ka number 1 ho jana chahiye. Baqi pins bhi isi tarah.
5. Stereo ki Bluetooth settings mein **EagleEye-Bridge** pair karein. Phir dashboard mein **Car check** → Sensor box → Connect.

RPM double ya aadha aaye to `PULSES_PER_REV` badlein.

## Ye maloomat kahan se aayi

- Stereo side ke rang: [the12volt head unit harness](https://www.the12volt.com/caraudio/headunitharness.asp), [Boosted Media video](https://boostedmedia.net/automotive/videos/tech-videos/installing-a-head-unit-with-no-wiring-diagram)
- Civic ke rang: the12volt ke forum posts [62898](https://www.the12volt.com/installbay/forum_posts.asp?tid=62898), [84528](https://www.the12volt.com/installbay/forum_posts.asp?tid=84528) aur [2001-2004 alarm chart](https://www.the12volt.com/installbay/alarmdetail/1054.html). Ye search results ke khulase se liye gaye hain. Pages khud nahi khul sake, is liye multimeter check zaroori hai.
