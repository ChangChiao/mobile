// Apple Watch Series 5（2019）40 mm 太空灰鋁金屬。規格：support.apple.com/118453
import { makeWatch } from './watch.js';
makeWatch({
  id: 'watch5', name: 'Apple Watch Series 5', short: 'SERIES 5', mm: '40 mm', chip: 'S5', W: 34, H: 40, D: 10.74, px: [324, 394], sr: 4.6, R: 9.6, B: 2, gen: 1, slots: [.13, -.06],
  color: { label: '太空灰', swatch: '#4b4b4e', case: 0x444548, metal: .7, rough: .42, band: 0x17181a, ink: '#8d9196' },
  feat: { rate: .8 }, about: ['Apple Watch S5', '40 mm　2019 年', '40 x 34 x 10.74 mm', '30.8 g　鋁金屬', '螢幕 324 x 394', '首款螢幕常亮', '內建指南針', '系統「腕間」為原創', '愛好者作品，與原廠無關'],
});
