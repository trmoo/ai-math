/*! AI 수학 놀이터 — © 2026 티쳐무 · 모든 권리 보유 */
// 3차원 장면 — three.js 를 감싸서 단원마다 몇 줄로 3D 그림을 띄운다. 마우스로 끌어 돌리고 휠로 확대한다.
//
//   const s = scene3d(부모요소, { height: 380, camera: [6, 5, 6] });
//   s.axes(3);                                   // x(빨강)·y(초록)·z(파랑) 축 — 수학 그림처럼 z 를 위로 둔다
//   const 면 = s.surface((x, y) => x*x + y*y, { range: 3, n: 50 });   // 곡면 z = f(x, y)
//   면.update(새함수);                            // 모양 바꾸기
//   s.onFrame(dt => {...});                      // 매 장면마다
// ⚠ 수학 좌표 (x, y, z) 를 그대로 쓴다 — z 가 위쪽(three.js 기본은 y 가 위라서 안에서 바꿔 준다).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { h } from './ui.js';
import { onCleanup, onResize } from './life.js';

export { THREE };

export function scene3d(parent, opt = {}) {
  const o = { height: 380, camera: [6, -7, 5], target: [0, 0, 0], background: 0xfffaf3, autoRotate: false, ...opt };
  const box = h('div', { class: 'three-box', style: { height: o.height + 'px' } }, h('div', { class: 'three-hint' }, '🖱️ 끌어서 돌리기 · 휠로 확대'));
  parent.append(box);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  box.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(o.background);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 500);
  camera.up.set(0, 0, 1);                     // z 가 위
  camera.position.set(...o.camera);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...o.target);
  controls.enableDamping = true;
  controls.autoRotate = o.autoRotate; controls.autoRotateSpeed = 1.2;
  controls.update();

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const 해 = new THREE.DirectionalLight(0xffffff, 1.6); 해.position.set(5, -4, 9); scene.add(해);
  const 뒷빛 = new THREE.DirectionalLight(0xffe6f0, 0.6); 뒷빛.position.set(-6, 5, 3); scene.add(뒷빛);

  const 프레임함수 = [];
  const s = { THREE, scene, camera, renderer, controls, box };

  function 크기() {
    const W = box.clientWidth || 400, H = box.clientHeight || o.height;
    renderer.setSize(W, H, false); renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  크기();
  onResize(box, 크기);

  let 살아있음 = true, 앞 = performance.now(), 보임 = true;
  // 화면 밖이면 그리지 않는다(전기·발열 절약)
  const io = new IntersectionObserver((es) => { 보임 = es[0].isIntersecting; });
  io.observe(box);
  function 장면(t) {
    if (!살아있음) return;
    const dt = Math.min(0.1, (t - 앞) / 1000); 앞 = t;
    if (보임) {
      controls.update();
      for (const f of 프레임함수) f(dt);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(장면);
  }
  requestAnimationFrame(장면);
  onCleanup(() => {
    살아있음 = false; io.disconnect(); controls.dispose();
    scene.traverse((ob) => { ob.geometry && ob.geometry.dispose(); if (ob.material) [].concat(ob.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); });
    renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
  });

  s.onFrame = (f) => 프레임함수.push(f);
  s.add = (...obs) => { scene.add(...obs); return obs[0]; };
  s.remove = (ob) => { scene.remove(ob); ob.traverse && ob.traverse((x) => { x.geometry && x.geometry.dispose(); }); };

  /** 축 세 개와 이름표. axes(길이, { labels: ['x','y','z'] }) */
  s.axes = (L = 3, a = {}) => {
    const g = new THREE.Group();
    const 색 = [0xff6f91, 0x2ec4a0, 0x4ea8de];
    const 이름 = a.labels || ['x', 'y', 'z'];
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((d, i) => {
      const 화살 = new THREE.ArrowHelper(new THREE.Vector3(...d), new THREE.Vector3(0, 0, 0), L, 색[i], 0.25, 0.14);
      g.add(화살);
      const lab = s.label(이름[i], [d[0] * (L + 0.35), d[1] * (L + 0.35), d[2] * (L + 0.35)], { color: '#' + 색[i].toString(16).padStart(6, '0') });
      g.add(lab);
    });
    scene.add(g);
    return g;
  };

  /** 바닥 격자(xy 평면). grid(크기, 칸수) */
  s.grid = (size = 6, n = 12) => {
    const gh = new THREE.GridHelper(size, n, 0xd8cfe8, 0xece6f5);
    gh.rotation.x = Math.PI / 2;           // xz 평면 → xy 평면
    scene.add(gh); return gh;
  };

  /** 글자 이름표(항상 카메라를 본다). label('μ', [x,y,z], { color, size }) */
  s.label = (str, pos, a = {}) => {
    const cv = document.createElement('canvas'); const c = cv.getContext('2d');
    const fs = 64; c.font = `bold ${fs}px Pretendard Variable, Pretendard, sans-serif`;
    const w = Math.ceil(c.measureText(str).width) + 24; cv.width = w; cv.height = fs + 24;
    c.font = `bold ${fs}px Pretendard Variable, Pretendard, sans-serif`;
    if (a.bg) { c.fillStyle = a.bg; c.beginPath(); c.roundRect ? c.roundRect(0, 0, w, fs + 24, 18) : c.rect(0, 0, w, fs + 24); c.fill(); }
    c.fillStyle = a.color || '#3a3550'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(str, w / 2, (fs + 24) / 2);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
    const k = (a.size || 0.42) / (fs + 24);
    sp.scale.set(w * k, (fs + 24) * k, 1); sp.position.set(...pos); sp.renderOrder = 10;
    return sp;
  };

  /**
   * 곡면 z = f(x, y). surface(f, { range: 3 (또는 xmin,xmax,ymin,ymax), n: 60, colorFn(z, zmin, zmax) → THREE.Color, wire: false, opacity })
   * 돌려주는 메시에 update(새f) 가 붙어 있다.
   */
  s.surface = (f, a = {}) => {
    const r = a.range ?? 3, x0 = a.xmin ?? -r, x1 = a.xmax ?? r, y0 = a.ymin ?? -r, y1 = a.ymax ?? r, n = a.n || 60;
    const geo = new THREE.PlaneGeometry(1, 1, n, n);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05, transparent: (a.opacity ?? 1) < 1, opacity: a.opacity ?? 1, flatShading: false });
    const mesh = new THREE.Mesh(geo, mat);
    const 색들 = new Float32Array((n + 1) * (n + 1) * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(색들, 3));
    let wire = null;
    if (a.wire) { wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); mesh.add(wire); }
    mesh.update = (g2) => {
      const pos = geo.attributes.position; let zmin = Infinity, zmax = -Infinity; const zs = [];
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) + 0.5, v = pos.getY(i) + 0.5;
        const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * v;
        let z = g2(x, y); if (!isFinite(z)) z = 0; if (a.zclip) z = Math.max(-a.zclip, Math.min(a.zclip, z));
        zs.push([x, y, z]); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z);
      }
      const 칠 = a.colorFn || 무지개;
      zs.forEach(([x, y, z], i) => { pos.setXYZ(i, x, y, z * (a.zscale ?? 1)); const c = 칠(z, zmin, zmax); 색들[i * 3] = c.r; 색들[i * 3 + 1] = c.g; 색들[i * 3 + 2] = c.b; });
      pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
      if (wire) { wire.geometry.dispose(); wire.geometry = new THREE.WireframeGeometry(geo); }
      mesh.zmin = zmin; mesh.zmax = zmax;
    };
    mesh.update(f);
    scene.add(mesh);
    return mesh;
  };

  /** 공(점). ball([x,y,z], { color, r }) → Mesh */
  s.ball = (pos, a = {}) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(a.r || 0.08, 20, 16), new THREE.MeshStandardMaterial({ color: a.color || 0xff6f91, roughness: 0.4 }));
    m.position.set(...pos); scene.add(m); return m;
  };
  /**
   * 점 여러 개 한 번에(수천 개도 빠르게). cloud(점들[[x,y,z]], { colors: [THREE.Color 또는 '#hex'], color, size })
   * 돌려주는 객체에 setPoints(점들, colors) 가 붙어 있다.
   */
  s.cloud = (pts, a = {}) => {
    const geo = new THREE.SphereGeometry(a.size || 0.06, 12, 10);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.45 });
    let inst = null;
    const 그룹 = new THREE.Group(); scene.add(그룹);
    그룹.setPoints = (P, C) => {
      if (inst) { 그룹.remove(inst); inst.dispose && inst.dispose(); }
      inst = new THREE.InstancedMesh(geo, mat, Math.max(1, P.length));
      const M = new THREE.Matrix4(), col = new THREE.Color();
      P.forEach((p, i) => { M.makeTranslation(p[0], p[1], p[2]); inst.setMatrixAt(i, M); col.set((C && C[i]) || a.color || '#4ea8de'); inst.setColorAt(i, col); });
      inst.count = P.length; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      그룹.add(inst);
    };
    그룹.setPoints(pts, a.colors);
    return 그룹;
  };
  /** 선(꺾은선). line([[x,y,z],…], { color, width }) → Line, setPoints(점들) 로 바꿀 수 있다 */
  s.line = (pts, a = {}) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p)));
    const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: a.color || 0x3a3550, transparent: true, opacity: a.opacity ?? 1 }));
    ln.setPoints = (P) => { ln.geometry.dispose(); ln.geometry = new THREE.BufferGeometry().setFromPoints(P.map((p) => new THREE.Vector3(...p))); };
    scene.add(ln); return ln;
  };
  /** 화살표(벡터). arrow([시작], [끝], { color }) → ArrowHelper, set(시작, 끝) 으로 옮긴다 */
  s.arrow = (from, to, a = {}) => {
    const ah = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, new THREE.Color(a.color || '#ff6f91').getHex(), 0.25, 0.15);
    ah.set = (f, t) => {
      const F = new THREE.Vector3(...f), T = new THREE.Vector3(...t), d = T.clone().sub(F), L = d.length();
      ah.position.copy(F); if (L > 1e-9) { ah.setDirection(d.normalize()); ah.setLength(L, Math.min(0.3, L * 0.3), Math.min(0.18, L * 0.2)); }
      ah.visible = L > 1e-9;
    };
    ah.set(from, to); scene.add(ah); return ah;
  };
  return s;
}

/** 높이에 따라 하늘색 → 보라 → 분홍 → 노랑으로 */
export function 무지개(z, zmin, zmax) {
  const t = zmax > zmin ? (z - zmin) / (zmax - zmin) : 0.5;
  const 칸 = [[0x8e, 0xd1, 0xfc], [0x8b, 0x7c, 0xf6], [0xff, 0x6f, 0x91], [0xff, 0xd1, 0x66]];
  const k = Math.min(2.999, t * 3), i = Math.floor(k), f = k - i;
  const a = 칸[i], b = 칸[i + 1];
  return new THREE.Color((a[0] + (b[0] - a[0]) * f) / 255, (a[1] + (b[1] - a[1]) * f) / 255, (a[2] + (b[2] - a[2]) * f) / 255);
}
