import * as T from 'three';

const palette = ['#7cd5dc', '#e8b471', '#adbbc0', '#e5917c'];
const origin = new T.Vector3();
const damp = x => Math.min(1, Math.max(0, x));
const smooth = x => (x = damp(x), x * x * (3 - 2 * x));
const deckY = -.06;
const railHeight = .035;
const puckHeight = .16;
const ballRadius = .135;
const rubricTravel = .46;
const layouts = {
  cover: [[-1.26, .16, -.16], [1.24, -.13, .19]],
  predictions: [[-1.32, .04, -.10], [1.27, .04, .10]],
  responses: [[-2.36, -.07, -.07], [0, .08, .06], [2.36, -.07, -.07]],
  branches: [[-1.85, .06, 0], [1.17, -.10, -.91], [1.17, .09, .91]],
  judges: [[-1.3, .07, 0], [1.3, -.07, 0]],
  teaserRubrics: [[-1.55, .08, 0], [1.05, -.11, -.68], [1.05, .08, .83]],
};
const cardSetFor = { branches: 1, judges: 2, teaserRubrics: 3 };
const cameras = {
  // Radius, bearing, elevation, vertical FOV. Orientations are in degrees.
  cover: [6.9, 20, 37, 36],
  predictions: [8.0, 26, 31, 36],
  responses: [8.7, 8, 58, 36],
  branches: [8.4, 14, 54, 36],
  halo: [8.3, 13, 60, 36],
  judges: [7.9, 22, 38, 36],
  teaserRubrics: [8.0, 12, 55, 36],
  valley: [11.9, -26, 42, 39],
  pca: [7.8, 23, 28, 39],
};

function loss(x, z, r) {
  return .12 * (x * x + 2 * r * x * z + z * z);
}

export function makeWorld() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const camera = new T.PerspectiveCamera(39, 1, .1, 80);
  const scene = new T.Scene();
  scene.background = new T.Color(0x08090d);
  const key = new T.DirectionalLight(0xffe6c8, 2.9);
  key.position.set(-4.1, 7, 3.8);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 4.5, bottom: -4.5, near: .4, far: 18 });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = .013;
  key.shadow.bias = -.00015;
  key.shadow.radius = 3;
  const rim = new T.DirectionalLight(0xa0d4e5, 1.17);
  rim.position.set(3.5, 2.4, -5);
  scene.add(key, rim, new T.HemisphereLight(0xc5d7de, 0x716853, .75));

  const bench = new T.Group();
  scene.add(bench);
  const board = slab(bench, 7.5, 4.4, .22, .06, 0x253236, [0, deckY - .22, 0]);
  board.receiveShadow = true;
  // Marks live on the unused front margin, ahead of the answer slots.
  for (let i = 0; i <= 24; i++) {
    box(bench, .017, .005, i % 4 === 0 ? .20 : .10, 0x77898d, [-3 + i * .25, deckY + .0025, 1.82]);
  }
  const cardSets = [
    ['A', 'B', 'C'], ['HelpSteer2', 'Human', 'Clef'], ['9B', '27B', ''], ['Answer', 'Correctness', 'Clarity'],
  ].map(labels => labels.map((label, i) => makeCard(label, palette[i])));

  const halo = new T.Group();
  bench.add(halo);
  const hub = slab(halo, 1.36, 1.7, .20, .035, 0xdb9a51, [-2.41, deckY, 0]);
  hub.castShadow = true;
  const spokes = Array.from({ length: 4 }, (_, i) => {
    const z = (i - 1.5) * .92;
    const rail = box(halo, 4.7, railHeight, .18, 0x658087, [.87, deckY + railHeight / 2, z]);
    const glyph = slab(halo, .49, .46, puckHeight, .025, 0x66c9d4, [0, deckY + railHeight, z]);
    glyph.castShadow = true;
    return { rail, glyph, z };
  });

  function makeCard(label, color) {
    const group = new T.Group();
    bench.add(group);
    const dims = label.length > 4 ? 1.8 : 1.45;
    const body = slab(group, dims, 1.13, .24, .037, color, [0, 0, 0]);
    body.castShadow = true;
    const face = slab(group, dims - .11, 1.02, .012, .004, 0x172326, [0, .24, 0]);
    face.receiveShadow = true;
    const decal = document.createElement('canvas');
    decal.width = 400;
    decal.height = 264;
    const ctx = decal.getContext('2d');
    ctx.fillStyle = color;
    ctx.font = `700 ${label.length > 4 ? 60 : 107}px "Avenir Next", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 200, 123, 344);
    ctx.fillRect(41, 211, 146, 6);
    ctx.fillStyle = '#94aab9';
    ctx.fillRect(41, 229, 94, 3);
    const texture = new T.CanvasTexture(decal);
    texture.colorSpace = T.SRGBColorSpace;
    const print = new T.Mesh(new T.PlaneGeometry(dims - .14, .99),
      new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    print.rotation.x = -Math.PI / 2;
    print.position.y = .253;
    group.add(print);
    return group;
  }

  const surface = new T.Group();
  scene.add(surface);
  const surfaceGrid = new T.GridHelper(6, 12, 0x617b87, 0x31414c);
  surfaceGrid.position.y = -.21;
  surface.add(surfaceGrid);
  const side = 51;
  const pos = new Float32Array(side * side * 3);
  const colors = new Float32Array(pos.length);
  const indices = [];
  for (let i = 0; i < side - 1; i++) for (let j = 0; j < side - 1; j++) {
    const a = i * side + j;
    indices.push(a, a + side, a + 1, a + 1, a + side, a + side + 1);
  }
  const surfGeometry = new T.BufferGeometry();
  surfGeometry.setAttribute('position', new T.BufferAttribute(pos, 3));
  surfGeometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  surfGeometry.setIndex(indices);
  const surf = new T.Mesh(surfGeometry,
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: .73 }));
  surf.frustumCulled = false;
  surface.add(surf);
  const lines = Array.from({ length: 8 }, () => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(129 * 6), 3));
    const line = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xa9e9ef, transparent: true, opacity: .60 }));
    line.frustumCulled = false;
    surface.add(line);
    return line;
  });
  const ball = new T.Mesh(new T.SphereGeometry(ballRadius, 32, 18),
    new T.MeshStandardMaterial({ color: 0xf2b562, roughness: .29, metalness: .30 }));
  ball.castShadow = true;
  surf.receiveShadow = true;
  surface.add(ball);
  const colorLow = new T.Color(0x246886);
  const colorHigh = new T.Color(0x142530);
  const color = new T.Color();
  let lastR = null;
  function updateSurface(r) {
    if (lastR === r) return;
    lastR = r;
    for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
      const k = (i * side + j) * 3;
      const a = (i / (side - 1) - .5) * 6;
      const b = (j / (side - 1) - .5) * 6;
      const h = loss(a, b, r);
      pos.set([a, h, b], k);
      color.copy(colorLow).lerp(colorHigh, Math.min(.9, h * .39));
      colors.set([color.r, color.g, color.b], k);
    }
    surfGeometry.attributes.position.needsUpdate = true;
    surfGeometry.attributes.color.needsUpdate = true;
    surfGeometry.computeVertexNormals();
    const rt2 = Math.SQRT1_2;
    lines.forEach((line, idx) => {
      const out = line.geometry.attributes.position;
      const level = .075 + idx * .178;
      const u = Math.sqrt(level / (.12 * (1 + r)));
      const v = Math.sqrt(level / (.12 * (1 - r)));
      let n = 0;
      let previous = null;
      for (let k = 0; k <= 129; k++) {
        const angle = k * Math.PI * 2 / 129;
        const x = rt2 * (u * Math.cos(angle) + v * Math.sin(angle));
        const z = rt2 * (u * Math.cos(angle) - v * Math.sin(angle));
        const point = Math.abs(x) <= 3 && Math.abs(z) <= 3 ? [x, loss(x, z, r) + .023, z] : null;
        if (previous && point) {
          out.setXYZ(n++, ...previous);
          out.setXYZ(n++, ...point);
        }
        previous = point;
      }
      line.geometry.setDrawRange(0, n);
      out.needsUpdate = true;
    });
  }

  const cloud = new T.Group();
  scene.add(cloud);
  const cloudGrid = new T.GridHelper(6, 12, 0x5b7886, 0x354957);
  cloudGrid.position.y = -.31;
  cloud.add(cloudGrid);
  const pts = new T.InstancedMesh(new T.SphereGeometry(.056, 8, 6),
    new T.MeshBasicMaterial({ color: 0xb4e4e8 }), 98);
  const posData = [];
  const transform = new T.Matrix4();
  cloud.add(pts);
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < pts.count; i++) {
    const a = (random() - .5) * 5.2;
    const b = (random() - .5) * 1.42;
    posData.push([a, b, (random() - .5) * .58]);
  }
  const pcGroup = new T.Group();
  cloud.add(pcGroup);
  pcGroup.rotation.y = -.48;
  pcGroup.add(pts);
  [[new T.Vector3(1, 0, 0), 0x63d6e8, 3.34],
   [new T.Vector3(0, 0, 1), 0xf0b560, 2],
   [new T.Vector3(0, 1, 0), 0xf89183, 1.55]].forEach(([dir, c, length]) => {
    pcGroup.add(new T.ArrowHelper(dir, origin, length, c, .25, .16));
  });

  function capture(kind, w, h, p, { r = .929, vertical = false, wide = false } = {}) {
    const width = Math.round(Math.min(wide ? 1280 : 1024, w));
    const height = Math.round(width * h / w);
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) renderer.setSize(width, height, false);
    bench.visible = kind === 'halo' || kind in layouts;
    surface.visible = kind === 'valley';
    cloud.visible = kind === 'pca';
    const target = new T.Vector3(0, surface.visible ? .45 : .15, 0);
    const hold = smooth((p - .16) / .63);
    let [radius, bearing, elevation, fov] = cameras[kind];
    key.shadow.autoUpdate = bench.visible || surface.visible;
    key.shadow.needsUpdate = key.shadow.autoUpdate;

    if (bench.visible) {
      const active = cardSetFor[kind] ?? 0;
      const slots = layouts[kind];
      halo.visible = kind === 'halo';
      for (let i = 0; i < cardSets.length; i++) cardSets[i].forEach((card, j) => {
        const slot = i === active && slots?.[j];
        card.visible = Boolean(slot);
        if (!slot) return;
        const [x, yaw, z] = slot;
        const travel = kind === 'teaserRubrics' && j > 0 ? rubricTravel * hold : 0;
        card.position.set(x + travel, deckY, z);
        card.rotation.y = yaw;
      });
      if (kind === 'predictions' || kind === 'judges') radius -= .7 * hold;
      if (halo.visible) {
        for (const [j, { glyph, z }] of spokes.entries()) {
          const travel = smooth((p - .14 - j * .048) / .44);
          glyph.position.set(-1.23 + 2.9 * travel, deckY + railHeight, z);
        }
      }
    } else if (surface.visible) {
      updateSurface(r);
      bearing -= 14 * smooth((p - .36) / .44);
      const x = -1.70 + 3.23 * smooth((p - .42) / .41);
      const z = -x;
      const gradient = .24 * (1 - r) * x;
      const normal = new T.Vector3(-gradient, 1, gradient).normalize();
      ball.position.set(x, loss(x, z, r), z).addScaledVector(normal, ballRadius);
      // Allow for the triangles sitting slightly above the analytic loss surface.
      ball.position.y += .0006;
    } else if (cloud.visible) {
      bearing += 17 * smooth((p - .12) / .31);
      const flatten = 1 - .96 * smooth((p - .49) / .28);
      const pointSize = .27 + .73 * flatten;
      for (let i = 0; i < pts.count; i++) {
        const [a, b, c] = posData[i];
        transform.makeScale(pointSize, pointSize, pointSize).setPosition(a, c * flatten, b * flatten);
        pts.setMatrixAt(i, transform);
      }
      pts.instanceMatrix.needsUpdate = true;
      pts.frustumCulled = false;
    }
    if (vertical) radius *= kind === 'responses' ? 1.23 : 1.15;
    if (!wide && !vertical && kind !== 'cover') radius *= 1.04;
    camera.fov = fov;
    bearing = T.MathUtils.degToRad(bearing);
    elevation = T.MathUtils.degToRad(elevation);
    camera.aspect = width / height;
    camera.position.set(radius * Math.cos(elevation) * Math.sin(bearing),
      radius * Math.sin(elevation), radius * Math.cos(elevation) * Math.cos(bearing));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return renderer.domElement;
  }

  function verifyClearance() {
    const boxes = [];
    // Bounds in the plane of the desk. The face and print are attached layers of the same card.
    for (const [kind, slots] of Object.entries(layouts)) {
      const active = cardSetFor[kind] ?? 0;
      boxes.length = 0;
      slots.forEach(([x, yaw, z], index) => {
        const card = cardSets[active][index];
        card.position.set(x, deckY, z);
        card.rotation.y = yaw;
        const bounds = new T.Box3().setFromObject(card, true);
        // Reserve the entire slide along the desk for each moving rubric card.
        if (kind === 'teaserRubrics' && index > 0) bounds.max.x += rubricTravel;
        if (Math.abs(bounds.min.y - deckY) > 1e-5 ||
            bounds.min.x < -3.75 || bounds.max.x > 3.75 || bounds.min.z < -2.2 || bounds.max.z > 1.72 ||
            boxes.some(other => other.intersectsBox(bounds))) {
          throw new Error(`Card ${index + 1} has inadequate clearance in ${kind}`);
        }
        boxes.push(bounds);
      });
    }
    const hubEdge = -2.41 + 1.36 / 2;
    const leftmostPuck = -1.23 - .49 / 2;
    const rightmostPuck = -1.23 + 2.9 + .49 / 2;
    const railStart = .87 - 4.7 / 2;
    const railEnd = .87 + 4.7 / 2;
    if (hubEdge >= railStart || leftmostPuck < railStart || rightmostPuck > railEnd ||
        spokes.some(({ z }, i) => i > 0 && z - spokes[i - 1].z <= .46)) {
      throw new Error('A halo slider can enter the hub, leave its rail, or overlap a neighbour');
    }
  }

  verifyClearance();
  return { capture };
}

function box(parent, width, height, depth, color, [x, y, z]) {
  const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth),
    new T.MeshStandardMaterial({ color, roughness: .46, metalness: .11 }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// Work in the desk plane and keep the bevel inside the requested dimensions.
function slab(parent, width, depth, height, bevel, color, [x, y, z]) {
  const left = -width / 2 + bevel, right = width / 2 - bevel;
  const front = -depth / 2 + bevel, back = depth / 2 - bevel;
  const shape = new T.Shape();
  shape.moveTo(left, front);
  shape.lineTo(right, front);
  shape.lineTo(right, back);
  shape.lineTo(left, back);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: height - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, steps: 1,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: .53, metalness: .17 }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
