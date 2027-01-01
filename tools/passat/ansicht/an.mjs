// node an.mjs jobs.json -> Bilder; jobs: [{name, v, L, auto}]
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; const require = createRequire(import.meta.url), { chromium } = require('playwright'), esbuild = createRequire('../../../package.json')('esbuild');
await esbuild.build({ entryPoints: ['seite.js'], bundle: true, outfile: 'seite.out.js', format: 'iife', nodePaths: ['../../../node_modules'], logLevel: 'error', loader: { '.glsl': 'text' } });
writeFileSync('seite.html', `<!doctype html><meta charset=utf-8><body style="margin:0"><script>window.KAM=${readFileSync('kam.json')}</script><script src="seite.out.js"></script>`);
const jobs = JSON.parse(readFileSync(process.argv[2])), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 900, height: 600 } });
p.on('pageerror', e => console.log('SEITENFEHLER', e.message.slice(0, 300))); p.on('console', m => { if (m.type() === 'error' || /THREE|shader/i.test(m.text())) console.log('KONSOLE', m.text().slice(0, 600)); });
await p.goto('file://' + process.cwd() + '/seite.html'); await p.waitForFunction(() => window.bereit, null, { timeout: 30000 }); let id = null;
for (const j of jobs) { const a = j.auto || 'hilti-passat', w = a + (j.lack || ''); if (w !== id) { await p.evaluate(([x, l]) => window.auto(x, { lack: l }), [a, j.lack]); id = w; } const t = Date.now(), u = await p.evaluate(([v, L]) => window.zeig(v, L), [j.v, j.L || {}]); writeFileSync(j.name, Buffer.from(u.split(',')[1], 'base64')); console.log(j.name, Date.now() - t, 'ms'); }
console.log(JSON.stringify(await p.evaluate(() => window.zahlen()))); await b.close();
