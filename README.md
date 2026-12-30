# Eagle Eye 2.0 · Civic 2005

A personal Android home screen for a gun metallic Civic. The preview uses **simulated speed, RPM and lamp states**. No simulated data runs at startup.

![Dashboard preview with a simulated reading](Preview.png)

## Panel par install karne ka tareeqa

1. Gaari park karke **EagleEye.apk** USB par copy karein. Panel ke File Manager mein file khol kar Install dabayein. Android 6 ya us se naya version aur working Android System WebView chahiye. Agar panel installation block kare to uski security ko bypass na karein.
2. Pehle app icon se **Eagle Eye** kholein. **Start GPS** dabayein aur precise location ki permission dein. Khuli jagah mein GPS fix ka intezar karein. Agar GPS off hai to button dobara dabakar Location on karein.
3. Maps, Music, Apps, Settings, reverse camera aur steering controls park ki hui gaari mein check karein. Kuch panels par original launcher se hi radio ya camera ke controls kaam karte hain.
4. Agar sab theek chale aur panel ijazat de, Settings → Apps → Default apps → Home app mein **Eagle Eye** chunein. Menu ka naam panel ke hisaab se badal sakta hai.
5. Wapas jane ke liye isi menu mein original Home app select karein. Original launcher ko disable ya uninstall na karein.

## RPM aur lights kaise check karein

Gaari park karke RPM bar ya upar kisi bhi sign par tap karein. **Try demo** se 30 seconds ka preview khulega. Slider se RPM badlein. Dono arrows, headlights, blue high beam aur red hazard par tap karke screen par ON/OFF dekhein. **Exit demo** se normal dashboard par wapas aayein. App gaari ki asli lights ya switches control nahi karti. GPS speed milne par gaari chalne ke dauran setup aur demo band ho jate hain. GPS unavailable ho to app movement detect nahi kar sakti.

- **Sirf Android panel** par GPS speed independent hai. RPM aur lights ke liye signal chahiye. Dash ka matlab data nahi mila, OFF ka matlab confirm hua ke light band hai.
- **OBD2 · RPM only** ke liye compatible Bluetooth Classic SPP adapter pehle Android mein pair karein. Phir RPM bar se option kholein aur apna adapter select karein. RPM tabhi milega jab gaari Mode 01 PID 0C support kare aur panel Bluetooth serial access de. BLE-only devices aur sirf phone calls wala Bluetooth supported nahi hai.
- **EE1 · All signals** sirf neeche diye gaye format ka data bhejne wale sensor bridge ke liye hai. Ye custom format hai. Standard CANBUS box, OBD2 scanner ya Android panel se direct lights ki guarantee nahi hai.
- App chhorne par Bluetooth link band hota hai. Dobara connect karne ke liye gaari park karke RPM bar par tap karein.

## Read-only adapter formats

The OBD2 connection sends only the ASCII request `010C` followed by carriage return. It expects a prompt ending in `>` and a response such as `41 0C 2E E0`, with spaces optional and headers disabled. Dividing the two-byte value by four gives 3000 RPM. The app never estimates RPM from road speed.

EE1 is an optional custom input for an already integrated sensor bridge. It uses a separate paired Bluetooth Classic SPP connection, with no outbound commands. Send a full snapshot at 2–5 Hz as one ASCII line ending in LF or CRLF.

```text
EE1,rpm,headlights,highBeam,left,right,hazard
EE1,1850,1,0,1,0,0
```

Use an integer from 0 to 8000 for RPM and 1 or 0 for each switch. Use a single hyphen for every unavailable field. Send steady turn requests, not lamp pulses. A true hazard field flashes both arrows. An external bridge must supply the actual measured states. The example is a format illustration only. No bridge hardware is included. A single link is active at a time. Invalid frames or silence for 1.8 seconds clear the readings.

## What the display does

- Uses the foreground Android GPS provider for speed. Use the factory speedometer and warning lamps for driving. Set up the app while parked.
- Converts reported speed from m/s to km/h and rounds to the nearest integer. A dash indicates no reliable reading. A real zero is valid.
- Rejects missing speed, horizontal uncertainty above 25 m, reported speed uncertainty above 2 m/s when available, readings at least 3 seconds old and values outside the 0–240 km/h scale. These are display filters, not accuracy guarantees. Tunnels, buildings and antenna issues can cause gaps or lag.
- Uses the panel clock. Night mode dims the dashboard and leaves system brightness alone. The Maps and Music buttons need compatible apps. If Android cannot open one, select an app from the drawer.
- The APK declares coarse and fine location and legacy Bluetooth permission. No internet permission, Bluetooth discovery, data upload or trip log. The operating system and separately launched apps have their own permissions.
- The local artwork and UI need no downloads. The app does not overclock the panel or change its RAM. Perceived speed depends on hardware and WebView.

## Build and test

Python 3.10+ and the cryptography package are required. From the repository folder run the following commands.

```sh
python -m pip install -r requirements.txt
python build.py
python verify.py
```

The first local build creates an independent signing identity in .signing/. Keep it private, outside any uploaded files. A build signed with another key cannot be installed over the included APK. Restore the stock launcher before removing an older build.

- assets/index.html contains the dashboard, dial, clock and speed validation. Replace assets/civic.jpg to change the vehicle picture and rebuild.
- dashboard.py defines the Android activity and WebView navigation in Dalvik instructions. dex.py assembles them locally. build.py writes the manifest and signs the APK using APK v1 and v2. No Android SDK is needed for this build.
- verify.py checks package structure, binary manifest, DEX headers, instruction boundaries, JAR digests and the embedded v2 signature. For the UI test, install Playwright for Node and Google Chrome, then run `node test.cjs`. Sample speeds are injected only by this test.
- The included package has been checked offline and rendered in desktop Chrome. Tests cover simulated GPS, OBD2 and EE1 frames, timeout, demo lockout, turn signals, high beam and hazards. Installation, real Bluetooth/GPS reception and head unit performance still need a physical test.
