# Eagle Eye 3.1, Civic 2005

Android stereo ke liye home screen: speed, RPM, gaari ki lights, trip, music controls aur apps.

![Dashboard, demo values](Preview.png)

Tasveer mein **demo values** hain. App khulne par koi nakli number nahi dikhati. Dash (–) ka matlab hai data nahi mila.

## Install

1. **Purana Eagle Eye (2.x) pehle uninstall karein.** 3.x nayi signing key se bani hai, is liye purane ke upar install nahi hogi. Agar purana app Home app hai to pehle original launcher wapas chunein.
2. `EagleEye.apk` USB par daalein, stereo ke File Manager se kholein aur Install dabayein. Android 6 ya us se naya chahiye.
3. Eagle Eye kholein, **Start GPS** dabayein aur location ki ijazat dein. Khuli jagah mein ek do minute lag sakte hain. Agli baar se GPS khud shuru hoga.
4. Radio aur Phone ko pehli baar dabane par app list khulegi. Apne stereo ki radio aur phone app chunein. Baad mein badalne ke liye button ko **daba kar rakhein**. Maps aur Music par bhi yehi tareeqa hai.
5. Sab theek chale to Settings → Apps → Default apps → Home app mein Eagle Eye chunein. Original launcher ko uninstall ya disable na karein.

## Kya kaam karta hai aur kis cheez se

| Feature | Zaroorat |
|---|---|
| Speed, trip, driving time | Stereo ka GPS |
| Play, next, previous | Chalti hui music app. Stereo ka apna FM radio aksar in buttons ko nahi sunta |
| Volume | Android volume. Kuch stereo ka volume knob alag system par hota hai |
| Maps, Music, Radio, Phone, Apps | Kuch nahi |
| RPM, coolant, battery voltage | Bluetooth **Classic** OBD2 adapter, aur gaari jo OBD2 par jawab de |
| Indicators, lights, high beam, hazard | ESP32 sensor box. Dekhein [hardware/WIRING.md](hardware/WIRING.md) |

App sirf parhti hai. Gaari ki koi light ya switch control nahi karti. Asal speedometer aur warning lights hi par bharosa karein.

### Car check

Upar **Car check** dabayein. Har feature ke sath likha hota hai ke wo chal raha hai ya us ke liye kya chahiye. Hara nishan matlab data waqai aa raha hai. Trip bhi yahin se reset hoti hai.

### OBD2 ya sensor box jorna

1. Gaari park karein. Android ki Bluetooth settings mein adapter pair karein (PIN aksar 1234 ya 0000).
2. Dashboard par **Car check** dabayein, phir apni device ke samne **Connect**.
3. Agli baar se dashboard khud connect hoga: app khulne par, Maps se wapas aane par, aur link tootne par.

Ek waqt mein ek hi device chalti hai. Sensor box RPM bhi de sakta hai.

## For developers

### Data rules

- GPS speed is shown only when horizontal accuracy is 25 m or better, speed uncertainty is 2 m/s or better when reported, and the fix is under 3 seconds old. OBD2 road speed fills in when GPS has no reading.
- OBD2 mode sends adapter setup once (`ATZ ATE0 ATL0 ATS0 ATH0 ATSP0`), then repeats `010C 010D 010C 0105 010C ATRV`. These only read. Values blank out when they stop arriving: rpm after 3 s, road speed after 4 s, coolant and voltage after 15 s.
- Setup and demo lock at 5 km/h and above. The lock ends one minute after speed readings stop.
- Trip is speed multiplied by time, counted from 3 km/h. Only total distance and total time are saved, never a position.
- No internet permission, discovery or upload. The saved device address, app choices and trip totals stay in the app's private storage.

### EE1 format

One ASCII line ending in LF, 2 to 5 times a second. Use `-` for unknown fields.

```text
EE1,rpm,headlights,highBeam,left,right,hazard
EE1,1850,1,0,1,0,0
```

Send steady turn requests, not lamp pulses. The readings clear after 1.8 seconds of silence.

### Build and test

```sh
python -m pip install -r requirements.txt
python build.py
python verify.py
python test_native.py
node test.cjs
```

`build.py` creates a signing key in `.signing/` the first time. **Back this folder up privately and never upload it.** Without it you cannot publish an update that installs over this version.

- `assets/index.html` is the dashboard. `dashboard.py` is the Android side as Dalvik instructions, `dex.py` assembles it, `build.py` packages and signs. No Android SDK is needed.
- `verify.py` checks the package and signatures. `test_native.py` type checks the Android code and runs it against stand-ins for the Android classes. `test.cjs` needs Playwright and Chrome.
- `.github/workflows/android-panel.yml` runs on every push to `main`: it runs the page and native tests, compiles the ESP32 firmware, and installs the APK on an Android 11 emulator.
- Not yet tested: a real stereo, a real OBD2 adapter, and the ESP32 firmware on hardware.
