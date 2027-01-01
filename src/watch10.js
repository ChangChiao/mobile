// Apple Watch Series 10（2024）42 mm 曜石黑鋁金屬（拋光），黑色米蘭式錶帶。規格：support.apple.com/121202
import { makeWatch } from './watch.js';
makeWatch({
  id: 'watch10', name: 'Apple Watch Series 10', short: 'SERIES 10', mm: '42 mm', chip: 'S10', W: 36, H: 42, D: 9.7, px: [374, 446], sr: 8.4, R: 11.2, B: 1.3, gen: 2, metalBack: true, slots: [.13, -.06],
  color: { label: '曜石黑', swatch: 'linear-gradient(135deg,#3a3c40 20%,#050506 60%)', case: 0x060607, metal: .35, rough: .12, coat: 1, band: 0x26272a, milan: true, ink: '#8a8e94' },
  feat: { oxygen: 1, keyboard: 1, depth: 1, speaker: 1, aodSec: 1, rate: 1.7 }, about: ['Apple Watch S10', '42 mm　2024 年', '42 x 36 x 9.7 mm', '拋光鋁金屬', '螢幕 374 x 446', '水深與水溫感測', '揚聲器可放音樂', '黑色米蘭式錶帶', '系統「腕間」為原創', '愛好者作品，與原廠無關'],
});
