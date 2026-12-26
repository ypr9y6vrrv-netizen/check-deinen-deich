// Anstrich der Schiffe: Flächenarten zusätzlich zu air/bau.js und ihr Teil des Shaders in air/lack.js. Rumpfplatten, Container, Balkone mit
// echter Tiefe, Fenster, Reling und Gitter entstehen im Shader aus den Bauteilkoordinaten (Meter), brauchen also keine Texturen.
// Je Instanz: Farben a (Rumpf), b (Zweitfarbe, Schornstein), c (Aufbauten), p: [Rumpfschema, Höhe des Unterwasseranstrichs, Ladung, Name],
// l: [Kabinenlicht, Laternen, Deckslicht, Deckkraft]
import { A, farbe } from '../air/bau.js';

export const S = { HUELLE: 30, AUFBAU: 31, BAND: 32, SCHLOT: 33, LUKE: 34, RELING: 35, GITTER: 36, WASSER: 37, LOCH: 38 };

const v3 = (h) => `vec3(${farbe(h).map(v => v.toFixed(4)).join(',')})`;
const KISTEN = ['#1d3f7a', '#4b9bc9', '#7b2d22', '#8a4028', '#dd6f2a', '#1f6b3f', '#c9cdd0', '#dcdcd6', '#b9246f', '#d3a62c', '#5a6066', '#263241', '#a5382b', '#2e7f8c', '#6e2a22', '#31517e'];

export const KOPF = /* glsl */`
  float gN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), f.x), f.y); }
  const float BAYER[16] = float[16](0.5, 8.5, 2.5, 10.5, 12.5, 4.5, 14.5, 6.5, 3.5, 11.5, 1.5, 9.5, 15.5, 7.5, 13.5, 5.5);
  float gB() { ivec2 i = ivec2(mod(gl_FragCoord.xy, 4.0)); return BAYER[i.x + i.y * 4] / 16.0; }
  const vec3 KISTE[${KISTEN.length}] = vec3[${KISTEN.length}](${KISTEN.map(v3).join(', ')});
  float gKasten(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
  // Schrift aus dem gemeinsamen Schriftfeld: Name n, uv 0 … 1
  float gText(float n, vec2 uv) { if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0; return texture2D(uText, vec2((uv.x + mod(n, 2.0)) * 0.5, (floor(n / 2.0) + 1.0 - uv.y) * uZeile)).r; }`;

export const FARBE = /* glsl */`
  else if (a == ${S.HUELLE}.0) {   // q: Meter ab Bug, Höhe über der Wasserlinie, Deckshöhe, Rumpflänge
    float s = q.x, h = q.y, T = q.z, S = vP.x, w = max(fwidth(s), fwidth(h)), nah = 1.0 - smoothstep(0.05, 0.3, w); c = vA;
    if (S == 1.0) { float t = s / q.w, y = T * 0.42 + T * 0.36 * sin(t * 11.0 + 0.4) * smoothstep(0.75, 0.05, t); c = vC; c = mix(c, vA, gK(h - y + T * 0.16)); c = mix(c, vB, gL(h - y - T * 0.03, T * 0.055)); }
    if (S == 2.0) c = mix(c, vC, gL(h - T * 0.8, 0.22));
    if (S == 3.0) { c = vC; c = mix(c, vA, gL(h - T * 0.8, 0.3)); c = mix(c, vB, gL(h - T * 0.8 - 0.62, 0.12)); }
    if (S == 4.0) c = mix(vC, vA, gK(h - T * 0.62));
    float fug = max(gL(mod(s, 11.7) - 5.85, 0.02), gL(mod(h + 0.7, 2.9) - 1.45, 0.016)); c *= (1.0 - 0.16 * fug * nah) * (0.95 + 0.09 * gH(vec2(floor(s / 11.7), floor((h + 0.7) / 2.9)) + vPh));
    float str = gN(vec2(s * 0.9 + vPh * 40.0, h * 0.045)), fl = gN(vec2(s, h) * 0.11 + vPh * 9.0); c = mix(c, vec3(0.2, 0.085, 0.035), smoothstep(0.72, 0.97, str) * smoothstep(0.35, 0.75, fl) * 0.42 * smoothstep(0.02, 0.9, h / max(T, 0.1))); c *= 0.93 + 0.12 * fl;
    c = mix(c, ${v3('#6b1f19')} * (0.75 + 0.4 * fl), gK(h - vP.y)); c = mix(c, vec3(0.05, 0.06, 0.04), gK(h - 0.35 - 0.3 * gN(vec2(s * 0.4, 1.0))) * 0.7); gR = 0.42;
  } else if (a == ${S.AUFBAU}.0) {   // q: Meter ab Wandmitte, Höhe über Deck, Fensterart, halbe Wandlänge
    float u = q.x, v = q.y, f = floor(q.z + 0.5), dh = 2.9, k = floor(v / dh), y = v - k * dh, w = max(fwidth(u), fwidth(v)); c = vC * (0.95 + 0.06 * gN(vec2(u, v) * 0.2 + vPh * 5.0)); c *= 1.0 - 0.2 * gL(y - 0.05, 0.05);
    if (f > 0.5) {
      float P = f == 1.0 ? 2.6 : f == 2.0 ? 3.3 : f == 3.0 ? 2.8 : 2.2; vec2 g = f == 1.0 ? vec2(0.42, 0.45) : f == 2.0 ? vec2(0.95, 0.6) : f == 3.0 ? vec2(0.25) : vec2(0.92, 0.85); float r = f == 3.0 ? 0.25 : 0.12, n = floor(u / P), x = u - (n + 0.5) * P, d = gKasten(vec2(x, y - 1.6), g, r);
      float fern = smoothstep(P * 0.3, P * 0.9, w), m = mix(1.0 - smoothstep(-0.5, 0.5, d / max(w, 1e-4)), clamp((g.y - abs(y - 1.6)) / max(w, 1e-4) + 0.5, 0.0, 1.0) * g.x * 2.0 / P, fern) * step(abs((n + 0.5) * P), q.w - P * 0.45);
      c = mix(c, c * 0.55, (1.0 - smoothstep(0.0, 0.07, abs(d - 0.03))) * (1.0 - fern) * 0.6); float z = gH(vec2(n, k * 3.0 + sign(vViewPosition.x)) + vPh * 31.0); vec3 gl = mix(vec3(0.022, 0.027, 0.034), vec3(0.2, 0.19, 0.17), step(0.7, z) * step(0.1, y - 1.6 + g.y * 0.2)); c = mix(c, gl, m); gR = mix(0.4, 0.07, m); gE += mix(vec3(1.0, 0.74, 0.42), vec3(1.0, 0.92, 0.8), z) * m * step(0.42, gH(vec2(n * 1.7, k) + vPh * 13.0)) * vL.x * uNacht * 1.1;
    } else gR = 0.42; gE += c * vL.z * uNacht * 0.1;
  } else if (a == ${S.BAND}.0) {   // Fensterband. q: Meter, Höhe 0 … 1, Pfostenabstand, Licht bei Nacht
    float P = q.z, x = q.x - (floor(q.x / P) + 0.5) * P, st = clamp(gL(abs(x) - P * 0.5, 0.055) + step(q.y, 0.07) + step(0.93, q.y), 0.0, 1.0), fern = smoothstep(P * 0.3, P, fwidth(q.x)); st = mix(st, max(0.06, step(q.y, 0.07) + step(0.93, q.y)), fern); vec2 id = vec2(floor(q.x / P), floor(q.w * 7.0)); c = mix(q.w < 0.01 ? vec3(0.2, 0.3, 0.33) : vec3(0.016, 0.021, 0.027), vC * 0.86, st); gR = mix(0.06, 0.4, st); gE += vec3(1.0, 0.82, 0.55) * (1.0 - st) * (0.45 + 0.6 * gH(id + vPh * 7.0)) * q.w * vL.x * uNacht;
  } else if (a == ${A.BALKON}.0) {   // Balkone. q: Meter entlang, Meter über dem untersten Balkondeck; Tiefe aus dem Blickwinkel gerechnet
    const float W = 2.75, H = 2.9, D = 1.7; vec2 id = floor(q.xy / vec2(W, H)), p = q.xy - id * vec2(W, H); float w = max(fwidth(q.x), fwidth(q.y)), fern = smoothstep(0.55, 1.7, w), z = gH(id + vPh * 23.0), an = step(0.5, gH(id * 1.31 + vPh * 11.0)); vec3 li = mix(vec3(1.0, 0.72, 0.4), vec3(1.0, 0.9, 0.75), z);
    vec3 X1 = dFdx(-vViewPosition), X2 = dFdy(-vViewPosition), N = normalize(cross(X1, X2)); vec2 u1 = dFdx(q.xy), u2 = dFdy(q.xy); float de = u1.x * u2.y - u1.y * u2.x; vec3 Tu = normalize((X1 * u2.y - X2 * u1.y) * sign(de)), Tv = normalize((X2 * u1.x - X1 * u2.x) * sign(de)), V = normalize(vViewPosition); vec3 r = vec3(-dot(V, Tu), -dot(V, Tv), max(abs(dot(V, N)), 0.04));
    float rand = max(max(gK(p.x - 0.07), gK(W - 0.07 - p.x)), max(gK(p.y - 0.22), gK(H - 0.06 - p.y))); vec3 weiss = vC * 0.94;
    float tb = D / r.z, tx = (r.x > 0.0 ? W - 0.07 - p.x : p.x - 0.07) / max(abs(r.x), 1e-4), ty = (r.y > 0.0 ? H - 0.06 - p.y : p.y - 0.22) / max(abs(r.y), 1e-4), t = min(tb, min(tx, ty)); vec3 o = vec3(p + r.xy * t, r.z * t); float ao = mix(0.95, 0.34, clamp(o.z / D, 0.0, 1.0)); vec3 k = weiss * ao;
    if (t == tb) { float tr = step(0.32, o.x) * step(o.x, W - 0.32) * step(o.y, 2.45); vec3 g = mix(vec3(0.02, 0.026, 0.032), vec3(0.3, 0.28, 0.25) * ao, step(0.55, z) * step(abs(o.x - W * 0.5), 0.35 + z * 0.4)); g = mix(g, weiss * 0.4, gL(o.x - W * 0.5, 0.04)); k = mix(k, g, tr); gE += li * tr * an * vL.x * uNacht * 1.3; } else if (t == ty && r.y < 0.0) k = vec3(0.3, 0.22, 0.14) * ao; gE += li * an * vL.x * uNacht * 0.12 * step(t, tb - 1e-4);
    float gel = gK(p.y - 1.28) * (1.0 - gK(p.y - 0.22)); k = mix(k, vec3(0.16, 0.24, 0.27) * (0.5 + 0.5 * ao), gel * 0.62); k = mix(k, vec3(0.75), gL(p.y - 1.28, 0.03)); c = mix(k, weiss, rand); vec3 mi = mix(vC * 0.42 + 0.03, weiss, gK(abs(p.y - 0.1) - 0.16) * 0.7); c = mix(c, mi, fern); gR = mix(mix(0.25, 0.42, rand), 0.35, fern); gE *= 1.0 - rand * (1.0 - fern); gE = mix(gE, li * an * vL.x * uNacht * 0.34, fern); gE += c * vL.z * uNacht * 0.1;
  } else if (a == ${A.CONTAINER}.0) {   // q: Bucht · 20 + Meter, Lage, Reihe, Seite 0 / Stirn 1 / Dach 2
    float d = q.w, B = floor(q.x / 20.0), u = q.x - B * 20.0, ti = d > 1.5 ? floor(q.y) - 1.0 : floor(max(q.y - 0.001, 0.0)), re = floor(q.z), f = q.y - ti; vec2 i0 = vec2(B * 7.0 + re, ti * 3.0) + floor(vPh * 97.0); float kurz = step(gH(i0 + 0.5), 0.15), hi = kurz * step(6.1, u), L = kurz > 0.5 ? 6.06 : 12.19, x = u - hi * 6.13; vec2 id = vec2(B * 31.0 + re + hi * 0.37, ti * 17.0 + floor(vPh * 311.0)); float h1 = gH(id), h2 = gH(id + 3.7), w = max(fwidth(q.x), max(fwidth(q.y) * 2.7, fwidth(q.z) * 2.5)), nah = 1.0 - smoothstep(0.05, 0.2, w);
    vec3 k = h1 < 0.3 ? vB : KISTE[int(floor(gH(id + 9.1) * ${KISTEN.length - 0.01}))]; k *= 0.72 + 0.34 * h2; k = mix(k, vec3(dot(k, vec3(0.3, 0.6, 0.1))) * 0.9 + 0.02, 0.2 + 0.2 * h1); float hell = 1.0;
    if (d < 0.5) { hell *= 1.0 - 0.16 * nah * (0.5 + 0.5 * sin(x * 22.4)); hell *= 1.0 - 0.45 * nah * max(gK(f - 0.04), gK(0.965 - f)) - 0.3 * nah * max(gK(x - 0.14), gK(L - 0.14 - x)); hell *= mix(1.0, 0.12, gK(L - x)); if (nah > 0.02 && h2 > 0.35 && kurz < 0.5) { float n = 16.0 + floor(gH(id + 5.3) * 7.99), xl = dFdx(q.x) < 0.0 ? 12.19 - x : x, tx = gText(n, vec2((xl - 3.1) / 6.0, (f - 0.36) / 0.27)); k = mix(k, dot(k, vec3(0.3, 0.6, 0.1)) > 0.32 ? vec3(0.06, 0.09, 0.2) : vec3(0.82), tx * nah * 0.9); } }
    else if (d < 1.5) { float y = fract(q.z); hell *= 0.86; hell *= 1.0 - 0.5 * nah * max(max(gK(y - 0.05), gK(0.95 - y)), max(gK(f - 0.05), gK(0.955 - f))); k = mix(k, vec3(0.62), nah * 0.7 * max(max(gL(y - 0.2, 0.011), gL(y - 0.41, 0.011)), max(gL(y - 0.59, 0.011), gL(y - 0.8, 0.011)))); hell *= 1.0 - 0.6 * nah * gL(y - 0.5, 0.008); }
    else { float y = fract(q.z); hell *= (1.0 - 0.1 * nah * (0.5 + 0.5 * sin(x * 15.0))) * (1.0 - 0.7 * max(gK(y - 0.02), gK(0.98 - y))) * mix(1.0, 0.15, gK(L - x)); k = mix(k, vec3(0.4, 0.38, 0.35), 0.18); }
    c = mix(k * hell, vec3(0.17, 0.14, 0.14) * (d < 1.5 && d > 0.5 ? 0.85 : 1.0), smoothstep(1.1, 3.2, w)); gR = 0.55; gM = 0.05; gE += c * vL.z * uNacht * 0.3;
  } else if (a == ${S.SCHLOT}.0) {   // Schornstein. q: Meter ab Mitte des Zeichens, Größe des Zeichens, Höhe 0 … 1
    c = vB; vec3 z = dot(vB, vec3(0.3, 0.6, 0.1)) > 0.45 ? vA : vec3(0.92); if (q.z > 0.0) { vec2 p = q.xy / q.z; float k = mod(vP.w, 5.0), l = length(p); if (k == 0.0) c = mix(c, z, max(gL(l - 0.8, 0.13), gK(l - 0.36))); else if (k == 1.0) { for (float i = -1.0; i < 2.0; i++) c = mix(c, z, gL(p.y - i * 0.55 - 0.14 * sin(p.x * 3.4), 0.13) * gK(abs(p.x) - 1.05)); } else if (k == 2.0) { float an = atan(p.y, p.x) - 1.5708, st = cos(floor(0.5 + an / 1.2566) * 1.2566 - an) * l; c = mix(c, z, gK(st - 0.42 - 0.0 * l) * gK(l - 1.0)); } else if (k == 3.0) c = mix(c, z, gK(abs(p.x) * 0.9 + abs(p.y) - 0.95) * (1.0 - gK(abs(p.x) * 0.9 + abs(p.y) - 0.45))); else c = mix(c, z, max(gL(p.y - 0.45, 0.2), gL(p.y + 0.45, 0.2))); }
    c = mix(c, vec3(0.018), gK(0.87 - q.w)); c *= 0.93 + 0.1 * gN(q.xy * 0.4); gR = 0.38; gE += c * vL.z * uNacht * 0.16;
  } else if (a == ${A.DECK}.0) {   // q: Meter quer, Meter längs, 0 Farbe / 1 Holz / 2 Autodeck
    float w = max(fwidth(q.x), fwidth(q.y)), nah = 1.0 - smoothstep(0.03, 0.12, w); c *= 0.86 + 0.2 * gN(q.xy * 0.33) + 0.06 * nah * gN(q.xy * 3.1); float dk = floor(q.z + 0.5); if (dk == 1.0) { float pl = floor(q.x / 0.13); c *= (0.9 + 0.2 * gH(vec2(pl, floor(q.y / 5.0 + gH(vec2(pl, 3.0)))))) * (1.0 - 0.55 * nah * gL(mod(q.x, 0.13) - 0.065, 0.007)); } else if (dk == 2.0) c = mix(c, vec3(0.75), 0.8 * gL(mod(q.x, 2.95) - 1.475, 0.07)); gR = dk == 1.0 ? 0.75 : 0.6; gE += c * vL.z * uNacht * 0.3;
  } else if (a == ${S.LUKE}.0) { float w = max(fwidth(q.x), fwidth(q.y)), nah = 1.0 - smoothstep(0.05, 0.3, w); c *= (0.88 + 0.18 * gN(q.xy * 0.5)) * (1.0 - 0.5 * nah * gL(mod(q.y, q.z) - q.z * 0.5, 0.05)) * (1.0 - 0.16 * nah * (0.5 + 0.5 * sin(q.y * 6.283 / max(q.z, 0.1) * 6.0))); gR = 0.5; gE += c * vL.z * uNacht * 0.25;
  } else if (a == ${S.RELING}.0) {   // q: Meter entlang, Höhe über Deck, Gesamthöhe
    float w = max(fwidth(q.x), fwidth(q.y)), y = q.y / q.z, m = max(gL(mod(q.x, 1.6) - 0.8, 0.028), max(gL(y - 0.965, 0.03 / q.z), max(gL(y - 0.63, 0.014 / q.z), gL(y - 0.31, 0.014 / q.z)))); if (m < gB()) discard; c = vC * 0.92; gR = 0.45;
  } else if (a == ${S.GITTER}.0) {   // Fachwerk. q: Meter entlang, Meter quer, Breite, Feldlänge
    float f = q.w, x = mod(q.x, f) / f, y = q.y / q.z, st = 0.1 + q.z * 0.035, d = min(abs(y - x), abs(y - 1.0 + x)) * q.z * 0.72, m = max(max(gK(y * q.z - st * 1.3), gK((1.0 - y) * q.z - st * 1.3)), max(gL(d, st * 0.6), gL(min(x, 1.0 - x) * f, st * 0.7))); if (m < gB()) discard; gR = 0.45; gE += c * vL.z * uNacht * 0.25;
  } else if (a == ${S.LOCH}.0) {   // einzelne Fenster in einer Bordwand. q: Meter entlang, Meter ab Mitte des Bandes, Abstand, Form 0 rund, 1 eckig, 2 breit
    float P = q.z, n = floor(q.x / P), x = q.x - (n + 0.5) * P, w = max(fwidth(q.x), fwidth(q.y)), fo = floor(q.w + 0.5); vec2 g = fo == 0.0 ? vec2(0.21) : fo == 1.0 ? vec2(0.42, 0.48) : vec2(P * 0.44, 0.62); float d = gKasten(vec2(x, q.y), g, fo == 0.0 ? 0.21 : 0.13), m = mix(1.0 - smoothstep(-0.5, 0.5, d / max(w, 1e-4)), clamp((g.y - abs(q.y)) / max(w, 1e-4) + 0.5, 0.0, 1.0) * g.x * 2.0 / P, smoothstep(P * 0.3, P * 0.9, w)); if (m < gB()) discard; float z = gH(vec2(n, floor(vPh * 77.0))); c = vec3(0.02, 0.025, 0.032); gR = 0.06; gE += mix(vec3(1.0, 0.74, 0.42), vec3(1.0, 0.92, 0.8), z) * step(0.4, z) * vL.x * uNacht;
  } else if (a == ${A.STAHL}.0) { c = vA * c * (0.9 + 0.14 * gN(vTeil.xy * 0.3 + vPh * 7.0)); gR = 0.42; gE += c * vL.z * uNacht * 0.12;   // Stahlbau in Farbe a
  } else if (a == ${S.WASSER}.0) { gR = 0.04; gE += c * vL.z * uNacht * 0.6; }`;
