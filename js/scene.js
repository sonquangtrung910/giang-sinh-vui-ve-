import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;

const PRESETS = {
  'midnight-emerald': {
    skyTop: '#03120d',
    skyMid: '#072a1e',
    skyBottom: '#0e4230',
    fog: '#061d15',
    ambient: '#84ccb0',
    rim: '#4cc499',
    warm: '#ffd89b',
    starTint: '#fff2cc',
  },
  'starry-crimson': {
    skyTop: '#120408',
    skyMid: '#2d0b14',
    skyBottom: '#4b1222',
    fog: '#1b060c',
    ambient: '#df9aa6',
    rim: '#d4516b',
    warm: '#ffd2a6',
    starTint: '#ffe0e6',
  },
  'aurora-frost': {
    skyTop: '#030d19',
    skyMid: '#09273d',
    skyBottom: '#11445c',
    fog: '#071b2a',
    ambient: '#98d9f5',
    rim: '#50e3db',
    warm: '#ffe0b5',
    starTint: '#d4f7ff',
  },
  'velvet-noel': {
    skyTop: '#080515',
    skyMid: '#1a1033',
    skyBottom: '#2d1b52',
    fog: '#110a24',
    ambient: '#bea9eb',
    rim: '#9273de',
    warm: '#ffe1a8',
    starTint: '#f3e6ff',
  },
};

const GIFT_THEMES = {
  wine: { box: 0x731428, ribbon: 0xe6c36a },
  emerald: { box: 0x0f4d38, ribbon: 0xe5c166 },
  gold: { box: 0xc59b38, ribbon: 0x99192c },
  cream: { box: 0xf1e8d5, ribbon: 0xa61c33 },
};

function makeRadialSpriteTexture(innerColor, outerColor, size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.45, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePresetSkyTexture(presetCfg) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, presetCfg.skyTop);
  g.addColorStop(0.55, presetCfg.skyMid);
  g.addColorStop(1, presetCfg.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBarkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4a2e1b';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30,16,8,0.45)' : 'rgba(96,62,38,0.35)';
    const x = (i * 17) % 128;
    const w = 2 + (i % 4);
    ctx.fillRect(x, 0, w, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignpostTexture(text) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 320;
  const ctx = c.getContext('2d');

  // Warm rustic wood board background
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#623a1f');
  grad.addColorStop(0.5, '#522f18');
  grad.addColorStop(1, '#3f2310');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 320);

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(28, 14, 5, 0.32)';
  ctx.lineWidth = 2;
  for (let y = 18; y < 320; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(200, y + 4, 440, y - 4, 640, y);
    ctx.stroke();
  }

  // Gold border trim
  ctx.strokeStyle = '#e5be67';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 608, 288);

  // Text
  const lines = String(text || 'Merry Christmas').split('\n').slice(0, 4);
  ctx.fillStyle = '#fff5dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = lines.length > 2 ? 40 : 48;
  ctx.font = `600 ${fontSize}px Georgia, "Palatino Linotype", serif`;
  const lineH = fontSize * 1.28;
  const startY = 160 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line.trim(), 320, startY + idx * lineH, 550);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function disposeObjectTree(root) {
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        if (mat.map && typeof mat.map.dispose === 'function') {
          mat.map.dispose();
        }
        if (typeof mat.dispose === 'function') {
          mat.dispose();
        }
      }
    }
  });
}

function makeEnvelopeLabelTexture(labelText) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fbf2de';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#cfa352';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.fillStyle = '#6f1a2c';
  ctx.font = 'italic 600 44px Georgia, "Palatino Linotype", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(labelText || 'For you ♡'), 256, 142, 430);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ChristmasTreeScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 3.8, 12.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 13.5;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.enablePan = false;
    this.controls.target.set(0, 2.45, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.45;
    this.controls.update();

    this.autoOrbitDesired = true;
    this.modalOpen = false;
    this.pointerDragging = false;
    this.cameraTween = null;

    this.config = null;
    this.interactables = new Map();
    this.raycastTargets = [];
    this.hoveredId = null;
    this.openedGiftId = null;

    this.fairyLights = [];
    this.animatedOrnaments = [];
    this.starHalo = null;
    this.starLight = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.downPos = { x: 0, y: 0 };

    this.clock = new THREE.Clock();
    this.rafId = null;

    this._initLights();
    this._initStageAndTree();
    this._initParticles();
    this._initDynamicGroups();
    this._bindEvents();
    this._animate();
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight(0x84ccb0, 0.72);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xd9f2e6, 0x16241b, 0.65);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe8c2, 1.85);
    this.keyLight.position.set(5.5, 8.5, 6.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 25;
    const d = 5.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0008;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x4cc499, 1.05);
    this.rimLight.position.set(-6.0, 5.2, -5.5);
    this.scene.add(this.rimLight);

    this.warmFillLight = new THREE.PointLight(0xffc978, 1.6, 12, 1.6);
    this.warmFillLight.position.set(0, 2.2, 3.6);
    this.scene.add(this.warmFillLight);
  }

  _initStageAndTree() {
    this.treeBaseGroup = new THREE.Group();
    this.scene.add(this.treeBaseGroup);

    // Snow-dusted stage
    const stageGeo = new THREE.CylinderGeometry(4.7, 5.1, 0.34, 64);
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0xe6eff5,
      roughness: 0.78,
      metalness: 0.04,
    });
    const stage = new THREE.Mesh(stageGeo, stageMat);
    stage.position.y = -0.17;
    stage.receiveShadow = true;
    this.treeBaseGroup.add(stage);

    // Soft snow mound under tree
    const moundGeo = new THREE.CylinderGeometry(2.35, 3.4, 0.22, 48);
    const moundMat = new THREE.MeshStandardMaterial({
      color: 0xf4f8fc,
      roughness: 0.72,
      metalness: 0.02,
    });
    const mound = new THREE.Mesh(moundGeo, moundMat);
    mound.position.y = 0.06;
    mound.receiveShadow = true;
    this.treeBaseGroup.add(mound);

    // Crimson & gold velvet tree skirt
    const skirtGeo = new THREE.CylinderGeometry(1.15, 1.65, 0.08, 48);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x6f1426,
      roughness: 0.85,
      metalness: 0.08,
    });
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.y = 0.16;
    skirt.receiveShadow = true;
    this.treeBaseGroup.add(skirt);

    const skirtTrimGeo = new THREE.TorusGeometry(1.63, 0.035, 10, 48);
    const skirtTrimMat = new THREE.MeshStandardMaterial({
      color: 0xdab254,
      roughness: 0.35,
      metalness: 0.7,
    });
    const skirtTrim = new THREE.Mesh(skirtTrimGeo, skirtTrimMat);
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.position.y = 0.14;
    this.treeBaseGroup.add(skirtTrim);

    // Rustic wooden trunk
    const barkTex = makeBarkTexture();
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 1.35, 24);
    const trunkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      color: 0x70482d,
      roughness: 0.9,
    });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.68;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.treeBaseGroup.add(trunk);

    // 7 sculpted layered pine foliage tiers with vertex color gradients
    const tiers = [
      { y: 1.52, r: 2.18, h: 1.28, segs: 16 },
      { y: 2.08, r: 1.92, h: 1.18, segs: 16 },
      { y: 2.62, r: 1.64, h: 1.08, segs: 15 },
      { y: 3.12, r: 1.36, h: 0.98, segs: 14 },
      { y: 3.60, r: 1.08, h: 0.88, segs: 13 },
      { y: 4.04, r: 0.80, h: 0.78, segs: 12 },
      { y: 4.46, r: 0.52, h: 0.72, segs: 11 },
    ];

    tiers.forEach((tier, idx) => {
      const tierGroup = new THREE.Group();
      tierGroup.position.y = tier.y;

      // Main scalloped cone
      const geo = new THREE.ConeGeometry(tier.r, tier.h, tier.segs * 2, 4, false);
      const pos = geo.attributes.position;
      const colors = [];
      const cInner = new THREE.Color(0x0b3a28);
      const cMid = new THREE.Color(0x14573b);
      const cTip = new THREE.Color(0x8bc4ad);

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const rad = Math.hypot(vx, vz);
        const angle = Math.atan2(vz, vx);

        // Fluted needle-bough silhouette
        if (rad > 0.05 && vy < tier.h * 0.28) {
          const lobe = Math.sin(angle * (tier.segs / 2) + idx * 0.9) * 0.09 * tier.r;
          const scale = (rad + lobe) / rad;
          pos.setX(i, vx * scale);
          pos.setZ(i, vz * scale);
          pos.setY(i, vy - Math.abs(lobe) * 0.25);
        }

        const normR = clamp(rad / tier.r, 0, 1);
        const col = cInner.clone().lerp(cMid, clamp(normR * 1.1, 0, 1));
        if (normR > 0.78 && vy < 0) {
          col.lerp(cTip, (normR - 0.78) * 1.9);
        }
        colors.push(col.r, col.g, col.b);
      }

      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.82,
        metalness: 0.05,
        flatShading: true,
      });

      const cone = new THREE.Mesh(geo, mat);
      cone.castShadow = true;
      cone.receiveShadow = true;
      tierGroup.add(cone);

      // Secondary offset needle skirt for lush fullness
      const innerGeo = new THREE.ConeGeometry(tier.r * 0.92, tier.h * 0.86, tier.segs, 2);
      const innerMat = new THREE.MeshStandardMaterial({
        color: 0x0e442f,
        roughness: 0.86,
        flatShading: true,
      });
      const innerCone = new THREE.Mesh(innerGeo, innerMat);
      innerCone.rotation.y = Math.PI / tier.segs + idx * 0.4;
      innerCone.position.y = -0.08;
      innerCone.castShadow = true;
      innerCone.receiveShadow = true;
      tierGroup.add(innerCone);

      this.treeBaseGroup.add(tierGroup);
    });

    // Spiral golden garland wrapping the cone
    const garlandPoints = [];
    const turns = 5.2;
    const totalPts = 140;
    for (let i = 0; i <= totalPts; i++) {
      const t = i / totalPts;
      const wy = lerp(4.52, 1.18, t);
      const R = lerp(0.35, 1.98, t) + 0.03;
      const theta = t * Math.PI * 2 * turns;
      garlandPoints.push(new THREE.Vector3(Math.sin(theta) * R, wy, Math.cos(theta) * R));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints);
    const garlandGeo = new THREE.TubeGeometry(garlandCurve, 180, 0.028, 8, false);
    const garlandMat = new THREE.MeshStandardMaterial({
      color: 0xf0c969,
      emissive: 0x452d05,
      roughness: 0.28,
      metalness: 0.82,
    });
    const garlandMesh = new THREE.Mesh(garlandGeo, garlandMat);
    garlandMesh.castShadow = true;
    this.treeBaseGroup.add(garlandMesh);

    // 68 twinkling fairy light bulbs + additive radial glow sprites
    const glowTex = makeRadialSpriteTexture('rgba(255,248,220,1)', 'rgba(255,195,95,0.42)', 96);
    const bulbColors = [0xffdf85, 0xff6e7f, 0xfff4d6, 0x99f0e2];
    const bulbGeo = new THREE.SphereGeometry(0.036, 10, 10);

    for (let i = 0; i < 68; i++) {
      const t = (i + 0.5) / 68;
      const wy = lerp(4.48, 1.15, t);
      const R = lerp(0.35, 1.96, t) + 0.05;
      const theta = i * 2.39996; // Golden angle distribution
      const colorHex = bulbColors[i % bulbColors.length];

      const bulbMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(Math.sin(theta) * R, wy, Math.cos(theta) * R);

      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: colorHex,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(0.28, 0.28, 1);
      bulb.add(sprite);

      this.treeBaseGroup.add(bulb);
      this.fairyLights.push({
        bulb,
        bulbMat,
        sprite,
        spriteMat,
        phase: i * 0.73,
        speed: 1.6 + (i % 5) * 0.45,
      });
    }
  }

  _initParticles() {
    // 1. Far background starfield
    const starCount = 300;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = 2 + r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starfieldMat = new THREE.PointsMaterial({
      color: 0xfff2cc,
      size: 0.16,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.starfield = new THREE.Points(starGeo, this.starfieldMat);
    this.scene.add(this.starfield);

    // 2. 420 Falling Snowflakes
    const snowTex = makeRadialSpriteTexture('rgba(255,255,255,1)', 'rgba(220,240,255,0.45)', 64);
    this.snowCount = 420;
    this.snowPositions = new Float32Array(this.snowCount * 3);
    this.snowSpeeds = new Float32Array(this.snowCount);
    this.snowPhases = new Float32Array(this.snowCount);

    for (let i = 0; i < this.snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 18;
      this.snowPositions[i * 3 + 1] = Math.random() * 10;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
      this.snowSpeeds[i] = 0.45 + Math.random() * 0.75;
      this.snowPhases[i] = Math.random() * Math.PI * 2;
    }

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      map: snowTex,
      color: 0xffffff,
      size: 0.16,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.snowPoints);

    // 3. 110 Rising & Orbiting Golden Sparkles
    const sparkleTex = makeRadialSpriteTexture('rgba(255,244,195,1)', 'rgba(245,195,80,0.4)', 64);
    this.sparkleCount = 110;
    this.sparklePositions = new Float32Array(this.sparkleCount * 3);
    this.sparkleAngles = new Float32Array(this.sparkleCount);
    this.sparkleHeights = new Float32Array(this.sparkleCount);
    this.sparkleRadii = new Float32Array(this.sparkleCount);

    for (let i = 0; i < this.sparkleCount; i++) {
      this.sparkleAngles[i] = Math.random() * Math.PI * 2;
      this.sparkleHeights[i] = 0.3 + Math.random() * 5.3;
      this.sparkleRadii[i] = 0.45 + Math.random() * 2.4;
      this.sparklePositions[i * 3] = Math.cos(this.sparkleAngles[i]) * this.sparkleRadii[i];
      this.sparklePositions[i * 3 + 1] = this.sparkleHeights[i];
      this.sparklePositions[i * 3 + 2] = Math.sin(this.sparkleAngles[i]) * this.sparkleRadii[i];
    }

    const sparkleGeo = new THREE.BufferGeometry();
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(this.sparklePositions, 3));
    const sparkleMat = new THREE.PointsMaterial({
      map: sparkleTex,
      color: 0xffdc7d,
      size: 0.19,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
    this.scene.add(this.sparklePoints);
  }

  _initDynamicGroups() {
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.dynamicGroup);

    this.signpostGroup = new THREE.Group();
    this.scene.add(this.signpostGroup);
    this._buildSignpostMesh('Merry Christmas');
  }

  _buildSignpostMesh(text) {
    while (this.signpostGroup.children.length > 0) {
      const child = this.signpostGroup.children[0];
      this.signpostGroup.remove(child);
      disposeObjectTree(child);
    }

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x5c361d,
      roughness: 0.88,
    });

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.55, 12), woodMat);
    post.position.y = 0.77;
    post.castShadow = true;
    this.signpostGroup.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), woodMat);
    cap.position.y = 1.56;
    this.signpostGroup.add(cap);

    const tex = makeSignpostTexture(text);
    const boardMat = new THREE.MeshStandardMaterial({
      color: 0x4f2e18,
      roughness: 0.82,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
    });

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.72, 0.08),
      [boardMat, boardMat, boardMat, boardMat, faceMat, boardMat]
    );
    board.position.set(0, 1.15, 0.05);
    board.castShadow = true;
    this.signpostGroup.add(board);

    this.signpostGroup.position.set(-2.45, 0.02, 1.38);
    this.signpostGroup.rotation.y = 0.38;
  }

  applyConfig(config) {
    this.config = config;
    this._applyBackground(config.backgroundPreset, config.customBackgroundUrl);
    this._buildSignpostMesh(config.signpostText);
    this._rebuildInteractables(config);
  }

  _setSceneBackground(tex) {
    const prev = this.scene.background;
    if (prev && prev.isTexture && prev !== tex) {
      prev.dispose();
    }
    this.scene.background = tex;
  }

  _applyBackground(presetName, customUrl) {
    this._bgRequestId = (this._bgRequestId || 0) + 1;
    const reqId = this._bgRequestId;

    const preset = PRESETS[presetName] || PRESETS['midnight-emerald'];
    const trimmedCustom = (customUrl || '').trim();
    const mode = trimmedCustom ? 'custom' : 'preset';

    document.body.setAttribute('data-background-mode', mode);
    document.body.setAttribute('data-background-preset', presetName || 'midnight-emerald');
    this.canvas.setAttribute('data-background-mode', mode);
    this.canvas.setAttribute('data-background-preset', presetName || 'midnight-emerald');

    this.ambientLight.color.set(preset.ambient);
    this.rimLight.color.set(preset.rim);
    this.warmFillLight.color.set(preset.warm);
    this.starfieldMat.color.set(preset.starTint);
    this.scene.fog = new THREE.FogExp2(preset.fog, trimmedCustom ? 0.012 : 0.022);

    const applyPresetSky = () => {
      if (reqId !== this._bgRequestId) return;
      this._setSceneBackground(makePresetSkyTexture(preset));
    };

    if (trimmedCustom) {
      const loader = new THREE.TextureLoader();
      loader.load(
        trimmedCustom,
        (tex) => {
          if (reqId !== this._bgRequestId) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          this._setSceneBackground(tex);
        },
        undefined,
        () => {
          applyPresetSky();
        }
      );
    } else {
      applyPresetSky();
    }
  }

  _rebuildInteractables(config) {
    while (this.dynamicGroup.children.length > 0) {
      const child = this.dynamicGroup.children[0];
      this.dynamicGroup.remove(child);
      disposeObjectTree(child);
    }
    this.interactables.clear();
    this.raycastTargets = [];
    this.animatedOrnaments = [];
    this.starHalo = null;
    this.starLight = null;
    this.hoveredId = null;
    this.openedGiftId = null;

    if (config.star) {
      this._createStarInteractable(config.star);
    }
    if (Array.isArray(config.ornaments)) {
      config.ornaments.forEach((orn) => this._createOrnamentInteractable(orn));
    }
    if (Array.isArray(config.gifts)) {
      config.gifts.forEach((gift, idx) => this._createGiftInteractable(gift, idx, config.gifts.length));
    }
    if (config.loveLetter) {
      this._createLoveLetterInteractable(config.loveLetter);
    }
  }

  _registerInteractable(id, type, data, group, extras = {}) {
    group.userData.interactableId = id;
    group.userData.interactableType = type;

    const hitMeshes = [];
    group.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactableId = id;
        child.userData.interactableType = type;
        hitMeshes.push(child);
        this.raycastTargets.push(child);
      }
    });

    this.dynamicGroup.add(group);
    this.interactables.set(id, {
      id,
      type,
      data,
      group,
      hitMeshes,
      baseScale: 1,
      targetScale: 1,
      ...extras,
    });
  }

  _createStarInteractable(star) {
    const group = new THREE.Group();
    const wx = ((Number(star.x ?? 50) - 50) * 0.03);
    group.position.set(wx, 5.15, 0);

    // 5-pointed star shape
    const shape = new THREE.Shape();
    const outerR = 0.34;
    const innerR = 0.145;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    geo.center();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffde70,
      emissive: 0xffb733,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.86,
    });
    const starMesh = new THREE.Mesh(geo, mat);
    starMesh.castShadow = true;
    group.add(starMesh);

    const haloTex = makeRadialSpriteTexture('rgba(255,244,185,1)', 'rgba(255,190,70,0.35)', 128);
    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffe28a,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starHalo = new THREE.Sprite(haloMat);
    this.starHalo.scale.set(1.5, 1.5, 1);
    group.add(this.starHalo);

    this.starLight = new THREE.PointLight(0xffd77a, 2.2, 7.5, 1.7);
    group.add(this.starLight);

    // Invisible click proxy sphere for reliable center clicking
    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 12),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    group.add(proxy);

    this._registerInteractable(star.id, 'star', star, group, { starMesh });
  }

  _createOrnamentInteractable(orn) {
    const t = clamp((Number(orn.y) - 15) / 72, 0, 1);
    const wy = lerp(4.55, 1.15, t);
    const R = lerp(0.32, 1.95, t);
    const nx = clamp((Number(orn.x) - 50) / 34, -1, 1);
    const theta = nx * (Math.PI * 0.44);
    const wx = Math.sin(theta) * (R + 0.08);
    const wz = Math.cos(theta) * (R + 0.08);

    const group = new THREE.Group();
    group.position.set(wx, wy, wz);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xecc464,
      emissive: 0x3b2606,
      roughness: 0.24,
      metalness: 0.88,
    });

    if (orn.category === 'redBauble') {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xb91c34,
        emissive: 0x33040c,
        roughness: 0.18,
        metalness: 0.42,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 22), mat);
      sphere.castShadow = true;
      group.add(sphere);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.045, 12), goldMat);
      cap.position.y = 0.148;
      group.add(cap);

      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16), goldMat);
      hook.position.y = 0.185;
      group.add(hook);
    } else if (orn.category === 'goldBauble') {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf1cc6e,
        emissive: 0x452d08,
        roughness: 0.2,
        metalness: 0.88,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 22), mat);
      sphere.castShadow = true;
      group.add(sphere);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.014, 10, 28), goldMat);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.045, 12), goldMat);
      cap.position.y = 0.148;
      group.add(cap);
    } else if (orn.category === 'heart') {
      const hs = new THREE.Shape();
      hs.moveTo(0, 0.05);
      hs.bezierCurveTo(0, 0.12, -0.11, 0.14, -0.13, 0.04);
      hs.bezierCurveTo(-0.15, -0.05, -0.04, -0.11, 0, -0.15);
      hs.bezierCurveTo(0.04, -0.11, 0.15, -0.05, 0.13, 0.04);
      hs.bezierCurveTo(0.11, 0.14, 0, 0.12, 0, 0.05);

      const geo = new THREE.ExtrudeGeometry(hs, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.022,
        bevelSegments: 2,
      });
      geo.center();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xc91e3a,
        emissive: 0x3b0510,
        roughness: 0.24,
        metalness: 0.35,
      });
      const heartMesh = new THREE.Mesh(geo, mat);
      heartMesh.castShadow = true;
      group.add(heartMesh);

      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16), goldMat);
      loop.position.y = 0.15;
      group.add(loop);
    } else if (orn.category === 'bell') {
      const pts = [
        new THREE.Vector2(0.01, 0.14),
        new THREE.Vector2(0.06, 0.12),
        new THREE.Vector2(0.085, 0.03),
        new THREE.Vector2(0.135, -0.09),
        new THREE.Vector2(0.15, -0.12),
        new THREE.Vector2(0.115, -0.12),
      ];
      const geo = new THREE.LatheGeometry(pts, 24);
      const bellMesh = new THREE.Mesh(geo, goldMat);
      bellMesh.castShadow = true;
      group.add(bellMesh);

      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), goldMat);
      clapper.position.y = -0.13;
      group.add(clapper);

      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16), goldMat);
      loop.position.y = 0.165;
      group.add(loop);

      this.animatedOrnaments.push({ type: 'bell', group, phase: theta * 2.1 });
    } else {
      // snowflake crystal
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xdff6ff,
        emissive: 0x4ca8d6,
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.65,
      });
      const armGeo = new THREE.BoxGeometry(0.28, 0.032, 0.028);
      for (let k = 0; k < 3; k++) {
        const arm = new THREE.Mesh(armGeo, crystalMat);
        arm.rotation.z = (k * Math.PI) / 3;
        group.add(arm);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), crystalMat);
      group.add(gem);
      this.animatedOrnaments.push({ type: 'snowflake', group, phase: wy });
    }

    // Generous transparent hit sphere so raycasts near center always succeed
    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 10, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    group.add(proxy);

    this._registerInteractable(orn.id, 'ornament', orn, group);
  }

  _createGiftInteractable(gift, index, totalCount) {
    const presetSlots = [
      { x: -1.62, y: 0.28, z: 1.95, ry: 0.35 },
      { x: -0.62, y: 0.26, z: 2.38, ry: 0.15 },
      { x: 0.62, y: 0.26, z: 2.38, ry: -0.15 },
      { x: 1.62, y: 0.28, z: 1.95, ry: -0.35 },
    ];

    let slot;
    if (totalCount <= 4 && presetSlots[index]) {
      slot = presetSlots[index];
    } else {
      const frac = totalCount === 1 ? 0.5 : index / (totalCount - 1);
      const angle = lerp(-0.88, 0.88, frac);
      slot = {
        x: Math.sin(angle) * 2.45,
        y: 0.27,
        z: Math.cos(angle) * 2.45,
        ry: -angle * 0.45,
      };
    }

    const theme = GIFT_THEMES[gift.boxTheme] || GIFT_THEMES.wine;
    const group = new THREE.Group();
    group.position.set(slot.x, slot.y, slot.z);
    group.rotation.y = slot.ry;

    const boxMat = new THREE.MeshStandardMaterial({
      color: theme.box,
      roughness: 0.52,
      metalness: 0.14,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: theme.ribbon,
      roughness: 0.28,
      metalness: 0.65,
    });

    const w = 0.56;
    const h = 0.42;
    const d = 0.56;

    // Box body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.01, d + 0.016), ribbonMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.016, h + 0.01, 0.08), ribbonMat);
    group.add(r1, r2);

    // Hinged lid pivoted at back edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h / 2, -d / 2);

    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.1, d + 0.05), boxMat);
    lidMesh.position.set(0, 0.045, d / 2);
    lidMesh.castShadow = true;
    lidPivot.add(lidMesh);

    const lidR1 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, d + 0.065), ribbonMat);
    lidR1.position.set(0, 0.048, d / 2);
    const lidR2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.065, 0.11, 0.085), ribbonMat);
    lidR2.position.set(0, 0.048, d / 2);
    lidPivot.add(lidR1, lidR2);

    // Sculpted bow loops
    const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20), ribbonMat);
    bowLeft.position.set(-0.075, 0.125, d / 2);
    bowLeft.rotation.set(0.3, 0.2, 0.4);
    const bowRight = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20), ribbonMat);
    bowRight.position.set(0.075, 0.125, d / 2);
    bowRight.rotation.set(0.3, -0.2, -0.4);
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), ribbonMat);
    bowKnot.position.set(0, 0.115, d / 2);
    lidPivot.add(bowLeft, bowRight, bowKnot);

    group.add(lidPivot);

    this._registerInteractable(gift.id, 'gift', gift, group, {
      lidPivot,
      lidAngle: 0,
      targetLidAngle: 0,
    });
  }

  _createLoveLetterInteractable(loveLetter) {
    const group = new THREE.Group();
    group.position.set(0, 0.26, 2.68);

    // Velvet cushion base
    const cushionGeo = new THREE.BoxGeometry(0.86, 0.14, 0.62);
    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0x6f1427,
      roughness: 0.82,
      metalness: 0.06,
    });
    const cushion = new THREE.Mesh(cushionGeo, cushionMat);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    group.add(cushion);

    const goldPiping = new THREE.Mesh(
      new THREE.BoxGeometry(0.89, 0.03, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xe0ba60, roughness: 0.35, metalness: 0.72 })
    );
    goldPiping.position.y = -0.02;
    group.add(goldPiping);

    // Tilted envelope resting on cushion
    const envGroup = new THREE.Group();
    envGroup.position.set(0, 0.14, 0.02);
    envGroup.rotation.x = -0.42;

    const labelTex = makeEnvelopeLabelTexture(loveLetter.envelopeLabel || 'For you ♡');
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbf1dc, roughness: 0.6 });
    const faceMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.55 });

    const envelope = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.04, 0.44),
      [paperMat, paperMat, faceMat, paperMat, paperMat, paperMat]
    );
    envelope.castShadow = true;
    envGroup.add(envelope);

    // Crimson wax seal
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.066, 0.022, 20),
      new THREE.MeshStandardMaterial({
        color: 0x9e162e,
        emissive: 0x2a040b,
        roughness: 0.32,
        metalness: 0.25,
      })
    );
    seal.position.set(0, 0.03, -0.055);
    envGroup.add(seal);

    group.add(envGroup);

    this._registerInteractable('__love_letter__', 'letter', loveLetter, group);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', this._onResize);

    this.controls.addEventListener('start', () => {
      this.pointerDragging = true;
      this.cameraTween = null;
      this._syncAutoRotate();
    });

    this.controls.addEventListener('end', () => {
      this.pointerDragging = false;
      this._syncAutoRotate();
    });

    this._onPointerDown = (e) => {
      if (e.button !== 0) return;
      this.downPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerMove = (e) => {
      const hit = this._raycastAtClient(e.clientX, e.clientY);
      if (hit) {
        if (this.hoveredId !== hit.id) {
          this._setHovered(hit.id);
        }
        this.canvas.style.cursor = 'pointer';
        if (typeof this.callbacks.onHoverItem === 'function') {
          this.callbacks.onHoverItem(hit.entry, e.clientX, e.clientY);
        }
      } else {
        if (this.hoveredId !== null) {
          this._setHovered(null);
        }
        this.canvas.style.cursor = 'grab';
        if (typeof this.callbacks.onHoverItem === 'function') {
          this.callbacks.onHoverItem(null, e.clientX, e.clientY);
        }
      }
    };

    this._onPointerUp = (e) => {
      if (e.button !== 0) return;
      const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
      if (dist >= 6) return; // Dragging camera, do not select item

      const hit = this._raycastAtClient(e.clientX, e.clientY);
      if (hit && typeof this.callbacks.onSelectItem === 'function') {
        this.triggerSelectionVisual(hit.id);
        this.callbacks.onSelectItem(hit.id, hit.entry.type);
      }
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
  }

  _raycastAtClient(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObjects(this.raycastTargets, false);
    for (const h of hits) {
      const id = h.object.userData?.interactableId;
      if (id && this.interactables.has(id)) {
        return { id, entry: this.interactables.get(id) };
      }
    }
    return null;
  }

  _setHovered(id) {
    if (this.hoveredId && this.interactables.has(this.hoveredId)) {
      this.interactables.get(this.hoveredId).targetScale = 1;
    }
    this.hoveredId = id;
    if (id && this.interactables.has(id)) {
      this.interactables.get(id).targetScale = 1.18;
    }
  }

  triggerSelectionVisual(id) {
    // Close previously opened gift lid, open clicked gift lid
    if (this.openedGiftId && this.interactables.has(this.openedGiftId)) {
      const prev = this.interactables.get(this.openedGiftId);
      if (prev.lidPivot) prev.targetLidAngle = 0;
    }
    const entry = this.interactables.get(id);
    if (entry && entry.type === 'gift' && entry.lidPivot) {
      entry.targetLidAngle = -0.62;
      this.openedGiftId = id;
    }
  }

  clearSelectionVisual() {
    if (this.openedGiftId && this.interactables.has(this.openedGiftId)) {
      const prev = this.interactables.get(this.openedGiftId);
      if (prev.lidPivot) prev.targetLidAngle = 0;
    }
    this.openedGiftId = null;
  }

  setModalOpen(open) {
    this.modalOpen = Boolean(open);
    if (!open) {
      this.clearSelectionVisual();
    }
    this._syncAutoRotate();
  }

  setAutoOrbit(enabled) {
    this.autoOrbitDesired = Boolean(enabled);
    this._syncAutoRotate();
  }

  _syncAutoRotate() {
    this.controls.autoRotate = this.autoOrbitDesired && !this.modalOpen && !this.pointerDragging;
  }

  transitionToPrimary(durationMs = 1100) {
    this._startCameraTween(
      new THREE.Vector3(0, 2.75, 8.2),
      new THREE.Vector3(0, 2.35, 0),
      durationMs
    );
  }

  resetCamera(durationMs = 750) {
    this._startCameraTween(
      new THREE.Vector3(0, 2.75, 8.2),
      new THREE.Vector3(0, 2.35, 0),
      durationMs
    );
  }

  resetCameraInstant() {
    this.cameraTween = null;
    this.camera.position.set(0, 2.75, 8.2);
    this.controls.target.set(0, 2.35, 0);
    this.camera.updateMatrixWorld();
    this.controls.update();
  }

  _startCameraTween(toPos, toTarget, durationMs) {
    this.cameraTween = {
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      start: performance.now(),
      duration: durationMs,
    };
  }

  getScreenPosition(id) {
    const resolvedId = id === 'love-letter' ? '__love_letter__' : id;
    const entry = this.interactables.get(resolvedId);
    if (!entry) return null;

    this.camera.updateMatrixWorld();
    const box = new THREE.Box3().setFromObject(entry.group);
    const center = new THREE.Vector3();
    box.getCenter(center);

    const projected = center.project(this.camera);
    if (projected.z > 1 || projected.z < -1) return null;

    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (projected.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-projected.y * 0.5 + 0.5) * rect.height + rect.top,
    };
  }

  getDebugState() {
    const ornaments = this.config?.ornaments?.length ?? 0;
    const gifts = this.config?.gifts?.length ?? 0;
    const starCount = this.config?.star ? 1 : 0;
    const trimmedBg = (this.config?.customBackgroundUrl || '').trim();
    return {
      starCount,
      ornamentCount: ornaments,
      giftCount: gifts,
      backgroundMode: trimmedBg ? 'custom' : 'preset',
      backgroundPreset: this.config?.backgroundPreset || 'midnight-emerald',
      autoOrbit: this.autoOrbitDesired,
      interactableIds: Array.from(this.interactables.keys()),
    };
  }

  _animate() {
    this.rafId = window.requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Camera tween
    if (this.cameraTween) {
      const progress = clamp((performance.now() - this.cameraTween.start) / this.cameraTween.duration, 0, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      this.camera.position.lerpVectors(this.cameraTween.fromPos, this.cameraTween.toPos, ease);
      this.controls.target.lerpVectors(this.cameraTween.fromTarget, this.cameraTween.toTarget, ease);
      if (progress >= 1) {
        this.cameraTween = null;
      }
    }

    this.controls.update();

    // Twinkle fairy lights
    for (const light of this.fairyLights) {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * light.speed + light.phase);
      light.bulbMat.emissiveIntensity = 0.75 + wave * 1.35;
      light.spriteMat.opacity = 0.42 + wave * 0.52;
      const s = 0.22 + wave * 0.12;
      light.sprite.scale.set(s, s, 1);
    }

    // Star halo pulse
    if (this.starHalo) {
      const pulse = 1.42 + Math.sin(elapsed * 2.2) * 0.18;
      this.starHalo.scale.set(pulse, pulse, 1);
      this.starHalo.material.opacity = 0.74 + Math.sin(elapsed * 2.2) * 0.16;
    }

    // Ornament subtle animations
    for (const anim of this.animatedOrnaments) {
      if (anim.type === 'bell') {
        anim.group.rotation.z = Math.sin(elapsed * 2.0 + anim.phase) * 0.08;
      } else if (anim.type === 'snowflake') {
        anim.group.rotation.y = elapsed * 0.65 + anim.phase;
      }
    }

    // Interactable hover scale & gift lid smoothing
    for (const entry of this.interactables.values()) {
      entry.baseScale = lerp(entry.baseScale, entry.targetScale, Math.min(1, dt * 10));
      entry.group.scale.setScalar(entry.baseScale);
      if (entry.lidPivot) {
        entry.lidAngle = lerp(entry.lidAngle, entry.targetLidAngle, Math.min(1, dt * 8));
        entry.lidPivot.rotation.x = entry.lidAngle;
      }
    }

    // Falling snow update
    const snowArr = this.snowPoints.geometry.attributes.position.array;
    for (let i = 0; i < this.snowCount; i++) {
      const idx = i * 3;
      snowArr[idx + 1] -= this.snowSpeeds[i] * dt;
      snowArr[idx] += Math.sin(elapsed * 0.9 + this.snowPhases[i]) * 0.22 * dt;
      snowArr[idx + 2] += Math.cos(elapsed * 0.7 + this.snowPhases[i]) * 0.18 * dt;
      if (snowArr[idx + 1] < 0.04) {
        snowArr[idx + 1] = 9.5;
        snowArr[idx] = (Math.random() - 0.5) * 18;
        snowArr[idx + 2] = (Math.random() - 0.5) * 18;
      }
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;

    // Orbiting golden sparkles update
    const spArr = this.sparklePoints.geometry.attributes.position.array;
    for (let i = 0; i < this.sparkleCount; i++) {
      this.sparkleAngles[i] += dt * (0.28 + (i % 4) * 0.08);
      this.sparkleHeights[i] += dt * 0.24;
      if (this.sparkleHeights[i] > 5.7) {
        this.sparkleHeights[i] = 0.25;
      }
      const r = this.sparkleRadii[i] * (0.85 + 0.15 * Math.sin(elapsed + i));
      spArr[i * 3] = Math.cos(this.sparkleAngles[i]) * r;
      spArr[i * 3 + 1] = this.sparkleHeights[i];
      spArr[i * 3 + 2] = Math.sin(this.sparkleAngles[i]) * r;
    }
    this.sparklePoints.geometry.attributes.position.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }
}
