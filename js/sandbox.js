/* ============================================================
 * 《一度电的贵州行程》3D 电力沙盘 v3
 * v3 增强：分区地坪/围栏/设施、发电端与用电端细节模型、
 *         完整特高压外送走廊与变电站、年份数据牌、三张逐年统计图
 * 依赖：three r149 (UMD)、scene-data.js
 * ============================================================ */
(function () {
  'use strict';
  var THREE = window.THREE;
  var D = window.SCENE_DATA;

  /* ---------------- 工具 ---------------- */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fmt(v, d) { return (v === undefined || v === null) ? '—' : Number(v).toFixed(d === undefined ? 2 : d); }
  var mc = {};
  function mat(color, opts) {
    var k = color + '|' + JSON.stringify(opts || {});
    if (mc[k]) return mc[k];
    mc[k] = new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.62, metalness: 0.18 }, opts || {}));
    return mc[k];
  }
  function basic(color, opts) {
    var k = 'b' + color + '|' + JSON.stringify(opts || {});
    if (mc[k]) return mc[k];
    mc[k] = new THREE.MeshBasicMaterial(Object.assign({ color: color }, opts || {}));
    return mc[k];
  }
  function box(w, h, d, color, opts) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts)); }
  function cyl(rt, rb, h, seg, color, opts) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat(color, opts)); }

  /* ---------------- 基础场景 ---------------- */
  var app = document.getElementById('app');
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 160, 340);

  var camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 700);
  var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  app.appendChild(renderer.domElement);

  var hemi = new THREE.HemisphereLight(0x9dc0ff, 0x0b1220, 0.95);
  scene.add(hemi);
  var dl = new THREE.DirectionalLight(0xffffff, 0.85);
  dl.position.set(24, 46, 18);
  dl.castShadow = true;
  dl.shadow.mapSize.set(2048, 2048);
  dl.shadow.camera.left = -58; dl.shadow.camera.right = 58;
  dl.shadow.camera.top = 58; dl.shadow.camera.bottom = -58;
  dl.shadow.camera.near = 1; dl.shadow.camera.far = 170;
  dl.shadow.bias = -0.0014;
  scene.add(dl);
  var dl2 = new THREE.DirectionalLight(0x29e6c8, 0.30); dl2.position.set(-30, 16, -22); scene.add(dl2);
  // 淡蓝月光（仅夜景启用，从太阳反方向打冷色轮廓光）
  var moon = new THREE.DirectionalLight(0xbfd4ff, 0);
  moon.position.set(-42, 34, -30);
  scene.add(moon);

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(84, 54),
    new THREE.MeshStandardMaterial({ color: 0x0e1728, roughness: 0.95, metalness: 0.05 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(new THREE.GridHelper(84, 42, 0x1d3050, 0x16263f));

  /* 贵州山地远景（低多边形剪影） */
  (function () {
    var mts = [
      [-46, -74, 16, 11], [-22, -82, 20, 14], [2, -76, 13, 10],
      [26, -80, 18, 12], [46, -68, 14, 10], [-62, -54, 11, 8], [52, -50, 12, 9]
    ];
    mts.forEach(function (m) {
      var geo = new THREE.ConeGeometry(m[2], m[3], 5);
      var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color: 0x121d33, roughness: 1, metalness: 0, flatShading: true
      }));
      mesh.position.set(m[0], m[3] / 2 - 1.2, m[1]);
      scene.add(mesh);
    });
  })();

  /* 厂区/走廊道路 */
  function road(x1, z1, x2, z2, w) {
    var dx = x2 - x1, dz = z2 - z1;
    var len = Math.sqrt(dx * dx + dz * dz);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(len, w || 1.6),
      new THREE.MeshBasicMaterial({ color: 0x1a2740, transparent: true, opacity: 0.92 }));
    m.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx));
    m.position.set((x1 + x2) / 2, 0.015, (z1 + z2) / 2);
    scene.add(m);
    return m;
  }

  /* ---------------- 分区地坪 / 围栏 / 设施 ---------------- */
  function pad(cx, cz, w, d, color, opacity) {
    var g = new THREE.Group();
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity || 0.13, depthWrite: false }));
    pl.rotation.x = -Math.PI / 2; pl.position.set(cx, 0.01, cz);
    g.add(pl);
    var hw = w / 2, hd = d / 2;
    var pts = [
      new THREE.Vector3(cx - hw, 0.02, cz - hd), new THREE.Vector3(cx + hw, 0.02, cz - hd),
      new THREE.Vector3(cx + hw, 0.02, cz + hd), new THREE.Vector3(cx - hw, 0.02, cz + hd),
      new THREE.Vector3(cx - hw, 0.02, cz - hd)
    ];
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.5 })));
    scene.add(g);
    return g;
  }
  function fence(cx, cz, w, d, color, h) {
    var g = new THREE.Group();
    var m = mat(color || 0x4a5f80, { metalness: 0.4 });
    var hh = h || 0.45;
    var hw = w / 2, hd = d / 2;
    function bar(px, pz, len, rotY) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.04), m);
      b.position.set(px, hh, pz); b.rotation.y = rotY; g.add(b);
    }
    bar(cx, cz - hd, w, 0); bar(cx, cz + hd, w, 0);
    bar(cx - hw, cz, d, Math.PI / 2); bar(cx + hw, cz, d, Math.PI / 2);
    // 立柱
    var postGeo = new THREE.BoxGeometry(0.06, hh, 0.06);
    var n = 16;
    var posts = new THREE.InstancedMesh(postGeo, m, n);
    var m4 = new THREE.Matrix4(), i = 0;
    for (var k = 0; k <= 3; k++) {
      posts.setMatrixAt(i++, m4.makeTranslation(cx - hw + (w / 3) * k, hh / 2, cz - hd));
      posts.setMatrixAt(i++, m4.makeTranslation(cx - hw + (w / 3) * k, hh / 2, cz + hd));
    }
    for (var k2 = 0; k2 <= 3; k2++) {
      posts.setMatrixAt(i++, m4.makeTranslation(cx - hw, hh / 2, cz - hd + (d / 3) * k2));
      posts.setMatrixAt(i++, m4.makeTranslation(cx + hw, hh / 2, cz - hd + (d / 3) * k2));
    }
    posts.instanceMatrix.needsUpdate = true;
    g.add(posts);
    scene.add(g);
    return g;
  }
  function lamp(x, z) {
    var g = new THREE.Group();
    var pole = cyl(0.035, 0.035, 1.3, 6, 0x8a99b3); pole.position.y = 0.65; g.add(pole);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), basic(0xffe0a3));
    head.position.y = 1.32; g.add(head);
    g.position.set(x, 0, z); scene.add(g);
    return g;
  }
  /* 平屋顶女儿墙压顶（建筑细节优化） */
  function roofRim(g, cx, cz, w, d, y, color) {
    var t = 0.07, hh = 0.14, m = mat(color || 0x22303f);
    var a = new THREE.Mesh(new THREE.BoxGeometry(w, hh, t), m); a.position.set(cx, y, cz - d / 2 + t / 2); g.add(a);
    var b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, t), m); b.position.set(cx, y, cz + d / 2 - t / 2); g.add(b);
    var c = new THREE.Mesh(new THREE.BoxGeometry(t, hh, d), m); c.position.set(cx - w / 2 + t / 2, y, cz); g.add(c);
    var e = new THREE.Mesh(new THREE.BoxGeometry(t, hh, d), m); e.position.set(cx + w / 2 - t / 2, y, cz); g.add(e);
  }

  /* ---------------- 轨道控制 ---------------- */
  var ctrl = { theta: Math.PI * 0.30, phi: Math.PI * 0.31, radius: 70,
    target: new THREE.Vector3(0, 1.5, -5), drag: null, lastX: 0, lastY: 0, moved: 0 };
  function updateCamera() {
    var sp = Math.sin(ctrl.phi), cp = Math.cos(ctrl.phi);
    camera.position.set(ctrl.target.x + ctrl.radius * sp * Math.sin(ctrl.theta),
      ctrl.target.y + ctrl.radius * cp, ctrl.target.z + ctrl.radius * sp * Math.cos(ctrl.theta));
    camera.lookAt(ctrl.target);
  }
  updateCamera();
  var el = renderer.domElement;
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.addEventListener('pointerdown', function (e) {
    ctrl.drag = (e.button === 2) ? 'pan' : 'rotate';
    ctrl.lastX = e.clientX; ctrl.lastY = e.clientY; ctrl.moved = 0;
    if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', function (e) {
    if (!ctrl.drag) return;
    var dx = e.clientX - ctrl.lastX, dy = e.clientY - ctrl.lastY;
    ctrl.moved += Math.abs(dx) + Math.abs(dy);
    ctrl.lastX = e.clientX; ctrl.lastY = e.clientY;
    if (ctrl.drag === 'rotate') {
      ctrl.theta -= dx * 0.006;
      ctrl.phi = Math.max(0.12, Math.min(1.42, ctrl.phi - dy * 0.005));
    } else {
      var right = new THREE.Vector3().crossVectors(camera.up, camera.getWorldDirection(new THREE.Vector3())).normalize();
      var fwd = camera.getWorldDirection(new THREE.Vector3());
      var k = ctrl.radius * 0.0016;
      ctrl.target.addScaledVector(right, -dx * k);
      ctrl.target.addScaledVector(fwd, dy * k * 0.6);
      ctrl.target.x = Math.max(-34, Math.min(34, ctrl.target.x));
      ctrl.target.z = Math.max(-30, Math.min(20, ctrl.target.z));
    }
    updateCamera();
  });
  function endDrag() { ctrl.drag = null; }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    ctrl.radius = Math.max(18, Math.min(160, ctrl.radius * (1 + e.deltaY * 0.0009)));
    updateCamera();
  }, { passive: false });
  var tdist = 0;
  el.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      var dx = e.touches[0].clientX - e.touches[1].clientX;
      var dy = e.touches[0].clientY - e.touches[1].clientY;
      tdist = Math.sqrt(dx * dx + dy * dy);
    }
  }, { passive: true });
  el.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2 && tdist) {
      var dx = e.touches[0].clientX - e.touches[1].clientX;
      var dy = e.touches[0].clientY - e.touches[1].clientY;
      var d = Math.sqrt(dx * dx + dy * dy);
      ctrl.radius = Math.max(18, Math.min(160, ctrl.radius * (tdist / d)));
      tdist = d; updateCamera(); e.preventDefault();
    }
  }, { passive: false });

  /* ---------------- 标签 ---------------- */
  var labelGroup = new THREE.Group(); scene.add(labelGroup);
  /* 标签画布 1024×256（原 512×128 长文字被裁切）；字号自适应保证完整显示 */
  function makeLabel(text, color, scale) {
    var cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 256;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, sizeAttenuation: false
    }));
    var s = scale || 0.22;
    sp.scale.set(s, s / 4, 1);
    drawLabel(sp, text, color);
    labelGroup.add(sp);
    return sp;
  }
  function fitFont(ctx, text, start, min) {
    var f = start;
    ctx.font = 'bold ' + f + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    while (ctx.measureText(text).width > 944 && f > (min || 36)) {
      f -= 4; ctx.font = 'bold ' + f + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    }
    return f;
  }
  function drawLabel(sp, text, color) {
    var cv = sp.material.map.image, ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    fitFont(ctx, text, 88);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // 无底框，仅文字 + 轻阴影保证可读
    ctx.shadowColor = 'rgba(4,10,20,0.9)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
    ctx.fillStyle = color || '#eaf2ff';
    ctx.fillText(text, 512, 128);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    sp.material.map.needsUpdate = true;
  }
  function addLabel(parent, y, text, color) {
    var sp = makeLabel(text, color, 0.22);
    sp.position.set(0, y, 0);
    parent.add(sp);
    return sp;
  }
  /* 年份数据牌：双行（标题行+数值行）圆角仪表，字号自适应，长文本不再裁切 */
  function drawBoard(sp, head, value, color) {
    var cv = sp.material.map.image, ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    var fa = fitFont(ctx, head, 44, 28);
    var fb = fitFont(ctx, value, 66, 36);
    // 无底框，仅文字 + 轻阴影保证可读
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(4,10,20,0.9)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2;
    ctx.font = 'bold ' + fa + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.fillStyle = 'rgba(157,177,208,0.95)';
    ctx.fillText(head, 512, 88);
    ctx.font = 'bold ' + fb + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.fillStyle = color || '#eaf2ff';
    ctx.fillText(value, 512, 170);
    sp.material.map.needsUpdate = true;
  }

  /* ---------------- 可点击 / 数据卡 ---------------- */
  var clickables = [];
  var cardEl = document.getElementById('card');
  function register(o, p) { o.userData.payload = p; clickables.push(o); }
  function rowsHtml(rows) {
    return rows.map(function (r) { return '<div class="row"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
  }
  function showCard(p) {
    cardEl.innerHTML = '<div class="name">' + p.title + '</div>' + rowsHtml(p.rows) +
      (p.note ? '<p class="note">' + p.note + '</p>' : '') +
      (p.src ? '<p class="src">来源：' + p.src + '</p>' : '');
    // 若数据卡处于折叠状态，点击装置时自动展开
    if (cardEl.classList.contains('folded')) {
      cardEl.classList.remove('folded');
      var fb = document.getElementById('cardFold');
      if (fb) { fb.textContent = '−'; fb.title = '收起数据卡'; }
    }
  }

  /* ================= 发电区 ================= */
  var CAP_MAX = 4400;
  function capHeight(v) { return 1.3 + (v / CAP_MAX) * 5.0; }

  /* ---- 火电 ---- */
  var thermal = { group: new THREE.Group(), bars: [], bands: [], platforms: [], smokes: [], warnLights: [], label: null };
  thermal.group.position.set(0, 0, 0);
  scene.add(thermal.group);
  (function () {
    var cx = -27, cz = 11;
    pad(cx, cz, 11, 9, 0xff7a8a, 0.10);
    fence(cx, cz, 11, 9, 0x6a4a52);
    // 主厂房 + 汽机房 + 屋顶
    var hall = box(6.2, 2.4, 4.4, 0x33455f); hall.position.set(cx, 1.2, cz + 0.6); thermal.group.add(hall);
    var roof1 = box(6.5, 0.18, 4.7, 0x1f2c42); roof1.position.set(cx, 2.49, cz + 0.6); thermal.group.add(roof1);
    var turbine = box(3.0, 1.8, 3.0, 0x3d5270); turbine.position.set(cx + 4.3, 0.9, cz + 1.8); thermal.group.add(turbine);
    var roof2 = box(3.2, 0.14, 3.2, 0x1f2c42); roof2.position.set(cx + 4.3, 1.87, cz + 1.8); thermal.group.add(roof2);
    roofRim(thermal.group, cx, cz + 0.6, 6.5, 4.7, 2.62, 0x1a2536);
    roofRim(thermal.group, cx + 4.3, cz + 1.8, 3.2, 3.2, 1.98, 0x1a2536);
    // 厂房窗带
    for (var wi = 0; wi < 4; wi++) {
      var win = box(0.9, 0.22, 0.05, 0xffd9a8, { emissive: 0x6a4a20, emissiveIntensity: 0.4 });
      win.position.set(cx - 2.2 + wi * 1.45, 1.55, cz - 1.62); thermal.group.add(win);
    }
    // 厂房结构柱（立面壁柱）
    for (var pi = 0; pi < 5; pi++) {
      var pil = box(0.16, 2.4, 0.14, 0x2a3a52);
      pil.position.set(cx - 2.9 + pi * 1.45, 1.2, cz - 1.66); thermal.group.add(pil);
    }
    // 屋顶通风器（气楼）
    for (var vm = 0; vm < 3; vm++) {
      var monitor = box(1.1, 0.42, 1.6, 0x2c3e58);
      monitor.position.set(cx - 1.9 + vm * 1.9, 2.78, cz + 0.6); thermal.group.add(monitor);
      var mcap = box(1.25, 0.08, 1.75, 0x1f2c42);
      mcap.position.set(cx - 1.9 + vm * 1.9, 3.02, cz + 0.6); thermal.group.add(mcap);
    }
    // 厂房大门
    var door = box(1.0, 1.5, 0.06, 0x1c2738);
    door.position.set(cx + 2.3, 0.75, cz - 1.63); thermal.group.add(door);
    var doorFrame = box(1.16, 1.6, 0.04, 0x4a5f80);
    doorFrame.position.set(cx + 2.3, 0.8, cz - 1.64); thermal.group.add(doorFrame);
    // 双曲线冷却塔（底部 X 撑腿 + 集水池）
    var pts = [new THREE.Vector2(1.62, 0.9), new THREE.Vector2(1.26, 1.9), new THREE.Vector2(0.90, 3.0),
      new THREE.Vector2(0.83, 3.8), new THREE.Vector2(0.92, 4.4), new THREE.Vector2(0.99, 4.9)];
    for (var t = 0; t < 2; t++) {
      var tx = cx - 2.6 + t * 2.6, tz = cz - 3.4;
      var tower = new THREE.Mesh(new THREE.LatheGeometry(pts, 22),
        new THREE.MeshStandardMaterial({ color: 0x93a9c8, roughness: 0.85, side: THREE.DoubleSide }));
      tower.position.set(tx, 0, tz);
      thermal.group.add(tower);
      // 集水池
      var basin = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 22),
        new THREE.MeshStandardMaterial({ color: 0x1e4a6e, roughness: 0.3, metalness: 0.4 }));
      basin.position.set(tx, 0.08, tz); thermal.group.add(basin);
      // X 撑腿（8 组斜柱）
      for (var lg = 0; lg < 8; lg++) {
        var ang = (lg / 8) * Math.PI * 2;
        var legA = cyl(0.05, 0.05, 1.15, 6, 0x7f93b0);
        legA.position.set(tx + Math.cos(ang) * 1.45, 0.5, tz + Math.sin(ang) * 1.45);
        legA.rotation.z = Math.cos(ang) * 0.42; legA.rotation.x = -Math.sin(ang) * 0.42;
        thermal.group.add(legA);
        var legB = cyl(0.05, 0.05, 1.15, 6, 0x7f93b0);
        var ang2 = ang + Math.PI / 8;
        legB.position.set(tx + Math.cos(ang2) * 1.45, 0.5, tz + Math.sin(ang2) * 1.45);
        legB.rotation.z = -Math.cos(ang2) * 0.42; legB.rotation.x = Math.sin(ang2) * 0.42;
        thermal.group.add(legB);
      }
      var mist = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xdfe8f6, transparent: true, opacity: 0.14 }));
      mist.position.set(tx, 5.05, tz);
      thermal.group.add(mist);
      // 塔顶压顶环 + 二级水汽（细节优化）
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.05, 6, 22), mat(0x7f93b0));
      rim.rotation.x = Math.PI / 2; rim.position.set(tx, 4.9, tz); thermal.group.add(rim);
      var mist2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xdfe8f6, transparent: true, opacity: 0.10 }));
      mist2.position.y = 0.55; mist.add(mist2);
    }
    // 烟囱（含顶部航空警示灯 + 监测平台）
    for (var i = 0; i < 2; i++) {
      var chx = cx + 2.4 + i * 1.25, chz = cz + 3.2;
      var ch = cyl(0.32, 0.46, 1, 14, 0xff7a8a, { roughness: 0.5 });
      ch.position.set(chx, 0, chz);
      thermal.group.add(ch); thermal.bars.push(ch);
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 6, 18), mat(0xffd0d6));
      band.rotation.x = Math.PI / 2; band.position.set(chx, 0.5, chz);
      thermal.group.add(band); thermal.bands.push(band);
      // 航空警示灯（红，闪烁）
      var warn = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 1 }));
      warn.position.set(chx, 6.5, chz);
      thermal.group.add(warn); thermal.warnLights.push(warn);
      // 烟气监测平台
      var plat = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.03, 4, 16), mat(0x9aa8bf, { metalness: 0.5 }));
      plat.rotation.x = Math.PI / 2; plat.position.set(chx, 0.72, chz);
      thermal.group.add(plat); thermal.platforms.push(plat);
      var smoke = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff9aa6, transparent: true, opacity: 0.11 }));
      smoke.position.set(chx, 6.4, chz);
      thermal.group.add(smoke); thermal.smokes.push(smoke);
    }
    // 煤场 + 输煤栈桥
    var coal = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.1, 14), mat(0x1a1a22));
    coal.position.set(cx - 4.2, 0.55, cz + 2.6); thermal.group.add(coal);
    var bridge = box(0.55, 0.34, 4.2, 0x53657f);
    bridge.position.set(cx - 1.6, 1.9, cz + 3.0); bridge.rotation.x = 0.42; bridge.rotation.y = 0.5;
    thermal.group.add(bridge);
    // 厂内变电站
    var sub = box(1.6, 0.9, 1.2, 0x4a5f80); sub.position.set(cx - 4.4, 0.45, cz - 1.2); thermal.group.add(sub);
    // 避雷针 + 电缆沟
    var rod = cyl(0.05, 0.05, 3.4, 6, 0xc0cfe4);
    rod.position.set(cx - 4.8, 1.7, cz - 3.4); thermal.group.add(rod);
    var rodTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), basic(0xffd0d6));
    rodTip.position.set(cx - 4.8, 3.44, cz - 3.4); thermal.group.add(rodTip);
    var cable = box(0.42, 0.12, 5.6, 0x2a3a55);
    cable.position.set(cx + 1.2, 0.06, cz - 1.2); thermal.group.add(cable);
    lamp(cx - 5.0, cz - 4.1); lamp(cx + 5.0, cz - 4.1);
    thermal.label = addLabel(thermal.group, 7.6, '火电', '#ff9aa6');
    thermal.label.position.set(cx, 7.6, cz);
    register(hall, { kind: 'source', key: 'thermal' });
    thermal.bars.forEach(function (b) { register(b, { kind: 'source', key: 'thermal' }); });
  })();

  /* ---- 水电（坝式水电站：水库→重力坝→压力钢管→厂房水轮机→尾水） ---- */
  var hydro = { group: new THREE.Group(), bar: null, rising: [], flood: null, label: null,
    waters: [], wheel: null, swirl: null };
  scene.add(hydro.group);
  (function () {
    var cx = -27, cz = 3;
    pad(cx, cz, 14, 11, 0x4aa8ff, 0.10);
    fence(cx, cz, 14, 11, 0x3a5f80);

    // ① 上游水库（水面 + 涟漪环）
    var reservoir = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.4),
      new THREE.MeshStandardMaterial({ color: 0x1a5e9e, roughness: 0.14, metalness: 0.68, transparent: true, opacity: 0.9 }));
    reservoir.rotation.x = -Math.PI / 2;
    reservoir.position.set(cx - 4.2, 0.11, cz);
    hydro.group.add(reservoir); hydro.waters.push(reservoir);
    for (var ri = 0; ri < 3; ri++) {
      var ripple = new THREE.Mesh(new THREE.TorusGeometry(0.5 + ri * 0.45, 0.022, 4, 28),
        new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.30 - ri * 0.07 }));
      ripple.rotation.x = Math.PI / 2;
      ripple.position.set(cx - 4.2, 0.13, cz);
      hydro.group.add(ripple);
    }

    // ② 重力坝：上游面直立、下游面斜坡的梯形截面，沿坝轴挤出
    var shape = new THREE.Shape();
    shape.moveTo(-2.7, 0);    // 上游坝踵
    shape.lineTo(2.7, 0);     // 下游坝趾
    shape.lineTo(1.15, 1);    // 下游坝顶（斜坡）
    shape.lineTo(-2.7, 1);    // 上游坝顶（上游面垂直）
    shape.closePath();
    var damGeo = new THREE.ExtrudeGeometry(shape, { depth: 6.8, bevelEnabled: false });
    var dam = new THREE.Mesh(damGeo, new THREE.MeshStandardMaterial({ color: 0x9fb3cc, roughness: 0.92, metalness: 0.05 }));
    dam.position.set(cx, 0, cz - 3.4);   // shape.x=水流方向(x)，挤出=坝轴(z)
    hydro.group.add(dam); hydro.bar = dam;

    // ③ 坝顶：闸门 ×4 + 启闭机房 + 栏杆（随坝高升降）
    for (var i = 0; i < 4; i++) {
      var gate = box(0.5, 0.52, 0.44, 0x8fc6ff, { metalness: 0.5 });
      gate.position.set(cx - 0.2, 0, cz - 2.4 + i * 1.6);
      gate.userData.dy = -0.2;
      hydro.group.add(gate); hydro.rising.push(gate);
    }
    var ctrlHouse = box(1.5, 0.9, 2.4, 0x3b5570);
    ctrlHouse.position.set(cx - 0.6, 0, cz - 2.9);
    ctrlHouse.userData.dy = 0.45;
    hydro.group.add(ctrlHouse); hydro.rising.push(ctrlHouse);
    var railMat = mat(0x9aa8bf, { metalness: 0.5 });
    for (var bi = 0; bi < 8; bi++) {
      var bpost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), railMat);
      bpost.position.set(cx - 2.0, 0, cz - 3.2 + bi * 0.95);
      bpost.userData.dy = 0.25;
      hydro.group.add(bpost); hydro.rising.push(bpost);
    }
    var brail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 6.7), railMat);
    brail.position.set(cx - 2.0, 0, cz);
    brail.userData.dy = 0.5;
    hydro.group.add(brail); hydro.rising.push(brail);

    // ④ 三根压力钢管（坝体→厂房）
    for (var p = 0; p < 3; p++) {
      var pen = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 3.0, 12), mat(0x8a99b3, { metalness: 0.55 }));
      pen.rotation.z = Math.PI / 2 - 0.22;
      pen.position.set(cx + 2.7, 0.85, cz - 2.2 + p * 2.2);
      hydro.group.add(pen);
    }

    // ⑤ 发电厂房 + 水轮机转轮 + 尾水
    var house = box(2.8, 1.7, 5.0, 0x3b5570);
    house.position.set(cx + 4.9, 0.85, cz); hydro.group.add(house);
    var hroof = box(3.1, 0.16, 5.3, 0x22303f);
    hroof.position.set(cx + 4.9, 1.78, cz); hydro.group.add(hroof);
    roofRim(hydro.group, cx + 4.9, cz, 3.1, 5.3, 1.9, 0x1c2a38);
    // 厂房检修大门 + 屋顶排风机
    var hdoor = box(0.06, 1.2, 1.4, 0x22303f);
    hdoor.position.set(cx + 3.47, 0.6, cz + 1.4); hydro.group.add(hdoor);
    var hvent = cyl(0.22, 0.26, 0.3, 10, 0x5f7ca8, { metalness: 0.4 });
    hvent.position.set(cx + 4.9, 2.0, cz - 1.6); hydro.group.add(hvent);
    for (var wi = 0; wi < 5; wi++) {
      var win = box(0.06, 0.30, 0.66, 0xffe0a3);
      win.position.set(cx + 3.47, 1.05, cz - 2.0 + wi * 1.0); hydro.group.add(win);
    }
    // 水轮机转轮（卧式，轴沿 x，叶片绕轴旋转）
    var wheel = new THREE.Group();
    var hubW = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12), mat(0xa8b8cc, { metalness: 0.6 }));
    hubW.rotation.z = Math.PI / 2; wheel.add(hubW);
    for (var wb = 0; wb < 8; wb++) {
      var holderW = new THREE.Group();
      var bladeW = box(0.26, 0.44, 0.05, 0x9fc8e8, { metalness: 0.35 });
      bladeW.position.y = 0.40;
      holderW.add(bladeW);
      holderW.rotation.x = (wb / 8) * Math.PI * 2;
      wheel.add(holderW);
    }
    wheel.position.set(cx + 6.6, 1.0, cz);
    hydro.group.add(wheel); hydro.wheel = wheel;
    // 尾水水面 + 漩涡
    var tail = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6),
      new THREE.MeshStandardMaterial({ color: 0x2a7fc0, roughness: 0.2, metalness: 0.55, transparent: true, opacity: 0.85 }));
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(cx + 7.0, 0.06, cz);
    hydro.group.add(tail); hydro.waters.push(tail);
    var swirl = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0xdff1ff, transparent: true, opacity: 0.55 }));
    swirl.rotation.x = Math.PI / 2;
    swirl.position.set(cx + 7.0, 0.13, cz);
    hydro.group.add(swirl); hydro.swirl = swirl;

    // ⑥ 溢洪道水舌（坝下游斜坡）
    var flood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.10, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xdff1ff, transparent: true, opacity: 0.5 }));
    flood.position.set(cx + 1.75, 0.55, cz - 1.8);
    flood.rotation.z = -0.52;
    hydro.group.add(flood); hydro.flood = flood;

    // ⑦ 水位标尺（上游面）
    var gauge = box(0.09, 2.8, 0.09, 0xd9e4f5);
    gauge.position.set(cx - 2.78, 1.4, cz - 2.4); hydro.group.add(gauge);
    for (var gi = 0; gi < 5; gi++) {
      var tick = box(0.30, 0.04, 0.06, 0xffd0d6);
      tick.position.set(cx - 2.62, 0.4 + gi * 0.55, cz - 2.4); hydro.group.add(tick);
    }

    lamp(cx + 5.6, cz - 3.8);
    hydro.label = addLabel(hydro.group, 6.0, '水电', '#8fc6ff');
    hydro.label.position.set(cx, 6.0, cz);
    register(dam, { kind: 'source', key: 'hydro' });
  })();

  /* ---- 风机叶片：程序化扭转翼型（根部宽厚→尖端窄薄，沿展向扭角递减） ---- */
  function makeBladeGeo() {
    var L = 1.7, stations = 12, sec = 10;
    var positions = [], indices = [];
    for (var i = 0; i <= stations; i++) {
      var t = i / stations;
      var y = t * L;
      var chord = 0.26 * (1 - t) + 0.035 * t;   // 弦长：根 0.26 → 尖 0.035
      var thick = chord * (0.30 * (1 - t) + 0.12 * t); // 厚度：根部更厚
      var twist = (1 - t) * 0.7;                // 扭角：根 ~40° → 尖 0°
      for (var j = 0; j < sec; j++) {
        var a = (j / sec) * Math.PI * 2;
        var x = Math.cos(a) * chord / 2;
        var z = Math.sin(a) * thick / 2;
        var xr = x * Math.cos(twist) - z * Math.sin(twist);
        var zr = x * Math.sin(twist) + z * Math.cos(twist);
        positions.push(xr, y, zr);
      }
    }
    for (var i2 = 0; i2 < stations; i2++) {
      for (var j2 = 0; j2 < sec; j2++) {
        var a2 = i2 * sec + j2;
        var b2 = i2 * sec + (j2 + 1) % sec;
        var c2 = (i2 + 1) * sec + j2;
        var d2 = (i2 + 1) * sec + (j2 + 1) % sec;
        indices.push(a2, c2, b2, b2, c2, d2);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ---- 风电（6 台，扭转翼型叶片） ---- */
  var wind = { group: new THREE.Group(), towers: [], rotors: [], nacelles: [], label: null };
  scene.add(wind.group);
  (function () {
    var cx = -21.5, cz = -5;
    pad(cx, cz, 13, 9, 0x7ee2a8, 0.10);
    fence(cx, cz, 13, 9, 0x2f5f4a);
    var bladeGeo = makeBladeGeo();   // 6 台 ×3 叶共用同一几何体
    var pos = [[-5.2, -3.0], [-1.8, -2.2], [1.8, -3.0], [-4.4, 1.6], [-0.8, 2.4], [2.8, 1.4]];
    pos.forEach(function (p, i) {
      var bx = cx + p[0], bz = cz + p[1];
      // 基础平台
      var base = cyl(0.52, 0.60, 0.22, 14, 0x5f7ca8); base.position.set(bx, 0.11, bz); wind.group.add(base);
      // 塔筒（下粗上细，随装机缩放）
      var t2 = cyl(0.13, 0.23, 1, 12, 0x7ee2a8); t2.position.set(bx, 0, bz);
      wind.group.add(t2); wind.towers.push(t2);
      // 机舱 + 尾锥
      var nac = box(0.28, 0.26, 0.74, 0x9df0c4); nac.position.set(bx, 0, bz);
      wind.group.add(nac); wind.nacelles.push(nac);
      var tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), mat(0x9df0c4));
      tailCone.rotation.x = Math.PI / 2; tailCone.position.z = -0.52; nac.add(tailCone);
      // 叶轮：锥形轮毂 + 3 片翼型叶片（根部宽、尖端窄、压扁）+ 叶尖警示
      var rotor = new THREE.Group();
      var hubCone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 12), mat(0xd6fbe8));
      hubCone.rotation.x = -Math.PI / 2; hubCone.position.z = 0.22; rotor.add(hubCone);
      for (var b = 0; b < 3; b++) {
        var holder = new THREE.Group();
        var blade = new THREE.Mesh(bladeGeo, mat(0xd6fbe8));
        var tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), mat(0xff6a6a));
        tip.position.y = 1.66;
        blade.add(tip);
        holder.add(blade);
        holder.rotation.z = (b / 3) * Math.PI * 2;
        rotor.add(holder);
      }
      rotor.position.set(bx, 0, bz);
      rotor.rotation.z = Math.random() * Math.PI * 2;  // 初始相位错开
      wind.group.add(rotor); wind.rotors.push(rotor);
    });
    lamp(cx - 6.2, cz + 4.2); lamp(cx + 6.2, cz - 4.2);
    wind.label = addLabel(wind.group, 5.4, '风电', '#9df0c4');
    wind.label.position.set(cx, 5.4, cz);
    register(wind.group, { kind: 'source', key: 'wind' });
  })();

  /* ---- 光伏（36 板 + 支架 + 逆变器） ---- */
  var solar = { group: new THREE.Group(), inst: null, label: null };
  scene.add(solar.group);
  (function () {
    var cx = -34, cz = -15;
    pad(cx, cz, 12, 8, 0xffb547, 0.10);
    fence(cx, cz, 12, 8, 0x6a5220);
    var inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.55, 0.07, 0.95),
      mat(0xffb547, { roughness: 0.28, metalness: 0.45 }), 36);
    var m4 = new THREE.Matrix4(), idx = 0;
    for (var r = 0; r < 6; r++) {
      for (var c = 0; c < 6; c++) {
        var px = cx - 4.4 + c * 1.75, pz = cz - 3.0 + r * 1.15;
        var rot = new THREE.Matrix4().makeRotationZ(-0.34);
        var pos = new THREE.Matrix4().makeTranslation(px, 0.66, pz);
        m4.multiplyMatrices(pos, rot);
        inst.setMatrixAt(idx++, m4);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    solar.group.add(inst); solar.inst = inst;
    // 支架
    var legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6), mat(0x8a99b3), 36);
    var li = 0;
    for (var r2 = 0; r2 < 6; r2++) {
      for (var c2 = 0; c2 < 6; c2++) {
        legs.setMatrixAt(li++, m4.makeTranslation(cx - 4.4 + c2 * 1.75, 0.31, cz - 3.0 + r2 * 1.15));
      }
    }
    legs.instanceMatrix.needsUpdate = true;
    solar.group.add(legs);
    // 逆变器 + 汇流箱
    for (var k = 0; k < 3; k++) {
      var ib = box(0.7, 0.6, 0.42, 0xc9d6ea);
      ib.position.set(cx - 3.4 + k * 3.4, 0.3, cz + 3.6); solar.group.add(ib);
    }
    solar.label = addLabel(solar.group, 4.2, '光伏', '#ffcf7a');
    solar.label.position.set(cx, 4.2, cz);
    register(inst, { kind: 'source', key: 'solar' });
  })();

  /* ---------------- 输电塔 ---------------- */
  function makePylon(x, z, h, big) {
    var g = new THREE.Group();
    var legMat = mat(0x6c86a8, { metalness: 0.55, roughness: 0.4 });
    var spread = big ? 0.72 : 0.48;
    for (var i = 0; i < 4; i++) {
      var ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      var leg = cyl(0.06, 0.14, h, 6, 0x6c86a8, { metalness: 0.55, roughness: 0.4 });
      leg.position.set(Math.cos(ang) * spread, h / 2, Math.sin(ang) * spread);
      leg.rotation.z = Math.cos(ang) * 0.06;
      leg.rotation.x = -Math.sin(ang) * 0.06;
      g.add(leg);
    }
    for (var lv = 0; lv < 5; lv++) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(spread * 0.82, 0.03, 4, 12), legMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = h * (0.16 + lv * 0.17); g.add(ring);
    }
    var arms = big ? 4 : 3;
    for (var a = 0; a < arms; a++) {
      var aw = big ? 3.4 : 2.5;
      var arm = box(aw, 0.10, 0.10, 0x7f9cc4, { metalness: 0.5 });
      arm.position.y = h * (0.60 + a * 0.10); g.add(arm);
      for (var s = 0; s < 2; s++) {
        var insul = cyl(0.055, 0.055, 0.34, 6, 0xd9e4f5);
        insul.position.set((s ? 1 : -1) * aw * 0.44, h * (0.60 + a * 0.10) - 0.22, 0);
        g.add(insul);
      }
    }
    g.position.set(x, 0, z); scene.add(g);
    return g;
  }
  makePylon(-9, 0, 6.2, false);
  makePylon(1.5, 0, 6.2, false);

  /* ================= 负荷区 ================= */

  /* ---- 工业园：5 厂房 + 双烟囱 + 4 储罐 + 管廊 + 装卸区 ---- */
  var industry = { group: new THREE.Group(), inner: new THREE.Group(), label: null };
  industry.group.position.set(0, 0, 0);
  industry.group.add(industry.inner);
  scene.add(industry.group);
  (function () {
    var cx = 19.5, cz = 10.5;
    industry.inner.position.set(cx, 0, cz);
    pad(cx, cz, 13, 9, 0x9d8cff, 0.11);
    fence(cx, cz, 13, 9, 0x53478a);
    var specs = [
      [-3.6, -1.2, 2.2, 2.0, 0x8f7ce0], [-0.9, -1.4, 2.6, 2.4, 0x9d8cff],
      [1.9, -1.0, 2.0, 1.8, 0x7f6fd0], [-2.6, 2.0, 2.4, 2.2, 0x9b8af0],
      [1.2, 2.2, 2.2, 2.0, 0x8b79dd]
    ];
    specs.forEach(function (s) {
      var hall = box(s[2], s[3], s[2] * 0.9, s[4]);
      hall.position.set(s[0], s[3] / 2, s[1]);
      industry.inner.add(hall);
      for (var r = 0; r < 3; r++) {
        var tooth = box(s[2] * 0.32, 0.22, s[2] * 0.9, 0xc3b6ff);
        tooth.position.set(s[0] - s[2] * 0.33 + r * s[2] * 0.33, s[3] + 0.13, s[1]);
        tooth.rotation.z = 0.3;
        industry.inner.add(tooth);
        // 锯齿屋顶采光玻璃带（细节优化）
        var glass = box(s[2] * 0.30, 0.03, s[2] * 0.86, 0x9fd6ff, { emissive: 0x2a6a8a, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.3 });
        glass.position.set(s[0] - s[2] * 0.33 + r * s[2] * 0.33, s[3] + 0.24, s[1]);
        glass.rotation.z = 0.3;
        industry.inner.add(glass);
      }
      var win = box(s[2] * 0.5, 0.18, 0.05, 0xffe0a3);
      win.position.set(s[0], s[3] * 0.62, s[1] - s[2] * 0.45 - 0.03);
      industry.inner.add(win);
      // 墙面竖向肋条（压型钢板）
      var ribN = Math.max(3, Math.round(s[2] / 0.5));
      for (var rb = 0; rb < ribN; rb++) {
        var rib = box(0.04, s[3] * 0.92, 0.03, 0x6f5fc0);
        rib.position.set(s[0] - s[2] / 2 + 0.15 + rb * (s[2] - 0.3) / (ribN - 1), s[3] / 2, s[1] - s[2] * 0.45 - 0.02);
        industry.inner.add(rib);
      }
      // 厂房大门（卷帘门）
      var gdoor = box(s[2] * 0.34, s[3] * 0.55, 0.05, 0x3a3355);
      gdoor.position.set(s[0] + s[2] * 0.22, s[3] * 0.275, s[1] - s[2] * 0.45 - 0.03);
      industry.inner.add(gdoor);
      // 屋顶风机
      var rfan = cyl(0.16, 0.20, 0.22, 10, 0x8a99b3, { metalness: 0.4 });
      rfan.position.set(s[0] - s[2] * 0.25, s[3] + 0.30, s[1] + s[2] * 0.2);
      industry.inner.add(rfan);
    });
    // 双烟囱
    for (var k = 0; k < 2; k++) {
      var st = cyl(0.17, 0.24, 3.0, 10, 0xff9a3c);
      st.position.set(4.0, 1.5, -2.6 + k * 1.2); industry.inner.add(st);
      var sm = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.3, 8),
        new THREE.MeshBasicMaterial({ color: 0xffcf9a, transparent: true, opacity: 0.11 }));
      sm.position.set(4.0, 3.7, -2.6 + k * 1.2); industry.inner.add(sm);
    }
    // 储罐 ×4（含爬梯 + 顶部护栏 + 连通管）
    var tankPos = [[-5.2, 1.4], [-5.2, 2.9], [-4.0, 1.4], [-4.0, 2.9]];
    tankPos.forEach(function (p) {
      var tank = cyl(0.5, 0.5, 1.25, 14, 0xb9c6dd, { metalness: 0.4 });
      tank.position.set(p[0], 0.63, p[1]); industry.inner.add(tank);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd4dded));
      cap.position.set(p[0], 1.25, p[1]); industry.inner.add(cap);
      // 顶部护栏
      var tring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.025, 4, 16), mat(0x9aa8bf, { metalness: 0.5 }));
      tring.rotation.x = Math.PI / 2; tring.position.set(p[0], 1.42, p[1]); industry.inner.add(tring);
      // 爬梯
      var ladder = box(0.05, 1.3, 0.10, 0x8a99b3);
      ladder.position.set(p[0] + 0.52, 0.65, p[1]); industry.inner.add(ladder);
      for (var lr = 0; lr < 4; lr++) {
        var rung = box(0.03, 0.03, 0.16, 0x8a99b3);
        rung.position.set(p[0] + 0.52, 0.25 + lr * 0.32, p[1]); industry.inner.add(rung);
      }
    });
    // 储罐间连通管
    var link1 = cyl(0.05, 0.05, 1.5, 8, 0x8a99b3);
    link1.rotation.x = Math.PI / 2; link1.position.set(-5.2, 0.5, 2.15); industry.inner.add(link1);
    var link2 = cyl(0.05, 0.05, 1.5, 8, 0x8a99b3);
    link2.rotation.x = Math.PI / 2; link2.position.set(-4.0, 0.5, 2.15); industry.inner.add(link2);
    var link3 = cyl(0.05, 0.05, 1.2, 8, 0x8a99b3);
    link3.rotation.z = Math.PI / 2; link3.position.set(-4.6, 0.5, 1.4); industry.inner.add(link3);
    // 管廊（含支柱）
    for (var pp = 0; pp < 3; pp++) {
      var pipe = cyl(0.07, 0.07, 6.2, 8, 0x8a99b3);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0.2, 1.6 + pp * 0.22, -2.9); industry.inner.add(pipe);
    }
    for (var pc = 0; pc < 4; pc++) {
      var pcol = box(0.10, 1.9, 0.10, 0x5f7ca8);
      pcol.position.set(-2.6 + pc * 1.9, 0.95, -2.9); industry.inner.add(pcol);
      var pbeam = box(0.10, 0.08, 0.5, 0x5f7ca8);
      pbeam.position.set(-2.6 + pc * 1.9, 1.92, -2.9); industry.inner.add(pbeam);
    }
    // 装卸区
    var dock = box(2.4, 0.05, 1.6, 0x5c4fa0); dock.position.set(4.4, 0.04, 2.0);
    industry.inner.add(dock);
    var truck = box(0.7, 0.44, 1.3, 0xdfe8f6); truck.position.set(4.4, 0.24, 2.0);
    industry.inner.add(truck);
    // 办公楼 + 停车场
    var office = box(2.0, 1.6, 1.6, 0x6f5fc0); office.position.set(-5.8, 0.8, -2.6);
    industry.inner.add(office);
    for (var ow = 0; ow < 3; ow++) {
      var win2 = box(1.4, 0.16, 0.05, 0xffe0a3);
      win2.position.set(-5.8, 0.5 + ow * 0.42, -3.42); industry.inner.add(win2);
    }
    // 办公楼入口雨棚 + 旗杆
    var ocanopy = box(1.2, 0.08, 0.7, 0x53478a);
    ocanopy.position.set(-5.8, 1.05, -3.6); industry.inner.add(ocanopy);
    var flagPole = cyl(0.03, 0.03, 2.6, 6, 0xc0cfe4);
    flagPole.position.set(-6.6, 1.3, -3.5); industry.inner.add(flagPole);
    var flag = box(0.5, 0.3, 0.02, 0xff5a5a);
    flag.position.set(-6.35, 2.35, -3.5); industry.inner.add(flag);
    roofRim(industry.inner, -5.8, -2.6, 2.0, 1.6, 1.66, 0x4a3f8a);
    var ant = cyl(0.02, 0.02, 0.9, 6, 0xc0cfe4); ant.position.set(-6.4, 2.05, -3.0); industry.inner.add(ant);
    var antTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), basic(0xff6a6a));
    antTip.position.set(-6.4, 2.52, -3.0); industry.inner.add(antTip);
    var park = box(2.8, 0.04, 1.8, 0x3a4a68); park.position.set(3.0, 0.02, 3.6);
    industry.inner.add(park);
    [0xff7a8a, 0x4aa8ff, 0xffb547].forEach(function (cc, ci) {
      var car = box(0.34, 0.22, 0.62, cc);
      car.position.set(2.1 + ci * 0.9, 0.13, 3.6); industry.inner.add(car);
    });
    lamp(cx - 6.0, cz - 4.0); lamp(cx + 6.0, cz - 4.0);
    industry.label = addLabel(industry.group, 5.8, '工业园', '#c3b6ff');
    industry.label.position.set(cx, 5.8, cz);
    register(industry.group, { kind: 'load', key: 'secondary' });
  })();

  /* ---- 居民区：12 住宅 + 树 + 路灯 ---- */
  var resident = { group: new THREE.Group(), inner: new THREE.Group(), label: null, wins: null };
  resident.group.position.set(0, 0, 0);
  resident.group.add(resident.inner);
  scene.add(resident.group);
  (function () {
    var cx = 19, cz = 2.2;
    resident.inner.position.set(cx, 0, cz);
    pad(cx, cz, 13, 8, 0xc9d6ea, 0.10);
    var houses = [
      [-4.6, -2.4, 1.9], [-2.6, -2.6, 2.4], [-0.4, -2.4, 1.5], [1.8, -2.6, 2.2], [4.0, -2.4, 1.7],
      [-4.2, 0.2, 2.6], [-2.0, 0.4, 1.6], [0.4, 0.2, 2.0], [2.6, 0.4, 2.8], [4.6, 0.2, 1.4],
      [-3.0, 2.6, 1.8], [1.0, 2.8, 2.3]
    ];
    var winGeo = new THREE.SphereGeometry(0.055, 6, 6);
    var winMat = new THREE.MeshBasicMaterial({ color: 0xffe0a3, transparent: true, opacity: 1 });
    var winList = [];
    houses.forEach(function (p) {
      var w = 1.0, h = p[2], d = 1.0;
      var b = box(w, h, d, 0xc9d6ea, { roughness: 0.82 });
      b.position.set(p[0], h / 2, p[1]); resident.inner.add(b);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 0.44, 4), mat(0x8a99b3));
      roof.rotation.y = Math.PI / 4; roof.position.set(p[0], h + 0.22, p[1]);
      resident.inner.add(roof);
      for (var ww = 0; ww < 3; ww++) {
        winList.push([p[0] - 0.26 + ww * 0.26, h * 0.55 + (ww % 2) * 0.32, p[1] + d / 2 + 0.01]);
      }
      // 阳台（前立面挑出）
      var balc = box(0.5, 0.06, 0.22, 0xaebdd4);
      balc.position.set(p[0] - 0.18, h * 0.52, p[1] + d / 2 + 0.10); resident.inner.add(balc);
      var brail = box(0.5, 0.16, 0.03, 0x8a99b3);
      brail.position.set(p[0] - 0.18, h * 0.52 + 0.10, p[1] + d / 2 + 0.20); resident.inner.add(brail);
      // 空调外机（侧墙）
      var ac = box(0.20, 0.16, 0.12, 0x9aa8bf);
      ac.position.set(p[0] + w / 2 + 0.06, h * 0.42, p[1] - 0.15); resident.inner.add(ac);
      // 入户门
      var hdoor = box(0.24, 0.42, 0.04, 0x5f7ca8);
      hdoor.position.set(p[0] + 0.24, 0.21, p[1] + d / 2 + 0.02); resident.inner.add(hdoor);
      // 屋檐出挑 + 入户雨棚（细节优化）
      var eave = box(w + 0.18, 0.06, d + 0.18, 0x7f8ea6);
      eave.position.set(p[0], h + 0.02, p[1]); resident.inner.add(eave);
      var canopy = box(0.34, 0.04, 0.16, 0x8a99b3);
      canopy.position.set(p[0] + 0.24, 0.46, p[1] + d / 2 + 0.08); resident.inner.add(canopy);
    });
    var wins = new THREE.InstancedMesh(winGeo, winMat, winList.length);
    var m4 = new THREE.Matrix4();
    winList.forEach(function (q, i) { wins.setMatrixAt(i, m4.makeTranslation(q[0], q[1], q[2])); });
    wins.instanceMatrix.needsUpdate = true;
    resident.inner.add(wins);
    resident.wins = wins;
    // 树
    var trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6), mat(0x4a3a26), 8);
    var crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 0.95, 7), mat(0x2f7a52), 8);
    var treePos = [[-5.4, -3.2], [5.4, -3.0], [-5.2, 3.0], [5.2, 3.2], [-1.2, 3.6], [2.2, 3.4], [-5.6, 0.0], [5.6, 0.4]];
    treePos.forEach(function (p, i) {
      trunks.setMatrixAt(i, m4.makeTranslation(p[0], 0.28, p[1]));
      crowns.setMatrixAt(i, m4.makeTranslation(p[0], 1.0, p[1]));
    });
    trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
    resident.inner.add(trunks); resident.inner.add(crowns);
    // 小区绿地 + 内部步道
    var lawn = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x1e4a38, transparent: true, opacity: 0.5 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(-0.4, 0.02, -0.9);
    resident.inner.add(lawn);
    var path = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 7.2),
      new THREE.MeshBasicMaterial({ color: 0x33445f, transparent: true, opacity: 0.75 }));
    path.rotation.x = -Math.PI / 2; path.position.set(0.2, 0.018, 0);
    resident.inner.add(path);
    lamp(cx - 6.4, cz - 4.0); lamp(cx + 6.4, cz - 4.0); lamp(cx - 6.4, cz + 4.0); lamp(cx + 6.4, cz + 4.0);
    resident.label = addLabel(resident.group, 4.6, '居民区', '#dbe6f7');
    resident.label.position.set(cx, 4.6, cz);
    register(resident.group, { kind: 'load', key: 'resident' });
  })();

  /* ---- 贵安数据中心：60 机柜 + 外壳框架 + 冷却塔 + 变电站 ---- */
  var guian = { group: new THREE.Group(), inner: new THREE.Group(), pulse: [], fans: [], leds: null, label: null };
  guian.group.position.set(0, 0, 0);
  guian.group.add(guian.inner);
  scene.add(guian.group);
  (function () {
    var cx = 20, cz = -11;
    guian.inner.position.set(cx, 0, cz);
    pad(cx, cz, 13, 9, 0x29e6c8, 0.11);
    fence(cx, cz, 13, 9, 0x1c6b62);
    // 建筑外壳 + 框架
    var shellGeo = new THREE.BoxGeometry(9.2, 3.6, 6.6);
    var shell = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({
      color: 0x123c3a, transparent: true, opacity: 0.22, roughness: 0.4, side: THREE.DoubleSide
    }));
    shell.position.set(0, 1.8, 0); guian.inner.add(shell);
    var edges = new THREE.LineSegments(new THREE.EdgesGeometry(shellGeo),
      new THREE.LineBasicMaterial({ color: 0x29e6c8, transparent: true, opacity: 0.55 }));
    edges.position.set(0, 1.8, 0); guian.inner.add(edges);
    // 外壳角柱 + 屋顶压顶 + 入口台阶/防撞柱（细节优化）
    [[-4.6, -3.3], [4.6, -3.3], [-4.6, 3.3], [4.6, 3.3]].forEach(function (p) {
      var col = box(0.14, 3.6, 0.14, 0x1e6f66, { emissive: 0x29e6c8, emissiveIntensity: 0.25 });
      col.position.set(p[0], 1.8, p[1]); guian.inner.add(col);
    });
    roofRim(guian.inner, 0, 0, 9.2, 6.6, 3.66, 0x1e6f66);
    var step1 = box(2.8, 0.06, 0.9, 0x2a3a55); step1.position.set(0, 0.03, 4.5); guian.inner.add(step1);
    var step2 = box(2.4, 0.06, 0.6, 0x33455f); step2.position.set(0, 0.09, 4.2); guian.inner.add(step2);
    [-1.6, 1.6].forEach(function (bx) {
      var bol = cyl(0.05, 0.05, 0.5, 8, 0x5f7ca8); bol.position.set(bx, 0.25, 4.7); guian.inner.add(bol);
    });
    // 机柜 60
    var inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 2.7, 0.8),
      mat(0x1e6f66, { emissive: 0x29e6c8, emissiveIntensity: 0.5, roughness: 0.4 }), 60);
    var m4 = new THREE.Matrix4(), idx = 0;
    for (var r = 0; r < 6; r++) {
      for (var c = 0; c < 10; c++) {
        inst.setMatrixAt(idx++, m4.makeTranslation(-3.9 + c * 0.87, 1.35, -2.1 + r * 0.82));
      }
    }
    inst.instanceMatrix.needsUpdate = true; guian.inner.add(inst);
    // 机柜状态灯带（前面板，呼吸闪烁）
    var ledGeo = new THREE.BoxGeometry(0.42, 0.05, 0.03);
    var ledMat = new THREE.MeshBasicMaterial({ color: 0x54ffd8, transparent: true, opacity: 0.9 });
    var leds = new THREE.InstancedMesh(ledGeo, ledMat, 60);
    var li2 = 0;
    for (var lr = 0; lr < 6; lr++) {
      for (var lc = 0; lc < 10; lc++) {
        leds.setMatrixAt(li2++, m4.makeTranslation(-3.9 + lc * 0.87, 2.35, -2.1 + lr * 0.82 + 0.42));
      }
    }
    leds.instanceMatrix.needsUpdate = true; guian.inner.add(leds); guian.leds = leds;
    // 屋顶冷却机组（风扇旋转）
    for (var k = 0; k < 4; k++) {
      var cb = box(1.3, 0.5, 1.0, 0x5f7ca8);
      cb.position.set(-2.9 + k * 1.95, 3.85, -1.4); guian.inner.add(cb);
      var fan = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 16), basic(0x8fe8d8));
      fan.position.set(-2.9 + k * 1.95, 4.12, -1.4); guian.inner.add(fan); guian.fans.push(fan);
      // 风扇叶片十字
      var fblade = box(0.62, 0.03, 0.10, 0x2a8f80);
      fblade.position.set(-2.9 + k * 1.95, 4.16, -1.4); guian.inner.add(fblade); guian.fans.push(fblade);
      var fblade2 = box(0.10, 0.03, 0.62, 0x2a8f80);
      fblade2.position.set(-2.9 + k * 1.95, 4.16, -1.4); guian.inner.add(fblade2); guian.fans.push(fblade2);
    }
    // 屋顶光伏
    var rpv = box(8.2, 0.06, 1.5, 0xffb547, { roughness: 0.3, metalness: 0.4 });
    rpv.position.set(0, 3.72, 2.1); rpv.rotation.x = -0.22; guian.inner.add(rpv);
    // 小型冷却塔 ×2
    var pts = [new THREE.Vector2(0.85, 0), new THREE.Vector2(0.62, 0.7),
      new THREE.Vector2(0.50, 1.5), new THREE.Vector2(0.54, 2.0), new THREE.Vector2(0.58, 2.3)];
    for (var t = 0; t < 2; t++) {
      var ct = new THREE.Mesh(new THREE.LatheGeometry(pts, 16),
        new THREE.MeshStandardMaterial({ color: 0x7f9cc4, roughness: 0.8, side: THREE.DoubleSide }));
      ct.position.set(5.4, 0, -2.4 + t * 2.4); guian.inner.add(ct);
    }
    // 站内变电站
    var sw = box(1.8, 1.0, 1.4, 0x4a5f80); sw.position.set(-5.4, 0.5, 0.4); guian.inner.add(sw);
    for (var tr = 0; tr < 2; tr++) {
      var trans = cyl(0.3, 0.3, 0.7, 10, 0x8a99b3);
      trans.position.set(-5.4 + tr * 0.7, 1.1, 0.4); guian.inner.add(trans);
    }
    // 园区岗亭 + 电缆沟
    var gate = box(0.8, 1.0, 0.8, 0x4a5f80); gate.position.set(-6.2, 0.5, 3.6);
    guian.inner.add(gate);
    var gateWin = box(0.5, 0.3, 0.05, 0xffe0a3); gateWin.position.set(-6.2, 0.7, 3.19);
    guian.inner.add(gateWin);
    var cableTrench = box(11.0, 0.1, 0.36, 0x2a3a55); cableTrench.position.set(0, 0.05, 3.9);
    guian.inner.add(cableTrench);
    // 主入口：玻璃门 + 雨棚 + 立柱
    var gdoor2 = box(1.6, 2.2, 0.06, 0x1e6f66, { emissive: 0x29e6c8, emissiveIntensity: 0.3, transparent: true, opacity: 0.7 });
    gdoor2.position.set(0, 1.1, 3.32); guian.inner.add(gdoor2);
    var canopy = box(2.6, 0.10, 1.2, 0x2a8f80);
    canopy.position.set(0, 2.5, 3.8); guian.inner.add(canopy);
    for (var cp = 0; cp < 2; cp++) {
      var ccol = cyl(0.06, 0.06, 2.5, 8, 0x5f7ca8);
      ccol.position.set(-1.1 + cp * 2.2, 1.25, 4.2); guian.inner.add(ccol);
    }
    // 园区标识牌
    var gsign = makeLabel('贵安数据中心', '#7ff3de', 0.26);
    gsign.position.set(0, 4.2, 3.5); guian.inner.add(gsign);
    // 脉冲环
    var ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.045, 8, 60),
      new THREE.MeshBasicMaterial({ color: 0x29e6c8, transparent: true, opacity: 0.7 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 4.3, 0);
    guian.inner.add(ring); guian.pulse.push(ring);
    var ring2 = ring.clone(); ring2.scale.set(0.7, 0.7, 0.7);
    guian.inner.add(ring2); guian.pulse.push(ring2);
    guian.label = addLabel(guian.group, 6.0, '贵安 · 算力', '#7ff3de');
    guian.label.position.set(cx, 6.0, cz);
    register(guian.group, { kind: 'load', key: 'guian' });
  })();

  /* ================= 外送：3 座特高压塔 + 双回线路 + 变电站 + 远方城市 ================= */
  var exportGrp = new THREE.Group(); scene.add(exportGrp);
  var exportSign = null;   // 外送指示牌：只有 2025 年显示数值
  var exportSparks = [];
  (function () {
    pad(2, -25, 16, 22, 0xff9a3c, 0.07);
    var towers = [];
    [-17, -24.5, -32].forEach(function (z) {
      var t = makePylon(2, z, 9.6, true);
      towers.push({ group: t, z: z });
      // 塔基 + 塔基围栏
      var base = box(2.6, 0.2, 2.6, 0x2a3a55); base.position.set(2, 0.1, z); exportGrp.add(base);
      [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(function (p) {
        var post = box(0.06, 0.7, 0.06, 0x6c86a8); post.position.set(2 + p[0], 0.45, z + p[1]); exportGrp.add(post);
      });
    });
    // 线路上流动的电流点
    var sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd08a });
    for (var sp2 = 0; sp2 < 6; sp2++) {
      var spark = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), sparkMat);
      spark.userData.phase = sp2 / 6;
      spark.userData.off = (sp2 % 2 ? 1 : -1) * 1.5;
      spark.userData.arm = Math.floor(sp2 / 2);
      exportGrp.add(spark);
      exportSparks.push(spark);
    }
    // 双回线路（每两塔之间 6 根）
    var lineMat = new THREE.LineBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.8 });
    var armY = [10.0, 11.0, 12.0];
    for (var seg = 0; seg < 2; seg++) {
      var zA = towers[seg].z, zB = towers[seg + 1].z;
      for (var a = 0; a < 3; a++) {
        for (var s = 0; s < 2; s++) {
          var off = (s ? 1 : -1) * 1.5;
          var g2 = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(2 + off, armY[a], zA - 0.4),
            new THREE.Vector3(2 + off * 0.95, armY[a] - 0.55, (zA + zB) / 2),
            new THREE.Vector3(2 + off, armY[a], zB + 0.4)
          ]);
          exportGrp.add(new THREE.Line(g2, lineMat));
        }
      }
    }
    // 远端出线（两段）
    for (var e = 0; e < 6; e++) {
      var off2 = (e % 2 ? 1 : -1) * 1.5;
      var g3 = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(2 + off2, armY[Math.floor(e / 2)], -32.4),
        new THREE.Vector3(2 + off2, armY[Math.floor(e / 2)] - 1.2, -46)
      ]);
      exportGrp.add(new THREE.Line(g3, lineMat));
    }
    // 落地变电站（变压器 + 断路器 + 隔离开关 + 母线 + 控制楼）
    var sub = new THREE.Group();
    var padB = box(7.4, 0.24, 5.4, 0x2a3a55); padB.position.y = 0.12; sub.add(padB);
    // ① 主变压器 ×3（后排，含散热片 + 套管）
    for (var t2 = 0; t2 < 3; t2++) {
      var tx2 = -2.3 + t2 * 2.3;
      var trans = box(1.3, 1.2, 1.1, 0x5f7ca8, { metalness: 0.45 });
      trans.position.set(tx2, 0.84, -1.7); sub.add(trans);
      // 散热片
      for (var fin = 0; fin < 3; fin++) {
        var finB = box(0.06, 0.9, 1.0, 0x4a5f80);
        finB.position.set(tx2 - 0.72, 0.75, -1.7); sub.add(finB);
        var finB2 = box(0.06, 0.9, 1.0, 0x4a5f80);
        finB2.position.set(tx2 + 0.72, 0.75, -1.7); sub.add(finB2);
      }
      // 高压套管 ×3
      for (var bu = 0; bu < 3; bu++) {
        var bush = cyl(0.05, 0.07, 0.6, 6, 0xd9e4f5);
        bush.position.set(tx2 - 0.35 + bu * 0.35, 1.72, -1.7); sub.add(bush);
      }
    }
    // ② 断路器 ×3（中排：灭弧室箱体 + 双套管）
    for (var cb2 = 0; cb2 < 3; cb2++) {
      var cbx = -2.3 + cb2 * 2.3;
      var cbBody = box(0.7, 0.9, 0.6, 0x7f93b0, { metalness: 0.5 });
      cbBody.position.set(cbx, 0.7, -0.2); sub.add(cbBody);
      var cbBase = box(0.9, 0.2, 0.8, 0x4a5f80);
      cbBase.position.set(cbx, 0.34, -0.2); sub.add(cbBase);
      for (var cbu = 0; cbu < 2; cbu++) {
        var cbBush = cyl(0.05, 0.06, 0.5, 6, 0xd9e4f5);
        cbBush.position.set(cbx - 0.18 + cbu * 0.36, 1.4, -0.2); sub.add(cbBush);
      }
    }
    // ③ 隔离开关 ×3（前排：绝缘子柱 + 水平导电刀闸）
    for (var ds = 0; ds < 3; ds++) {
      var dsx = -2.3 + ds * 2.3;
      for (var dp = 0; dp < 2; dp++) {
        var insul = cyl(0.06, 0.08, 0.7, 8, 0xd9e4f5);
        insul.position.set(dsx - 0.3 + dp * 0.6, 0.6, 1.0); sub.add(insul);
      }
      var blade = box(0.75, 0.05, 0.06, 0xc0cfe4, { metalness: 0.6 });
      blade.position.set(dsx, 0.98, 1.0); blade.rotation.z = 0.12; sub.add(blade);
    }
    // ④ 母线（架空导线 + 绝缘子支撑）
    for (var bb = 0; bb < 2; bb++) {
      var bus = cyl(0.04, 0.04, 6.4, 8, 0xc0cfe4, { metalness: 0.6 });
      bus.rotation.z = Math.PI / 2;
      bus.position.set(0, 2.15, -0.9 + bb * 1.4); sub.add(bus);
      for (var bs = 0; bs < 3; bs++) {
        var bIns = cyl(0.05, 0.07, 0.5, 6, 0xd9e4f5);
        bIns.position.set(-2.3 + bs * 2.3, 1.9, -0.9 + bb * 1.4); sub.add(bIns);
      }
    }
    // ⑤ 控制楼（含窗 + 门）
    var ctrlBld = box(1.6, 1.3, 1.3, 0x4a5f80);
    ctrlBld.position.set(-2.9, 0.89, 1.9); sub.add(ctrlBld);
    var ctrlRoof = box(1.8, 0.1, 1.5, 0x2a3a55);
    ctrlRoof.position.set(-2.9, 1.59, 1.9); sub.add(ctrlRoof);
    roofRim(sub, -2.9, 1.9, 1.8, 1.5, 1.68, 0x22303f);
    for (var cw = 0; cw < 2; cw++) {
      var cwin = box(0.4, 0.3, 0.05, 0xffe0a3);
      cwin.position.set(-3.2 + cw * 0.6, 1.0, 2.56); sub.add(cwin);
    }
    var cdoor = box(0.35, 0.7, 0.05, 0x22303f);
    cdoor.position.set(-2.9, 0.59, 2.56); sub.add(cdoor);
    // ⑥ 避雷针 ×2
    var rod = cyl(0.04, 0.04, 3.4, 6, 0xc0cfe4);
    rod.position.set(3.2, 1.7, -2.2); sub.add(rod);
    var rod2 = cyl(0.04, 0.04, 3.4, 6, 0xc0cfe4);
    rod2.position.set(-3.4, 1.7, -2.2); sub.add(rod2);
    // ⑦  perimeter 围栏（立柱 + 横杆）
    var fenceMat = mat(0x6c86a8, { metalness: 0.4 });
    var fx = 3.7, fz = 2.7;
    for (var fp = 0; fp <= 4; fp++) {
      var p1 = box(0.06, 0.9, 0.06, 0x6c86a8, { metalness: 0.4 });
      p1.position.set(-fx + fp * (2 * fx / 4), 0.45, fz); sub.add(p1);
      var p2 = box(0.06, 0.9, 0.06, 0x6c86a8, { metalness: 0.4 });
      p2.position.set(-fx + fp * (2 * fx / 4), 0.45, -fz); sub.add(p2);
    }
    for (var fp2 = 0; fp2 <= 3; fp2++) {
      var p3 = box(0.06, 0.9, 0.06, 0x6c86a8, { metalness: 0.4 });
      p3.position.set(-fx, 0.45, -fz + fp2 * (2 * fz / 3)); sub.add(p3);
      var p4 = box(0.06, 0.9, 0.06, 0x6c86a8, { metalness: 0.4 });
      p4.position.set(fx, 0.45, -fz + fp2 * (2 * fz / 3)); sub.add(p4);
    }
    var rail1 = box(2 * fx, 0.04, 0.04, 0x6c86a8, { metalness: 0.4 });
    rail1.position.set(0, 0.85, fz); sub.add(rail1);
    var rail2 = box(2 * fx, 0.04, 0.04, 0x6c86a8, { metalness: 0.4 });
    rail2.position.set(0, 0.85, -fz); sub.add(rail2);
    sub.position.set(8.2, 0, -25);
    exportGrp.add(sub);
    // 远方城市（贵州送电方向）
    var cityY = 0;
    for (var c = 0; c < 7; c++) {
      var hgt = 1.2 + (c % 3) * 1.4;
      var bld = box(1.1 + (c % 2) * 0.6, hgt, 1.1, 0x2a3a55, { transparent: true, opacity: 0.85 });
      bld.position.set(-6 + c * 2.4, hgt / 2, -44 + (c % 2) * 2);
      exportGrp.add(bld);
    }
    var cityTag = makeLabel('广东方向 · 黔电送粤', '#ffcf7a', 0.30);
    cityTag.position.set(2, 5.4, -44);
    exportGrp.add(cityTag);
    // 指示牌（数值读数据层）
    exportSign = makeLabel('外送省外 · 该年未发布', '#ffcf7a', 0.32);
    exportSign.position.set(2, 13.6, -25);
    exportGrp.add(exportSign);
    register(sub, { kind: 'export' });
    register(towers[1].group, { kind: 'export' });
  })();

  /* ---------------- 道路与连接 ---------------- */
  road(-24, 11, -9, 2, 1.8);
  road(-24, 3, -9, 1, 1.6);
  road(-21.5, -4, -9, 0, 1.6);
  road(-27, -10, -9, -1, 1.6);
  road(1.5, 0, 19, 8, 2.2);
  road(14, 8, 24, 8, 2.0);
  road(2, 0, 2, -32, 2.0);

  /* ---------------- 阴影（主要实体投影，透明体不投影） ---------------- */
  scene.traverse(function (o) {
    if (o.isMesh && o.geometry && o.geometry.type !== 'PlaneGeometry' &&
        o.material && !o.material.transparent && o !== ground) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  /* ================= 彩色流动实线（着色器彗星流光，逐像素平滑） ================= */
  var flows = [];
  var TUB = 96, RAD = 8;
  var flowVert = [
    'varying vec2 vUv;',
    'void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
  ].join('\n');
  var flowFrag = [
    'uniform float uTime; uniform float uSpeed; uniform float uPhase; uniform vec3 uColor;',
    'varying vec2 vUv;',
    'void main(){',
    '  float head = fract(uTime * uSpeed + uPhase);',
    '  float trail = fract(head - vUv.x);',     // 头部=0，向后递增
    '  float glow = exp(-trail * 5.5);',         // 彗星拖尾，平滑衰减
    '  gl_FragColor = vec4(uColor, glow);',
    '}'
  ].join('\n');
  function addFlow(from, to, color, weight) {
    var mid = new THREE.Vector3((from.x + to.x) / 2, Math.max(from.y, to.y) + 1.8, (from.z + to.z) / 2);
    var curve = new THREE.CatmullRomCurve3([from, mid, to]);
    var radius = 0.11 * (weight || 1);
    var geo = new THREE.TubeGeometry(curve, TUB, radius, RAD, false);
    var solid = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color }));
    scene.add(solid);
    var bright = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.7);
    var flowMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 0.22 + (weight || 1) * 0.10 },
        uPhase: { value: Math.random() },
        uColor: { value: bright }
      },
      vertexShader: flowVert, fragmentShader: flowFrag,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var flowGeo = new THREE.TubeGeometry(curve, TUB, radius * 1.4, RAD, false);
    var flowMesh = new THREE.Mesh(flowGeo, flowMat);
    scene.add(flowMesh);
    flows.push({ solid: solid, flowMesh: flowMesh, mat: flowMat });
    return curve;
  }
  var hubA = new THREE.Vector3(-9, 6.2, 0);
  var hubB = new THREE.Vector3(1.5, 6.2, 0);
  addFlow(new THREE.Vector3(-24.6, 6.6, 14.2), hubA, 0xff7a8a, 1.15);
  addFlow(new THREE.Vector3(-27, 4.8, 3), hubA, 0x4aa8ff, 1.0);
  addFlow(new THREE.Vector3(-21.5, 4.8, -5), hubA, 0x7ee2a8, 0.9);
  addFlow(new THREE.Vector3(-27, 3.4, -12), hubA, 0xffb547, 1.05);
  addFlow(hubA, hubB, 0x29e6c8, 1.5);
  addFlow(hubB, new THREE.Vector3(19.5, 5.4, 10.5), 0x9d8cff, 1.3);
  addFlow(hubB, new THREE.Vector3(19, 4.2, 2.2), 0xc9d6ea, 1.1);
  addFlow(hubB, new THREE.Vector3(20, 5.6, -11), 0x29e6c8, 1.3);
  addFlow(hubB, new THREE.Vector3(2, 10.4, -17), 0xff9a3c, 1.1);

  /* ================= 年份数据牌 ================= */
  var yearBoard = makeLabel('', '#eaf2ff', 0.36);
  yearBoard.position.set(-2, 11.8, -2);
  scene.add(yearBoard);
  drawBoard(yearBoard, D.frames[0].label + ' · 全社会用电', fmt(D.frames[0].total, 2) + ' 亿千瓦时', '#eaf2ff');

  /* ---------------- 映射与更新 ---------------- */
  var state = { idx: 0 };
  function frameAt(i) { return D.frames[Math.round(i)] || D.frames[0]; }
  function sharesAt(i) {
    var f0 = frameAt(i);
    if (f0.shares) return f0.shares.slice();
    if (f0.loadOfficial && f0.load) return f0.load.map(function (l) { return l.share; });
    var A = D.anchors.A, B = D.anchors.B;
    var t = Math.max(0, Math.min(1, (i - A.index) / (B.index - A.index)));
    return [lerp(A.shares[0], B.shares[0], t), lerp(A.shares[1], B.shares[1], t),
      lerp(A.shares[2], B.shares[2], t), lerp(A.shares[3], B.shares[3], t)];
  }
  function loadSize(s) { return 0.95 + (s / 61) * 2.35; }
  function setBar(m, h) { m.scale.y = Math.max(0.01, h); m.position.y = h / 2; }

  function updateScene(idx) {
    var f = frameAt(idx), c = f.capacity;
    var hT = capHeight(c.thermal), hH = capHeight(c.hydro), hW = capHeight(c.wind), hS = capHeight(c.solar);
    thermal.bars.forEach(function (b) { setBar(b, hT); });
    thermal.bands.forEach(function (b, i) { b.position.y = hT - 0.18; });
    thermal.platforms.forEach(function (p) { p.position.y = hT * 0.72; });
    thermal.warnLights.forEach(function (w) { w.position.y = hT + 0.12; });
    thermal.smokes.forEach(function (s) { s.position.y = hT + 1.0; });
    hydro.bar.scale.y = Math.max(0.2, hH);
    hydro.bar.position.y = 0;
    hydro.rising.forEach(function (o) { o.position.y = hH + (o.userData.dy || 0); });
    wind.towers.forEach(function (tw) { setBar(tw, hW); });
    wind.nacelles.forEach(function (n) { n.position.y = hW + 0.02; });
    wind.rotors.forEach(function (r) { r.position.y = hW + 0.10; });
    solar.inst.scale.set(1, Math.max(0.4, hS / 4.2), 1);
    var sh = sharesAt(idx);
    industry.inner.scale.setScalar(loadSize(sh[1]) / 1.9);
    resident.inner.scale.setScalar(loadSize(sh[3]) / 1.7);
    guian.inner.scale.setScalar(0.9 + (sh[2] / 20) * 0.22);
    return { f: f, shares: sh };
  }

  function updateLabels(idx) {
    var f = frameAt(idx), c = f.capacity, sh = sharesAt(idx);
    drawLabel(thermal.label, '火电 ' + fmt(c.thermal, 0) + ' 万千瓦', '#ff9aa6');
    drawLabel(hydro.label, '水电 ' + fmt(c.hydro, 0) + ' 万千瓦', '#8fc6ff');
    drawLabel(wind.label, '风电 ' + fmt(c.wind, 0) + ' 万千瓦', '#9df0c4');
    drawLabel(solar.label, '光伏 ' + fmt(c.solar, 0) + ' 万千瓦', '#ffcf7a');
    drawLabel(industry.label, '工业园 ' + fmt(sh[1], 1) + '%', '#c3b6ff');
    drawLabel(resident.label, '居民区 ' + fmt(sh[3], 1) + '%', '#dbe6f7');
    drawLabel(guian.label, '贵安 · 算力 ' + fmt(D.guian.eflops, 2) + ' EFLOPS', '#7ff3de');
    // 外送电量：官方只发布 2025 年全年值，其余年份不显示数值
    if (exportSign) {
      var y = String(f.key);
      if (y === '2025') {
        drawLabel(exportSign, '外送省外 ' + fmt(D.exportInfo.value2025, 1) + ' 亿千瓦时', '#ffcf7a');
      } else {
        drawLabel(exportSign, '外送省外 · 该年未发布', '#8fa0b8');
      }
    }
  }

  /* ---------------- 拾取 ---------------- */
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();
  var tipEl = document.getElementById('tip');
  function pick(e) {
    var rect = el.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(clickables, true);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      while (o && !o.userData.payload) o = o.parent;
      if (o && o.userData.payload) return o.userData.payload;
    }
    return null;
  }

  /* ---------------- 数据卡 ---------------- */
  function buildCard(p) {
    var idx = Math.round(state.idx);
    var f = frameAt(idx), c = f.capacity, sh = sharesAt(idx);
    if (p.kind === 'source') {
      var names = { thermal: '火电', hydro: '水电', wind: '风电', solar: '光伏' };
      var v = c[p.key];
      showCard({
        title: names[p.key],
        rows: [
          [f.label + ' 装机', fmt(v, 2) + ' 万千瓦'],
          ['占全省装机', fmt(v / c.total * 100, 1) + '%'],
          ['全省装机合计', fmt(c.total, 2) + ' 万千瓦'],
          ['火/水/风/光', [c.thermal, c.hydro, c.wind, c.solar].map(function (x) { return fmt(x, 0); }).join(' / ')]
        ],
        note: (c.windApprox ? '风电为推算值（三重印证：公报差额/2020年末官方值/2022增速反推）；' : '') + '装机为年末值；总装机与四类之和差额为并网储能等（生物质已含火电口径）。',
        src: f.source
      });
    } else if (p.kind === 'export') {
      var e = D.exportInfo;
      var rowList = [
        ['2025 年外送电量（全年）', fmt(e.value2025, 1) + ' 亿千瓦时（' + e.note2025 + '）'],
        ['2021 年外送电量（全年）', fmt(e.value2021, 2) + ' 亿千瓦时（' + e.note2021 + '）'],
        ['“十四五”累计外送', '约 ' + e.decade + ' 亿度'],
        ['黔电送粤 2023（全年）', fmt(e.qdy2023.value, 1) + ' 亿千瓦时（+' + e.qdy2023.growth + '%）'],
        ['黔电送粤 2024（截至12-18）', fmt(e.qdy2024.progress, 1) + ' 亿千瓦时'],
        ['通道', '西电东送 · 黔电送粤（贵州→广东）']
      ];
      showCard({
        title: '外送省外 · 特高压走廊',
        rows: rowList,
        note: '图中仅在 2025 年标注外送总量——其余年份官方未发布"外送省外"全年值（2023、2024 只有黔电送粤的分项或区间值）。'
          + '贵州是电力净输出省，用电量≠发电量；外送电量与省内用电分属不同口径。'
          + '另：2021 年值取自省能源局（全口径）、2025 年值取自行业协会（行业统计），两者发布主体与统计边界不同，两个同比分别来自各自口径，不可互相推基期、不可连算跨年增速。',
        src: 'S46《贵州电业》2026年第1期（2025 外送 748.2）；S18 省能源局（2021）；S07/S33 十四五发布会；S31/S32 省能源局（2024 黔电送粤）'
      });
    } else if (p.kind === 'load') {
      if (p.key === 'guian') {
        var g = D.guian;
        showCard({
          title: '贵安新区 · 算力负荷',
          rows: [
            ['2024→2025 用电', fmt(g.use2024, 2) + ' → ' + fmt(g.totalUse, 1) + ' 亿千瓦时（+' + g.growth + '%）'],
            ['东数西算集群用电', fmt(g.dcUse, 2) + ' 亿千瓦时（+' + g.dcGrowth + '%）'],
            ['占三产用电比重', g.dcShareOfTertiary + '%'],
            ['大型及以上数据中心', g.centers + ' 个（投运15个）'],
            ['算力规模·三时点', g.eflopsSeries.map(function (s) { return s.v + '（' + s.t + '）'; }).join(' → ') + ' EFLOPS'],
            ['规划机架 / 平均PUE', '超 ' + g.racks + ' 万架 / ' + g.pue]
          ],
          note: g.note,
          src: g.source
        });
        return;
      }
      var map = { primary: 0, secondary: 1, tertiary: 2, resident: 3 };
      var i = map[p.key];
      var names2 = ['第一产业', '第二产业', '第三产业', '城乡居民'];
      var rows = [
        [f.label + ' 占比', fmt(sh[i], 2) + '%'],
        [f.label + ' 全社会用电', fmt(f.total, 2) + ' 亿千瓦时' + (f.key === '2026H1' ? '（半年）' : '')]
      ];
      if (f.loadOfficial) {
        rows.unshift(['用电量', fmt(f.load[i].value, 2) + ' 亿千瓦时']);
        rows.push(['同比 / 结构', f.load[i].note]);
      } else {
        rows.push(['说明', '该年分产业绝对值官方仅部分发布，其余为插值示意']);
        if (f.extra) f.extra.forEach(function (x) { rows.push(x); });
      }
      showCard({
        title: names2[i],
        rows: rows,
        note: f.loadOfficial ? f.load[i].note : '体块占比：2023、2024 年三产/工业取官方绝对值反算，其余分项与 2025 年由 2022 年与 2026 上半年两个官方锚点线性插值，仅用于结构变化的视觉对照，不作为该年官方分产业数据引用。',
        src: f.source
      });
    }
  }

  el.addEventListener('pointerup', function (e) {
    if (ctrl.moved > 6) return;
    var p = pick(e);
    if (p) {
      buildCard(p);
      // 面板初始收起时，点装置自动展开
      panelEl.classList.remove('collapsed');
      panelToggleBtn.classList.remove('show');
    }
  });
  el.addEventListener('pointermove', function (e) {
    if (ctrl.drag) { tipEl.style.display = 'none'; return; }
    var p = pick(e);
    if (p) {
      var t = p.kind === 'source' ? '点击查看装机'
        : p.kind === 'export' ? '点击查看外送数据'
          : p.key === 'guian' ? '点击查看算力数据' : '点击查看用电数据';
      tipEl.textContent = t; tipEl.style.display = 'block';
      tipEl.style.left = (e.clientX + 14) + 'px';
      tipEl.style.top = (e.clientY + 12) + 'px';
      el.style.cursor = 'pointer';
    } else {
      tipEl.style.display = 'none'; el.style.cursor = 'grab';
    }
  });
  el.addEventListener('pointerleave', function () { tipEl.style.display = 'none'; });

  /* ---------------- 视角 ---------------- */
  var VIEWS = {
    iso:   { theta: Math.PI * 0.30, phi: Math.PI * 0.31, radius: 70, target: [0, 1.5, -5] },
    front: { theta: 0,              phi: Math.PI * 0.44, radius: 64, target: [0, 2.0, -4] },
    top:   { theta: Math.PI * 0.30, phi: 0.16,           radius: 72, target: [0, 0, -4] },
    guian: { theta: Math.PI * 0.18, phi: Math.PI * 0.34, radius: 30, target: [20, 2.6, -11] },
    reset: { theta: Math.PI * 0.30, phi: Math.PI * 0.31, radius: 70, target: [0, 1.5, -5] }
  };
  var anim = null;
  function goView(name, instant) {
    var v = VIEWS[name] || VIEWS.reset;
    var from = { theta: ctrl.theta, phi: ctrl.phi, radius: ctrl.radius, target: ctrl.target.clone() };
    var to = { theta: v.theta, phi: v.phi, radius: v.radius, target: new THREE.Vector3(v.target[0], v.target[1], v.target[2]) };
    if (instant) {
      ctrl.theta = to.theta; ctrl.phi = to.phi; ctrl.radius = to.radius; ctrl.target.copy(to.target);
      updateCamera(); return;
    }
    var t0 = performance.now(), dur = 640;
    anim = function (now) {
      var q = Math.min(1, (now - t0) / dur), e2 = 1 - Math.pow(1 - q, 3);
      ctrl.theta = lerp(from.theta, to.theta, e2);
      ctrl.phi = lerp(from.phi, to.phi, e2);
      ctrl.radius = lerp(from.radius, to.radius, e2);
      ctrl.target.lerpVectors(from.target, to.target, e2);
      updateCamera();
      if (q >= 1) anim = null;
    };
  }

  /* ---------------- 逐年统计图（3 张） ---------------- */
  var chartHit = { total: [], cap: [], growth: [] };
  function fitCanvas(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth || 200, h = cv.clientHeight || 110;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }
  function drawBars(cvId, labels, values, approx, half, maxV, hl, key, color) {
    var cv = document.getElementById(cvId);
    if (!cv || !cv.clientWidth) return;
    var o = fitCanvas(cv), ctx = o.ctx, w = o.w, h = o.h;
    var padL = 30, padB = 24, padT = 9, padR = 5;
    var items = labels.map(function (l, i) { return { label: l, value: values[i], approx: approx[i], year: i }; });
    if (half) items.push({ label: half.label, value: half.value, half: true, year: labels.length });
    var cw = (w - padL - padR) / items.length;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(157,177,208,.14)';
    ctx.fillStyle = '#9db1d0';
    ctx.font = '9px "Microsoft YaHei",sans-serif';
    ctx.textAlign = 'right';
    [0, maxV / 2, maxV].forEach(function (v) {
      var y = padT + (1 - v / maxV) * (h - padT - padB);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillText(Math.round(v), padL - 4, y + 3);
    });
    chartHit[key] = [];
    items.forEach(function (it, i) {
      var x = padL + i * cw + cw * 0.2, bw = cw * 0.6;
      var bh = (it.value / maxV) * (h - padT - padB);
      var y = h - padB - bh;
      if (it.half) {
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, bw, bh); ctx.clip();
        ctx.fillStyle = 'rgba(41,230,200,.30)'; ctx.fillRect(x, y, bw, bh);
        ctx.strokeStyle = 'rgba(41,230,200,.8)'; ctx.lineWidth = 1;
        for (var s = -bh; s < bw + bh; s += 5) {
          ctx.beginPath(); ctx.moveTo(x + s, y + bh); ctx.lineTo(x + s + bh, y); ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = (i === hl) ? color : 'rgba(74,168,255,.55)';
        ctx.fillRect(x, y, bw, bh);
        if (it.approx) {
          ctx.strokeStyle = 'rgba(255,181,71,.9)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + bw, y); ctx.stroke();
        }
      }
      if (i === hl) {
        ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 1.5;
        ctx.strokeRect(x - 1, y - 1, bw + 2, bh + 2);
      }
      ctx.fillStyle = '#eaf2ff';
      ctx.font = '9px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(it.half ? '半年' : fmt(it.value, 0), x + bw / 2, y - 3);
      ctx.fillStyle = '#9db1d0';
      var lines = String(it.label).split('\n');
      lines.forEach(function (ln, k) { ctx.fillText(ln, x + bw / 2, h - padB + 10 + k * 9); });
      chartHit[key].push({ x: x, w: bw, year: it.year });
    });
  }
  function drawCapChart(hl) {
    var cv = document.getElementById('cvCap');
    if (!cv || !cv.clientWidth) return;
    var o = fitCanvas(cv), ctx = o.ctx, w = o.w, h = o.h;
    var d = D.charts.capacity;
    var padL = 30, padB = 22, padT = 18, padR = 5;
    var cw = (w - padL - padR) / d.labels.length;
    var maxV = 12000;
    ctx.clearRect(0, 0, w, h);
    // 图例
    d.series.forEach(function (se, i) {
      ctx.fillStyle = se.color;
      ctx.fillRect(padL + 2 + i * 54, 4, 8, 8);
      ctx.fillStyle = '#9db1d0';
      ctx.font = '9px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(se.name, padL + 13 + i * 54, 12);
    });
    ctx.strokeStyle = 'rgba(157,177,208,.14)'; ctx.fillStyle = '#9db1d0';
    ctx.font = '9px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'right';
    [0, 6000, 12000].forEach(function (v) {
      var y = padT + (1 - v / maxV) * (h - padT - padB);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillText(v, padL - 4, y + 3);
    });
    chartHit.cap = [];
    d.labels.forEach(function (lb, i) {
      var x = padL + i * cw + cw * 0.2, bw = cw * 0.6, base = h - padB;
      chartHit.cap.push({ x: x, w: bw, year: i });
      d.series.forEach(function (se) {
        var bh = (se.values[i] / maxV) * (h - padT - padB);
        ctx.fillStyle = se.color; ctx.globalAlpha = (i === hl) ? 1 : 0.55;
        ctx.fillRect(x, base - bh, bw, bh); ctx.globalAlpha = 1;
        base -= bh;
      });
      if (i === hl) {
        var totalH = (d.series.reduce(function (a, s2) { return a + s2.values[i]; }, 0) / maxV) * (h - padT - padB);
        ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 1.5;
        ctx.strokeRect(x - 1, h - padB - totalH - 1, bw + 2, totalH + 2);
      }
      ctx.fillStyle = '#9db1d0'; ctx.font = '9px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(lb, x + bw / 2, h - padB + 12);
    });
  }
  function drawCharts(hl) {
    var ct = D.charts.total;
    drawBars('cvTotal', ct.labels, ct.values, ct.approx, ct.half, 2300, hl, 'total', 'rgba(41,230,200,.95)');
    drawCapChart(hl);
    var cg = D.charts.growth;
    drawBars('cvGrowth', cg.labels, cg.values, cg.approx, cg.half, 12, hl, 'growth', 'rgba(255,181,71,.95)');
  }

  /* ---------------- UI ---------------- */
  var periodTag = document.getElementById('periodTag');
  var timeEl = document.getElementById('time');
  var yearsBox = document.getElementById('years');
  var flowOn = true, labelsOn = true;

  D.frames.forEach(function (f, i) {
    var b = document.createElement('button');
    b.className = 'ybtn' + (i === 0 ? ' on' : '');
    b.textContent = (f.key === '2026H1') ? '2026H1' : f.key;
    b.dataset.idx = i;
    yearsBox.appendChild(b);
  });
  var yearBtns = Array.prototype.slice.call(yearsBox.querySelectorAll('.ybtn'));

  function applyYear(idx) {
    idx = Math.max(0, Math.min(D.frames.length - 1, Math.round(idx)));
    state.idx = idx;
    var f = D.frames[idx];
    updateScene(idx);
    updateLabels(idx);
    periodTag.textContent = f.label;
    timeEl.value = idx;
    yearBtns.forEach(function (b, i) { b.classList.toggle('on', i === idx); });
    drawCharts(idx);
    boardAnim = { from: boardValue, to: f.total, t0: performance.now() };
  }

  timeEl.addEventListener('input', function () { applyYear(parseFloat(timeEl.value)); });
  yearBtns.forEach(function (b) {
    b.addEventListener('click', function () { applyYear(parseInt(b.dataset.idx, 10)); });
  });
  document.querySelectorAll('.vbtn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.vbtn').forEach(function (x) { x.classList.remove('on'); });
      if (b.dataset.view !== 'reset') b.classList.add('on');
      goView(b.dataset.view);
    });
  });
  document.getElementById('flow').addEventListener('change', function (e) {
    flowOn = e.target.checked;
    flows.forEach(function (f) { f.solid.visible = flowOn; f.flowMesh.visible = flowOn; });
  });
  document.getElementById('labels').addEventListener('change', function (e) {
    labelsOn = e.target.checked;
    labelGroup.visible = labelsOn;
    yearBoard.visible = labelsOn;
    [thermal, hydro, wind, solar, industry, resident, guian].forEach(function (o) {
      if (o.label) o.label.visible = labelsOn;
    });
  });
  document.getElementById('chartToggle').addEventListener('click', function () {
    var box2 = document.getElementById('charts');
    box2.classList.toggle('min');
    this.textContent = box2.classList.contains('min') ? '展开' : '收起';
    // 展开有 0.25s 过渡，等宽度稳定后再重绘，否则画布位图会被拉伸（“变胖”）
    if (!box2.classList.contains('min')) {
      setTimeout(function () { drawCharts(state.idx); }, 300);
    }
  });

  /* 面板宽度变化（展开/收起、窗口缩放、响应式断点）时重绘，保证画布位图与 CSS 尺寸一致 */
  (function () {
    var box = document.getElementById('charts');
    if (!box || !window.ResizeObserver) return;
    var timer = null, lastW = box.clientWidth;
    var ro = new ResizeObserver(function () {
      var w = box.clientWidth;
      if (Math.abs(w - lastW) < 2) return;   // 忽略亚像素抖动
      lastW = w;
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!box.classList.contains('min')) drawCharts(state.idx);
      }, 70);
    });
    ro.observe(box);
  })();

  /* ---- 数据卡 / 面板折叠 ---- */
  var cardFoldBtn = document.getElementById('cardFold');
  var panelEl = document.getElementById('panel');
  var panelToggleBtn = document.getElementById('panelToggle');
  cardFoldBtn.addEventListener('click', function () {
    var folded = cardEl.classList.toggle('folded');
    this.textContent = folded ? '+' : '−';
    this.title = folded ? '展开数据卡' : '收起数据卡';
  });
  document.getElementById('panelFold').addEventListener('click', function () {
    panelEl.classList.add('collapsed');
    panelToggleBtn.classList.add('show');
  });
  panelToggleBtn.addEventListener('click', function () {
    panelEl.classList.remove('collapsed');
    panelToggleBtn.classList.remove('show');
  });
  function bindChartClick(cvId, key) {
    var cv = document.getElementById(cvId);
    if (!cv) return;
    cv.addEventListener('click', function (e) {
      var rect = cv.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var hit = chartHit[key].filter(function (h2) { return x >= h2.x - 4 && x <= h2.x + h2.w + 4; })[0];
      if (hit) applyYear(hit.year);
    });
  }
  bindChartClick('cvTotal', 'total');
  bindChartClick('cvCap', 'cap');
  bindChartClick('cvGrowth', 'growth');

  function bindChartHover(cvId, key, fmtFn) {
    var cv = document.getElementById(cvId);
    if (!cv) return;
    cv.addEventListener('mousemove', function (e) {
      var rect = cv.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var hit = chartHit[key].filter(function (h2) { return x >= h2.x - 4 && x <= h2.x + h2.w + 4; })[0];
      if (hit) {
        tipEl.textContent = fmtFn(hit.year);
        tipEl.style.display = 'block';
        tipEl.style.left = (e.clientX + 12) + 'px';
        tipEl.style.top = (e.clientY + 10) + 'px';
      } else tipEl.style.display = 'none';
    });
    cv.addEventListener('mouseleave', function () { tipEl.style.display = 'none'; });
  }
  bindChartHover('cvTotal', 'total', function (y) {
    var ct = D.charts.total;
    if (y >= ct.labels.length) return '2026 上半年：' + fmt(ct.half.value, 1) + ' 亿千瓦时（半年口径）';
    return ct.labels[y] + '：' + fmt(ct.values[y], 2) + ' 亿千瓦时';
  });
  bindChartHover('cvCap', 'cap', function (y) {
    var cc = D.charts.capacity;
    var total = cc.series.reduce(function (a, s2) { return a + s2.values[y]; }, 0);
    return cc.labels[y] + '：装机 ' + fmt(total, 1) + ' 万千瓦（' +
      cc.series.map(function (s2) { return s2.name + fmt(s2.values[y], 0); }).join(' / ') + '）';
  });
  bindChartHover('cvGrowth', 'growth', function (y) {
    var cg = D.charts.growth;
    if (y >= cg.labels.length) return '2026 上半年：+' + cg.half.value + '%（半年口径）';
    return cg.labels[y] + '：+' + cg.values[y] + '%' + (cg.approx[y] ? '（推算值）' : '');
  });

  document.getElementById('autoRot').addEventListener('change', function (e) {
    autoRotate = e.target.checked;
  });
  document.getElementById('demo').addEventListener('change', function (e) {
    if (e.target.checked) {
      if (demoTimer) clearInterval(demoTimer);
      // 演示播放固定从 2021 年起，按年推进
      demoIdx = 0;
      applyYear(0);
      demoTimer = setInterval(function () {
        demoIdx = (demoIdx + 1) % D.frames.length;
        applyYear(demoIdx);
      }, 2400);
    } else if (demoTimer) {
      clearInterval(demoTimer);
      demoTimer = null;
    }
  });
  document.getElementById('caveat').textContent = D.caveat;

  /* ---------------- 夜景模式 ---------------- */
  var nightMode = false;
  function setNight(on) {
    nightMode = on;
    scene.background.set(on ? 0x04070d : 0x0b1220);
    scene.fog.color.set(on ? 0x04070d : 0x0b1220);
    hemi.intensity = on ? 0.22 : 0.95;
    dl.intensity = on ? 0.16 : 0.85;
    dl2.intensity = on ? 0.10 : 0.30;
    moon.intensity = on ? 0.8 : 0;   // 淡蓝月光：冷色轮廓
    // 提升自发光材质（厂房窗、机柜、警示灯等），让灯光在暗环境中更突出
    scene.traverse(function (o) {
      if (o.isMesh && o.material && o.material.emissive) {
        if (o.material.userData.baseEI === undefined) {
          o.material.userData.baseEI = o.material.emissiveIntensity;
        }
        o.material.emissiveIntensity = on ? o.material.userData.baseEI * 2.6 : o.material.userData.baseEI;
      }
    });
  }
  document.getElementById('night').addEventListener('change', function (e) {
    setNight(e.target.checked);
  });

  /* ---------------- 初始化 ---------------- */
  // 从序幕带入年份：index3d.html?y=2025 或 window.__SB_YEAR（内嵌沙盘时用）
  var initIdx = 0;
  (function () {
    var m = /[?&]y=([^&]+)/.exec(location.search);
    var want = window.__SB_YEAR || (m ? decodeURIComponent(m[1]) : null);
    if (!want) return;
    for (var i = 0; i < D.frames.length; i++) {
      if (String(D.frames[i].key) === String(want)) { initIdx = i; break; }
    }
  })();
  applyYear(initIdx);
  goView('iso', true);
  setTimeout(function () { drawCharts(state.idx); }, 120);

  /* ---------------- 循环 ---------------- */
  var clock = new THREE.Clock();
  var autoRotate = false, demoTimer = null, demoIdx = 0;
  var boardValue = 0, boardAnim = null, lastBoardDraw = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    clock.getDelta();
    if (anim) anim(now);

    if (flowOn) {
      var tSec = now * 0.001;
      for (var i = 0; i < flows.length; i++) {
        flows[i].mat.uniforms.uTime.value = tSec;
      }
    }

    // 风机：叶片旋转（各台转速与初始相位不同，模拟风速差异）
    wind.rotors.forEach(function (r, i) {
      r.rotation.z += 0.006 + i * 0.0014;
    });

    // 火电烟羽：随烟囱高度上移、上下飘动、透明度脉动
    var hTnow = thermal.bars.length ? thermal.bars[0].scale.y : 6;
    thermal.smokes.forEach(function (s, i) {
      s.position.y = hTnow + 1.0 + Math.sin(now * 0.0012 + i * 1.7) * 0.16;
      s.material.opacity = 0.09 + Math.abs(Math.sin(now * 0.0016 + i)) * 0.05;
    });
    // 烟囱航空警示灯闪烁
    thermal.warnLights.forEach(function (w, i) {
      w.material.opacity = 0.35 + Math.abs(Math.sin(now * 0.004 + i * 1.3)) * 0.65;
    });

    // 水面微动
    hydro.waters.forEach(function (w, i) {
      w.position.y = (i === 0 ? 0.05 : 0.04) + Math.sin(now * 0.0011 + i * 2.1) * 0.02;
    });

    // 泄洪水流
    if (hydro.flood) hydro.flood.scale.z = 0.5 + Math.sin(now * 0.002) * 0.12;

    // 水轮机转轮旋转 + 尾水漩涡
    if (hydro.wheel) hydro.wheel.rotation.x += 0.055;
    if (hydro.swirl) hydro.swirl.rotation.z += 0.012;

    // 居民窗灯闪烁
    if (resident.wins && resident.wins.material) {
      resident.wins.material.opacity = 0.72 + Math.sin(now * 0.0023) * 0.22;
    }

    // 外送线路上流动的电流点
    for (var si = 0; si < exportSparks.length; si++) {
      var sp = exportSparks[si];
      var u2 = ((now * 0.00018) + sp.userData.phase) % 1;
      sp.position.set(2 + sp.userData.off, [10.0, 11.0, 12.0][sp.userData.arm], -17 + u2 * -15);
    }

    // 贵安脉冲
    if (guian.pulse.length) {
      var ph = (now % 2400) / 2400;
      guian.pulse[0].scale.setScalar(1 + ph * 0.5);
      guian.pulse[0].material.opacity = 0.5 * (1 - ph);
      guian.pulse[1].scale.setScalar(0.6 + ((ph + 0.5) % 1) * 0.45);
      guian.pulse[1].material.opacity = 0.38 * (1 - ((ph + 0.5) % 1));
    }
    // 贵安冷却风扇旋转 + 机柜灯带呼吸
    guian.fans.forEach(function (fn, i) {
      if (i % 3 !== 0) fn.rotation.y += 0.06;   // 十字叶片旋转
    });
    if (guian.leds) guian.leds.material.opacity = 0.45 + Math.abs(Math.sin(now * 0.003)) * 0.5;

    // 年份数据牌：数字滚动
    if (boardAnim) {
      var p2 = Math.min(1, (now - boardAnim.t0) / 520);
      var e3 = 1 - Math.pow(1 - p2, 3);
      boardValue = boardAnim.from + (boardAnim.to - boardAnim.from) * e3;
      if (now - lastBoardDraw > 55) {
        drawBoard(yearBoard, frameAt(state.idx).label + ' · 全社会用电', fmt(boardValue, 2) + ' 亿千瓦时', '#eaf2ff');
        lastBoardDraw = now;
      }
      if (p2 >= 1) {
        boardAnim = null;
        boardValue = frameAt(state.idx).total;
        drawBoard(yearBoard, frameAt(state.idx).label + ' · 全社会用电', fmt(boardValue, 2) + ' 亿千瓦时', '#eaf2ff');
      }
    }

    // 自动旋转（演示用）
    if (autoRotate && !ctrl.drag) { ctrl.theta += 0.0016; updateCamera(); }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    drawCharts(state.idx);
  });

  setTimeout(function () {
    var ld = document.getElementById('loading');
    ld.classList.add('hide');
    setTimeout(function () { ld.style.display = 'none'; }, 450);
  }, 320);

  /* ---------- 默认开启：自动旋转 + 逐年演示播放 ---------- */
  (function () {
    var ar = document.getElementById('autoRot');
    if (ar && !ar.checked) { ar.checked = true; ar.dispatchEvent(new Event('change')); }
    var dm = document.getElementById('demo');
    if (dm && !dm.checked) { dm.checked = true; dm.dispatchEvent(new Event('change')); }
  })();
})();
