// Apple Watch Series 11（2025）42 mm 原色鈦金屬（拋光），原色米蘭式錶帶。規格：support.apple.com/125093
import { makeWatch } from './watch.js';
makeWatch({
  id: 'watch11', name: 'Apple Watch Series 11', short: 'SERIES 11', mm: '42 mm', chip: 'S10', W: 36, H: 42, D: 9.7, px: [374, 446], sr: 8.4, R: 11.2, B: 1.3, gen: 2, metalBack: true, slots: [.13, -.06],
  color: { label: '原色鈦金屬', swatch: 'linear-gradient(135deg,#e2dacf,#a3988a)', case: 0xb9ad9f, metal: .92, rough: .2, band: 0xc6baab, milan: true, ink: '#3a332c' },
  feat: { oxygen: 1, keyboard: 1, depth: 1, speaker: 1, aodSec: 1, bp: 1, sleepScore: 1, rate: 1.7 }, about: ['Apple Watch S11', '42 mm　2025 年', '42 x 36 x 9.7 mm', '鈦金屬、藍寶石玻璃', '螢幕 374 x 446', '睡眠分數', '高血壓通知', '原色米蘭式錶帶', '系統「腕間」為原創', '愛好者作品，與原廠無關'],
});
