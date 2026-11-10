"use client";

/* The chain, drawn as it behaves. Real data: latest_height and finalized_height.
   Visual language:
     outline only  = proposed, not yet final
     solid gold    = sealed by a two-thirds validator quorum
   When finalized_height advances, three of four validators cast votes (lines),
   the slab turns over and is struck gold with the WSK mark. No glow, no pulse. */

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { client } from "@/lib/chain";

const W = 2.5, H = 0.18, D = 0.44;        // slab
const SP = 1.25;                           // full spacing
const DEEP = 0.5;                         // spacing of the pending run
const NEAR = 2;
const GOLD = 0xf2b51d, INK = 0x0b0a07;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

function labelTex(h, sealed) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = sealed ? "#3a2802" : "#e9dfc3";
  g.font = "500 54px 'JetBrains Mono', ui-monospace, monospace"; g.textBaseline = "middle";
  g.fillText("#" + Number(h).toLocaleString("en-US"), 8, 66);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default function ChainScene() {
  const host = useRef(null); const tag = useRef(null);

  useEffect(() => {
    const el = host.current; if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(INK, 18, 38);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 1.0;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

    const key = new THREE.DirectionalLight(0xfff4dc, 2.4);
    key.position.set(-4, 10, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 50 });
    key.shadow.bias = -0.0005; key.shadow.radius = 5;
    scene.add(key, key.target);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.55 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.9; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(80, 64, 0x2c2614, 0x17130a);
    grid.position.y = -0.9; grid.material.transparent = true; grid.material.opacity = 0.7; scene.add(grid);

    const wskTex = new THREE.TextureLoader().load("/wsk.png"); wskTex.colorSpace = THREE.SRGBColorSpace; wskTex.anisotropy = 8;
    const boxGeo = new RoundedBoxGeometry(W, H, D, 3, 0.045);
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D));
    const labelGeo = new THREE.PlaneGeometry(1.1, 0.275);
    const markGeo = new THREE.PlaneGeometry(0.44, 0.44 * 118 / 206);

    const root = new THREE.Group(); scene.add(root);
    const YAW = -(Math.PI / 2 - 0.72); root.rotation.y = YAW;   // the chain runs across the screen, newest at the left
    const blocks = new Map();
    let latest = 0, finalized = 0, lag = 14, started = false;
    const P = () => Math.min(Math.max(lag, NEAR), 15);
    const zOf = (i) => {
      const p = P();
      if (i <= NEAR) return -SP * i;
      if (i <= p) return -SP * NEAR - (i - NEAR) * DEEP;
      return -SP * NEAR - (p - NEAR) * DEEP - (i - p) * SP;
    };
    const eff = (i) => (i <= P() ? i : i - Math.max(0, lag - P())); // pending blocks beyond the window are not drawn
    const gateZ = () => zOf(P()) + (SP * 0.5);

    // finality gate
    const gate = new THREE.Group(); root.add(gate);
    const GW = W + 1.0, GH = 2.4;
    const gl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(GW, GH, 0.001)), new THREE.LineBasicMaterial({ color: GOLD }));
    gl.position.y = GH / 2 - 0.9 + 0.05; gate.add(gl);
    // validators
    const vGeo = new THREE.OctahedronGeometry(0.17, 0);
    const validators = [];
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(vGeo, new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.9, roughness: 0.25 }));
      m.position.set((k - 1.5) * 0.8, GH - 0.35, 0); m.castShadow = true; gate.add(m); validators.push(m);
    }
    const beams = [];
    for (let k = 0; k < 4; k++) {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0 }));
      l.frustumCulled = false; root.add(l); beams.push(l);
    }

    function applySeal(b, t) {
      b.fill.color.copy(new THREE.Color(0x14110a).lerp(new THREE.Color(GOLD), t));
      b.fill.metalness = 0.15 + 0.8 * t; b.fill.roughness = 0.7 - 0.45 * t;
      b.fill.opacity = 0.35 + 0.65 * t; b.fill.transparent = t < 1;
      b.edge.material.color.set(t > 0.5 ? 0xffe08a : 0xcfc19a);
      b.edge.material.opacity = 0.9 - 0.45 * t;
      b.mark.material.opacity = t > 0.6 ? (t - 0.6) / 0.4 : 0;
      b.rod.material.color.set(t > 0.5 ? GOLD : 0x8a7e5c);
      if (t >= 1 && !b.sealed) { b.sealed = true; b.label.material.map = labelTex(b.h, true); b.label.material.needsUpdate = true; }
    }

    function makeBlock(h, sealed) {
      const grp = new THREE.Group();
      const fill = new THREE.MeshStandardMaterial({ color: 0x14110a, metalness: 0.15, roughness: 0.7, transparent: true, opacity: 0.35 });
      const body = new THREE.Mesh(boxGeo, fill); body.castShadow = true; body.receiveShadow = true; grp.add(body);
      const edge = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: 0xcfc19a, transparent: true, opacity: 0.9 })); body.add(edge);
      const label = new THREE.Mesh(labelGeo, new THREE.MeshBasicMaterial({ map: labelTex(h, false), transparent: true, toneMapped: false }));
      label.rotation.x = -Math.PI / 2; label.position.set(-W / 2 + 0.7, H / 2 + 0.004, 0); body.add(label);
      const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ map: wskTex, transparent: true, opacity: 0, toneMapped: false }));
      mark.rotation.x = -Math.PI / 2; mark.position.set(W / 2 - 0.42, H / 2 + 0.005, 0); body.add(mark);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: 0x8a7e5c }));
      grp.add(rod);
      const b = { h, grp, body, fill, edge, label, mark, rod, sealed: false, seal: null, drop: 0, y: 0, z: 0 };
      root.add(grp); blocks.set(h, b);
      if (sealed) applySeal(b, 1);
      return b;
    }

    function sync(info) {
      const L = Number(info.latest_height), F = Number(info.finalized_height);
      if (!L || !F) return;
      lag = L - F;
      if (!started || L - latest > 6) {
        for (const b of blocks.values()) root.remove(b.grp); blocks.clear(); started = true;
        for (let h = L - (lag + 4); h <= L; h++) { const b = makeBlock(h, h <= F); b.z = zOf(eff(L - h)); b.grp.position.z = b.z; }
        latest = L; finalized = F; return;
      }
      for (let h = latest + 1; h <= L; h++) { const b = makeBlock(h, false); b.drop = performance.now(); b.z = 0; }
      latest = Math.max(latest, L);
      for (let h = finalized + 1; h <= F; h++) { const b = blocks.get(h); if (b && !b.seal) b.seal = { t0: performance.now() + (h - finalized - 1) * 600 }; }
      finalized = Math.max(finalized, F);
    }
    let stop = false;
    (async function poll() { try { sync(await client.chainInfo()); } catch {} if (!stop) setTimeout(poll, 2500); })();

    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e) => { mouse.x = (e.clientX / innerWidth - 0.5) * 2; mouse.y = (e.clientY / innerHeight - 0.5) * 2; };
    addEventListener("pointermove", onMove);
    let sk = 0; const onScroll = () => { sk = Math.min(1, scrollY / 600); }; addEventListener("scroll", onScroll, { passive: true });

    let vw = 1, vh = 1;
    const resize = () => {
      vw = el.clientWidth; vh = el.clientHeight;
      renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.fov = vw < 700 ? 46 : 30;
      // keep the chain right of the copy on wide screens
      if (vw >= 900) camera.setViewOffset(vw, vh, -vw * 0.25, vh * 0.0, vw, vh); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
    resize(); const ro = new ResizeObserver(resize); ro.observe(el);

    const tmp = new THREE.Vector3();
    function frame(now) {
      const gz = gateZ();
      gate.position.set(0, 0, gz);
      for (const [h, b] of blocks) {
        const i = latest - h;
        if (i > Math.max(lag, P()) + 5) { root.remove(b.grp); blocks.delete(h); continue; }
        b.grp.visible = h <= finalized || i <= P();
        const tz = zOf(eff(i));
        if (b.drop) {
          const t = Math.min(1, (now - b.drop) / 1100); const e = easeOut(t);
          b.y = (1 - e) * 2.6; b.fill.opacity = Math.max(b.fill.opacity, 0.35 * e); b.edge.material.opacity = 0.9 * e; if (t >= 1) b.drop = 0;
        }
        b.z += (tz - b.z) * (reduce ? 1 : 0.075);
        b.grp.position.set(0, b.y, b.z);
        // hash link to the previous block
        const prevZ = zOf(eff(i + 1)); const gap = Math.max(0.01, (b.z - prevZ) - D);
        b.rod.scale.set(1, 1, gap); b.rod.position.z = -(D / 2 + gap / 2);
        if (b.seal) {
          const t = (now - b.seal.t0) / 1500;
          if (t > 0) {
            const tt = Math.min(1, t);
            b.body.rotation.z = easeIO(tt) * Math.PI * 2;
            b.body.position.y = Math.sin(Math.PI * tt) * 0.6;
            applySeal(b, easeIO(Math.min(1, tt * 1.15)));
            const skip = h % 4;
            beams.forEach((l, k) => {
              if (k === skip) { l.material.opacity = 0; return; }
              validators[k].getWorldPosition(tmp);
              const a = root.worldToLocal(tmp.clone()); const end = new THREE.Vector3(0, b.body.position.y + H / 2, b.z);
              const q = a.clone().lerp(end, Math.min(1, tt * 2.4));
              const pos = l.geometry.attributes.position; pos.setXYZ(0, a.x, a.y, a.z); pos.setXYZ(1, q.x, q.y, q.z); pos.needsUpdate = true;
              l.material.opacity = tt < 0.7 ? 1 : 1 - (tt - 0.7) / 0.3;
            });
            if (tt >= 1) { b.seal = null; b.body.rotation.z = 0; b.body.position.y = 0; beams.forEach((l) => (l.material.opacity = 0)); }
          }
        }
      }
      validators.forEach((m, k) => { m.rotation.y = now * 0.0006 * (k % 2 ? 1 : -1); });

      mouse.sx += (mouse.x - mouse.sx) * 0.04; mouse.sy += (mouse.y - mouse.sy) * 0.04;
      const Lc = -zOf(P() + 4);
      const cx = Math.sin(-YAW) * 0 + Math.cos(0.3) * 0;
      const dir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), YAW);
      const c = dir.clone().multiplyScalar(Lc * 0.5); c.y = -0.4;
      camera.position.set(c.x - 3.0 + mouse.sx * 1.2, 4.2 + Lc * 0.36 - mouse.sy * 0.7 - sk * 1.2, c.z + 6 + Lc * 0.95 + sk * 3);
      camera.lookAt(c.x, c.y, c.z);
      key.target.position.copy(c);

      if (tag.current) {
        gate.localToWorld(tmp.set(0, GH - 0.9 + 0.05, 0)).project(camera);
        tag.current.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * vw}px, ${(-tmp.y * 0.5 + 0.5) * vh}px)`;
        tag.current.style.opacity = blocks.size ? 1 : 0;
      }
      renderer.render(scene, camera);
    }
    let raf, timer;
    if (reduce) timer = setInterval(() => frame(performance.now()), 700);
    else { const loop = (t) => { frame(t); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }

    return () => {
      stop = true; cancelAnimationFrame(raf); clearInterval(timer);
      removeEventListener("pointermove", onMove); removeEventListener("scroll", onScroll); ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { x.map?.dispose?.(); x.dispose?.(); }); });
      pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="scene" ref={host} aria-hidden>
      <div className="gate-tag" ref={tag}><b>Finality gate</b><span>2⁄3 of validators sign · block sealed</span></div>
    </div>
  );
}
