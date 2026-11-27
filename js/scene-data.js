/* ============================================================
 * 《一度电的贵州行程》3D 电力沙盘 · 数据层（逐年版）
 * 逐年官方数据：全社会用电量 2021-2025 + 2026上半年；发电装机 2021-2025
 * 分产业结构：仅 2021（S18）与 2026上半年（S16）有官方绝对值，
 *   中间年份按两锚点线性插值，界面明确标注“结构为插值”。
 * ============================================================ */
window.SCENE_DATA = {

  years: ['2021', '2022', '2023', '2024', '2025', '2026H1'],

  /* 逐年帧：装机为官方年末值；total 为官方全社会用电量 */
  frames: [
    {
      key: '2021', label: '2021 全年', period: '2021年1—12月', total: 1742.75,
      totalNote: '同比 +9.9%',
      capacity: { thermal: 3572.49, hydro: 2283.33, wind: 591.96, solar: 1137.00, total: 7573.28,
        windApprox: true, note: '风电 2021 年公报未单列，取 2022 年末值；四类之和与总装机差额来自该近似及生物质等电源' },
      loadOfficial: true,
      load: [
        { key: 'primary', name: '第一产业', value: 17.34, share: 0.995, color: 0x7ee2a8, note: '同比 +36.0%' },
        { key: 'secondary', name: '第二产业', value: 1060.77, share: 60.87, color: 0x9d8cff, note: '工业 1029.74 + 建筑业及其他 31.03；工业同比 +3.3%' },
        { key: 'tertiary', name: '第三产业', value: 296.72, share: 17.03, color: 0x4aa8ff, note: '信息传输软件业 27.95 / 批零 50.19 / 交运 44.15' },
        { key: 'resident', name: '城乡居民', value: 367.92, share: 21.11, color: 0xc9d6ea, note: '同比 +1.4%' }
      ],
      source: 'S18 贵州省能源局；S5 2021年公报'
    },
    {
      key: '2022', label: '2022 全年', period: '2022年1—12月', total: 1743.96,
      totalNote: '同比 +0.1%',
      capacity: { thermal: 3792.72, hydro: 2282.32, wind: 591.96, solar: 1420.27, total: 8087.27,
        note: '四类之和与总装机差额来自生物质等未单列电源' },
      loadOfficial: false,
      source: 'S19 贵州省能源局；S4 2022年公报'
    },
    {
      key: '2023', label: '2023 全年', period: '2023年1—12月', total: 1781.90,
      totalNote: '推算值（由2024年值与+6.73%反推）',
      capacity: { thermal: 3820.17, hydro: 2286.90, wind: 616.27, solar: 1645.97, total: 8564.31,
        storage: 195, note: '另含并网储能 195 万千瓦' },
      loadOfficial: false,
      source: 'S22 新华网（2024年值反推）；S3 2023年公报'
    },
    {
      key: '2024', label: '2024 全年', period: '2024年1—12月', total: 1901.85,
      totalNote: '同比 +6.73%',
      capacity: { thermal: 4000.29, hydro: 2298.45, wind: 747.57, solar: 1985.61, total: 9242.42,
        note: '新能源装机突破 2800 万千瓦、占比首破 30%' },
      loadOfficial: false,
      extra: [
        ['工业用电量', '1064.68 亿千瓦时（+5.89%）'],
        ['第三产业用电量', '370.15 亿千瓦时（+9.45%）'],
        ['互联网数据服务增速', '+32.58%'],
        ['绿电结算电量', '33.64 亿千瓦时（+326%）']
      ],
      source: 'S22 新华网；S2 2024年公报'
    },
    {
      key: '2025', label: '2025 全年', period: '2025年1—12月', total: 2048.71,
      totalNote: '同比 +7.72%，首破 2000 亿',
      capacity: { thermal: 4136.24, hydro: 2298.02, wind: 955.45, solar: 2871.92, total: 10506.12,
        note: '全省电源装机 1.05 亿千瓦（较2020年+39.2%）' },
      loadOfficial: false,
      extra: [
        ['工业用电量', '约 1147 亿千瓦时（占全社会 56%）'],
        ['互联网数据服务增速', '+95.01%'],
        ['贵安新区用电', '52.6 亿千瓦时（+39.89%）'],
        ['绿电交易电量', '95 亿千瓦时（+2.82倍）']
      ],
      source: 'S7 人民网/省电力行业协会；S1 2025年公报'
    },
    {
      key: '2026H1', label: '2026 上半年', period: '2026年1—6月', total: 1047.8,
      totalNote: '同比 +4.33%（半年口径）',
      capacity: { thermal: 4136.24, hydro: 2298.02, wind: 955.45, solar: 2871.92, total: 10506.12,
        note: '装机同上：2026 上半年无年度装机发布，沿用 2025 年末值' },
      loadOfficial: true,
      load: [
        { key: 'primary', name: '第一产业', value: 11.75, share: 1.121, color: 0x7ee2a8, note: '同比 +5.87%' },
        { key: 'secondary', name: '第二产业', value: 594.88, share: 56.775, color: 0x9d8cff, note: '含工业与建筑业；工业同比 +6.67%' },
        { key: 'tertiary', name: '第三产业', value: 200.29, share: 19.115, color: 0x4aa8ff, note: '互联网数据服务 16.09（+97.85%）、充换电 15.91（+49.07%）' },
        { key: 'resident', name: '城乡居民', value: 240.88, share: 22.989, color: 0xc9d6ea, note: '同比 +2.1%' }
      ],
      source: 'S16 贵州省能源局；S1 2025年公报（装机）'
    }
  ],

  /* 两锚点分产业结构（用于中间年份插值） */
  anchors: {
    A: { index: 0, shares: [0.995, 60.87, 17.03, 21.11] },
    B: { index: 5, shares: [1.121, 56.775, 19.115, 22.989] }
  },

  sources: [
    { key: 'thermal', name: '火电', color: 0xff7a8a },
    { key: 'hydro', name: '水电', color: 0x4aa8ff },
    { key: 'wind', name: '风电', color: 0x7ee2a8 },
    { key: 'solar', name: '光伏', color: 0xffb547 }
  ],

  guian: {
    name: '贵安新区', totalUse: 52.6, growth: 39.89,
    dcUse: 29.02, dcGrowth: 58.42, dcShareOfTertiary: 84.34,
    centers: 26, eflops: 175.75, servers: 200, pue: '<1.2',
    source: 'S25 贵阳日报 / S23 人民网贵州频道 / S32 香港商报'
  },

  exportInfo: { value2021: 664.37, decade: 3300 },

  /* ---------- 二维统计图数据（逐年） ---------- */
  charts: {
    total: {
      labels: ['2021', '2022', '2023', '2024', '2025'],
      values: [1742.75, 1743.96, 1781.90, 1901.85, 2048.71],
      approx: [false, false, true, false, false],
      half: { label: '2026\n上半年', value: 1047.8, note: '半年口径，不与全年比较' },
      source: 'S18/S19/S22/S7；2023为推算值'
    },
    capacity: {
      labels: ['2021', '2022', '2023', '2024', '2025'],
      series: [
        { name: '火电', color: '#ff7a8a', values: [3572.49, 3792.72, 3820.17, 4000.29, 4136.24] },
        { name: '水电', color: '#4aa8ff', values: [2283.33, 2282.32, 2286.90, 2298.45, 2298.02] },
        { name: '风电', color: '#7ee2a8', values: [591.96, 591.96, 616.27, 747.57, 955.45] },
        { name: '光伏', color: '#ffb547', values: [1137.00, 1420.27, 1645.97, 1985.61, 2871.92] }
      ],
      source: 'S1–S5 历年统计公报；2021风电取2022值'
    },
    growth: {
      labels: ['2021', '2022', '2023', '2024', '2025'],
      values: [9.9, 0.1, 2.2, 6.73, 7.72],
      approx: [false, false, true, false, false],
      half: { label: '2026\n上半年', value: 4.33, note: '半年口径' },
      source: 'S18/S19/S22/S7；2023为推算值'
    }
  },

  caveat: '口径：分产业结构仅 2021 与 2026 上半年有官方逐年绝对值，中间年份体块为两锚点线性插值（数据卡标注）；装机与全社会用电量为逐年官方值；外送为 2021 年值及十四五累计；贵安为 2025 全年数据。用电量≠发电量，贵州为电力净输出省。'
};
