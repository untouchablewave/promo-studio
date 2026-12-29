# Promo-Studio

Aus Song und Clips ein fertiges Promo-Video für TikTok und Instagram (1080×1920, 30 fps, MP4).
Läuft komplett im Browser auf Handy und Computer. Song und Clips verlassen das Gerät nicht.

- Findet Tempo, Kicks und Drop und schneidet die Clips im Takt
- Szenen einzeln tauschen, sperren oder dauerhaft ausschließen
- Song und Clips auch über Freigabe-Links: Dateien von Dropbox sowie Dateien und Ordner von Google Drive kommen von allein, ganze Dropbox-Ordner in zwei Schritten (herunterladen, auswählen). Der Google-Schlüssel gilt nur für diese Webseite; wer das Studio woanders betreibt, fügt einen eigenen ins Link-Fenster ein. ZIP-Dateien packt das Studio selbst aus
- Auch Ordner mit sehr vielen Clips: Aus jedem holt das Studio nur die beste Stelle, unverändert in voller Qualität (`js/hol.js`). Nach den ersten Clips geht es los, der Rest kommt im Hintergrund. Abgerissene oder eingeschlafene Verbindungen setzt es selbst fort
- Songtext automatisch erkennen, mit der Zeit jedes Wortes, oder selbst einfügen und mittippen. Erst wird die Stimme vom Beat getrennt, dann aufgeschrieben, alles auf dem eigenen Gerät. Die Modelle (zusammen 800 MB) kommen beim ersten Mal von huggingface.co und bleiben dann im Browser
- Rahmen von TikTok und Reels über der Vorschau (nur Ansicht, nie im fertigen Video), Maße in `js/rahmen.js`
- Projekt-Datei (`.promo`): sichern, weitergeben, wieder öffnen. Song und alle Einstellungen sind drin, Clips als Verweis auf Drive, Dropbox oder den Dateinamen (`js/projekt.js`)
- Drop-Moment: kurz schwarz vor dem Drop, dann kommt das Bild mit einem Effekt zurück
- 57 Schriftstile in neun Gruppen (Techno & Rave, Gothic, TikTok & Reels, Neon, Zeitschrift, Graffiti, Fett & 3D, Eis & Metall, Kaputt & Retro), jeder in jeder Farbe, 22 Auftritte
- Übergänge an jedem Clipwechsel, automatisch oder selbst ausgesucht; beide Clips laufen dabei weiter
- 150 Bildeffekte, 66 Übergänge, 26 Farblooks, 15 Kick-Effekte; fertige Mischungen oder eigene Auswahl

Die Effekte rechnet die Grafikkarte (WebGL, `js/gl.js`). Ein neuer Effekt ist dort eine Zeile:
`id|Name|Gruppe|Merkmale|Rechnung`. Schriftstile stehen in `js/text.js`.
Die Schnittautomatik (Clips ansehen, Songaufbau, Auswahl der Stellen, Effekte dosieren) steht in `js/cut.js`.

Browser: Chrome oder Edge am Computer, Chrome auf Android, Safari ab iOS 16.4 auf dem iPhone.

Verwendet [Mediabunny](https://mediabunny.dev) (MPL-2.0) und Schriften unter SIL OFL bzw. Apache 2.0.
Texterkennung: [Transformers.js](https://github.com/huggingface/transformers.js) (Apache 2.0), [Whisper medium](https://github.com/openai/whisper) (MIT) und „Kim Vocal 2“ aus
[Ultimate Vocal Remover](https://github.com/Anjok07/ultimatevocalremovergui) (MIT). Sie wird erst geladen, wenn man sie benutzt.
