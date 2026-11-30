/* 序幕数据层：2025 年贵州发电量（A 方案：7 个市州有官方值，贵阳/安顺未单列）
   纪律：只放能回溯到来源的数；未发布的一律 null，不折算、不借旧年。
   caliber：
     full = 全口径（市州能源局发布，含自备电厂等）
     stat = 规模以上工业口径（市州统计公报发布，数值偏小）
     none = 官方未单独发布 */
window.PRELUDE_DATA = {
  year: 2025,
  province: {
    value: 2734.57,          // 贵州省2025年统计公报 表6
    yoy: 7.0,
    source: '贵州省2025年国民经济和社会发展统计公报 表6'
  },
  mix: [
    { name: '火电', value: 1531.81, color: '#ff7a8a' },
    { name: '水电', value: 812.80,  color: '#4aa8ff' },
    { name: '风电', value: 158.41,  color: '#7ee2a8' },
    { name: '光伏', value: 231.55,  color: '#ffb547' }
  ],
  use: 2048.71,              // 2025 全社会用电量
  cities: [
    { adcode: 520500, name: '毕节',   short: '毕节',   value: 550.00,  caliber: 'full',
      src: '毕节市能源局（《能源新观察》2026-01）', note: '全口径' },
    { adcode: 522300, name: '黔西南', short: '黔西南', value: 540.33,  caliber: 'full',
      src: '黔西南州能源局 2026-01-26', note: '全口径，同比 +22.48%' },
    { adcode: 520200, name: '六盘水', short: '六盘水', value: 517.12,  caliber: 'full',
      src: '六盘水市能源局 2026-02-28', note: '全口径，同比 +2.33%' },
    { adcode: 520300, name: '遵义',   short: '遵义',   value: 321.50,  caliber: 'full',
      src: '遵义市能源局 / 贵州日报 2026-01-21', note: '全口径' },
    { adcode: 522700, name: '黔南',   short: '黔南',   value: 151.77,  caliber: 'stat',
      src: '黔南州2025年统计公报 表6', note: '规上工业口径，同比 +7.5%' },
    { adcode: 520600, name: '铜仁',   short: '铜仁',   value: 125.91,  caliber: 'stat',
      src: '铜仁市2025年统计公报', note: '规上工业口径' },
    { adcode: 522600, name: '黔东南', short: '黔东南', value: 116.01,  caliber: 'stat',
      src: '黔东南州统计局 2026-01-30', note: '规上工业口径，同比 +4.0%' },
    { adcode: 520400, name: '安顺',   short: '安顺',   value: null,    caliber: 'none',
      src: '2025 年发电量未单独发布', note: '1—7 月 106.48 亿（+50%），全年未发布' },
    { adcode: 520100, name: '贵阳',   short: '贵阳',   value: null,    caliber: 'none',
      src: '2025 年发电量未单独发布', note: '2021 年为 125.94 亿（最近可比官方值）' }
  ]
};