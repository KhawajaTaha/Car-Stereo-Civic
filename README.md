# Eagle Eye · Civic 2005

A personal Android home screen for a gun metallic Civic. The preview shows a **simulated 72 km/h**. The APK starts with no speed displayed.

![Dashboard preview with a simulated reading](Preview.png)

## Panel par install karne ka tareeqa

1. Gaari park karke **EagleEye.apk** USB par copy karein. Panel ke File Manager mein file khol kar Install dabayein. Android 6 ya us se naya version aur working Android System WebView chahiye. Agar panel installation block kare to uski security ko bypass na karein.
2. Pehle app icon se **Eagle Eye** kholein. **Start GPS** dabayein aur precise location ki permission dein. Khuli jagah mein GPS fix ka intezar karein. Agar GPS off hai to button dobara dabakar Location on karein.
3. Maps, Music, Apps, Settings, reverse camera aur steering controls park ki hui gaari mein check karein. Kuch panels par original launcher se hi radio ya camera ke controls kaam karte hain.
4. Agar sab theek chale aur panel ijazat de, Settings → Apps → Default apps → Home app mein **Eagle Eye** chunein. Menu ka naam panel ke hisaab se badal sakta hai.
5. Wapas jane ke liye isi menu mein original Home app select karein. Original launcher ko disable ya uninstall na karein.

## What the display does

- Uses the foreground Android GPS provider. It does not connect to OBD, modify firmware or read the car's speed sensor. Use the factory speedometer for driving. Set up the app while parked.
- Converts reported speed from m/s to km/h and rounds to the nearest integer. A dash indicates no reliable reading. A real zero is valid.
- Rejects missing speed, horizontal uncertainty above 25 m, reported speed uncertainty above 2 m/s when available, readings at least 3 seconds old and values outside the 0–240 km/h scale. These are display filters, not accuracy guarantees. Tunnels, buildings and antenna issues can cause gaps or lag.
- Uses the panel clock. Night mode dims the dashboard and leaves system brightness alone. The Maps and Music buttons need compatible apps. If Android cannot open one, select an app from the drawer.
- The APK requests coarse and fine location only. No internet permission, telemetry or trip log. The operating system and separately launched apps have their own permissions.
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
- The included package has been checked offline and the interface rendered in desktop Chrome. Android installation, GPS reception, hardware controls and performance have not been tested on a physical head unit or emulator.
