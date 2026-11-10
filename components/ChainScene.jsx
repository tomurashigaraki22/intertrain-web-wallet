"use client";

/* The chain, drawn as it actually behaves.
   Real data: latest_height and finalized_height from the node.
   - Each block is a plate, newest at the front, receding into the past.
   - Blocks ahead of the finality gate are pending (graphite).
   - When finalized_height advances, three of the four validators sign
     (two-thirds quorum), the block turns over and is sealed gold with the WSK mark.
   No pulse, no bloom: only geometry, light and motion that means something. */

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { client } from "@/lib/chain";

const SPACING = 1.7;      // distance between block centres along z
const BW = 2.3, BH = 0.7, BD = 1.15;
const BG = 0x0b0a07;
const GOLD = 0xf0b323, GRAPHITE = 0x3b3424;
const ease = (t) => 1 - Math.pow(1 - t, 3);
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function labelTexture(text, sealed) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = sealed ? "#2b1f02" : "#d8cca8";
  g.font = "500 44px 'JetBrains Mono', ui-monospace, monospace";
  g.textBaseline = "middle";
  g.fillText("#" + Number(text).toLocaleString("en-US"), 30, 128);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function ChainScene() {
  const host = useRef(null);
  const tag = useRef(null);

  useEffect(() => {
    const el = host.current; if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BG, 16, 46);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    const key = new THREE.DirectionalLight(0xfff1d0, 2.1);
    key.position.set(5, 9, 6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -34, near: 1, far: 40 });
    key.shadow.bias = -0.0004;
    scene.add(key, key.target);
    scene.add(new THREE.HemisphereLight(0x9a8f70, 0x0b0a07, 0.35));

    // ground that only receives shadow, so blocks sit on something
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 90), new THREE.ShadowMaterial({ opacity: 0.45 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -BH / 2 - 0.001, -20); ground.receiveShadow = true;
    scene.add(ground);
    const grid = new THREE.GridHelper(60, 40, 0x2a2414, 0x1a160b);
    grid.position.set(0, -BH / 2 - 0.01, -20); grid.material.transparent = true; grid.material.opacity = 0.5; scene.add(grid);

    const wsk = new THREE.TextureLoader().load("/wsk.png"); wsk.colorSpace = THREE.SRGBColorSpace; wsk.anisotropy = 4;
    const boxGeo = new RoundedBoxGeometry(BW, BH, BD, 3, 0.07);
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(BW, BH, BD));
    const rodGeo = new THREE.CylinderGeometry(0.05, 0.05, SPACING - BD, 10);
    const markGeo = new THREE.PlaneGeometry(0.62, 0.62 * 118 / 206);
    const labelGeo = new THREE.PlaneGeometry(1.2, 0.6);

    const blocks = new Map(); // height -> block
    const root = new THREE.Group(); scene.add(root);
    let latest = 0, finalized = 0, lag = 12, started = false;
    const zOf = (i) => -SPACING * (i <= 5 ? i : 5 + (i - 5) * 0.5); // the near chain at full spacing, the deep past compressed
    const lagSlots = () => Math.min(Math.max(lag, 3), 15);

    // finality gate: a thin frame the chain passes through
    const gate = new THREE.Group();
    const gw = BW + 0.9, gh = 2.2;
    const gateFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(gw, gh, 0.02)),
      new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.8 })
    );
    gateFrame.position.y = gh / 2 - BH / 2; gate.add(gateFrame); root.add(gate);

    // validators: four octahedra on a bar above the gate
    const validators = [];
    const vGeo = new THREE.OctahedronGeometry(0.2, 0);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(vGeo, new THREE.MeshStandardMaterial({ color: 0x1a160b, metalness: 0.8, roughness: 0.3 }));
      m.position.set((i - 1.5) * 0.95, gh + 0.55, 0); m.castShadow = true; gate.add(m);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(vGeo), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.5 }));
      m.add(e); validators.push(m);
    }
    const beams = []; // vote lines validator -> sealing block
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0 }));
      l.frustumCulled = false; root.add(l); beams.push(l);
    }

    function makeBlock(h, sealed) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.35, roughness: 0.55 }));
      body.castShadow = true; body.receiveShadow = true; grp.add(body);
      const edges = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: 0x8a7a4c, transparent: true, opacity: 0.9 }));
      body.add(edges);
      const label = new THREE.Mesh(labelGeo, new THREE.MeshBasicMaterial({ map: labelTexture(h, false), transparent: true, toneMapped: false }));
      label.rotation.x = -Math.PI / 2; label.position.set(-BW / 2 + 0.7, BH / 2 + 0.003, 0.1); grp.add(label);
      const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ map: wsk, transparent: true, opacity: 0, toneMapped: false }));
      mark.rotation.x = -Math.PI / 2; mark.position.set(BW / 2 - 0.55, BH / 2 + 0.004, 0); grp.add(mark);
      const rod = new THREE.Mesh(rodGeo, new THREE.MeshStandardMaterial({ color: 0x3a3220, metalness: 0.5, roughness: 0.5 }));
      rod.rotation.x = Math.PI / 2; rod.position.set(0, 0, -(SPACING) / 2); grp.add(rod);
      const b = { h, grp, body, label, mark, rod, edges, sealed: false, seal: null, born: performance.now(), z: 0, y: 0 };
      root.add(grp); blocks.set(h, b);
      if (sealed) applySeal(b, 1);
      return b;
    }

    function applySeal(b, t) { // t 0..1 : graphite -> gold
      const c = new THREE.Color(GRAPHITE).lerp(new THREE.Color(GOLD), t);
      b.body.material.color.copy(c);
      b.body.material.metalness = 0.35 + 0.4 * t; b.body.material.roughness = 0.55 - 0.23 * t;
      b.edges.material.color.set(t > 0.5 ? 0xffd86a : 0x8a7a4c);
      b.rod.material.color.set(t > 0.5 ? 0xb88410 : 0x3a3220);
      b.mark.material.opacity = t > 0.5 ? (t - 0.5) * 2 : 0;
      if (t >= 1 && !b.sealed) { b.sealed = true; b.label.material.map = labelTexture(b.h, true); b.label.material.needsUpdate = true; }
    }

    function sync(info) {
      const L = Number(info.latest_height), F = Number(info.finalized_height);
      if (!L || !F) return;
      lag = L - F;
      const keep = lagSlots() + 5;
      if (!started) {
        started = true;
        for (let h = L - keep; h <= L; h++) { const b = makeBlock(h, h <= F); b.y = 0; b.grp.position.set(0, 0, zOf(L - h)); b.z = b.grp.position.z; }
        latest = L; finalized = F; return;
      }
      for (let h = latest + 1; h <= Math.min(L, latest + 6); h++) {
        const b = makeBlock(h, false); b.grp.position.set(0, 6, 4); b.y = 6; b.z = 4; b.drop = performance.now();
      }
      if (L - latest > 6) { for (const [h, b] of blocks) { root.remove(b.grp); blocks.delete(h); } started = false; sync(info); return; }
      latest = Math.max(latest, L);
      for (let h = finalized + 1; h <= F; h++) { const b = blocks.get(h); if (b && !b.seal) b.seal = { t0: performance.now() + (h - finalized - 1) * 450 }; }
      finalized = Math.max(finalized, F);
    }

    let stop = false, offline = false;
    async function poll() {
      try { sync(await client.chainInfo()); offline = false; } catch { offline = true; }
      if (!stop) setTimeout(poll, 2500);
    }
    poll();

    // camera framing, with mouse + scroll parallax
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e) => { const r = el.getBoundingClientRect(); mouse.x = ((e.clientX - r.left) / r.width - 0.5) * 2; mouse.y = ((e.clientY - r.top) / r.height - 0.5) * 2; };
    addEventListener("pointermove", onMove);
    let scrollK = 0; const onScroll = () => { scrollK = Math.min(1, scrollY / 700); };
    addEventListener("scroll", onScroll, { passive: true });

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 520 ? 46 : 34; camera.updateProjectionMatrix();
    };
    resize(); const ro = new ResizeObserver(resize); ro.observe(el);

    const v = new THREE.Vector3();
    function frame(now) {
      const gz = zOf(lagSlots());
      gate.position.set(0, 0, gz + SPACING * 0.25);

      for (const [h, b] of blocks) {
        const i = latest - h, tz = zOf(i);
        if (b.drop) { // arrival: slide in from the front and settle
          const t = Math.min(1, (now - b.drop) / 900); b.y = 6 * (1 - ease(t)); if (t >= 1) b.drop = 0;
        }
        b.z += (tz - b.z) * (reduce ? 1 : 0.09); b.grp.position.set(0, b.y, b.z);
        if (i > lagSlots() + 5) { root.remove(b.grp); blocks.delete(h); continue; }
        if (b.seal) {
          const t = (now - b.seal.t0) / 1400;
          if (t > 0) {
            const tt = Math.min(1, t);
            b.body.rotation.z = easeIO(tt) * Math.PI;            // the block turns over
            b.body.position.y = Math.sin(Math.PI * tt) * 0.35;
            applySeal(b, easeIO(tt));
            // quorum: three of four validators vote
            const skip = h % 4;
            beams.forEach((l, k) => {
              if (k === skip) { l.material.opacity = 0; return; }
              const a = validators[k].getWorldPosition(v.set(0, 0, 0)).clone();
              const p = l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z);
              const end = new THREE.Vector3(0, BH / 2, b.z); const q = a.clone().lerp(end, Math.min(1, tt * 2.2));
              p.setXYZ(1, q.x, q.y, q.z); p.needsUpdate = true;
              l.material.opacity = tt < 0.75 ? 0.9 : 0.9 * (1 - (tt - 0.75) / 0.25);
            });
            if (tt >= 1) { b.seal = null; b.body.rotation.z = 0; b.body.position.y = 0; beams.forEach((l) => (l.material.opacity = 0)); }
          }
        }
      }
      validators.forEach((m, k) => { m.rotation.y = now * 0.0004 * (k % 2 ? 1 : -1); m.rotation.x = 0.4; });

      // camera: a three-quarter view down the chain, easing with the pointer and the scroll
      mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
      const front = 0, back = gz - 3;
      camera.position.set(4.6 + mouse.sx * 0.9, 4.4 - mouse.sy * 0.5 - scrollK * 1.2, 8.4 + scrollK * 3);
      camera.lookAt(-1.6 + mouse.sx * 0.2, 0.1, (front + back) / 2 + 2.5);
      key.target.position.set(0, 0, gz / 2);

      if (tag.current) { // caption pinned to the gate
        v.set(gw / 2, gh - BH / 2, gate.position.z).project(camera);
        const w = el.clientWidth, hh = el.clientHeight;
        tag.current.style.transform = `translate(calc(${(v.x * 0.5 + 0.5) * w - 12}px - 100%), ${(-v.y * 0.5 + 0.5) * hh}px)`;
        tag.current.style.opacity = blocks.size ? 1 : 0;
      }
      renderer.render(scene, camera);
    }
    let raf;
    const loop = (t) => { frame(t); raf = requestAnimationFrame(loop); };
    if (reduce) { const t = setInterval(() => frame(performance.now()), 600); raf = 0; var timer = t; } else raf = requestAnimationFrame(loop);

    return () => {
      stop = true; cancelAnimationFrame(raf); if (timer) clearInterval(timer);
      removeEventListener("pointermove", onMove); removeEventListener("scroll", onScroll); ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { x.map?.dispose?.(); x.dispose?.(); }); });
      pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="scene" ref={host} aria-hidden>
      <div className="gate-tag" ref={tag}><b>Finality gate</b><span>2⁄3 validators sign, block is sealed</span></div>
    </div>
  );
}
