/* Lawgic Space: isometrico navegable + modo caminar. Plano (x, y) -> three (x, z), altura en Y. */
(function () {
  const T = 0.15, CUT = 1.2, LOW = 0.9, HC = 5.35, HS = 7.12;
  const t1 = { len: 25, w: 1.8 }, t2 = { len: 22, w: 2.0 };
  const X0 = 47, X1 = X0 + 10.36, Y0 = -0.5, Y1 = Y0 + 11.03, YC = (Y0 + Y1) / 2;
  const BX0 = 25 - 8.35, BX1 = 25, BY0 = -4.87, DIV = BX0 + 3.3;
  const DOOR_B = [BX0 + 1.7, BX0 + 2.6], DOOR_P = [BX1 - 1.1, BX1 - 0.2];
  const PATIO = 3.2, SD = [PATIO + 0.35, PATIO + 2.55];
  // 50 sillas: 5 filas de 10, en dos bloques de 5 con pasillo central
  const FILA = { paso: 1.0, fondo: 0.5, atras: 1.25, asiento: 0.62, porLado: 5, pasillo: 1.4 };
  const ROWS = [0, 1, 2, 3, 4].map((i) => X0 + FILA.atras + i * FILA.paso);
  const BLOCKS = [YC - FILA.pasillo / 2 - FILA.porLado * FILA.asiento, YC + FILA.pasillo / 2];

  const canvas = document.getElementById("view");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (error) { document.getElementById("nogl").hidden = false; return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0e0e0e, 1);
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 0.62));
  const sun = new THREE.DirectionalLight(0xffffff, 0.55); sun.position.set(-30, 60, 40); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.22); fill.position.set(40, 30, -30); scene.add(fill);

  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const MAT = { board: lam(0x161616), floor: lam(0x1f1f1f), wall: lam(0x282828), tall: lam(0x2d2d2d), obj: lam(0x343434), hi: lam(0x444444), dark: lam(0x121212),
    wood: lam(0x8a6a45), wood2: lam(0x6f5334), pot: lam(0xb9b2a4), panel: lam(0x15130f), chair: lam(0x101010), leaf: lam(0x3f6145), tile: lam(0x36503f), lit: new THREE.MeshBasicMaterial({ color: 0xfff1dc }), warm: new THREE.MeshBasicMaterial({ color: 0xffc27a }) };
  const EDGE = { lo: new THREE.LineBasicMaterial({ color: 0x4a4a4a }), mid: new THREE.LineBasicMaterial({ color: 0x767676 }), hi: new THREE.LineBasicMaterial({ color: 0xd0d0d0 }) };

  const always = new THREE.Group(), cutG = new THREE.Group(), fullG = new THREE.Group();
  scene.add(always, cutG, fullG);
  function box(g, x0, x1, y0, y1, z0, z1, mat, edge) {
    const geo = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0);
    const mesh = new THREE.Mesh(geo, mat || MAT.wall);
    mesh.position.set((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2);
    if (edge !== false) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge || EDGE.mid));
    g.add(mesh);
    return mesh;
  }
  function cyl(g, x, y, r, z0, h, mat, edge, seg) {
    const geo = new THREE.CylinderGeometry(r, r, h, seg || 20);
    const mesh = new THREE.Mesh(geo, mat || MAT.obj);
    mesh.position.set(x, z0 + h / 2, y);
    if (edge !== false) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edge || EDGE.mid));
    g.add(mesh);
    return mesh;
  }
  // muro: version cortada (isometrico) y version completa (caminar)
  function wall(x0, x1, y0, y1, hCut, hFull, mat) {
    box(cutG, x0, x1, y0, y1, 0, hCut, mat || MAT.wall, EDGE.mid);
    box(fullG, x0, x1, y0, y1, 0, hFull, mat || MAT.wall, EDGE.mid);
  }
  // muro a lo largo de x con vanos [a, b, alto]
  function wallX(y0, y1, xa, xb, openings, hCut, hFull) {
    let x = xa;
    const ops = openings.slice().sort((p, q) => p[0] - q[0]);
    for (const [a, b, h] of ops) {
      if (a > x) wall(x, a, y0, y1, typeof hCut === "function" ? hCut(x, a) : hCut, hFull);
      box(fullG, a, b, y0, y1, h, hFull, MAT.wall, EDGE.mid);
      for (const px of [a, b - 0.08]) box(always, px, px + 0.08, y0 - 0.01, y1 + 0.01, 0, h, MAT.obj, EDGE.mid);
      box(cutG, a, b, y0 - 0.01, y1 + 0.01, h, h + 0.12, MAT.obj, EDGE.mid);
      x = b;
    }
    if (xb > x) wall(x, xb, y0, y1, typeof hCut === "function" ? hCut(x, xb) : hCut, hFull);
  }

  // ---------- base
  {
    const P = [[-2, -1.6], [BX0 - 1.8, -1.6], [BX0 - 1.8, BY0 - 1.8], [BX1 + 1.8, BY0 - 1.8], [BX1 + 1.8, -1.6], [X0 - 1.7, -1.6], [X0 - 1.7, Y0 - 2], [X1 + 2, Y0 - 2], [X1 + 2, Y1 + 2], [X0 - 1.7, Y1 + 2], [X0 - 1.7, 4], [-2, 4]];
    const shape = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, MAT.board);
    mesh.rotation.x = Math.PI / 2; mesh.position.y = -0.05;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), EDGE.mid));
    always.add(mesh);
  }
  const floors = [];
  const floor = (x0, x1, y0, y1) => floors.push(box(always, x0, x1, y0, y1, -0.05, 0, MAT.floor, EDGE.lo));
  floor(0, t1.len, 0, t1.w); floor(t1.len, X0, 0, t2.w); floor(BX0, BX1, BY0, -T); floor(X0, X1, Y0, Y1);

  // ---------- pasillo y remate
  const zoneCut = (a, b) => (a >= BX0 - 0.01 && b <= BX1 + 0.01 ? LOW : CUT);
  wallX(-T, 0, -T, BX0 - T, [[SD[0], SD[1], 2.4]], CUT, HC);
  wallX(-T, 0, BX0, BX1, [[DOOR_B[0], DOOR_B[1], 2.1], [DOOR_P[0], DOOR_P[1], 2.1]], LOW, HC);
  wallX(-T, 0, BX1 + T, X0 - T, [], CUT, HC);
  wall(-T, t1.len - T, t1.w, t1.w + T, CUT, HC);
  wall(t1.len - T, t1.len, t1.w, t2.w + T, CUT, HC);
  wall(t1.len, X0 - T, t2.w, t2.w + T, CUT, HC);
  wall(-T, 0, 0, t1.w, CUT, HS);
  // el vano lateral no esta mapeado del otro lado: se cierra con un panel oscuro
  box(always, SD[0] + 0.08, SD[1] - 0.08, -T - 0.04, -T, 0, 2.4, MAT.dark, EDGE.lo);
  for (const y of [0, t1.w - 0.1]) box(always, PATIO, PATIO + 0.12, y, y + 0.1, 0, 2.4, MAT.obj, EDGE.mid);
  box(always, PATIO - 0.1, PATIO + 0.25, 0, t1.w, 2.4, 2.8, MAT.obj, EDGE.mid);
  {
    const yc = t1.w / 2;
    box(always, 0, 1.25, 0, t1.w, 0, 0.2, MAT.obj, EDGE.mid);
    const half = (r, h, z0, mat, sy) => {
      const geo = new THREE.CylinderGeometry(r, r, h, 28, 1, false, 0, Math.PI);
      const mesh = new THREE.Mesh(geo, mat); mesh.position.set(0.08, z0 + h / 2, yc); mesh.scale.z = sy;
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), EDGE.mid)); always.add(mesh);
    };
    half(1.1, 0.08, 0.5, MAT.wood, 0.78);
    for (const y of [0.35, t1.w - 0.35]) box(always, 0.95, 1.05, y - 0.04, y + 0.04, 0.2, 0.5, MAT.obj, EDGE.lo);
    half(0.84, 0.66, 0.2, MAT.tile, 0.88);
    cyl(always, 0.32, yc, 0.05, 0.86, 2.0, MAT.wood, EDGE.lo, 8);
    const leaf = (x, y, z, r) => { const geo = new THREE.IcosahedronGeometry(r, 1); const m = new THREE.Mesh(geo, MAT.leaf); m.position.set(x, z, y); always.add(m); };
    [[0.32, yc, 3.9, 0.45], [0.2, yc - 0.42, 3.3, 0.42], [0.5, yc + 0.4, 3.35, 0.44], [0.3, yc + 0.05, 3.05, 0.48], [0.55, yc - 0.2, 2.7, 0.38], [0.22, yc + 0.38, 2.6, 0.35], [0.4, yc - 0.05, 4.35, 0.3]].forEach((l) => leaf.apply(null, l));
    [[0.3, yc - 0.4, 1.0, 0.2], [0.55, yc + 0.1, 0.98, 0.16], [0.3, yc + 0.45, 1.0, 0.19]].forEach((l) => leaf.apply(null, l));
    for (const y of [yc - 0.35, yc + 0.35]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), MAT.lit); m.position.set(0.5, 0.9, y); always.add(m); }
  }

  // ---------- banos y cabina de podcast
  wall(BX0 - T, BX1 + T, BY0 - T, BY0, CUT, HC);
  wall(BX0 - T, BX0, BY0, 0, CUT, HC);
  wall(BX1, BX1 + T, BY0, 0, CUT, HC);
  wall(DIV, DIV + 0.12, BY0, -T, LOW, HC);
  const yAcc = BY0 + 1.8;
  wallX(yAcc, yAcc + 0.07, BX0, DIV, [[BX0 + 1.75, BX0 + 2.75, 2.1]], LOW, 2.6);
  const wc = (x, y) => { box(always, x - 0.38, x - 0.2, y - 0.2, y + 0.2, 0, 0.8, MAT.hi, EDGE.mid); cyl(always, x, y, 0.19, 0, 0.4, MAT.hi, EDGE.mid, 16); };
  for (const [a, b] of [[-T - 1.35, -T], [-T - 2.75, -T - 1.4]]) {
    wall(BX0, BX0 + 1.3, a - 0.05, a, LOW, 2.4, MAT.panel);
    wall(BX0 + 1.3, BX0 + 1.35, a, a + 0.55, LOW, 2.4, MAT.panel);
    box(fullG, BX0, BX0 + 0.03, a, b, 0, 1.1, MAT.panel, EDGE.lo);
    box(fullG, BX0 + 0.03, BX0 + 0.05, a, b, 1.1, 1.13, MAT.warm, false);
    wc(BX0 + 0.45, (a + b) / 2);
  }
  wc(BX0 + 0.45, BY0 + 0.75);
  box(always, BX0 + 0.1, BX0 + 0.9, BY0, BY0 + 0.06, 0.8, 0.9, MAT.hi, EDGE.lo);
  box(always, DIV - 0.5, DIV, BY0 + 0.2, BY0 + 0.75, 0.65, 0.8, MAT.hi, EDGE.mid);
  box(always, DIV - 0.5, DIV, -T - 2.6, -T - 0.7, 0, 0.85, MAT.obj, EDGE.mid);
  for (const y of [-T - 1.2, -T - 2.1]) cyl(always, DIV - 0.25, y, 0.17, 0.85, 0.02, MAT.hi, EDGE.hi, 16);
  const pcx = (DIV + 0.12 + BX1) / 2, pcy = (BY0 - T) / 2;
  box(always, pcx - 0.45, pcx + 0.45, pcy - 1, pcy + 1, 0.7, 0.76, MAT.hi, EDGE.hi);
  for (const [dx, dy] of [[-0.25, -0.8], [0.25, 0.8]]) box(always, pcx + dx - 0.05, pcx + dx + 0.05, pcy + dy - 0.05, pcy + dy + 0.05, 0, 0.7, MAT.obj, EDGE.lo);
  for (const sx of [-0.85, 0.85]) for (const sy of [-0.5, 0.5]) cyl(always, pcx + sx, pcy + sy, 0.2, 0, 0.45, MAT.obj, EDGE.mid, 16);
  for (const sx of [-0.2, 0.2]) for (const sy of [-0.5, 0.5]) { cyl(always, pcx + sx, pcy + sy, 0.02, 0.76, 0.3, MAT.hi, false, 6); const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), MAT.lit); m.position.set(pcx + sx, 1.08, pcy + sy); always.add(m); }

  // ---------- salon: cada muro tiene version cortada y version alta
  const salonWalls = [];
  function salonWall(nx, ny, build) {
    const cut = new THREE.Group(), tall = new THREE.Group();
    scene.add(cut, tall);
    build(cut, CUT); build(tall, HS);
    salonWalls.push({ nx, ny, cut, tall });
  }
  const tallMat = MAT.tall;
  salonWall(0, 1, (g, h) => box(g, X0 - T, X1 + T, Y0 - T, Y0, 0, h, tallMat, h > 2 ? EDGE.hi : EDGE.mid));
  salonWall(0, -1, (g, h) => box(g, X0 - T, X1 + T, Y1, Y1 + T, 0, h, tallMat, h > 2 ? EDGE.hi : EDGE.mid));
  salonWall(-1, 0, (g, h) => box(g, X1, X1 + T, Y0, Y1, 0, h, h > 2 ? MAT.dark : tallMat, h > 2 ? EDGE.hi : EDGE.mid));
  salonWall(1, 0, (g, h) => {
    const e = h > 2 ? EDGE.hi : EDGE.mid;
    box(g, X0 - T, X0, Y0, 0, 0, h, tallMat, e);
    box(g, X0 - T, X0, t2.w, Y1, 0, h, tallMat, e);
    if (h > 2.4) box(g, X0 - T, X0, 0, t2.w, 2.3, h, tallMat, e);
  });
  for (const y of [0, t2.w - 0.1]) box(always, X0 - T - 0.01, X0 + 0.01, y, y + 0.1, 0, 2.3, MAT.obj, EDGE.mid);
  // escenario segun los renders: respaldo de madera con alas, base de duelas, tiras de luz, tarima y dos plantas
  {
    const W = 3.4, bx = X1 - 0.5;
    box(always, bx, X1 - 0.03, YC - W, YC + W, 1.0, 5.2, MAT.wood, EDGE.mid);
    for (const sgn of [-1, 1]) {
      const geo = new THREE.BoxGeometry(0.12, 4.2, 1.15);
      const wing = new THREE.Mesh(geo, MAT.wood);
      wing.position.set(bx - 0.33, 3.1, YC + sgn * (W + 0.44)); wing.rotation.y = sgn * 0.62;
      wing.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), EDGE.mid)); always.add(wing);
      box(always, bx - 0.03, bx, YC + sgn * W - 0.03, YC + sgn * W + 0.03, 1.0, 5.2, MAT.lit, false);
    }
    box(always, bx - 0.03, bx, YC - W, YC + W, 5.2, 5.25, MAT.lit, false);
    box(always, X1 - 0.62, X1 - 0.03, YC - 3.95, YC + 3.95, 0, 1.0, MAT.wood, EDGE.mid);
    box(always, X1 - 0.66, X1 - 0.62, YC - 3.95, YC + 3.95, 0.97, 1.0, MAT.lit, false);
    const slat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.9, 0.05), MAT.wood2, 66);
    const sm = new THREE.Matrix4();
    for (let i = 0; i < 66; i++) { sm.makeTranslation(X1 - 0.64, 0.47, YC - 3.9 + i * 0.12); slat.setMatrixAt(i, sm); }
    always.add(slat);
    box(always, X1 - 2.66, X1 - 0.66, YC - 3, YC + 3, 0, 0.32, MAT.wood, EDGE.mid);
    box(always, bx - 0.1, bx, YC - 2.5, YC + 2.5, 1.2, 4.2, MAT.dark, EDGE.hi);
    const cv = document.createElement("canvas"); cv.width = 1250; cv.height = 750;
    const cx = cv.getContext("2d");
    const paint = (img) => {
      const g = cx.createLinearGradient(0, 0, 0, 750); g.addColorStop(0, "#0c2a26"); g.addColorStop(1, "#061512");
      cx.fillStyle = g; cx.fillRect(0, 0, 1250, 750);
      cx.strokeStyle = "rgba(255,255,255,.05)"; cx.lineWidth = 2;
      for (let x = 125; x < 1250; x += 125) { cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, 750); cx.stroke(); }
      for (let y = 125; y < 750; y += 125) { cx.beginPath(); cx.moveTo(0, y); cx.lineTo(1250, y); cx.stroke(); }
      if (img) { const w = 520, h = (w * 442) / 1911; cx.drawImage(img, 625 - w / 2, 330 - h / 2, w, h); }
      cx.fillStyle = "#8fd8c0"; cx.fillRect(455, 420, 340, 3);
      cx.fillStyle = "#b8e6d6"; cx.font = "600 26px ui-sans-serif, system-ui, sans-serif"; cx.textAlign = "center";
      cx.fillText("DERECHO  ·  TECNOLOGÍA  ·  COMUNIDAD", 625, 470);
    };
    paint(null);
    const tex = new THREE.CanvasTexture(cv);
    const img = new Image();
    img.onload = () => { paint(img); tex.needsUpdate = true; dirty = true; };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(document.getElementById("logo-src").innerHTML.trim().split('fill="black"').join('fill="#FFFFFF"'));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(4.94, 2.94), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(bx - 0.105, 2.7, YC); face.rotation.y = -Math.PI / 2; always.add(face);
    for (const sgn of [-1, 1]) {
      const py = YC + sgn * 4.55, px = X1 - 0.75;
      cyl(always, px, py, 0.28, 0, 0.55, MAT.pot, EDGE.mid, 18);
      cyl(always, px, py, 0.035, 0.55, 0.7, MAT.wood, false, 6);
      [[0, 0, 1.45, 0.34], [0.12, -0.1, 1.8, 0.3], [-0.1, 0.12, 1.75, 0.28], [0.02, 0.05, 2.1, 0.26], [-0.05, -0.12, 1.25, 0.24]].forEach(([dx, dy, z, r]) => {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), MAT.leaf); m.position.set(px + dx, z, py + dy); m.scale.y = 0.72; always.add(m);
      });
    }
  }
  // ---------- acomodos del salon: cada uno es un grupo con sus sillas, mesas y obstaculos
  const CONFIGS = {};
  // cada silla: [centro x, centro y, angulo hacia donde mira] (0 = hacia la pantalla)
  function chairsInto(group, list) {
    const n = list.length;
    const gSeat = new THREE.BoxGeometry(0.44, 0.04, 0.44), gBack = new THREE.BoxGeometry(0.04, 0.24, 0.42), gLeg = new THREE.BoxGeometry(0.03, 0.45, 0.03), gPost = new THREE.BoxGeometry(0.03, 0.42, 0.03);
    const seat = new THREE.InstancedMesh(gSeat, MAT.chair, n), back = new THREE.InstancedMesh(gBack, MAT.chair, n);
    const leg = new THREE.InstancedMesh(gLeg, MAT.chair, n * 4), post = new THREE.InstancedMesh(gPost, MAT.chair, n * 2);
    const eSeat = new THREE.EdgesGeometry(gSeat), eBack = new THREE.EdgesGeometry(gBack);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3();
    list.forEach(([cx, cy, a], i) => {
      a = a || 0; const c = Math.cos(a), sn = Math.sin(a);
      q.setFromAxisAngle(up, -a);
      const at = (dx, dy, h) => p.set(cx + dx * c - dy * sn, h, cy + dx * sn + dy * c);
      m.compose(at(0, 0, 0.47), q, one); seat.setMatrixAt(i, m);
      const l1 = new THREE.LineSegments(eSeat, EDGE.mid); l1.position.copy(p); l1.quaternion.copy(q); group.add(l1);
      m.compose(at(-0.22, 0, 0.74), q, one); back.setMatrixAt(i, m);
      const l2 = new THREE.LineSegments(eBack, EDGE.mid); l2.position.copy(p); l2.quaternion.copy(q); group.add(l2);
      [[-0.19, -0.19], [-0.19, 0.19], [0.19, -0.19], [0.19, 0.19]].forEach(([dx, dy], j) => { m.compose(at(dx, dy, 0.225), q, one); leg.setMatrixAt(i * 4 + j, m); });
      [-0.19, 0.19].forEach((dy, j) => { m.compose(at(-0.21, dy, 0.66), q, one); post.setMatrixAt(i * 2 + j, m); });
    });
    group.add(seat, back, leg, post);
  }
  const MESA = { largo: 1.4, fondo: 0.35, alto: 0.9 };
  // mesa doble negra: cubierta, tres paneles y barra de apoyo; el lado largo define su orientacion
  function tableInto(g, x0, x1, y0, y1) {
    box(g, x0, x1, y0, y1, MESA.alto - 0.04, MESA.alto, MAT.chair, EDGE.mid);
    if (y1 - y0 > x1 - x0) {
      for (const py of [y0, (y0 + y1) / 2 - 0.025, y1 - 0.05]) box(g, x0 + 0.02, x1 - 0.02, py, py + 0.05, 0, MESA.alto - 0.04, MAT.chair, EDGE.lo);
      box(g, x0 + 0.04, x0 + 0.07, y0 + 0.05, y1 - 0.05, 0.18, 0.21, MAT.chair, false);
    } else {
      for (const px of [x0, (x0 + x1) / 2 - 0.025, x1 - 0.05]) box(g, px, px + 0.05, y0 + 0.02, y1 - 0.02, 0, MESA.alto - 0.04, MAT.chair, EDGE.lo);
      box(g, x0 + 0.05, x1 - 0.05, (y0 + y1) / 2 - 0.015, (y0 + y1) / 2 + 0.015, 0.18, 0.21, MAT.chair, false);
    }
  }
  // 1) solo sillas: 5 filas de 10, dos bloques de 5 con pasillo central
  {
    const g = new THREE.Group(), list = [], blocks = [];
    for (const x of ROWS) for (const y0 of BLOCKS) {
      for (let k = 0; k < FILA.porLado; k++) list.push([x + 0.25, y0 + k * FILA.asiento + FILA.asiento / 2, 0]);
      blocks.push([x - 0.15, x + 0.65, y0 - 0.15, y0 + FILA.porLado * FILA.asiento + 0.15]);
    }
    chairsInto(g, list);
    CONFIGS.sillas = { group: g, blocks, seats: list.length, text: list.length + " sillas" };
  }
  // 2) workshop: 24 mesas dobles (4 filas de 6) con 2 sillas por mesa
  {
    const W = { sep: 0.1, pasillo: 1.2, paso: 1.4, porLado: 3, filas: 4 };
    const g = new THREE.Group(), list = [], blocks = [];
    const ancho = W.porLado * MESA.largo + (W.porLado - 1) * W.sep;
    const starts = [YC - W.pasillo / 2 - ancho, YC + W.pasillo / 2];
    let mesas = 0;
    for (let i = 0; i < W.filas; i++) {
      const x = X0 + 1.0 + i * W.paso, tx = x + 0.58;
      for (const s0 of starts) {
        for (let k = 0; k < W.porLado; k++) {
          const y0 = s0 + k * (MESA.largo + W.sep), y1 = y0 + MESA.largo;
          tableInto(g, tx, tx + MESA.fondo, y0, y1);
          list.push([x + 0.25, y0 + MESA.largo * 0.25, 0], [x + 0.25, y0 + MESA.largo * 0.75, 0]);
          mesas++;
        }
        blocks.push([x - 0.15, tx + MESA.fondo + 0.12, s0 - 0.12, s0 + ancho + 0.12]);
      }
    }
    chairsInto(g, list);
    CONFIGS.mesas = { group: g, blocks, seats: list.length, text: mesas + " mesas dobles · " + list.length + " sillas" };
  }
  // 3) herradura: 6 mesas al fondo y 3 por brazo, abierta hacia la pantalla, sillas solo por fuera
  {
    const g = new THREE.Group(), list = [], blocks = [];
    const half = 3 * MESA.largo, bx = X0 + 2.05, ax0 = bx + MESA.fondo, ax1 = ax0 + 3 * MESA.largo;
    let mesas = 0;
    for (let k = 0; k < 6; k++) {
      const y0 = YC - half + k * MESA.largo;
      tableInto(g, bx, bx + MESA.fondo, y0, y0 + MESA.largo);
      list.push([bx - 0.33, y0 + MESA.largo * 0.25, 0], [bx - 0.33, y0 + MESA.largo * 0.75, 0]); mesas++;
    }
    for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) {
      const x0 = ax0 + k * MESA.largo, yo = YC + sgn * half, yi = yo - sgn * MESA.fondo;
      tableInto(g, x0, x0 + MESA.largo, Math.min(yo, yi), Math.max(yo, yi));
      for (const f of [0.25, 0.75]) list.push([x0 + MESA.largo * f, yo + sgn * 0.33, -sgn * Math.PI / 2]);
      mesas++;
    }
    blocks.push([bx - 0.75, ax0 + 0.1, YC - half - 0.1, YC + half + 0.1]);
    for (const sgn of [-1, 1]) { const yo = YC + sgn * (half + 0.72), yi = YC + sgn * (half - MESA.fondo - 0.1); blocks.push([ax0 - 0.1, ax1 + 0.12, Math.min(yo, yi), Math.max(yo, yi)]); }
    chairsInto(g, list);
    CONFIGS.herradura = { group: g, blocks, seats: list.length, text: mesas + " mesas dobles · " + list.length + " sillas" };
  }
  for (const key in CONFIGS) scene.add(CONFIGS[key].group);
  let config = "sillas";
  for (const b of document.querySelectorAll("[data-cfg]")) if (CONFIGS[b.dataset.cfg]) { b.textContent = b.textContent.replace(/\s*\[.*\]$/, "") + " [" + CONFIGS[b.dataset.cfg].seats + "]"; b.setAttribute("aria-label", b.textContent.replace(/\s*\[.*\]$/, "") + ", " + CONFIGS[b.dataset.cfg].seats + " lugares"); }

  // ---------- puntos de recorrido
  const SPOTS = [
    { id: "extremo", label: "Extremo", x: 4.6, y: 0.9, yaw: Math.PI, size: 11 },
    { id: "pasillo", label: "Pasillo", x: 11, y: 0.9, yaw: 0, size: 16 },
    { x: 21.6, y: 0.9, yaw: 0, size: 14 },
    { id: "banos", label: "Baños", x: BX0 + 2.15, y: -1.7, yaw: -Math.PI / 2, size: 9 },
    { id: "cabina", label: "Cabina", x: BX1 - 0.65, y: -1.1, yaw: Math.atan2(pcy + 1.1, pcx - (BX1 - 0.65)), size: 9 },
    { x: 36, y: 1.0, yaw: 0, size: 16 },
    { id: "salon", label: "Salón", x: X0 + 0.7, y: YC, yaw: 0, size: 20 },
    { id: "pantalla", label: "Pantalla", x: X1 - 4.3, y: YC, yaw: 0, size: 13 },
  ];
  const spotHits = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  for (const s of SPOTS) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 40), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, 0.02, s.y); always.add(ring);
    const hit = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), hitMat); hit.rotation.x = -Math.PI / 2; hit.position.set(s.x, 0.03, s.y); hit.userData.spot = s; always.add(hit); spotHits.push(hit);
  }

  // ---------- zona caminable (rectangulos) y obstaculos
  const WALK = [
    [1.6, 25.2, 0.3, 1.5], [24.8, 47.5, 0.3, 1.7], [47.3, X1 - 1.1, Y0 + 0.3, Y1 - 0.3],
    [DOOR_B[0] + 0.15, DOOR_B[1] - 0.15, -0.7, 0.5], [BX0 + 1.6, DIV - 0.75, -T - 2.8, -0.4], [BX0 + 1.95, BX0 + 2.55, yAcc - 0.4, -T - 2.6], [BX0 + 0.95, DIV - 0.3, BY0 + 0.3, yAcc - 0.3],
    [DOOR_P[0] + 0.15, DOOR_P[1] - 0.15, -0.7, 0.5], [DIV + 0.42, BX1 - 0.3, BY0 + 0.3, -0.45],
  ];
  const BLOCK = [[pcx - 1.2, pcx + 1.2, pcy - 1.15, pcy + 1.15], [X1 - 2.86, X1 - 0.5, YC - 3.2, YC + 3.2]];
  const inRect = (r, x, y) => x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3];
  const canStand = (x, y) => WALK.some((r) => inRect(r, x, y)) && !BLOCK.some((r) => inRect(r, x, y)) && !CONFIGS[config].blocks.some((r) => inRect(r, x, y));
  const ZONES = [["Remate del pasillo", [0, PATIO, 0, t1.w]], ["Pasillo", [PATIO, X0, 0, t2.w]], ["Baños", [BX0, DIV, BY0, 0]], ["Cabina de podcast", [DIV, BX1, BY0, 0]], ["Salón", [X0, X1, Y0, Y1]]];
  const zoneAt = (x, y) => { const z = ZONES.find((q) => inRect(q[1], x, y)); return z ? z[0] : ""; };

  // ---------- camaras y estado
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  const persp = new THREE.PerspectiveCamera(72, 1, 0.05, 400);
  const HOME = { tx: 28.5, ty: 3.2, az: (135 * Math.PI) / 180, el: (32 * Math.PI) / 180, size: 44 };
  const iso = Object.assign({}, HOME);
  const goal = Object.assign({}, HOME);
  const me = { x: 11, y: 0.9, yaw: 0, pitch: 0 };
  let glide = null;
  let mode = "iso";
  let dirty = true;
  const keys = new Set();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const $ = (q) => document.querySelector(q);
  const hud = { hint: $("#hint"), zone: $("#zone"), walk: $("#walk"), map: $("#map"), tools: $("#tools") };

  function fitHome() {
    const aspect = canvas.clientWidth / canvas.clientHeight;
    HOME.size = clamp(60 / aspect, 26, 120);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    persp.aspect = w / h; persp.updateProjectionMatrix();
    const before = HOME.size; fitHome();
    if (Math.abs(goal.size - before) < 0.01) { goal.size = HOME.size; iso.size = HOME.size; }
    dirty = true;
  }
  const ambient = scene.children.find((c) => c.isAmbientLight);
  function setMode(next, first) {
    mode = next;
    const walkMode = mode === "walk";
    ambient.intensity = walkMode ? 0.7 : 0.62;
    MAT.wall.color.setHex(walkMode ? 0xc9c1b2 : 0x282828);
    MAT.tall.color.setHex(walkMode ? 0xc9c1b2 : 0x2d2d2d);
    MAT.floor.color.setHex(walkMode ? 0x55524e : 0x1f1f1f);
    MAT.obj.color.setHex(walkMode ? 0x6a665f : 0x343434);
    EDGE.mid.color.setHex(walkMode ? 0x9a948a : 0x767676);
    EDGE.hi.color.setHex(walkMode ? 0x8a8478 : 0xd0d0d0);
    renderer.setClearColor(walkMode ? 0x15130f : 0x0e0e0e, 1);
    document.body.dataset.mode = mode;
    cutG.visible = mode === "iso"; fullG.visible = mode === "walk";
    hud.walk.textContent = mode === "iso" ? "Caminar" : "Volver al isométrico";
    hud.hint.textContent = mode === "iso"
      ? (window.SPACE_EMBED ? "Arrastra para girar · toca un aro para ir · Ctrl o Cmd + rueda para zoom" : "Arrastra para girar · Shift + arrastre o flechas para moverte · rueda para zoom · toca un aro para ir")
      : "Arrastra para mirar · flechas o WASD para caminar · toca un aro o el piso para ir · Esc para salir";
    if (mode === "walk") {
      // baja al punto de recorrido mas cercano al centro de la vista
      let best = SPOTS[1], bd = 1e9;
      for (const s of SPOTS) { const d = Math.hypot(s.x - iso.tx, s.y - iso.ty); if (d < bd) { bd = d; best = s; } }
      me.x = best.x; me.y = best.y; me.yaw = best.yaw; me.pitch = 0; glide = null;
    } else if (!first) { goal.tx = me.x; goal.ty = me.y; iso.tx = me.x; iso.ty = me.y; goal.size = Math.min(goal.size, 26); }
    mark("");
    dirty = true;
  }
  function setConfig(next) {
    if (!CONFIGS[next]) return;
    config = next;
    for (const key in CONFIGS) CONFIGS[key].group.visible = key === config;
    for (const b of document.querySelectorAll("[data-cfg]")) b.dataset.on = b.dataset.cfg === config ? "1" : "0";
    $("#cfg-text").textContent = CONFIGS[config].text;
    if (mode === "walk" && !canStand(me.x, me.y)) { const sp = SPOTS.find((q) => q.id === "salon"); me.x = sp.x; me.y = sp.y; glide = null; }
    dirty = true;
  }
  function mark(id) { for (const b of document.querySelectorAll("[data-go]")) b.dataset.on = b.dataset.go === id ? "1" : "0"; }
  function goTo(id) {
    if (id === "all") { if (mode === "walk") setMode("iso"); Object.assign(goal, HOME); mark("all"); dirty = true; return; }
    const s = SPOTS.find((q) => q.id === id); if (!s) return;
    goSpot(s); mark(id);
  }
  function goSpot(s) {
    if (mode === "iso") { goal.tx = s.x; goal.ty = s.y; goal.size = s.size; }
    else glideTo(s.x, s.y, s.yaw);
    dirty = true;
  }
  function glideTo(x, y, yaw) {
    const d = Math.hypot(x - me.x, y - me.y);
    let dy = yaw === undefined ? 0 : yaw - me.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    glide = { x0: me.x, y0: me.y, x1: x, y1: y, a0: me.yaw, da: dy, t: 0, dur: clamp(0.5 + d / 9, 0.5, 2.6) };
  }

  // ---------- entrada
  const pointers = new Map();
  let moved = 0, pinch = null;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundRight = () => [-Math.sin(iso.az), Math.cos(iso.az)]; // derecha de pantalla sobre el piso
  const groundUp = () => [-Math.cos(iso.az), -Math.sin(iso.az)]; // arriba de pantalla sobre el piso
  function panBy(dx, dy) {
    const k = iso.size / canvas.clientHeight;
    const r = groundRight(), u = groundUp();
    const s = Math.max(0.35, Math.sin(iso.el));
    goal.tx = clamp(goal.tx - r[0] * dx * k + (u[0] * dy * k) / s, -4, 62);
    goal.ty = clamp(goal.ty - r[1] * dx * k + (u[1] * dy * k) / s, -9, 15);
    iso.tx = goal.tx; iso.ty = goal.ty;
  }
  canvas.addEventListener("pointerdown", (e) => {
    canvas.focus();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, pan: e.shiftKey || e.button === 2 || e.button === 1 });
    try { canvas.setPointerCapture(e.pointerId); } catch (error) {}
    if (pointers.size === 1) moved = 0;
    if (pointers.size === 2) { const p = [...pointers.values()]; pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), size: goal.size }; }
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2 && pinch && mode === "iso") {
      const q = [...pointers.values()]; const d = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y);
      goal.size = clamp((pinch.size * pinch.d) / Math.max(20, d), 5, 130); iso.size = goal.size; panBy(dx / 2, dy / 2);
    } else if (mode === "iso") {
      if (p.pan) panBy(dx, dy);
      else { goal.az -= dx * 0.006; iso.az = goal.az; goal.el = clamp(goal.el + dy * 0.004, 0.22, 1.5); iso.el = goal.el; }
    } else { me.yaw -= dx * 0.0045; me.pitch = clamp(me.pitch + dy * 0.0035, -1.1, 1.1); }
    mark(""); dirty = true;
  });
  const lift = (e) => {
    const p = pointers.get(e.pointerId); pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null;
    if (!p || moved > 6 || e.type === "pointercancel") return;
    const box2 = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box2.left) / box2.width) * 2 - 1, -((e.clientY - box2.top) / box2.height) * 2 + 1);
    ray.setFromCamera(ndc, mode === "iso" ? ortho : persp);
    const hit = ray.intersectObjects(spotHits, false)[0];
    if (hit) { const s = hit.object.userData.spot; goSpot(s); mark(s.id || ""); return; }
    const f = ray.intersectObjects(floors, false)[0];
    if (!f) return;
    if (mode === "iso") { goal.tx = f.point.x; goal.ty = f.point.z; dirty = true; }
    else if (canStand(f.point.x, f.point.z)) {
      let ok = true; const n = Math.ceil(Math.hypot(f.point.x - me.x, f.point.z - me.y) / 0.25);
      for (let i = 1; i <= n; i++) if (!canStand(me.x + ((f.point.x - me.x) * i) / n, me.y + ((f.point.z - me.y) * i) / n)) { ok = false; break; }
      if (ok) glideTo(f.point.x, f.point.z);
    }
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("wheel", (e) => {
    if (window.SPACE_EMBED && !e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    if (mode === "iso") { goal.size = clamp(goal.size * Math.exp(e.deltaY * 0.0012), 5, 130); mark(""); }
    else { persp.fov = clamp(persp.fov + e.deltaY * 0.02, 40, 90); persp.updateProjectionMatrix(); }
    dirty = true;
  }, { passive: false });
  canvas.addEventListener("dblclick", () => { if (mode === "iso") { goal.size = clamp(goal.size * 0.55, 5, 130); dirty = true; } });
  const EMBED = !!window.SPACE_EMBED;
  addEventListener("keydown", (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (EMBED && document.activeElement !== canvas) return;
    const kq = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (kq === "Escape" && mode === "walk") { setMode("iso"); return; }
    if (mode === "iso") {
      if (kq === "r") { goal.az += (e.shiftKey ? -1 : 1) * Math.PI / 2; dirty = true; return; }
      if (kq === "+" || kq === "=") { goal.size = clamp(goal.size / 1.4, 5, 130); dirty = true; return; }
      if (kq === "-" || kq === "_") { goal.size = clamp(goal.size * 1.4, 5, 130); dirty = true; return; }
      if (kq === "0") { goTo("all"); return; }
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "q", "e", "Shift"].includes(kq)) { keys.add(kq); if (kq.startsWith("Arrow")) e.preventDefault(); dirty = true; }
  });
  addEventListener("keyup", (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  addEventListener("blur", () => keys.clear());
  hud.walk.addEventListener("click", () => setMode(mode === "iso" ? "walk" : "iso"));
  for (const b of document.querySelectorAll("[data-go]")) b.addEventListener("click", () => goTo(b.dataset.go));
  for (const b of document.querySelectorAll("[data-cfg]")) b.addEventListener("click", () => { setConfig(b.dataset.cfg); if (mode === "iso") { const sp = SPOTS.find((q) => q.id === "salon"); goal.tx = X0 + 5; goal.ty = YC; goal.size = Math.min(goal.size, 22); mark(""); } });
  for (const b of document.querySelectorAll("[data-turn]")) b.addEventListener("click", () => { if (mode === "iso") goal.az += Number(b.dataset.turn) * Math.PI / 2; else me.yaw += Number(b.dataset.turn) * Math.PI / 4; dirty = true; });
  for (const b of document.querySelectorAll("[data-zoom]")) b.addEventListener("click", () => { if (mode === "iso") goal.size = clamp(Number(b.dataset.zoom) > 0 ? goal.size / 1.45 : goal.size * 1.45, 5, 130); dirty = true; });
  // boton para avanzar en pantallas tactiles
  const fwd = $("#fwd");
  const hold = (on) => (e) => { e.preventDefault(); if (on) keys.add("ArrowUp"); else keys.delete("ArrowUp"); dirty = true; };
  fwd.addEventListener("pointerdown", hold(true)); fwd.addEventListener("pointerup", hold(false)); fwd.addEventListener("pointerleave", hold(false)); fwd.addEventListener("pointercancel", hold(false));

  // ---------- minimapa (modo caminar)
  const mctx = hud.map.getContext("2d");
  function drawMap() {
    const k = 3.6, ox = 8, oy = 8 + 5.2 * k, w = hud.map.width, h = hud.map.height;
    mctx.clearRect(0, 0, w, h);
    mctx.strokeStyle = "#6a6a6a"; mctx.lineWidth = 1;
    for (const r of [[0, t1.len, 0, t1.w], [t1.len, X0, 0, t2.w], [BX0, DIV, BY0, 0], [DIV, BX1, BY0, 0], [X0, X1, Y0, Y1]]) mctx.strokeRect(ox + r[0] * k, oy + r[2] * k, (r[1] - r[0]) * k, (r[3] - r[2]) * k);
    mctx.fillStyle = "#8a8a8a"; for (const s of SPOTS) { mctx.beginPath(); mctx.arc(ox + s.x * k, oy + s.y * k, 1.6, 0, 7); mctx.fill(); }
    const px = ox + me.x * k, py = oy + me.y * k;
    mctx.fillStyle = "rgba(255,255,255,.22)"; mctx.beginPath(); mctx.moveTo(px, py); mctx.arc(px, py, 22, me.yaw - 0.6, me.yaw + 0.6); mctx.closePath(); mctx.fill();
    mctx.fillStyle = "#fff"; mctx.beginPath(); mctx.arc(px, py, 3.2, 0, 7); mctx.fill();
  }

  // ---------- ciclo
  let last = 0, zoneText = "";
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now;
    if (mode === "iso") {
      const sp = iso.size * 0.6 * dt * (keys.has("Shift") ? 2 : 1);
      let px = 0, py = 0;
      if (keys.has("ArrowLeft") || keys.has("a")) px += 1; if (keys.has("ArrowRight") || keys.has("d")) px -= 1;
      if (keys.has("ArrowUp") || keys.has("w")) py += 1; if (keys.has("ArrowDown") || keys.has("s")) py -= 1;
      if (px || py) { const kk = canvas.clientHeight / iso.size; panBy(px * sp * kk, py * sp * kk * Math.max(0.35, Math.sin(iso.el))); dirty = true; }
      if (keys.has("q")) { goal.az += 1.4 * dt; dirty = true; } if (keys.has("e")) { goal.az -= 1.4 * dt; dirty = true; }
      const f = 1 - Math.exp(-dt / 0.16);
      for (const kq of ["tx", "ty", "az", "el", "size"]) { const d = goal[kq] - iso[kq]; if (Math.abs(d) > 1e-4) { iso[kq] += d * f; dirty = true; } else iso[kq] = goal[kq]; }
    } else {
      if (glide) {
        glide.t = Math.min(1, glide.t + dt / glide.dur); const e2 = glide.t < 0.5 ? 2 * glide.t * glide.t : 1 - Math.pow(-2 * glide.t + 2, 2) / 2;
        me.x = glide.x0 + (glide.x1 - glide.x0) * e2; me.y = glide.y0 + (glide.y1 - glide.y0) * e2; me.yaw = glide.a0 + glide.da * e2;
        if (glide.t >= 1) glide = null; dirty = true;
      }
      let fw = 0, st = 0, tr = 0;
      if (keys.has("ArrowUp") || keys.has("w")) fw += 1; if (keys.has("ArrowDown") || keys.has("s")) fw -= 1;
      if (keys.has("a")) st -= 1; if (keys.has("d")) st += 1;
      if (keys.has("ArrowLeft") || keys.has("q")) tr -= 1; if (keys.has("ArrowRight") || keys.has("e")) tr += 1;
      if (fw || st || tr) {
        glide = null; me.yaw += tr * 1.9 * dt;
        const v = (keys.has("Shift") ? 4.2 : 2.3) * dt, c = Math.cos(me.yaw), s = Math.sin(me.yaw);
        const nx = me.x + (c * fw - s * st) * v, ny = me.y + (s * fw + c * st) * v;
        if (canStand(nx, ny)) { me.x = nx; me.y = ny; } else if (canStand(nx, me.y)) me.x = nx; else if (canStand(me.x, ny)) me.y = ny;
        dirty = true;
      }
    }
    if (!dirty) return; dirty = false;
    let cam;
    if (mode === "iso") {
      const aspect = canvas.clientWidth / canvas.clientHeight, hh = iso.size / 2;
      ortho.left = -hh * aspect; ortho.right = hh * aspect; ortho.top = hh; ortho.bottom = -hh; ortho.updateProjectionMatrix();
      const ce = Math.cos(iso.el), dx = Math.cos(iso.az) * ce, dz = Math.sin(iso.az) * ce, dy = Math.sin(iso.el);
      ortho.position.set(iso.tx + dx * 300, 1 + dy * 300, iso.ty + dz * 300); ortho.lookAt(iso.tx, 1, iso.ty);
      for (const w of salonWalls) { const facing = w.nx * dx + w.ny * dz > 0.12; w.tall.visible = facing; w.cut.visible = !facing; }
      cam = ortho;
    } else {
      const cp = Math.cos(me.pitch);
      persp.position.set(me.x, 1.62, me.y); persp.lookAt(me.x + Math.cos(me.yaw) * cp, 1.62 + Math.sin(me.pitch), me.y + Math.sin(me.yaw) * cp);
      for (const w of salonWalls) { w.tall.visible = true; w.cut.visible = false; }
      cam = persp; drawMap();
    }
    const z = mode === "walk" ? zoneAt(me.x, me.y) : zoneAt(iso.tx, iso.ty);
    const text = mode === "walk" ? (z ? "Estás en: " + z : "") : Math.round((HOME.size / iso.size) * 100) + "%" + (z && iso.size < 30 ? " · " + z : "");
    if (text !== zoneText) { zoneText = text; hud.zone.textContent = text; }
    renderer.render(scene, cam);
  }
  addEventListener("resize", resize);
  resize(); Object.assign(iso, HOME); Object.assign(goal, HOME); setMode("iso", true); mark("all"); setConfig("sillas");
  requestAnimationFrame(frame);
  window.__space = { goTo, setMode, setConfig, resize, configs: Object.keys(CONFIGS).reduce((o, key) => { o[key] = { seats: CONFIGS[key].seats, text: CONFIGS[key].text }; return o; }, {}), state: () => ({ mode, iso: Object.assign({}, iso), me: Object.assign({}, me) }) };
})();
