# Protokoll-Aufnahme

Webseite zum Mitschneiden von Besprechungen. Die Spracherkennung (Whisper) läuft **lokal im Browser**;
Ton und Transkript verlassen den Rechner nicht. Das fertige Transkript wird in einen freigegebenen Ordner
(z. B. Google Drive für den Desktop) geschrieben und per »Protokollieren« an das Bauteam (Claude) übergeben.

- Browser: Microsoft Edge oder Google Chrome (Desktop)
- Aufnahmen und Transkripte werden nach 5 Tagen automatisch gelöscht
- Sprachmodell wird einmalig von huggingface.co geladen und im Browser zwischengespeichert

Enthält transformers.js 3.8.1 und onnxruntime-web (Apache-2.0/MIT, siehe `lib/`).
