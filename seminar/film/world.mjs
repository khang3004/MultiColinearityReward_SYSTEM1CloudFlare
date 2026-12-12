import * as T from 'three';

const palette = ['#64d7eb', '#f2b562', '#a2b0bd', '#f89683'];
const floorColor = 0x182028;
const origin = new T.Vector3();
const damp = x => Math.min(1, Math.max(0, x));
const smooth = x => (x = damp(x), x * x * (3 - 2 * x));

export function makeWorld() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const camera = new T.PerspectiveCamera(39, 1, .1, 80);
  const scene = new T.Scene();
  scene.background = new T.Color(0x08090d);
  const key = new T.DirectionalLight(0xffefdc, 3.3);
  key.position.set(-3, 7, 4);
  scene.add(key, new T.HemisphereLight(0xb7e2ff, 0x13222d, 1.18));
  const fill = new T.DirectionalLight(0x73cfff, 2.45);
  fill.position.set(4, 1.8, -5);
  scene.add(fill);

  const bench = new T.Group();
  scene.add(bench);
  const board = box(bench, 8.2, .18, 5.7, floorColor, [0, -.15, 0]);
  board.material.roughness = .66;
  const grid = new T.GridHelper(5, 20, 0x568294, 0x364954);
  grid.position.y = -.055;
  grid.scale.x = 1.56;
  grid.material.transparent = true;
  grid.material.opacity = .33;
  bench.add(grid);
  const cardSets = [
    ['A', 'B', 'C'], ['HelpSteer2', 'Human', 'Clef'], ['9B', '27B', ''],
  ].map(labels => labels.map((label, i) => makeCard(label, palette[i])));

  const tracks = new T.Group();
  bench.add(tracks);
  for (let i = 0; i < 3; i++) {
    box(tracks, 6.3, .025, .045, palette[i], [0, -.04, -.95 + .95 * i]);
    for (let j = 0; j < 12; j++) {
      box(tracks, .027, .026, .16, 0x667a84, [-2.8 + j * .51, -.04, -.95 + .95 * i]);
    }
  }
  const halo = new T.Group();
  bench.add(halo);
  const hub = box(halo, 1.36, .18, 1.7, 0xdb9a51, [-2.39, .08, 0]);
  hub.material.metalness = .3;
  const spokes = Array.from({ length: 4 }, (_, i) => {
    const z = (i - 1.5) * .92;
    box(halo, 4.75, .04, .085, 0x80b4c4, [.49, -.015, z]);
    box(halo, .07, .04, .57, 0x547485, [-1.4, -.012, z]);
    for (let j = 0; j < 7; j++) box(halo, .028, .033, .17, 0x677f8a, [-1.2 + .6 * j, -.012, z]);
    const glyph = box(halo, .49, .19, .46, 0x59b9d0, [0, .076, z]);
    return [glyph, z];
  });

  function makeCard(label, color) {
    const group = new T.Group();
    bench.add(group);
    const dims = label.length > 4 ? 1.8 : 1.45;
    box(group, dims, .19, 1.13, color, [0, .12, 0]);
    box(group, dims - .065, .032, 1.065, 0x17232d, [0, .229, 0]);
    const decal = document.createElement('canvas');
    decal.width = 400;
    decal.height = 264;
    const ctx = decal.getContext('2d');
    ctx.fillStyle = color;
    ctx.font = `700 ${label.length > 4 ? 60 : 107}px "Avenir Next", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 200, 123);
    ctx.fillRect(41, 211, 146, 6);
    ctx.fillStyle = '#94aab9';
    ctx.fillRect(41, 229, 94, 3);
    const texture = new T.CanvasTexture(decal);
    texture.colorSpace = T.SRGBColorSpace;
    const print = new T.Mesh(new T.PlaneGeometry(dims - .08, 1.055),
      new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    print.rotation.x = -Math.PI / 2;
    print.position.y = .252;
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
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(130 * 3), 3));
    const line = new T.Line(g, new T.LineBasicMaterial({ color: 0xa9e9ef, transparent: true, opacity: .78 }));
    line.frustumCulled = false;
    surface.add(line);
    return line;
  });
  const ball = new T.Mesh(new T.SphereGeometry(.115, 18, 12),
    new T.MeshBasicMaterial({ color: 0xf2b562 }));
  surface.add(ball);
  const colorLow = new T.Color(0x246886);
  const colorHigh = new T.Color(0x142530);
  const color = new T.Color();
  let lastR = null;
  function updateSurface(r) {
    if (lastR === r) return;
    lastR = r;
    const height = (a, b) => .12 * (a * a + 2 * r * a * b + b * b);
    for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
      const k = (i * side + j) * 3;
      const a = (i / (side - 1) - .5) * 6;
      const b = (j / (side - 1) - .5) * 6;
      const h = height(a, b);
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
      for (let k = 0; k < out.count; k++) {
        const angle = k * Math.PI * 2 / (out.count - 1);
        const x = rt2 * (u * Math.cos(angle) + v * Math.sin(angle));
        const z = rt2 * (u * Math.cos(angle) - v * Math.sin(angle));
        const a = Math.max(-3, Math.min(3, x)), b = Math.max(-3, Math.min(3, z));
        out.setXYZ(k, a, height(a, b) + .024, b);
      }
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

  function capture(kind, w, h, time, p, { r = .929, vertical = false, wide = false } = {}) {
    const width = Math.round(Math.min(wide ? 1280 : 1024, w));
    const height = Math.round(width * h / w);
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) renderer.setSize(width, height, false);
    bench.visible = ['predictions', 'responses', 'branches', 'halo', 'judges', 'teaserRubrics'].includes(kind);
    surface.visible = kind === 'valley';
    cloud.visible = kind === 'pca';
    const target = new T.Vector3(0, .2, 0);
    const dolly = smooth(p);
    const reveal = smooth(time / 2.8);
    key.position.set(-4 + 5.8 * dolly, 6.4, 4.2);
    key.intensity = 2.45 + .95 * smooth(time / 2.2);
    let radius = 8.9, bearing = .47, elevation = .87;
    if (bench.visible) {
      const active = kind === 'halo' ? -1 : kind === 'branches' ? 1 : kind === 'judges' ? 2 : 0;
      halo.visible = kind === 'halo';
      tracks.visible = !halo.visible;
      for (let i = 0; i < cardSets.length; i++) cardSets[i].forEach((card, j) => {
        card.visible = active === i && !(active === 2 && j === 2);
        const drift = smooth(time / 1.55 - j * .14);
        card.position.set(-2.18 + 2.04 * j + .52 * drift, .06 + .14 * (1 - drift), -.83 + .82 * j);
        card.rotation.y = [-.12, .19, -.085][j];
        if (active === 1) {
          card.position.set(j === 0 ? -1.79 : 1.12, .06, j === 0 ? .14 : j === 1 ? -.93 : 1.08);
        }
        if (active === 2) card.position.set(j === 0 ? -1.23 : 1.23, .06, .1);
      });
      radius = (vertical ? 8.7 : 8.2) - .38 * reveal - .32 * dolly;
      bearing = .65 - .28 * dolly;
      if (kind === 'halo') {
        elevation -= .19 * smooth(time / 4);
        spokes.forEach(([glyph, z], j) => {
          glyph.position.set(-.94 + .16 * j + 2.9 * smooth((time - j * .12 - .65) / 4.3), .076, z);
        });
      }
    } else if (surface.visible) {
      updateSurface(r);
      radius = vertical ? 9.8 : 9.1;
      elevation = .72;
      bearing = T.MathUtils.degToRad(-33 - 19 * dolly);
      ball.position.set(.07 * Math.sin(time), .122, -.07 * Math.sin(time));
    } else if (cloud.visible) {
      radius = vertical ? 7.9 : 7.4;
      bearing = .42 + .35 * dolly;
      elevation = .42;
      const flatten = 1 - .96 * smooth((p - .46) / .35);
      for (let i = 0; i < pts.count; i++) {
        const [a, b, c] = posData[i];
        transform.makeTranslation(a, c * flatten, b * flatten);
        pts.setMatrixAt(i, transform);
      }
      pts.instanceMatrix.needsUpdate = true;
      pts.frustumCulled = false;
    }
    if (wide) {
      radius *= surface.visible ? 1.02 : cloud.visible ? .96 : .88;
      target.y += surface.visible ? .15 : .04;
    }
    camera.aspect = width / height;
    camera.position.set(radius * Math.cos(elevation) * Math.sin(bearing),
      radius * Math.sin(elevation), radius * Math.cos(elevation) * Math.cos(bearing));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return renderer.domElement;
  }

  return { capture };
}

function box(parent, width, height, depth, color, [x, y, z]) {
  const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth),
    new T.MeshStandardMaterial({ color, roughness: .46, metalness: .11 }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
