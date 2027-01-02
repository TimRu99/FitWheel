# Gym Randomizer 🏋️‍♂️🎡

Deine persönliche Cross-Platform Gym-App (Android, iOS & Web) mit **React Native + Expo** – 100 % offline, ohne Login und ohne Server.

## Features
- **Trainingstag wählen**: `Push`, `Pull`, `Beine`, `Oberkörper`, `Unterkörper`, `Ganzkörper`, `Arme & Schultern`, `Core & Bauch` oder **Eigene Kombi** aus einzelnen Muskelgruppen.
- **Animiertes Glücksrad**: Drehe das Rad für deine nächste Übung – mit Haptik-Feedback auf Android/iOS.
- **Direktes „Gedächtnis“**: Nach dem Drehen siehst du sofort, **wann** du die Übung zuletzt gemacht hast und mit welchem **Gewicht, Sätzen & Wiederholungen** (inkl. Bestleistung/PR).
- **Schnelles Notizbuch**: Sätze loggen (vorausgefüllt mit deinen letzten Werten!), Notizen speichern, kompletter Verlauf pro Übung.
- **Gym-Profile & Blocklisten**:
  - Kategorien wie **Eigengewicht** mit einem Tipp global ausblenden.
  - Mehrere **Gym-Profile** (z. B. *Mein Haupt-Gym*, *Kleines Studio / Hotel*) mit verfügbarer Geräte-Checkliste.
  - Einzelne Übungen dauerhaft blocken oder nur für heute als *belegt / Skip* überspringen.
  - **Eigene Übungen** jederzeit hinzufügen.
- **JSON-Backup (Export / Import)**: Daten lokal sichern, auf ein neues Handy mitnehmen oder mit Kumpels teilen.

## Lokal starten
```bash
npm install
npx expo start
```
Danach einfach den QR-Code mit **Expo Go** (Android / iOS) scannen oder `w` für die Web-Vorschau drücken.

## Build als APK & für die Stores
Das Projekt ist mit `bundleIdentifier` (`com.fitwheel.app`), Android `package` und `eas.json` vorbereitet. Für Cloud-Builds wird **EAS Build** genutzt:
```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview   # direkte FitWheel.apk fürs Handy
npx eas-cli@latest build --platform android --profile production # signiertes .aab für den Play Store
npx eas-cli@latest build --platform ios --profile production     # Cloud-Build für TestFlight / App Store
```

## Übungsdatenbank & Credits
Enthält **734 deutsche Übungen** (708 aus RepDB + 26 FitWheel Studio-Pack Maschinen- & Kabel-Klassiker) inkl. Start- & Endpositions-Illustrationen sowie Schritt-für-Schritt-Anleitungen.

Exercise data by [RepDB](https://repdb.co)

