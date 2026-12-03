// Spracherkennung im Hintergrund-Thread (Whisper, lokal im Browser).
// Der Ton verlässt den Rechner nicht; nur das Sprachmodell wird einmalig von huggingface.co geladen.
import { pipeline, env } from './lib/transformers.min.js';

env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.wasmPaths = new URL('./lib/', import.meta.url).href;

let asr = null;
let geladen = '';

// Typische Whisper-"Halluzinationen" bei Stille oder Rauschen (deutsch)
const GEISTER = [
  /untertitel(ung)? (im auftrag|von|der|des)/i, /vielen dank (für's|fürs) zu(schauen|hören)/i,
  /copyright/i, /swr \d{4}/i, /zdf/i, /amara\.org/i, /^\s*(\.|…|\*+|-)\s*$/, /^\s*musik\s*$/i,
  /^\s*\[.*\]\s*$/, /bis zum nächsten mal/i, /abonniert/i,
];

function sauber(t) {
  t = (t || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (GEISTER.some(r => r.test(t)) && t.length < 120) return '';
  // Wiederholungsschleifen kappen ("das das das das ...")
  t = t.replace(/(\b[\wäöüß-]+\b(?:\s+\b[\wäöüß-]+\b){0,3})(?:\s+\1){3,}/gi, '$1');
  return t;
}

self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.typ === 'laden') {
      if (asr && geladen === m.modell + m.geraet) { self.postMessage({ typ: 'bereit' }); return; }
      asr = null;
      const dateien = {};
      asr = await pipeline('automatic-speech-recognition', m.modell, {
        device: m.geraet,
        dtype: m.dtype,
        progress_callback: (p) => {
          if (p.status === 'progress' && p.total) {
            dateien[p.file] = [p.loaded, p.total];
            let a = 0, b = 0;
            for (const [x, y] of Object.values(dateien)) { a += x; b += y; }
            self.postMessage({ typ: 'fortschritt', geladen: a, gesamt: b });
          }
        },
      });
      geladen = m.modell + m.geraet;
      self.postMessage({ typ: 'bereit' });
    } else if (m.typ === 'text') {
      if (!asr) throw new Error('Modell nicht geladen');
      const t0 = performance.now();
      const r = await asr(m.audio, {
        language: 'german', task: 'transcribe',
        chunk_length_s: 30, stride_length_s: 4,
        no_repeat_ngram_size: 4,
      });
      self.postMessage({ typ: 'ergebnis', id: m.id, text: sauber(r.text), sek: (performance.now() - t0) / 1000 });
    }
  } catch (err) {
    self.postMessage({ typ: 'fehler', id: m.id, meldung: String(err && err.message || err) });
  }
};
