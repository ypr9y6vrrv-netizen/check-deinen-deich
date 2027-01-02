// Schrift der Oberfläche: Barlow (SIL Open Font License, siehe schrift/OFL.txt). Steckt im Spielcode,
// damit sie auch in der Einzeldatei, offline und im Artefakt da ist.
import b4 from './schrift/barlow-latin-400-normal.woff2';
import b5 from './schrift/barlow-latin-500-normal.woff2';
import b6 from './schrift/barlow-latin-600-normal.woff2';
import b7 from './schrift/barlow-latin-700-normal.woff2';
import c6 from './schrift/barlow-semi-condensed-latin-600-normal.woff2';
import c7 from './schrift/barlow-semi-condensed-latin-700-normal.woff2';

for (const [name, weight, data] of [['Barlow', '400', b4], ['Barlow', '500', b5], ['Barlow', '600', b6], ['Barlow', '700', b7], ['Barlow Semi Condensed', '600', c6], ['Barlow Semi Condensed', '700', c7]]) {
  try { const f = new FontFace(name, data, { weight }); document.fonts.add(f); f.load().catch(() => {}); } catch (e) { void e; }
}
