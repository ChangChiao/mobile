// 把 src/ 打包成單一、可離線雙擊開啟的 k550i.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync('k550i.html', readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('k550i.html', (js.length / 1024).toFixed(0) + ' KB');
