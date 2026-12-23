# Promo-Studio

Aus Song und Clips ein fertiges Promo-Video für TikTok und Instagram (1080×1920, 30 fps, MP4).
Läuft komplett im Browser auf Handy und Computer. Song und Clips verlassen das Gerät nicht.

- Findet Tempo, Kicks und Drop und schneidet die Clips im Takt
- Szenen einzeln tauschen, sperren oder dauerhaft ausschließen
- Text einfügen, mittippen oder automatisch erkennen (Sprachmodell kommt beim ersten Mal von huggingface.co)
- 20 Schriftstile von Zeitung über Graffiti bis Eis, jeder in jeder Farbe, 22 Auftritte
- Übergänge an jedem Clipwechsel, automatisch oder selbst ausgesucht; beide Clips laufen dabei weiter
- 150 Bildeffekte, 43 Übergänge, 26 Farblooks, 15 Kick-Effekte; fertige Mischungen oder eigene Auswahl

Die Effekte rechnet die Grafikkarte (WebGL, `js/gl.js`). Ein neuer Effekt ist dort eine Zeile:
`id|Name|Gruppe|Merkmale|Rechnung`. Schriftstile stehen in `js/text.js`.

Browser: Chrome oder Edge am Computer, Chrome auf Android, Safari ab iOS 16.4 auf dem iPhone.

Verwendet [Mediabunny](https://mediabunny.dev) (MPL-2.0) und Schriften unter SIL OFL bzw. Apache 2.0.
