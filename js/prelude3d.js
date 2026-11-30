/* 序幕 3D：2025 贵州发电 → 汇向省中心 → 进入沙盘
   —— 一条时间轴，所有元素按 t 声明式计算，方便拖动/截图/重播 */
(function () {
  'use strict';

  var D = window.PRELUDE_DATA, GEO = window.GEO_GUIZHOU, THREE = window.THREE;
  var errEl = document.getElementById('err');
  function fail(msg) {
    if (errEl) { errEl.style.display = 'flex'; errEl.textContent = '运行失败：' + msg; }
  }
  if (!THREE || !GEO || !D) { fail('依赖未加载（three / geo / data）'); return; }

  /* ---------------- 基础工具 ---------------- */
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var easeOut = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };

  // 收束管：沿曲线半径从 r0 缩到 r1，末端收成一个点
  function taperedTube(curve, r0, r1, tubularSeg, radialSeg) {
    var frames = curve.computeFrenetFrames(tubularSeg, false);
    var pos = [], nor = [], idx = [];
    for (var i = 0; i <= tubularSeg; i++) {
      var t = i / tubularSeg;
      var p = curve.getPoint(t);
      var N = frames.normals[i], B = frames.binormals[i];
      var r = lerp(r0, r1, Math.pow(t, 2.1));
      for (var j = 0; j <= radialSeg; j++) {
        var v = j / radialSeg * Math.PI * 2;
        var sin = Math.sin(v), cos = -Math.cos(v);
        var nx = cos * N.x + sin * B.x;
        var ny = cos * N.y + sin * B.y;
        var nz = cos * N.z + sin * B.z;
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        pos.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
        nor.push(nx, ny, nz);
      }
    }
    for (var s = 1; s <= tubularSeg; s++) {
      for (var j2 = 0; j2 < radialSeg; j2++) {
        var a = (radialSeg + 1) * (s - 1) + j2;
        var b = (radialSeg + 1) * s + j2;
        var c = (radialSeg + 1) * s + j2 + 1;
        var d = (radialSeg + 1) * (s - 1) + j2 + 1;
        idx.push(a, b, d, b, c, d);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  /* ---------------- 经纬度 → 场景坐标 ---------------- */
  var CLON = 106.70, CLAT = 26.75, K = 6.6;
  var LATK = K * Math.cos(CLAT * Math.PI / 180);
  function X(lon) { return (lon - CLON) * K; }
  function Z(lat) { return (CLAT - lat) * LATK; }
  function SY(lat) { return (lat - CLAT) * LATK; } // 挤出形状用的 Y（旋转后 ↔ 世界 z）

  var HUB = { lon: 106.63, lat: 26.65 };            // 汇聚点：贵阳
  var hubPos = { x: X(HUB.lon), z: Z(HUB.lat) };

  /* ---------------- 渲染器 ---------------- */
  var app = document.getElementById('app');
  var W = window.innerWidth, H = window.innerHeight;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { fail('WebGL 不可用：' + e.message); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.setClearColor(0x050a14, 1);
  app.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var world = new THREE.Group();        // 整张地图（地块/电厂/能量流/光柱）挂在这里，便于整体抬升
  scene.add(world);
  scene.fog = new THREE.FogExp2(0x050a14, 0.0062);

  var camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 3000);
  var lookAt = new THREE.Vector3(0, 1.5, 0);

  /* ---------------- 灯光 ---------------- */
  scene.add(new THREE.HemisphereLight(0x9ec4f0, 0x060c16, 0.50));
  scene.add(new THREE.AmbientLight(0x1a3050, 0.26));
  var key = new THREE.DirectionalLight(0xffffff, 1.00);
  key.position.set(-26, 34, 22);
  scene.add(key);
  var rim = new THREE.DirectionalLight(0x29e6c8, 0.55);
  rim.position.set(24, 14, -26);
  scene.add(rim);

  /* ---------------- 背景：星点 + 地光 ---------------- */
  (function stars() {
    var n = 520, pos = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var r = 120 + Math.random() * 180;
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(clamp(Math.random() * 1.6 - 0.55, -1, 1));
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.55 + 8;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({
      color: 0x8fb2d8, size: 1.1, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false
    })));
  })();

  function radialTexture(inner, outer) {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, inner); g.addColorStop(0.45, inner.replace(/[\d.]+\)$/, '0.35)'));
    g.addColorStop(1, outer);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }

  var glowTex = radialTexture('rgba(41,230,200,0.95)', 'rgba(41,230,200,0)');

  var ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600),
    new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(41,230,200,0.50)', 'rgba(41,230,200,0)'),
      transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.06;
  scene.add(ground);

  /* ---------------- 省界地块（挤出） ---------------- */
  var PLATE_H = 0.55;
  var LIFT = 0.50;          // 单个市州被点亮时，脚下地块抬升的高度
  var LIFT_MAX = 3.0;       // 结尾整张地图整体抬升的高度
  var capMat = new THREE.MeshStandardMaterial({ color: 0x152c45, roughness: 0.94, metalness: 0.02, emissive: 0x0d4a50, emissiveIntensity: 0 });
  var sideMat = new THREE.MeshStandardMaterial({ color: 0x081222, roughness: 0.95, metalness: 0.02, emissive: 0x083034, emissiveIntensity: 0 });
  var lineMat = new THREE.LineBasicMaterial({ color: 0x4fa3d4, transparent: true, opacity: 0.8 });

  function polyToShape(poly) {
    var sh = new THREE.Shape();
    for (var h = 0; h < poly.length; h++) {
      var ring = poly[h], path = h === 0 ? sh : new THREE.Path();
      for (var i = 0; i < ring.length; i++) {
        var x = X(ring[i][0]), y = SY(ring[i][1]);
        if (i === 0) path.moveTo(x, y); else path.lineTo(x, y);
      }
      if (h > 0) sh.holes.push(path);
    }
    return sh;
  }

  var cityByAd = {};
  D.cities.forEach(function (c, i) { c.idx = i; cityByAd[c.adcode] = c; });
  /* 出场顺序：按发电量从高到低（未发布的排最后），与数组书写顺序解耦 */
  D.cities.slice()
    .sort(function (a, b) {
      var va = (a.value == null) ? -1 : a.value;
      var vb = (b.value == null) ? -1 : b.value;
      return vb - va;
    })
    .forEach(function (c, k) { c.revealIdx = k; });

  var plates = {};
  GEO.features.forEach(function (f, fi) {
    var ad = f.properties.adcode;
    var group = new THREE.Group();
    var polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
    var seed = (ad % 97) / 97;
    var h = PLATE_H + 0.10 * Math.sin(seed * 9.1);
    var edgeMat = lineMat.clone();

    polys.forEach(function (poly) {
      var sh = polyToShape(poly);
      var geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
      geo.rotateX(-Math.PI / 2);
      var mesh = new THREE.Mesh(geo, [capMat, sideMat]);
      group.add(mesh);

      // 顶面描边
      var pts = poly[0].map(function (p) { return new THREE.Vector3(X(p[0]), h + 0.006, Z(p[1])); });
      pts.push(pts[0].clone());
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), edgeMat));
      // 底面描边（暗）
      var bp = poly[0].map(function (p) { return new THREE.Vector3(X(p[0]), 0.004, Z(p[1])); });
      bp.push(bp[0].clone());
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(bp),
        new THREE.LineBasicMaterial({ color: 0x1d4a6b, transparent: true, opacity: 0.45 })));
    });

    group.userData.h = h;
    group.userData.edgeMat = edgeMat;
    world.add(group);
    plates[ad] = group;
  });

  /* ---------------- 全国底图（序幕：从全国推进贵州） ---------------- */
  var cnMat = new THREE.MeshStandardMaterial({
    color: 0x1b3550, roughness: 0.95, metalness: 0.02,
    emissive: 0x0a2a3a, emissiveIntensity: 0.45
  });
  var cnSide = new THREE.MeshStandardMaterial({
    color: 0x0b1826, roughness: 0.96, metalness: 0.02
  });
  var cnLine = new THREE.LineBasicMaterial({ color: 0x4f95c4, transparent: true, opacity: 0.42 });
  var CN_BG = new THREE.Color(0x050a14);
  var CN_CAP = new THREE.Color(0x1b3550);
  var CN_SIDE = new THREE.Color(0x0b1826);
  var CN_EDGE = new THREE.Color(0x4f95c4);

  var chinaGroup = new THREE.Group();
  (function buildChina() {
    var G = window.GEO_CHINA;
    if (!G) return;
    G.features.forEach(function (f) {
      if (String(f.properties.adcode) === '520000') return;   // 贵州用精细版地块，留空
      var gt = f.geometry.type;

      // 九段线等线要素：只画线，不挤压
      if (gt === 'LineString' || gt === 'MultiLineString') {
        var lines = gt === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates];
        lines.forEach(function (ln) {
          var pts = ln.map(function (p) { return new THREE.Vector3(X(p[0]), 0.45, Z(p[1])); });
          chinaGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: 0x3f7fa8, transparent: true, opacity: 0.28 })));
        });
        return;
      }

      var polys = gt === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
      polys.forEach(function (poly) {
        var sh = polyToShape(poly);
        var geo = new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: false, curveSegments: 1 });
        geo.rotateX(-Math.PI / 2);
        chinaGroup.add(new THREE.Mesh(geo, [cnMat, cnSide]));

        var pts = poly[0].map(function (p) { return new THREE.Vector3(X(p[0]), 0.43, Z(p[1])); });
        pts.push(pts[0].clone());
        chinaGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cnLine));
      });
    });
  })();
  scene.add(chinaGroup);
  var cnCenter = { x: X(104), z: Z(34.2) };

  // 全国视角时贵州的柔光标记
  var gzHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x29e6c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    depthWrite: false, depthTest: false
  }));
  gzHalo.position.set(0, 1.2, 0);
  gzHalo.scale.setScalar(52);
  gzHalo.renderOrder = 8;
  scene.add(gzHalo);

  /* ---------------- 电厂模型 ---------------- */
  var metal = new THREE.MeshStandardMaterial({ color: 0x4a7d9e, roughness: 0.55, metalness: 0.55, emissive: 0x0e5560, emissiveIntensity: 0.45 });
  var metalDark = new THREE.MeshStandardMaterial({ color: 0x2c5473, roughness: 0.62, metalness: 0.45, emissive: 0x0b3d47, emissiveIntensity: 0.4 });
  var accent = new THREE.MeshStandardMaterial({ color: 0x2fb8a6, roughness: 0.4, metalness: 0.3, emissive: 0x29e6c8, emissiveIntensity: 0.75 });
  var spinners = [];

  function makePlant(color) {
    var g = new THREE.Group();
    var m = color || metal;

    var pad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.92), metalDark);
    pad.position.y = 0.025; g.add(pad);

    // 冷却塔（上窄下宽的薄壳）
    var tower = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.145, 0.58, 18, 1, true), m);
    tower.position.set(-0.20, 0.34, 0.04); g.add(tower);
    var towerRim = new THREE.Mesh(new THREE.TorusGeometry(0.090, 0.008, 6, 18), accent);
    towerRim.rotation.x = Math.PI / 2;
    towerRim.position.set(-0.20, 0.63, 0.04); g.add(towerRim);

    // 烟囱
    var chim = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.034, 0.84, 10), m);
    chim.position.set(0.24, 0.47, 0.08); g.add(chim);
    var chimTip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.035, 10), accent);
    chimTip.position.set(0.24, 0.9, 0.08); g.add(chimTip);

    // 风机
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.62, 6), m);
    mast.position.set(0.10, 0.31, -0.30); g.add(mast);
    var blades = new THREE.Group();
    blades.position.set(0.10, 0.62, -0.30);
    for (var b = 0; b < 3; b++) {
      var bl = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.26, 0.028), metalDark);
      bl.position.y = 0.13;
      var holder = new THREE.Group();
      holder.rotation.z = b * Math.PI * 2 / 3;
      holder.add(bl); blades.add(holder);
    }
    g.add(blades); spinners.push(blades);

    // 光伏阵列
    for (var s = 0; s < 3; s++) {
      var pv = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.006, 0.12), new THREE.MeshStandardMaterial({
        color: 0x24506f, roughness: 0.3, metalness: 0.8, emissive: 0x1b4f7a, emissiveIntensity: 0.32
      }));
      pv.position.set(-0.24 + s * 0.20, 0.14, -0.34);
      pv.rotation.x = -0.5;
      g.add(pv);
    }

    // 底座光环
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.010, 6, 40),
      new THREE.MeshBasicMaterial({ color: 0x29e6c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
    g.userData.ring = ring;

    // 竖向光柱
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.070, 1.05, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x29e6c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 0.95; g.add(beam);
    g.userData.beam = beam;

    return g;
  }

  /* ---------------- 市州：电厂 + 标签 ---------------- */
  var labelLayer = document.getElementById('labels');
  var maxV = 0;
  D.cities.forEach(function (c) { if (c.value) maxV = Math.max(maxV, c.value); });

  D.cities.forEach(function (c) {
    var feat = GEO.features.filter(function (f) { return f.properties.adcode === c.adcode; })[0];
    var p = feat ? (feat.properties.centroid || feat.properties.center) : [HUB.lon, HUB.lat];
    c.x = X(p[0]); c.z = Z(p[1]);
    c.h = (plates[c.adcode] && plates[c.adcode].userData.h) || PLATE_H;

    var isHubCity = c.adcode === 520100;
    var plant = makePlant();
    var has = !!c.value;
    var s = has ? (1.30 + 1.15 * Math.sqrt(c.value / maxV)) : 0.85;
    c.plantScale = s;
    plant.position.set(c.x, c.h, c.z);
    plant.scale.setScalar(0.001);
    if (isHubCity) plant.visible = false;
    world.add(plant);
    c.plant = plant;

    // 标签
    var el = document.createElement('div');
    el.className = 'cl' + (c.caliber === 'stat' ? ' stat' : '') + (has ? '' : ' none');
    el.innerHTML = '<span class="n">' + c.short + '</span>' +
      (has ? '<span class="v">' + c.value.toFixed(c.value % 1 ? 1 : 0) + '</span><span class="u">亿千瓦时</span>'
           : '<span class="v">未单列</span>');
    labelLayer.appendChild(el);
    c.labelEl = el;

    // 标签锚点：从中心向外偏一点，避免堆在贵阳
    var dx = c.x - hubPos.x, dz = c.z - hubPos.z;
    var len = Math.sqrt(dx * dx + dz * dz) || 1;
    c.anchor = new THREE.Vector3(
      c.x + (dx / len) * (isHubCity ? 0 : 1.15),
      c.h + 0.95 * s + 0.30,
      c.z + (dz / len) * (isHubCity ? 0 : 1.15)
    );
    if (isHubCity) c.anchor.set(c.x - 3.8, c.h + 1.05, c.z + 3.2);
    c.anchorBaseY = c.anchor.y;      // 抬升时按帧叠加
  });

  /* ---------------- 能量流 ---------------- */
  var flows = [];
  var fvLayer = labelLayer;

  D.cities.forEach(function (c) {
    if (c.adcode === 520100) return;                 // 贵阳是汇聚点本身
    var has = !!c.value;
    var hubY = (plates[520100] ? plates[520100].userData.h : PLATE_H) + LIFT + 0.55;
    var start = new THREE.Vector3(c.x, c.h + LIFT + 0.85 * c.plantScale, c.z);
    var end = new THREE.Vector3(hubPos.x, hubY, hubPos.z);   // 所有流收束到同一点
    var mid = start.clone().add(end).multiplyScalar(0.5);
    var dist = start.distanceTo(end);
    mid.y += 2.2 + dist * 0.16;
    var curve = new THREE.QuadraticBezierCurve3(start, mid, end);

    var obj = { city: c, curve: curve, has: has };

    if (has) {
      var isStat = (c.caliber === 'stat');          // 规上工业口径 → 琥珀色
      var col = isStat ? 0xffb547 : 0x29e6c8;
      var r = 0.050 + 0.125 * Math.sqrt(c.value / maxV);
      var geo = taperedTube(curve, r, r * 0.16, 72, 7);
      var mat = new THREE.MeshBasicMaterial({
        color: col, transparent: true, opacity: 0.42,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      var tube = new THREE.Mesh(geo, mat);
      geo.setDrawRange(0, 0);
      world.add(tube);
      obj.tube = tube; obj.mat = mat; obj.totalIdx = geo.index.count;

      // 流动光点
      obj.dots = [];
      for (var k = 0; k < 3; k++) {
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: isStat ? 0xffe0a8 : 0xa8fff0, transparent: true, opacity: 0.9,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        sp.scale.setScalar(0.55); sp.visible = false;
        world.add(sp);
        obj.dots.push(sp);
      }

      // 骑在流上的数字
      var fv = document.createElement('div');
      fv.className = 'fv' + (isStat ? ' stat' : '');
      fv.innerHTML = c.value.toFixed(c.value % 1 ? 1 : 0) + '<i>亿千瓦时</i>';
      fvLayer.appendChild(fv);
      obj.fv = fv;
    } else {
      var pts = curve.getPoints(64);
      var lg = new THREE.BufferGeometry().setFromPoints(pts);
      var lm = new THREE.LineDashedMaterial({ color: 0x67809e, dashSize: 0.22, gapSize: 0.16, transparent: true, opacity: 0.55 });
      var ln = new THREE.Line(lg, lm);
      ln.computeLineDistances();
      world.add(ln);
      obj.line = ln; obj.lineMat = lm;
    }

    flows.push(obj);
  });

  /* ---------------- 中心汇总 ---------------- */
  var hubGroup = new THREE.Group();
  var hubH = (plates[520100] ? plates[520100].userData.h : PLATE_H);
  hubGroup.position.set(hubPos.x, hubH + LIFT, hubPos.z);
  world.add(hubGroup);

  var pillarGeo = new THREE.CylinderGeometry(0.72, 0.22, 1, 28, 1, true);
  pillarGeo.translate(0, 0.5, 0);
  var pillarMat = new THREE.MeshBasicMaterial({
    color: 0x29e6c8, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  var pillar = new THREE.Mesh(pillarGeo, pillarMat);
  hubGroup.add(pillar);

  var coreGeo = new THREE.CylinderGeometry(0.062, 0.062, 1, 12, 1, true);
  coreGeo.translate(0, 0.5, 0);
  var core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({
    color: 0xcafcff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  hubGroup.add(core);

  var hubRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.02, 6, 64),
    new THREE.MeshBasicMaterial({ color: 0x29e6c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  hubRing.rotation.x = -Math.PI / 2; hubRing.position.y = 0.05;
  hubGroup.add(hubRing);

  var hubTop = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 6, 56),
    new THREE.MeshBasicMaterial({ color: 0xb9fff4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  hubTop.rotation.x = -Math.PI / 2;
  hubGroup.add(hubTop);

  var hubGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x9ffff0, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  hubGroup.add(hubGlow);

  var hubBase = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x5ff0dc, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  hubBase.position.set(0, 0.5, 0);
  hubBase.scale.setScalar(4.5);
  hubGroup.add(hubBase);

  var totalEl = document.getElementById('total');
  var cnMarkEl = document.getElementById('cnmark');
  var totalNumEl = document.getElementById('totalNum');
  var totalSubEl = document.getElementById('totalSub');
  var captionEl = document.getElementById('caption');

  /* ---------------- 相机 ---------------- */
  var cam = { theta: 0.20, phi: 0.95, r: 54, ty: 1.6 };
  var user = { theta: 0, phi: 0, zoom: 1 };
  var drag = null;

  function updateCamera(t) {
    // 第一段：全国 → 贵州（对数插值，视觉上是匀速推近）
    var e = easeInOut(clamp((t - T.flyStart) / T.flyDur, 0, 1));
    var rBase = Math.exp(lerp(Math.log(520), Math.log(44), e));
    var phiBase = lerp(0.12, 1.03, e);
    var tx = lerp(cnCenter.x, 0, e);
    var tz = lerp(cnCenter.z, 0, e);
    var ty = lerp(0.2, 1.6, e);

    // 第二段：俯冲进光柱
    var dive = smooth((t - T.dive) / 1.45);
    var r = lerp(rBase, 6.2, dive) * user.zoom;
    var phi = lerp(phiBase, 1.18, dive) + user.phi;
    var theta = 0.20 + 0.04 * Math.sin(t * 0.22) + user.theta + introSway;

    ty = lerp(ty, 4.2, dive) + globalLift(t) * 0.55;
    var sp = Math.sin(phi), cp = Math.cos(phi);
    camera.position.set(tx + Math.sin(theta) * sp * r, cp * r + 1.0, tz + Math.cos(theta) * sp * r);
    lookAt.set(lerp(tx, hubPos.x * 0.35, dive), ty, lerp(tz, hubPos.z * 0.35, dive));
    camera.lookAt(lookAt);

    // 雾：全国要看得清，贵州要层次
    scene.fog.density = lerp(0.00075, 0.0062, e);
  }

  /* ---------------- 时间轴 ---------------- */
  var T = {
    flyStart: 0.70, flyDur: 4.60,
    cityStart: 5.70, cityGap: 0.90, flowDelay: 0.30, flowDur: 1.35,
    hub: 12.40, total: 13.50, totalDur: 1.45,
    caption: 15.10, lift: 15.35, liftDur: 1.50,
    dive: 16.90, flash: 18.10, end: 18.45, len: 18.9
  };

  var qs = {};
  location.search.replace(/[?&]([^=&]+)=([^&]*)/g, function (_, k, v) { qs[k] = decodeURIComponent(v); });
  var FORCE_T = qs.t !== undefined ? parseFloat(qs.t) : null;

  /* 封面：点击后才开始 */
  var coverEl = document.getElementById('cover');
  var started = FORCE_T !== null && !qs.cover;
  var coverTime = 0, introSway = 0;
  if (started) {
    if (coverEl) coverEl.style.display = 'none';
    document.body.classList.remove('locked');
  }
  function enterScene() {
    if (started) return;
    started = true; cur = 0; paused = false;
    document.body.classList.remove('locked');
    if (coverEl) {
      coverEl.classList.add('hide');
      setTimeout(function () { coverEl.style.display = 'none'; }, 900);
    }
    bgmStart();
  }
  if (coverEl) coverEl.addEventListener('click', enterScene);
  window.addEventListener('keydown', function (e) {
    if (!started && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); enterScene(); }
  });

  /* ---------------- 背景音乐（只在序幕地图段播放，结尾缓慢淡出） ---------------- */
  var bgm = document.getElementById('bgm');
  var musicBtn = document.getElementById('music');
  var toastEl = document.getElementById('toast');
  var BGM_VOL = 0.55;        // 目标音量
  var BGM_OFFSET = 0;        // 从第几秒开始放（想跳到副歌可改，如 62）
  var BGM_FADE_IN = 1.8;     // 淡入秒数
  var BGM_FADE_OUT = 4.2;    // 淡出秒数（在 T.end 之前这段时间里渐弱到 0）
  var bgmMuted = false;      // 用户手动静音
  var toastTimer = null;

  function toast(msg, ms) {
    if (!toastEl) return;
    toastEl.innerHTML = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 5000);
  }

  function syncMusicBtn() {
    if (!musicBtn) return;
    var playing = bgm && !bgm.paused && !bgmMuted;
    musicBtn.textContent = playing ? '音乐 开' : '音乐 关';
    musicBtn.classList.toggle('on', !!playing);
  }

  // 音频自身报错时直接提示（最常见是浏览器不支持 ogg 编码）
  if (bgm) {
    bgm.addEventListener('error', function () {
      var code = bgm.error ? bgm.error.code : '?';
      var src = bgm.currentSrc || bgm.src || '(空)';
      toast('背景音乐无法播放（错误码 ' + code + '）<br>' + src
        + (code === 4 ? '<br>文件可能不存在，或当前浏览器不支持该格式' : ''), 12000);
      syncMusicBtn();
    });
  }

  function bgmStart() {
    if (!bgm) return;
    if (bgmMuted) return;
    try {
      bgm.currentTime = BGM_OFFSET;
      bgm.volume = 0;
      var pr = bgm.play();
      if (pr && pr.then) {
        pr.then(function () { syncMusicBtn(); }).catch(function (err) {
          toast('浏览器拦下了自动播放：点右上角「音乐」按钮开始播放');
          syncMusicBtn();
        });
      }
    } catch (e) {
      toast('音乐播放失败：' + e.message);
    }
  }
  function bgmStop() {
    if (!bgm) return;
    try { bgm.pause(); } catch (e) {}
  }
  // 快速淡出（提前进沙盘时用），时间到后停住
  function bgmQuickFade(sec) {
    if (!bgm || bgm.paused) return;
    var v0 = bgm.volume, t0 = performance.now(), dur = sec * 1000;
    (function step() {
      var k = (performance.now() - t0) / dur;
      if (k >= 1) { bgmStop(); return; }
      try { bgm.volume = v0 * (1 - k); } catch (e) {}
      requestAnimationFrame(step);
    })();
  }
  // 音量随时间轴：淡入 → 保持 → 结尾缓慢淡出
  function bgmVolumeAt(t) {
    if (!started || stopped) return 0;
    var fi = smooth(t / BGM_FADE_IN);
    var fo = 1 - smooth((t - (T.end - BGM_FADE_OUT)) / BGM_FADE_OUT);
    return BGM_VOL * Math.max(0, Math.min(fi, fo));
  }
  function bgmSync(t) {
    if (!bgm || !bgm.src) return;
    if (bgmMuted) return;
    var v = bgmVolumeAt(t);
    // 即使被浏览器暂停也要把音量摆好，避免“恢复了但没声”
    try { bgm.volume = v; } catch (e) {}
    if (!bgm.paused && v <= 0.001 && t > T.end - 0.4) bgmStop();   // 淡化到底后停住
  }

  if (qs.noglow) ground.visible = false;
  if (qs.nohalo) gzHalo.visible = false;
  if (qs.nochina) chinaGroup.visible = false;

  var barEl = document.querySelector('#bar i');
  var legendEl = document.getElementById('legend');
  var veil = document.getElementById('veil');
  var flashEl = document.getElementById('flash');
  var endEl = document.getElementById('end');

  function cityT(c) { return T.cityStart + (c.revealIdx || 0) * T.cityGap; }
  // 单个市州抬升（随该市州点亮而升起，之后保持）
  function cityLift(c, t) { return LIFT * smooth((t - cityT(c)) / 0.85); }
  // 结尾整张地图整体抬升
  function globalLift(t) { return LIFT_MAX * smooth((t - T.lift) / T.liftDur); }

  function render(t) {
    world.position.y = globalLift(t);

    // 相机
    updateCamera(t);

    // 电厂
    D.cities.forEach(function (c) {
      var p = smooth((t - cityT(c)) / 0.75);
      var lift = cityLift(c, t);
      if (plates[c.adcode]) plates[c.adcode].position.y = lift;   // 该市州地块抬起
      c.plant.position.y = c.h + lift;                            // 电厂跟着地块走
      if (c.anchor) c.anchor.y = (c.anchorBaseY || c.h) + lift;    // 标签跟着走
      var s = c.plantScale * (0.001 + easeOut(p) * 0.999);
      c.plant.scale.setScalar(s);
      c.plant.visible = p > 0.001;
      c.plant.userData.ring.material.opacity = p * 0.85;
      c.plant.userData.ring.scale.setScalar(1 + 0.06 * Math.sin(t * 3 + c.idx));
      var beamOn = c.value ? 1 : 0.35;
      c.plant.userData.beam.material.opacity = p * 0.20 * beamOn * (0.75 + 0.25 * Math.sin(t * 2.2 + c.idx));
      c.labelEl.style.opacity = p * (c.value ? 1 : 0.9);
      var pl = plates[c.adcode];
      if (pl && pl.userData.edgeMat) pl.userData.edgeMat.opacity = 0.38 + p * 0.55;
    });

    // 封面已负责开场，这里不再压黑
    veil.style.opacity = '0';

    // 全国底图：用颜色渐隐（不改透明度，避免半透明排序接缝）
    var cnFade = 1 - smooth((t - (T.cityStart - 2.75)) / 1.60);
    cnMat.color.copy(CN_BG).lerp(CN_CAP, cnFade);
    cnMat.emissive.setRGB(0.039, 0.165, 0.227).multiplyScalar(cnFade);
    cnSide.color.copy(CN_BG).lerp(CN_SIDE, cnFade);
    cnLine.color.copy(CN_BG).lerp(CN_EDGE, cnFade);
    cnLine.opacity = 0.42 * cnFade;
    chinaGroup.visible = !qs.nochina && cnFade > 0.012;
    gzHalo.material.opacity = 0.36 * (1 - smooth((t - (T.cityStart - 1.85)) / 0.75));
    gzHalo.visible = t < T.cityStart + 0.2;
    ground.material.opacity = 0.32 * smooth((t - (T.cityStart - 0.9)) / 1.1);

    // 全国视角的「贵州」标记
    if (cnMarkEl) {
      var cmOp = 1 - smooth((t - (T.cityStart - 1.0)) / 0.8);
      cnMarkEl.style.opacity = String(cmOp);
      cnMarkEl.style.display = cmOp > 0.01 ? 'flex' : 'none';
    }

    // 流
    flows.forEach(function (f) {
      var c = f.city;
      var fp = smooth((t - cityT(c) - T.flowDelay) / T.flowDur);
      if (f.has) {
        f.tube.geometry.setDrawRange(0, Math.floor(f.totalIdx * fp));
        f.tube.visible = fp > 0.001;
        // 光点
        for (var k = 0; k < f.dots.length; k++) {
          var tt = ((t * 0.34 + k / f.dots.length) % 1);
          var on = fp > 0.9 || tt < fp;
          f.dots[k].visible = on && fp > 0.05;
          if (on) {
            var p3 = f.curve.getPoint(clamp(tt, 0.001, 0.999));
            f.dots[k].position.copy(p3);
          }
          f.dots[k].material.opacity = 0.85 * (on ? 1 : 0);
        }
        // 数字
        var lt = clamp(0.32 + fp * 0.58, 0, 0.9);
        var pv = f.curve.getPoint(lt);
        var fadeIn = clamp((fp - 0.10) / 0.12, 0, 1);
        var fadeOut = fp > 0.86 ? clamp((1 - fp) / 0.12, 0, 1) : 1;
        var fade = fadeIn * fadeOut;
        f.fv.dataset.x = pv.x; f.fv.dataset.y = pv.y; f.fv.dataset.z = pv.z;
        f.fv.style.opacity = fade;
        f.fv._wp = f.fv._wp || new THREE.Vector3();
        f.fv._wp.set(pv.x, pv.y, pv.z);
      } else {
        f.lineMat.opacity = (t > cityT(c) ? 0.55 : 0) * (0.7 + 0.3 * Math.sin(t * 2));
        f.line.material.opacity = f.lineMat.opacity;
      }
    });

    // 中心
    var hp = smooth((t - T.hub) / 1.15);
    var hgt = hp * 6.2;
    pillar.scale.y = Math.max(0.001, hgt);
    core.scale.y = Math.max(0.001, hgt * 1.02);
    pillarMat.opacity = hp * (0.17 + 0.06 * Math.sin(t * 1.7));
    hubRing.material.opacity = hp * 0.7;
    hubRing.scale.setScalar(1 + (1 - hp) * 0.8 + 0.02 * Math.sin(t * 2.4));
    hubRing.position.y = 0.05;
    hubGlow.position.set(0, hgt + 0.15, 0);
    hubGlow.scale.setScalar(2.4 + 0.25 * Math.sin(t * 2.2));
    hubGlow.material.opacity = hp * 0.55;
    hubBase.material.opacity = hp * 0.34 * (0.8 + 0.2 * Math.sin(t * 2.6));
    hubTop.position.y = Math.max(0.01, hgt);
    hubTop.material.opacity = hp * 0.55;

    // 总量数字
    var tp = smooth((t - T.total) / T.totalDur);
    if (tp > 0.02) {
      var v = D.province.value * tp;
      totalNumEl.textContent = tp >= 0.999 ? D.province.value.toFixed(2) : Math.round(v).toString();
      var diveFade = 1 - smooth((t - (T.dive - 0.25)) / 0.6);
      totalEl.style.opacity = Math.min(1, tp * 3) * diveFade;
      totalSubEl.textContent = tp >= 0.999
        ? '+' + D.province.yoy + '% · 7 市州已单列 ' + D.cities.reduce(function (s, c) { return s + (c.value || 0); }, 0).toFixed(2) + ' 亿千瓦时'
        : '';
      totalEl._anchor = totalEl._anchor || new THREE.Vector3();
      totalEl._anchor.set(hubPos.x, hubH + hgt + 1.05, hubPos.z);
    } else {
      totalEl.style.opacity = 0;
    }

    // 字幕
    var cp = smooth((t - T.caption) / 0.6);
    if (cp > 0.01) {
      captionEl.style.opacity = cp;
      captionEl.innerHTML = '2025 年外送省外 <b>748.2</b> 亿千瓦时' +
        '<span>贵州省电力行业协会；与发电量、用电量口径不同，不作加减</span>';
    } else captionEl.style.opacity = 0;

    legendEl.style.opacity = t > T.cityStart ? 1 : 0;

    // 进度
    barEl.style.width = (clamp(t / T.len, 0, 1) * 100) + '%';

    // 闪光 + 结尾
    var fl = clamp((t - T.flash) / 0.45, 0, 1);
    flashEl.style.opacity = fl > 0 ? (1 - Math.abs(fl - 0.35) / 0.65) * 0.95 : 0;
    if (t >= T.end && !paused && !endEl.classList.contains('show')) endEl.classList.add('show');
    if ((t < T.end || paused) && endEl.classList.contains('show')) endEl.classList.remove('show');
  }

  /* ---------------- 屏幕投影：HTML 标签 ---------------- */
  var tmpV = new THREE.Vector3();
  function projectTo(v) {
    tmpV.copy(v).project(camera);
    return {
      x: (tmpV.x * 0.5 + 0.5) * W,
      y: (-tmpV.y * 0.5 + 0.5) * H,
      ok: tmpV.z < 1
    };
  }

  function layoutLabels(t) {
    D.cities.forEach(function (c) {
      var s = projectTo(c.anchor);
      var op = parseFloat(c.labelEl.style.opacity || 0);
      c.labelEl.style.display = s.ok ? 'block' : 'none';
      if (s.ok) c.labelEl.style.transform = 'translate(-50%,-50%) translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px)';
      if (!s.ok) c.labelEl.style.opacity = 0;
      else c.labelEl.style.opacity = op;
    });

    flows.forEach(function (f) {
      if (!f.has || !f.fv._wp) return;
      var s = projectTo(f.fv._wp);
      var op = parseFloat(f.fv.style.opacity || 0);
      f.fv.style.display = s.ok ? 'block' : 'none';
      if (s.ok) f.fv.style.transform = 'translate(-50%,-50%) translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px)';
      f.fv.style.opacity = s.ok ? op : 0;
    });

    if (totalEl._anchor && parseFloat(totalEl.style.opacity || 0) > 0.01) {
      var s = projectTo(totalEl._anchor);
      totalEl.style.transform = 'translate(-50%,-100%) translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px)';
    }

    if (cnMarkEl && cnMarkEl.style.display !== 'none') {
      var cs = projectTo(new THREE.Vector3(0, 1.0, 0));
      cnMarkEl.style.transform = 'translate(-50%,-50%) translate(' + cs.x.toFixed(1) + 'px,' + cs.y.toFixed(1) + 'px)';
    }
  }

  /* ---------------- 主循环 ---------------- */
  var t0 = null, paused = false, lastTs = 0;
  function frame(ts) {
    if (stopped) return;
    requestAnimationFrame(frame);
    if (t0 === null) { t0 = ts; lastTs = ts; }
    var dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;

    var t;
    if (!started) {
      coverTime += dt;
      introSway = Math.sin(coverTime * 0.22) * 0.07;
      t = 0.42;                      // 封面背后停在全国视角
    } else {
      introSway *= 0.93;
      if (FORCE_T !== null) t = FORCE_T;
      else {
        if (!paused) cur += dt;
        t = cur;
      }
    }

    spinners.forEach(function (b, i) { if (!paused || !started) b.rotation.z += dt * 1.6; });
    bgmSync(t);

    render(t);
    layoutLabels(t);
    renderer.render(scene, camera);
  }

  var cur = 0;
  requestAnimationFrame(frame);
  setTimeout(function () { veil.classList.add('off'); }, 60);

  /* ---------------- 交互 ---------------- */
  var el = renderer.domElement;
  el.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    user.theta -= dx * 0.004;
    user.phi = clamp(user.phi + dy * 0.003, -0.5, 0.5);
  });
  el.addEventListener('pointerup', function () { drag = null; });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    user.zoom = clamp(user.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.55, 1.9);
  }, { passive: false });

  function restart() {
    cur = 0; paused = false; endEl.classList.remove('show');
    veil.classList.remove('off');
    setTimeout(function () { veil.classList.add('off'); }, 30);
    syncPause();
    if (bgm) { try { bgm.currentTime = BGM_OFFSET; bgm.volume = 0; } catch (e) {} }
    if (started && bgm && bgm.paused) bgmStart();
  }
  document.getElementById('replay').addEventListener('click', restart);
  document.getElementById('endReplay').addEventListener('click', restart);
  document.getElementById('skip').addEventListener('click', function () { cur = T.total + 0.1; });

  /* ---------- 暂停 / 继续 ---------- */
  var pauseBtn = document.getElementById('pause');
  var pausedTag = document.getElementById('pausedTag');
  function syncPause() {
    if (pauseBtn) {
      pauseBtn.textContent = paused ? '继续' : '暂停';
      pauseBtn.classList.toggle('on', paused);
    }
    if (pausedTag) pausedTag.classList.toggle('show', paused && started);
  }
  function togglePause() {
    if (!started) return;
    paused = !paused;
    if (paused) {
      endEl.classList.remove('show');
      bgmStop();
    } else if (bgm && bgm.paused) {
      var pr = bgm.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    syncPause();
  }
  if (pauseBtn) pauseBtn.addEventListener('click', togglePause);

  /* 音乐开关：任何情况下都能手动开始/停止（也是一次用户手势，能解掉自动播放限制） */
  if (musicBtn) {
    musicBtn.addEventListener('click', function () {
      if (!bgm) { toast('页面上没有音频元素'); return; }
      if (bgm.paused) {
        bgmMuted = false;
        bgmStart();
        toast('正在尝试播放背景音乐…', 2000);
        setTimeout(function () {
          if (bgm.paused) {
            toast('仍然没有播放：'
              + (bgm.error ? '音频解码失败（代码 ' + bgm.error.code + '）' : '可能是浏览器不支持 ogg 音频')
              , 8000);
          } else {
            toast('音乐已开始', 1500);
          }
        }, 700);
      } else {
        bgmMuted = true;
        bgmStop();
        toast('背景音乐已关闭', 1500);
      }
      syncMusicBtn();
    });
  }
  syncMusicBtn();
  window.addEventListener('keydown', function (e) {
    if (stopped) return;
    if (e.code === 'Space' || e.key === ' ') {
      if (!started) return;         // 封面阶段空格不进暂停，交给 enterScene
      e.preventDefault();
      togglePause();
    }
  });
  syncPause();

  /* ---------- 沙盘接入：内嵌 iframe(srcdoc)，与打开方式无关 ---------- */
  var sbHost = null, stopped = false;
  function enterSandbox(e) {
    if (e) e.preventDefault();
    if (sbHost) return;
    bgmQuickFade(0.8);                   // 提前点进沙盘：0.8 秒内淡出
    if (!window.SANDBOX_HTML) {          // 兜底：bundle 没起来就走跳转
      location.href = 'sandbox/index3d.html?y=2025';
      return;
    }
    var f = document.createElement('iframe');
    f.setAttribute('title', '3D 电力沙盘');
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:50;' +
      'background:#050a14;opacity:0;transition:opacity .7s ease';
    f.srcdoc = window.SANDBOX_HTML;
    document.body.appendChild(f);
    sbHost = f;
    stopped = true;
    try {
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    } catch (err) {}
    setTimeout(function () { f.style.opacity = '1'; }, 60);
  }
  document.getElementById('toSandbox').addEventListener('click', enterSandbox);
  document.getElementById('endGo').addEventListener('click', enterSandbox);

  window.addEventListener('resize', function () {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  });
  // 无头截图 / 首屏尺寸变化兜底
  setTimeout(function () {
    W = window.innerWidth; H = window.innerHeight;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }, 260);

  window.__prelude = {
    T: T, render: render, scene: scene, camera: camera,
    bgmVolumeAt: bgmVolumeAt, bgm: bgm
  };

  /* 版式自检（?measure=1）：输出封面各部件的实际位置，用于无人眼验收 */
  if (qs.measure) {
    setTimeout(function () {
      var out = [];
      ['h1', '.slogan', '.enter'].forEach(function (sel) {
        var e = document.querySelector('#cover ' + sel);
        if (!e) { out.push(sel + '=MISSING'); return; }
        var r = e.getBoundingClientRect();
        out.push(sel + ' [' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' +
          Math.round(r.width) + 'x' + Math.round(r.height) + ']');
      });
      console.log('MEASURE ' + window.innerWidth + 'x' + window.innerHeight + ' :: ' + out.join(' | '));
    }, 1200);
  }

  if (qs.nanscan) {
    setTimeout(function () {
      var bad = [], empties = [];
      scene.traverse(function (o) {
        var g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position) return;
        var a = g.attributes.position.array;
        if (!a.length) { empties.push(o.type); return; }
        for (var i = 0; i < a.length; i++) {
          if (!isFinite(a[i])) { bad.push(o.type + ':' + (o.name || '-') + '@' + i + '/' + a.length + '=' + a[i]); return; }
        }
      });
      console.log('NANSCAN bad=' + bad.length + ' empty=' + empties.length +
        ' :: ' + bad.slice(0, 8).join(' | '));
    }, 3000);
  }

  // 调试：模拟真人流程（点击封面 → 播完 → 进沙盘）
  if (qs.auto) {
    setTimeout(function () { enterScene(); }, 400);
    setTimeout(function () { enterSandbox(); }, 15000);
  }
})();
