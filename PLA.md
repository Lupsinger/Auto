# Autobahn Rush 3D – Projektstand
- Eigenständiges WebGL-Browserspiel, statische Site in dist/.
- Third-Person-Verfolgerkamera, vier Spuren, Touch/Swipe/Tastatur, keine Gas- oder Bremssteuerung.
- init.js (Kontext), graphics.js (Renderpipeline), models.js (Fahrzeugmodelle), game.js (Spielzustand, Alpenstrecke, Fortschritt), garage-ui.js (Garage).
- Version 3: trockene Alpenautobahn bei Sonnenuntergang, vielfältige Fahrzeuge, immer dichterer Verkehr und automatische Beschleunigung, Münzen, drei Fahrmissionen und acht freischaltbare Skins.
- Build: npm run build. Unteragenten auf disjunkten Dateien, max. zwei gleichzeitig. Nur Build-Fehler ausgeben.

- Version 4: glattere sieben Sportwagen-Formen (markenfreie, realen Fahrzeugen nachempfundene Modelle), acht eigenständige Lackierungen, sieben Stickeroptionen; getrennte Garage mit drehender echter 3D-Vorschau, Freischaltung, Münzen, rückwärtskompatibel gespeicherten Farben.
- Grafik: FXAA, höhere adaptive Renderauflösung, anisotrop gefilterte prozedurale Materialmaps, PBR-Clearcoat, weichere Shadowmaps, tiefenbasierte Screen-Space-Occlusion, begrenzte Ray-Box-Reflexionen, schwache planare Reflexionen auf trockener Straße, optimierte prozedurale Gelände-Meshes. Keine Full-Mesh-Hardware-Raytracing- oder vollständige Soft-Body-Simulation.

- Version 5: neun Sportwagen, fünf Referenzformen (Mustang GT, 911 GT3 RS, Aventador SVJ, McLaren P1, LaFerrari), markenfreie eigenständige 3D-Modelle; separat modellierte Nadelbäume in trees.js mit Ästen, Nadeln und LOD; ausschließlich ein Garage-Einstieg für Auto, Farbe, Sticker.

- Version 6: genau fünf Referenzfahrzeuge (Mustang GT, McLaren P1, Aventador SVJ, LaFerrari, 911 GT3 RS); kostenlose fahrzeugspezifische Originalfarbe, Münzrückerstattung für entfernte gekaufte Fahrzeuge; dichtere Nadelbaumkronen, unregelmäßige Asphaltflicken, feine Risse, leichte Radspuren, reduzierte Straßenreflexion und energiegewichteter GGX-Klarlack.

- Version 7: streckenbasierter Streaming-Cache aus 18-m-Abschnitten; nur Kameraumfeld und Vorausbereich werden gezeichnet. Vorbeigefahrene Abschnitte werden verworfen, Baum-LOD wird beim Annähern angepasst. Kurzer Sicherheitsrand hinter der Kamera verhindert sichtbare Lücken.
