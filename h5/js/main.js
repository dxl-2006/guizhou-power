/* 《一度电的贵州行程》交互逻辑：懒加载图表 / 滚动计数 / 时期切换 / 进度导航 */
(function () {
  'use strict';
  var CYAN = '#29e6c8', YELLOW = '#ffb547', INK = '#eaf2ff', MUTED = '#9db1d0';
  var PALETTE = [CYAN, '#4aa8ff', YELLOW, '#ff7a8a', '#9d8cff', '#5fd0ff', '#7ee2a8', '#c9d6ea'];
  var charts = [];

  function baseOpt() {
    return {
      color: PALETTE,
      textStyle: { color: INK, fontFamily: 'Microsoft YaHei, PingFang SC, sans-serif' },
      tooltip: { backgroundColor: '#101a2e', borderColor: 'rgba(157,177,208,.3)', textStyle: { color: INK } },
      grid: { left: 12, right: 24, top: 30, bottom: 10, containLabel: true }
    };
  }
  function make(id, option) {
    var el = document.getElementById(id);
    if (!el) return null;
    var c = echarts.init(el, null, { renderer: 'canvas' });
    c.setOption(option);
    charts.push(c);
    return c;
  }
  function merge(a, b) { var r = baseOpt(); for (var k in b) r[k] = b[k]; return r; }

  /* ---------- 数字滚动 ---------- */
  function countUp(el) {
    var target = parseFloat(el.dataset.value), dec = parseInt(el.dataset.decimals || '0', 10);
    var dur = 1400, t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- 屏1 卡片 ---------- */
  function renderHero() {
    document.querySelectorAll('#s1 .count').forEach(countUp);
    var box = document.getElementById('heroCards');
    D.hero.subCards.forEach(function (c) {
      var div = document.createElement('div');
      div.className = 'mini';
      div.innerHTML = '<b>' + c.value.toFixed(c.decimals) + ' ' + c.suffix + '</b>' +
        '<span>' + c.label + '</span><i>' + c.note + '</i>';
      box.appendChild(div);
    });
  }

  /* ---------- 屏2 桑基 ---------- */
  var sankeyChart = null;
  function sankeyOption(key) {
    var d = D.sankey[key];
    return merge(null, {
      tooltip: { trigger: 'item', triggerOn: 'mousemove',
        formatter: function (p) {
          if (p.dataType === 'edge') return p.data.source + ' → ' + p.data.target + '<br/><b>' + p.data.value + ' 亿千瓦时</b>';
          return p.name;
        } },
      series: [{
        type: 'sankey', left: 20, right: 130, top: 16, bottom: 16,
        nodeWidth: 16, nodeGap: 12,
        emphasis: { focus: 'adjacency' },
        data: d.nodes.map(function (n) {
          var item = { name: n };
          if (n === '全社会用电') item.itemStyle = { color: YELLOW };
          else if (n.indexOf('互联网') >= 0 || n.indexOf('信息') >= 0 || n.indexOf('充换电') >= 0) item.itemStyle = { color: CYAN };
          return item;
        }),
        links: d.links.map(function (l) { return { source: l[0], target: l[1], value: l[2] }; }),
        label: { color: INK, fontSize: 12, formatter: '{b}' },
        lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.35 }
      }]
    });
  }
  function setSankey(key) {
    var d = D.sankey[key];
    document.getElementById('sankeyTitle').textContent = d.title;
    document.getElementById('sankeySrc').textContent =
      '来源：' + d.source + '。悬停查看各支路电量，节点可拖拽；“其他”项为官方分项差额。';
    if (!sankeyChart) sankeyChart = make('sankeyChart', sankeyOption(key));
    else sankeyChart.setOption(sankeyOption(key), true);
  }
  function initS2() {
    setSankey('y2021');
    document.querySelectorAll('#sankeySeg .seg-btn').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('#sankeySeg .seg-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        setSankey(b.dataset.k);
      };
    });
  }

  /* ---------- 屏3 加速度 + 分行业 ---------- */
  function initInternet() {
    var g = D.internetGrowth;
    make('internetChart', merge(null, {
      xAxis: { type: 'category', data: g.periods, axisLabel: { color: MUTED, interval: 0, fontSize: 12 }, axisLine: { lineStyle: { color: MUTED } } },
      yAxis: { type: 'value', name: '同比增速（%）', nameTextStyle: { color: MUTED },
        axisLabel: { color: MUTED }, splitLine: { lineStyle: { color: 'rgba(157,177,208,.12)' } } },
      tooltip: { trigger: 'axis',
        formatter: function (ps) {
          var i = ps[0].dataIndex;
          return g.periods[i] + '<br/>互联网数据服务用电增速：<b>' + g.values[i] + '%</b><br/>来源：' + g.sources[i];
        } },
      series: [{
        type: 'line', data: g.values, smooth: true, symbolSize: 10,
        lineStyle: { width: 4, color: CYAN }, itemStyle: { color: CYAN },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: 'rgba(41,230,200,.35)' }, { offset: 1, color: 'rgba(41,230,200,.02)' }] } },
        label: { show: true, color: INK, fontWeight: 700, formatter: '{c}%' },
        markPoint: { data: [{ type: 'max', name: '峰值' }], itemStyle: { color: YELLOW },
          label: { color: '#06251f', fontWeight: 700 } }
      }]
    }));
  }
  var industryChart = null;
  function industryOption(key) {
    var d = D.industryBars[key];
    var items = d.items.slice().sort(function (a, b) { return a[1] - b[1]; });
    return merge(null, {
      grid: { left: 12, right: 60, top: 16, bottom: 10, containLabel: true },
      xAxis: { type: 'value', axisLabel: { color: MUTED }, splitLine: { lineStyle: { color: 'rgba(157,177,208,.12)' } } },
      yAxis: { type: 'category', data: items.map(function (i) { return i[0]; }),
        axisLabel: { color: INK, fontSize: 12 }, axisLine: { lineStyle: { color: MUTED } } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}<br/>+{c}%' },
      series: [{
        type: 'bar', data: items.map(function (i) {
          return { value: i[1], itemStyle: { color: i[1] >= 40 ? CYAN : (i[1] >= 15 ? '#4aa8ff' : '#5f7ca8') } };
        }),
        barWidth: '62%',
        label: { show: true, position: 'right', color: INK, formatter: '{c}%' },
        markLine: {
          symbol: 'none', lineStyle: { color: YELLOW, type: 'dashed', width: 2 },
          label: { color: YELLOW, formatter: d.baseline.name, position: 'insideEndTop' },
          data: [{ xAxis: d.baseline.value }]
        }
      }]
    });
  }
  function setIndustry(key) {
    document.getElementById('industryTitle').textContent = D.industryBars[key].title;
    if (!industryChart) industryChart = make('industryChart', industryOption(key));
    else industryChart.setOption(industryOption(key), true);
  }
  function initS3() {
    initInternet();
    setIndustry('y2025');
    document.querySelectorAll('#industrySeg .seg-btn').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('#industrySeg .seg-btn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        setIndustry(b.dataset.k);
      };
    });
  }

  /* ---------- 屏4 瀑布 + 算力 + 事实卡 ---------- */
  function initS4() {
    var w = D.guian.waterfall;
    var base2 = +(w.base2024 + w.computeDelta).toFixed(2); // 48.33
    make('waterfallChart', merge(null, {
      xAxis: { type: 'category', data: ['2024年', '算力增量', '其他增量', '2025年'], axisLabel: { color: INK }, axisLine: { lineStyle: { color: MUTED } } },
      yAxis: { type: 'value', name: '亿千瓦时', nameTextStyle: { color: MUTED }, axisLabel: { color: MUTED },
        splitLine: { lineStyle: { color: 'rgba(157,177,208,.12)' } } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: function (ps) {
          var i = ps[ps.length - 1].dataIndex;
          var vals = [w.base2024, w.computeDelta, w.otherDelta, w.total2025];
          return ['2024年用电量', '东数西算算力增量', '其他行业增量', '2025年用电量'][i] +
            '<br/><b>' + vals[i] + ' 亿千瓦时</b>' +
            (i === 1 ? '<br/>占净增量的 71.5%（反推基数18.32）' : '');
        } },
      series: [
        { name: '辅助', type: 'bar', stack: 'w', itemStyle: { color: 'transparent' },
          data: [0, w.base2024, base2, 0], tooltip: { show: false } },
        { name: '电量', type: 'bar', stack: 'w', barWidth: '52%',
          data: [
            { value: w.base2024, itemStyle: { color: '#5f7ca8' } },
            { value: w.computeDelta, itemStyle: { color: CYAN } },
            { value: w.otherDelta, itemStyle: { color: '#4aa8ff' } },
            { value: w.total2025, itemStyle: { color: YELLOW } }
          ],
          label: { show: true, position: 'top', color: INK, fontWeight: 700, formatter: '{c}' } }
      ]
    }));

    var s = D.guian.computeScale;
    make('scaleChart', merge(null, {
      xAxis: { type: 'category', data: s.periods, axisLabel: { color: INK, interval: 0, lineHeight: 18 }, axisLine: { lineStyle: { color: MUTED } } },
      yAxis: { type: 'value', name: 'EFLOPS', nameTextStyle: { color: MUTED }, axisLabel: { color: MUTED },
        splitLine: { lineStyle: { color: 'rgba(157,177,208,.12)' } } },
      tooltip: { trigger: 'axis', formatter: function (ps) {
        var i = ps[0].dataIndex;
        return s.periods[i].replace('\n', ' ') + '<br/>算力规模：<b>' + s.display[i] + ' EFLOPS</b><br/>来源：' + s.sources[i];
      } },
      series: [{
        type: 'bar', barWidth: '46%',
        data: s.values.map(function (v, i) { return { value: v, itemStyle: { color: i === 3 ? YELLOW : CYAN } }; }),
        label: { show: true, position: 'top', color: INK, fontWeight: 700,
          formatter: function (p) { return s.display[p.dataIndex]; } }
      }]
    }));

    var box = document.getElementById('guianFacts');
    D.guian.facts.forEach(function (f) {
      var div = document.createElement('div');
      div.className = 'fact';
      var num = f.decimals ? f.value.toFixed(f.decimals) : f.value;
      div.innerHTML = '<b>' + (f.prefix || '') + num + (f.suffix || '') + '</b><span>' + f.label + '</span>';
      box.appendChild(div);
    });
  }

  /* ---------- 屏5 三种引擎 ---------- */
  function initS5() {
    var grid = document.getElementById('engineGrid');
    D.engines.forEach(function (e, idx) {
      var card = document.createElement('div');
      card.className = 'engine';
      card.innerHTML =
        '<span class="tag">引擎 ' + e.key + ' · ' + e.name + '</span><span class="place">' + e.place + '</span>' +
        '<div class="big">+' + e.headline + e.headlineSuffix + '</div>' +
        '<p class="cap">' + e.headlineLabel + '</p>' +
        '<div class="chart" id="engineChart' + idx + '"></div>' +
        '<p class="note">' + e.note + '</p>';
      grid.appendChild(card);
      var items = e.bars.slice().sort(function (a, b) { return a[1] - b[1]; });
      make('engineChart' + idx, merge(null, {
        grid: { left: 6, right: 46, top: 6, bottom: 4, containLabel: true },
        xAxis: { type: 'value', show: false },
        yAxis: { type: 'category', data: items.map(function (i) { return i[0]; }),
          axisLabel: { color: MUTED, fontSize: 11 }, axisLine: { show: false }, axisTick: { show: false } },
        tooltip: { formatter: '{b}<br/>+{c}%' },
        series: [{
          type: 'bar', barWidth: '58%',
          data: items.map(function (i) { return { value: i[1], itemStyle: { color: i[1] >= 40 ? CYAN : '#4aa8ff' } }; }),
          label: { show: true, position: 'right', color: INK, fontSize: 11, formatter: '{c}%' }
        }]
      }));
    });
  }

  /* ---------- 屏6 绿电 + 市场 + 建议 + 来源 ---------- */
  function barOption(periods, values, display, color) {
    return merge(null, {
      xAxis: { type: 'category', data: periods, axisLabel: { color: INK, interval: 0 }, axisLine: { lineStyle: { color: MUTED } } },
      yAxis: { type: 'value', axisLabel: { color: MUTED }, splitLine: { lineStyle: { color: 'rgba(157,177,208,.12)' } } },
      tooltip: { trigger: 'axis', formatter: function (ps) {
        var i = ps[0].dataIndex;
        return periods[i] + '<br/><b>' + (display ? display[i] : values[i]) + ' 亿千瓦时</b>';
      } },
      series: [{
        type: 'bar', barWidth: '46%',
        data: values.map(function (v) { return { value: v, itemStyle: { color: color } }; }),
        label: { show: true, position: 'top', color: INK, fontWeight: 700,
          formatter: function (p) { return display ? display[p.dataIndex] : p.value; } }
      }]
    });
  }
  function initS6() {
    make('greenChart', barOption(D.green.trade.periods, D.green.trade.values, D.green.trade.display, CYAN));
    make('marketChart', barOption(D.green.market.periods, D.green.market.values, null, '#4aa8ff'));

    var pl = document.getElementById('policyList');
    D.green.policies.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; pl.appendChild(li); });

    var sg = document.getElementById('suggGrid');
    D.green.suggestions.forEach(function (s) {
      var div = document.createElement('div');
      div.className = 'sugg';
      div.innerHTML = '<b>' + s.title + '</b><p>' + s.text + '</p>';
      sg.appendChild(div);
    });

    var sl = document.getElementById('srcList');
    D.sourceList.forEach(function (s) {
      var li = document.createElement('li');
      li.textContent = '[' + s[0] + '] ' + s[1];
      sl.appendChild(li);
    });
    document.getElementById('caveat').textContent = D.caveat;
  }

  /* ---------- 滚动：懒加载 + 进度 + 导航 ---------- */
  var inited = {};
  var initMap = { s1: renderHero, s2: initS2, s3: initS3, s4: initS4, s5: initS5, s6: initS6 };
  var scroller = document.getElementById('scroller');
  var dots = document.querySelectorAll('#dots a');

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var id = en.target.id;
      if (en.isIntersecting) {
        en.target.classList.add('inview');
        dots.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + id); });
        if (!inited[id] && initMap[id]) { inited[id] = true; initMap[id](); }
      }
    });
  }, { root: scroller, threshold: 0.35 });
  document.querySelectorAll('.panel').forEach(function (p) { io.observe(p); });

  scroller.addEventListener('scroll', function () {
    var h = scroller.scrollHeight - scroller.clientHeight;
    document.getElementById('progress').style.width = (h > 0 ? (scroller.scrollTop / h) * 100 : 0) + '%';
  });
  dots.forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var t = document.querySelector(a.getAttribute('href'));
      if (t) scroller.scrollTo({ top: t.offsetTop, behavior: 'smooth' });
    });
  });

  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { charts.forEach(function (c) { c.resize(); }); }, 150);
  });
})();
