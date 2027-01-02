// Apple Watch Series 7（2021）41 mm 午夜色鋁金屬，午夜色運動型錶環。規格：support.apple.com/111909
import { makeWatch } from './watch.js';
makeWatch({
  id: 'watch7', name: 'Apple Watch Series 7', short: 'SERIES 7', mm: '41 mm', chip: 'S7', W: 35, H: 41, D: 10.7, px: [352, 430], sr: 7.4, R: 10.2, B: 2, gen: 2, slots: [.035],
  color: { label: '午夜色', swatch: '#20262e', case: 0x1a2029, metal: .6, rough: .4, band: 0x1d2128, edge: 0x4b525d, ink: '#8d96a0' },
  feat: { oxygen: 1, keyboard: 1, rate: 1.3 }, about: ['Apple Watch S7', '41 mm　2021 年', '41 x 35 x 10.7 mm', '32.0 g　鋁金屬', '螢幕 352 x 430', '可打字的全鍵盤', '血氧感測', '午夜色運動型錶環', '系統「腕間」為原創', '愛好者作品，與原廠無關'],
});
