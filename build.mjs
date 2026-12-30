// 把 src/ 打包成單一、可離線雙擊開啟的 HTML，每個機型一份
import { build } from 'esbuild';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { svg } from './src/icons.mjs';
import { bake } from './src/sdf.js';

// 'baked:<機型>'：打包時先算好機身網格，開啟頁面就不必現場計算
const baked = { name: 'baked', setup(b) { b.onResolve({ filter: /^baked:/ }, a => ({ path: a.path.slice(6), namespace: 'baked' })); b.onLoad({ filter: /.*/, namespace: 'baked' }, async a => { const { BAKE } = await import(`./src/${a.path}.body.js`); return { contents: JSON.stringify(Object.fromEntries(Object.entries(BAKE).map(([k, v]) => [k, bake(...v)]))), loader: 'json' }; }); } };

const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`, view = row('拖曳', '轉動手機') + row('滾輪', '縮放');
const keypad = (cover, ...extra) => view + row('方向鍵', '導覽鍵') + row('Enter', '中央確認鍵') + row('Q / W', '左、右軟鍵') + extra.join('') + row('⌫', '清除') + row('0-9 * #', '數字鍵') + row('+ / −', '音量鍵') + row('空白鍵', '快門') + row('L', cover);
const callKeys = row('A / Esc', '通話、掛斷鍵');
const touchKeys = (extra = '', menu = row('M', '選單鍵')) => row('點、滑螢幕', '操作手機') + row('拖曳機身', '轉動手機') + row('滾輪', '縮放') + row('H', '主畫面鍵') + menu + row('Esc', '返回') + extra + row('P', '電源鍵') + row('+ / −', '音量鍵') + row('空白鍵', '相機、快門');
const MODELS = {
  // year：首次上市年份。md6800 查不到正式日期，依當年促銷資料推定
  k550i: { name: 'K550i', year: 2007, cover: '鏡頭蓋', keys: keypad('鏡頭滑蓋', row('Esc', '返回鍵')) },
  c510: { name: 'C510', year: 2009, cover: '鏡頭蓋', keys: keypad('鏡頭滑蓋', callKeys, row('E', '快速選單鍵')) },
  n5200: { name: '5200', year: 2006, cover: '滑蓋', keys: keypad('滑蓋', callKeys, row('M', '音樂鍵')) },
  wildfires: { name: 'Wildfire S', year: 2011, keys: touchKeys(row('S', '搜尋鍵')) },
  xperiamini: { name: 'XPERIA mini', year: 2011, keys: touchKeys() },
  iphone4s: { name: 'iPhone 4S', year: 2011, keys: touchKeys(row('S', '靜音開關'), '') },
  iphone5s: { name: 'iPhone 5s', year: 2013, keys: touchKeys(row('S', '靜音開關'), '').replace('主畫面鍵', '主畫面鍵，按住解鎖') },
  iphone6s: { name: 'iPhone 6s', year: 2015, keys: touchKeys(row('S', '靜音開關'), '').replace('主畫面鍵', '主畫面鍵，按住解鎖').replace(row('拖曳機身', '轉動手機'), row('長按 App', '捷徑選單') + row('拖曳機身', '轉動手機')) },
  iphone8: { name: 'iPhone 8', year: 2017, dock: true, keys: touchKeys(row('S', '靜音開關'), '').replace('主畫面鍵', '主畫面鍵，按住解鎖').replace(row('拖曳機身', '轉動手機'), row('長按 App', '捷徑選單') + row('拖曳機身', '轉動手機')) },
  iphone12pro: { name: 'iPhone 12 Pro', year: 2020, dock: '磁吸充電', keys: touchKeys(row('S', '靜音開關'), '').replace('主畫面鍵', '回主畫面').replace(row('拖曳機身', '轉動手機'), row('長按 App', '捷徑選單') + row('底部上滑', '回主畫面') + row('拖曳機身', '轉動手機')) },
  iphone15pro: { name: 'iPhone 15 Pro', year: 2023, dock: '磁吸充電', keys: touchKeys(row('A', '動作按鈕，按住'), '').replace('主畫面鍵', '回主畫面').replace(row('拖曳機身', '轉動手機'), row('長按 App', '捷徑選單') + row('底部上滑', '回主畫面') + row('拖曳機身', '轉動手機')) },
  t900: { name: 'DSC-T900', year: 2009, kind: '相機', ring: '按快門', cover: '鏡頭蓋', keys: row('點螢幕', '對焦、操作選單') + row('滑螢幕', '移動取景') + row('拖曳機身', '轉動相機') + row('滾輪', '縮放') + row('空白鍵', '快門') + row('+ / −', '變焦，可按住') + row('R', '播放鍵') + row('M', '相片、動畫切換') + row('← →', '上、下一張相片') + row('H', 'HOME') + row('Esc', '返回') + row('L', '鏡頭滑蓋') + row('P', '電源鍵') },
  d5100: { name: 'D5100', year: 2011, kind: '相機', ring: '按快門', cover: '側翻螢幕', dock: '拆下鏡頭', top: true, keys: row('E', '看觀景窗') + row('V', '即時取景') + row('空白鍵', '快門') + row('+ / −', '變焦，可按住') + row('[ ]', '模式轉盤') + row(', .', '指令盤') + row('X', '曝光補償') + row('I', '更改設定') + row('方向鍵', '移動、選擇') + row('Enter', 'OK') + row('R / M', '播放、選單') + row('Z / T', '放大、刪除') + row('F / B', '閃光燈、錄影') + row('L / P', '翻螢幕、電源') },
  eos600d: { name: 'EOS 600D', year: 2011, kind: '相機', ring: '按快門', cover: '側翻螢幕', dock: '拆下鏡頭', top: true, keys: row('E', '看觀景窗') + row('V', '即時取景、錄影') + row('空白鍵', '快門') + row('+ / −', '變焦，可按住') + row('[ ]', '模式轉盤') + row(', .', '主轉盤') + row('X', '曝光補償') + row('Q', '快速設定') + row('I', 'ISO') + row('方向鍵', 'WB、AF、驅動、風格') + row('Enter', 'SET') + row('R / M', '播放、選單') + row('A / Z', '曝光鎖定、對焦點') + row('D / T', '螢幕開關、刪除') + row('F / W', '閃光燈、景深預覽') + row('L / P', '翻螢幕、電源') },
  ps2: { name: 'PlayStation 2', year: 2000, kind: '遊戲主機', ring: '開關電源', cover: '光碟托盤', dock: '主機橫放', top: true, focus: { all: '全部', con: '主機', pad: '手把', tv: '電視' }, keys: row('方向鍵', '十字鍵') + row('W A S D', '左搖桿，可拖曳') + row('T F G H', '右搖桿') + row('K / 空白', '✕ 確定') + row('L J I', '○　□　△') + row('Q / E', 'L1、R1') + row('1 / 3', 'L2、R2') + row('Enter', 'START') + row('⌫', 'SELECT') + row('N', 'ANALOG') + row('P', '電源，按住關機') + row('O / C', '退片、換片') + row('V', '切換主機、手把') + row('+ / −', '音量') + row('拖曳空白', '轉動') + row('實體手把', '接上就能用') },
  wii: { name: 'Wii', year: 2006, kind: '遊戲主機', ring: '開關電源', cover: '頂部接口蓋', dock: '主機橫放', top: true, focus: { all: '全部', con: '主機', pad: '遙控器', tv: '電視' }, keys: row('滑鼠移到電視', '指標') + row('點電視', 'A 鍵') + row('方向鍵', '十字鍵') + row('空白 / Enter', 'A') + row('B', 'B 扳機') + row('+ / −', '＋、－') + row('1 / 2', '1、2') + row('H / Esc', 'HOME') + row('W A S D', '雙節棍搖桿') + row('C / Z', 'C、Z') + row('P / R', '電源、RESET') + row('O / X', '退片、換片') + row('F', 'SD 卡蓋') + row('V', '切換主機、遙控器') + row('拖曳空白', '轉動') + row('滾輪', '縮放') },
  md6800: { name: 'MD6800', year: 2008, kind: '電子辭典', ring: '隨機念一個字', cover: '上蓋', dock: '攤平', top: true, focus: { all: '全部', lcd: '螢幕', kb: '鍵盤', lid: '上蓋', base: '底部' }, keys: row('A – Z', '直接查英文字') + row('方向鍵', '移動、換頁') + row('Enter', '輸入') + row('Esc', '跳出') + row('⌫', '退格') + row('Tab', '換分頁') + row('F1 – F4', '辭典、學習、娛樂、記事') + row('Home', '回主選單') + row('點螢幕', '觸控操作') + row('點鍵盤', '發音、注音、儲存…') + row('轉軸橢圓鈕', '取出觸控筆') + row('拖曳空白', '轉動') + row('滾輪', '縮放') },
  sfc: { name: 'Super Famicom', year: 1990, kind: '遊戲主機', ring: '開關電源', top: true, focus: { all: '全部', con: '主機', pad: '手把', cart: '卡匣', tv: '電視', base: '主機底部' }, keys: row('方向鍵', '十字鍵') + row('Z / 空白', 'B') + row('X', 'A') + row('A / S', 'Y、X') + row('Q / W', 'L、R') + row('Enter', 'START') + row('⌫', 'SELECT') + row('P', '電源開關') + row('R', 'RESET') + row('E', 'EJECT 退出卡匣') + row('C', '換下一張卡匣') + row('點卡匣', '插入、退出') + row('T', '電視開關') + row('+ / −', '音量') + row('V', '切換看哪裡') + row('點電視', '選單、簡易操控') + row('拖曳空白', '轉動') + row('滾輪', '縮放') + row('實體手把', '接上就能用') },
  acer4520: { name: 'Aspire 4520', year: 2007, kind: '筆電', ring: '開關機', cover: '上蓋', dock: '光碟托盤', top: true, focus: { all: '全部', lcd: '螢幕', kb: '鍵盤', port: '接口', lid: '上蓋', base: '底部' }, keys: row('直接打字', '鍵盤同步按下') + row('滑鼠移到螢幕', '游標，左右鍵都能用') + row('在螢幕上捲動', '捲動視窗') + row('拖觸控板', '移動游標') + row('點 Fn 再點鍵', '亮度、音量、睡眠') + row('點視窗鍵', '開始功能表') + row('綠色三角形', '快速設定') + row('電源鍵', '睡眠，按住強制關機') + row('右側退片鈕', '光碟托盤') + row('底部電池卡榫', '取下電池') + row('拖曳空白', '轉動') + row('滾輪', '縮放') },
  dvpns415: { name: 'DVP-NS415', year: 2002, kind: 'DVD 播放機', ring: '開關電源', dock: '光碟托盤', top: true, focus: { all: '全部', con: '主機', rem: '遙控器', disc: '光碟片', tv: '電視', base: '主機底部' }, keys: row('空白', '播放、暫停') + row('S', '停止，記住位置') + row('E / C', '退出托盤、換片') + row('方向鍵', '選單') + row('Enter', '確定') + row('T / M', '主選單、章節') + row('N / B', '下一段、上一段') + row(', / .', '快轉、慢動作') + row('U / A / G', '字幕、音軌、角度') + row('D', '控制列') + row('R / F', '重複、輸入章節') + row('+ / −', '音量') + row('P / V', '電源、切換看哪裡') + row('轉動旋鈕', '跳段，轉住搜尋') + row('點片盒', '放入光碟') + row('拖曳空白', '轉動') + row('滾輪', '縮放') },
};
const html = readFileSync('src/index.html', 'utf8');
const icon = id => { const png = `src/icons/${id}.png`, link = (type, size, data) => `<link rel="icon" type="${type}" sizes="${size}" href="data:${type};base64,${Buffer.from(data).toString('base64')}">`; return (existsSync(png) ? link('image/png', '64x64', readFileSync(png)) : '') + link('image/svg+xml', 'any', svg(id)); };
await Promise.all(Object.entries(MODELS).map(async ([id, m]) => {
  const r = await build({ entryPoints: [`src/${id}.js`], bundle: true, plugins: [baked], minify: true, write: false, format: 'iife', target: 'es2020' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const links = Object.entries(MODELS).sort((a, b) => a[1].year - b[1].year).map(([k, v]) => `<a class="model" href="${k}.html"${k === id ? ' aria-current="page"' : ''}><span class="yr">${v.year}</span> ${v.name}</a>`).join('');
  const page = html.replaceAll('{{NAME}}', m.name).replace('{{ICON}}', icon(id)).replace('{{YEAR}}', m.year).replace('{{FOCUS}}', m.focus ? '<div><h2>看哪裡</h2><div class="row" id="focus">' + Object.entries(m.focus).map(([k, v], i) => `<button data-f="${k}" aria-pressed="${!i}">${v}</button>`).join('') + '</div></div>' : '').replace('{{TOP}}', m.top ? '<button data-v="top">頂面</button>' : '').replace('{{KIND}}', m.kind || '手機').replace('{{RING}}', m.ring || '模擬來電').replace('{{COVER}}', m.cover ? `<button id="cover">開關${m.cover}</button>` : '').replace('{{DOCK}}', m.dock ? '<button id="dock" aria-pressed="false">' + (m.dock === true ? '無線充電' : m.dock) + '</button>' : '').replace('{{KEYS}}', m.keys).replace('{{MODELS}}', links).replace('/*BUNDLE*/', () => js);
  writeFileSync(`${id}.html`, page);
  console.log(`${id}.html`, (page.length / 1024).toFixed(0) + ' KB');
}));
