# Autobahn Rush 3D

Eigenständiges 3D-Autobahnspiel für WebGL-Browser. Aktueller Projektstand: Version 7.

## Starten

Voraussetzung für die Build-Tests: Node.js und npm.

```bash
npm run build
```

Das Spiel liegt vollständig in `dist/`. Zum lokalen Spielen einen statischen HTTP-Server starten, z. B.:

```bash
python -m http.server 8000 --directory dist
```

Dann `http://localhost:8000` im Browser öffnen.

## Steuerung
- Tastatur: Pfeiltasten links/rechts oder A/D zum Spurwechsel.
- Smartphone: Richtungstasten oder Wischgesten.
- Geschwindigkeit und Verkehrsdichte steigen automatisch.
- In der Garage Fahrzeuge, Lackierungen und Sticker freischalten.

Weitere technische Details und Projektstand: [PLA.md](PLA.md).
