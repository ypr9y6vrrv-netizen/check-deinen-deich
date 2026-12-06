// Baut dist/game.js (läuft auch direkt per Doppelklick auf index.html, ohne Server)
import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

async function buildWorker() {
  const r = await esbuild.build({
    entryPoints: ['src/worker/worker.js'], bundle: true, format: 'iife', write: false, minify: !watch, target: 'es2020', legalComments: 'none',
  });
  return r.outputFiles[0].text;
}

async function buildAll() {
  const t0 = Date.now();
  const worker = await buildWorker();
  await esbuild.build({
    entryPoints: ['src/main.js'], bundle: true, format: 'iife', outfile: 'dist/game.js', minify: !watch, sourcemap: watch ? 'inline' : false,
    target: 'es2020', define: { __WORKER_SOURCE__: JSON.stringify(worker) }, legalComments: 'eof',
  });
  console.log(`dist/game.js gebaut (${Date.now() - t0} ms)`);
}

await buildAll();
if (watch) {
  const ctx = await esbuild.context({
    entryPoints: ['src/**/*.js'], bundle: false, write: false, logLevel: 'silent',
    plugins: [{ name: 'rebuild', setup(b) { b.onEnd(() => buildAll().catch(e => console.error(e.message))); } }],
  });
  await ctx.watch();
  console.log('Beobachte src/ …');
}
