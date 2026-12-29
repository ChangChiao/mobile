// 把 src/ 打包成單一、可離線雙擊開啟的 HTML，每個機型一份
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const MODELS = {
  k550i: { name: 'K550i', cover: '鏡頭蓋', keys: '<dt>Esc</dt><dd>返回鍵</dd>' },
  c510: { name: 'C510', cover: '鏡頭蓋', keys: '<dt>A / Esc</dt><dd>通話、掛斷鍵</dd><dt>E</dt><dd>快速選單鍵</dd>' },
  n5200: { name: '5200', cover: '滑蓋', keys: '<dt>A / Esc</dt><dd>通話、掛斷鍵</dd><dt>M</dt><dd>音樂鍵</dd>' },
};
const html = readFileSync('src/index.html', 'utf8');
await Promise.all(Object.entries(MODELS).map(async ([id, m]) => {
  const r = await build({ entryPoints: [`src/${id}.js`], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const links = Object.entries(MODELS).map(([k, v]) => `<a class="model" href="${k}.html"${k === id ? ' aria-current="page"' : ''}>${v.name}</a>`).join('');
  const page = html.replaceAll('{{NAME}}', m.name).replaceAll('{{COVER}}', m.cover).replace('{{KEYS}}', m.keys).replace('{{MODELS}}', links).replace('/*BUNDLE*/', () => js);
  writeFileSync(`${id}.html`, page);
  console.log(`${id}.html`, (page.length / 1024).toFixed(0) + ' KB');
}));
