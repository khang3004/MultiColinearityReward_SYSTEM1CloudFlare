(() => {
  'use strict';

  const DATA = window.GRAPH_APP_DATA;
  if (!DATA || !Array.isArray(DATA.nodes)) {
    document.getElementById('meta-line').textContent = 'Graph data missing — run graph_app/build_graph.py';
    return;
  }

  // =========================================================================
  // Theme (Light / Dark adaptive, synced with OS preference)
  // =========================================================================
  const rootEl = document.documentElement;
  const savedTheme = localStorage.getItem('mc_graph_theme');
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  let theme = savedTheme || (prefersDark ? 'dark' : 'light');

  const themeIcon = document.getElementById('theme-icon');
  function applyTheme(next) {
    theme = next;
    rootEl.setAttribute('data-theme', theme);
    localStorage.setItem('mc_graph_theme', theme);
    themeIcon.innerHTML = theme === 'dark'
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    scheduleDraw();
  }

  // =========================================================================
  // Graph Data Indexing
  // =========================================================================
  const nodeMap = new Map();
  const adj = new Map();
  const commMap = new Map();

  for (const c of DATA.communities) commMap.set(c.id, c);

  const nodes = DATA.nodes.map((n, i) => {
    const obj = { ...n, idx: i, x: 0, y: 0, vx: 0, vy: 0, r: Math.max(6, Math.min(18, 5.5 + Math.sqrt(n.degree || 1) * 3.1)) };
    nodeMap.set(obj.id, obj);
    adj.set(obj.id, []);
    return obj;
  });

  const edges = [];
  for (const e of DATA.edges) {
    const s = nodeMap.get(e.source);
    const t = nodeMap.get(e.target);
    if (!s || !t) continue;
    const edgeObj = { ...e, s, t };
    edges.push(edgeObj);
    adj.get(s.id).push({ other: t, relation: e.relation, confidence: e.confidence, dir: 'out' });
    adj.get(t.id).push({ other: s, relation: e.relation, confidence: e.confidence, dir: 'in' });
  }

  // Populate top metadata
  const m = DATA.meta;
  document.getElementById('meta-line').textContent =
    `${m.node_count} nodes · ${m.edge_count} edges · ${m.commit}`;

  // =========================================================================
  // Deterministic Seeded Community-Clustered Force Layout
  // =========================================================================
  function seedLayout() {
    const commList = DATA.communities.map(c => c.id);
    const commIndex = new Map(commList.map((id, idx) => [id, idx]));
    const count = Math.max(1, commList.length);
    const ringRadius = 310;

    // Group nodes per community
    const grouped = new Map();
    for (const n of nodes) {
      if (!grouped.has(n.community)) grouped.set(n.community, []);
      grouped.get(n.community).push(n);
    }

    for (const [cid, members] of grouped.entries()) {
      const ci = commIndex.get(cid) ?? 0;
      const angle = (ci / count) * Math.PI * 2 - Math.PI / 2;
      const cx = Math.cos(angle) * ringRadius;
      const cy = Math.sin(angle) * ringRadius;
      members.forEach((n, j) => {
        const a = (j / Math.max(1, members.length)) * Math.PI * 2 + ci * 0.7;
        const rad = members.length === 1 ? 0 : 28 + Math.sqrt(j + 1) * 26;
        n.x = cx + Math.cos(a) * rad;
        n.y = cy + Math.sin(a) * rad;
      });
    }
  }

  function stepPhysics(alpha) {
    const N = nodes.length;
    const repulsion = 2900;
    const linkDist = 88;
    const linkStrength = 0.085;
    const gravity = 0.012;

    // Pairwise repulsion
    for (let i = 0; i < N; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < N; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = 0.5; dy = 0.5; d2 = 0.5; }
        const sameComm = a.community === b.community;
        const force = (sameComm ? repulsion * 0.55 : repulsion) / d2;
        const dist = Math.sqrt(d2);
        const fx = (dx / dist) * force * alpha;
        const fy = (dy / dist) * force * alpha;
        a.vx -= fx; a.vy -= fy;
        b.vx += fx; b.vy += fy;
      }
    }

    // Spring attraction on edges
    for (const e of edges) {
      const dx = e.t.x - e.s.x;
      const dy = e.t.y - e.s.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const targetDist = e.s.community === e.t.community ? linkDist * 0.78 : linkDist * 1.45;
      const pull = (dist - targetDist) * linkStrength * alpha;
      const fx = (dx / dist) * pull;
      const fy = (dy / dist) * pull;
      e.s.vx += fx; e.s.vy += fy;
      e.t.vx -= fx; e.t.vy -= fy;
    }

    // Centering gravity + collision push
    for (const n of nodes) {
      n.vx -= n.x * gravity * alpha;
      n.vy -= n.y * gravity * alpha;
      if (n !== draggedNode) {
        n.vx *= 0.82;
        n.vy *= 0.82;
        n.x += Math.max(-28, Math.min(28, n.vx));
        n.y += Math.max(-28, Math.min(28, n.vy));
      }
    }
  }

  // =========================================================================
  // Canvas State & Camera
  // =========================================================================
  const canvas = document.getElementById('graph-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, dpr = 1;
  let cam = { x: 0, y: 0, k: 0.85 };
  let hoveredNode = null;
  let selectedNode = null;
  let draggedNode = null;
  let activeCategory = 'all';
  let activeCommunity = null;
  let showLabels = true;
  let highlightedPath = null; // { nodeIds: Set, edgeKeys: Set, chain: [] }
  let drawPending = false;

  function catColor(cat) {
    const cs = getComputedStyle(rootEl);
    const map = {
      research: cs.getPropertyValue('--cat-research').trim(),
      r_analysis: cs.getPropertyValue('--cat-r').trim(),
      python_preprocess: cs.getPropertyValue('--cat-py').trim(),
      data: cs.getPropertyValue('--cat-data').trim(),
      model: cs.getPropertyValue('--cat-model').trim(),
      output: cs.getPropertyValue('--cat-output').trim(),
      report: cs.getPropertyValue('--cat-report').trim(),
    };
    return map[cat] || map.output;
  }

  function prettyCategory(cat) {
    const names = {
      research: 'Research Question',
      r_analysis: 'R Analysis',
      python_preprocess: 'Python Extraction',
      data: 'Dataset',
      model: 'Judge Model',
      output: 'Figure Output',
      report: 'Report & Docs',
    };
    return names[cat] || cat;
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scheduleDraw();
  }

  function worldToScreen(wx, wy) {
    return { x: wx * cam.k + width / 2 + cam.x, y: wy * cam.k + height / 2 + cam.y };
  }

  function screenToWorld(sx, sy) {
    return { x: (sx - width / 2 - cam.x) / cam.k, y: (sy - height / 2 - cam.y) / cam.k };
  }

  function fitGraph(targetNodes = nodes) {
    if (!targetNodes.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of targetNodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const padX = Math.min(220, width * 0.16);
    const padY = 170;
    const spanX = Math.max(120, maxX - minX);
    const spanY = Math.max(120, maxY - minY);
    const scale = Math.min(1.65, Math.max(0.28, Math.min((width - padX) / spanX, (height - padY) / spanY)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    cam.k = scale;
    cam.x = -cx * scale;
    cam.y = -cy * scale;
    scheduleDraw();
  }

  function matchesFilter(n) {
    if (activeCommunity !== null && n.community !== activeCommunity) return false;
    if (activeCategory === 'all') return true;
    if (activeCategory === 'data') return n.category === 'data' || n.category === 'model';
    if (activeCategory === 'output') return n.category === 'output' || n.category === 'report';
    return n.category === activeCategory;
  }

  function edgeKey(a, b) { return a < b ? `${a}|${b}` : `${b}|${a}`; }

  function scheduleDraw() {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(() => {
      drawPending = false;
      draw();
    });
  }

  function draw() {
    const cs = getComputedStyle(rootEl);
    const edgeColor = cs.getPropertyValue('--canvas-edge').trim();
    const inferredColor = cs.getPropertyValue('--canvas-edge-inferred').trim();
    const accent = cs.getPropertyValue('--accent').trim();
    const labelColor = cs.getPropertyValue('--canvas-label').trim();
    const labelBg = cs.getPropertyValue('--canvas-label-bg').trim();

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
    ctx.scale(cam.k, cam.k);

    const focusNode = hoveredNode || selectedNode;
    const focusNeighbors = new Set();
    if (focusNode) {
      focusNeighbors.add(focusNode.id);
      for (const nb of adj.get(focusNode.id) || []) focusNeighbors.add(nb.other.id);
    }

    // 1. Subtle community backdrop clouds
    const byComm = new Map();
    for (const n of nodes) {
      if (!matchesFilter(n)) continue;
      if (!byComm.has(n.community)) byComm.set(n.community, []);
      byComm.get(n.community).push(n);
    }
    for (const [cid, list] of byComm.entries()) {
      if (list.length < 3) continue;
      let cx = 0, cy = 0;
      for (const n of list) { cx += n.x; cy += n.y; }
      cx /= list.length; cy /= list.length;
      let maxR = 36;
      for (const n of list) maxR = Math.max(maxR, Math.hypot(n.x - cx, n.y - cy) + 28);
      const comm = commMap.get(cid);
      const hue = catColor(comm?.dominant_category || 'output');
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
      grad.addColorStop(0, theme === 'dark' ? 'rgba(255,255,255,0.032)' : 'rgba(13,104,82,0.032)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hue;
      ctx.globalAlpha = theme === 'dark' ? 0.14 : 0.12;
      ctx.lineWidth = 1 / cam.k;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 2. Edges
    for (const e of edges) {
      const visible = matchesFilter(e.s) && matchesFilter(e.t);
      const onPath = highlightedPath?.edgeKeys.has(edgeKey(e.s.id, e.t.id));
      const inFocus = focusNode && (e.s.id === focusNode.id || e.t.id === focusNode.id);

      let alpha = visible ? 1 : 0.08;
      if (highlightedPath) alpha = onPath ? 1 : 0.10;
      else if (focusNode) alpha = inFocus ? 0.95 : 0.10;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(e.s.x, e.s.y);
      ctx.lineTo(e.t.x, e.t.y);
      if (e.confidence === 'INFERRED' && !onPath) {
        ctx.setLineDash([5 / cam.k, 4 / cam.k]);
        ctx.strokeStyle = inFocus ? accent : inferredColor;
      } else {
        ctx.strokeStyle = onPath ? accent : (inFocus ? accent : edgeColor);
      }
      ctx.lineWidth = (onPath ? 2.8 : (inFocus ? 1.8 : 1.0)) / cam.k;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Nodes
    for (const n of nodes) {
      const visible = matchesFilter(n);
      const onPath = highlightedPath?.nodeIds.has(n.id);
      const isSelected = selectedNode?.id === n.id;
      const isHovered = hoveredNode?.id === n.id;
      const inFocus = !focusNode || focusNeighbors.has(n.id);

      let alpha = visible ? 1 : 0.12;
      if (highlightedPath) alpha = onPath ? 1 : 0.14;
      else if (focusNode && !inFocus) alpha = 0.16;

      const color = catColor(n.category);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Selection / path ring
      if (isSelected || isHovered || onPath) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 4.5 / cam.k, 0, Math.PI * 2);
        ctx.strokeStyle = onPath ? accent : color;
        ctx.lineWidth = 2.2 / cam.k;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = theme === 'dark' ? '#0e1216' : '#f5f5f7';
      ctx.lineWidth = 1.6 / cam.k;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Crisp Retina Labels (for hubs, hovered/selected, path nodes, or zoomed-in)
    if (showLabels || focusNode || highlightedPath) {
      const fontSize = Math.max(10, Math.min(13, 11.5 / Math.sqrt(cam.k)));
      ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      for (const n of nodes) {
        const onPath = highlightedPath?.nodeIds.has(n.id);
        const isHot = selectedNode?.id === n.id || hoveredNode?.id === n.id || onPath;
        const isNeighbor = focusNode && focusNeighbors.has(n.id);
        const important = n.degree >= 4 || n.category === 'research' || n.category === 'data' || n.category === 'model' || cam.k > 1.1;

        if (!isHot && !isNeighbor && (!showLabels || !important || !matchesFilter(n))) continue;
        if (highlightedPath && !onPath) continue;
        if (focusNode && !isNeighbor && !isHot) continue;

        const text = n.label.length > 32 ? `${n.label.slice(0, 30)}…` : n.label;
        const tw = ctx.measureText(text).width;
        const tx = n.x;
        const ty = n.y + n.r + 4 / cam.k;
        const padX = 5 / cam.k;
        const padY = 2 / cam.k;

        ctx.fillStyle = labelBg;
        ctx.beginPath();
        ctx.roundRect(tx - tw / 2 - padX, ty - padY, tw + padX * 2, fontSize + padY * 2, 5 / cam.k);
        ctx.fill();

        ctx.fillStyle = isHot ? accent : labelColor;
        ctx.fillText(text, tx, ty);
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // Pointer Interaction (Pan, Zoom, Drag, Hit Test)
  // =========================================================================
  function hitTest(sx, sy) {
    const w = screenToWorld(sx, sy);
    let best = null;
    let bestD = Infinity;
    for (const n of nodes) {
      const hitR = Math.max(n.r + 5 / cam.k, 14 / cam.k);
      const d = Math.hypot(n.x - w.x, n.y - w.y);
      if (d <= hitR && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  let isPanning = false;
  let dragStart = { x: 0, y: 0 };
  let didMove = false;

  canvas.addEventListener('pointerdown', (ev) => {
    const hit = hitTest(ev.clientX, ev.clientY);
    dragStart = { x: ev.clientX, y: ev.clientY };
    didMove = false;
    if (hit) {
      draggedNode = hit;
    } else {
      isPanning = true;
    }
    canvas.setPointerCapture(ev.pointerId);
  });

  canvas.addEventListener('pointermove', (ev) => {
    const dx = ev.clientX - dragStart.x;
    const dy = ev.clientY - dragStart.y;
    if (Math.hypot(dx, dy) > 3) didMove = true;

    if (draggedNode) {
      const w = screenToWorld(ev.clientX, ev.clientY);
      draggedNode.x = w.x;
      draggedNode.y = w.y;
      draggedNode.vx = 0;
      draggedNode.vy = 0;
      scheduleDraw();
      return;
    }
    if (isPanning) {
      cam.x += dx;
      cam.y += dy;
      dragStart = { x: ev.clientX, y: ev.clientY };
      scheduleDraw();
      return;
    }
    const hit = hitTest(ev.clientX, ev.clientY);
    if (hit !== hoveredNode) {
      hoveredNode = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      scheduleDraw();
    }
  });

  canvas.addEventListener('pointerup', (ev) => {
    if (!didMove) {
      const hit = hitTest(ev.clientX, ev.clientY);
      if (hit) selectNode(hit);
      else closeInspector();
    }
    draggedNode = null;
    isPanning = false;
    try { canvas.releasePointerCapture(ev.pointerId); } catch {}
  });

  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const factor = ev.deltaY < 0 ? 1.12 : 0.89;
    zoomAt(ev.clientX, ev.clientY, factor);
  }, { passive: false });

  function zoomAt(sx, sy, factor) {
    const before = screenToWorld(sx, sy);
    cam.k = Math.max(0.24, Math.min(3.5, cam.k * factor));
    const after = screenToWorld(sx, sy);
    cam.x += (after.x - before.x) * cam.k;
    cam.y += (after.y - before.y) * cam.k;
    scheduleDraw();
  }

  // =========================================================================
  // Inspector Sheet
  // =========================================================================
  const inspector = document.getElementById('inspector');

  function selectNode(node, center = false) {
    selectedNode = node;
    const comm = commMap.get(node.community);
    document.getElementById('insp-cat-dot').style.background = catColor(node.category);
    document.getElementById('insp-category').textContent = prettyCategory(node.category);
    document.getElementById('insp-type').textContent = node.file_type || 'node';
    document.getElementById('insp-title').textContent = node.label;
    document.getElementById('insp-summary').textContent =
      node.summary || `Code entity extracted from ${node.source_file || 'repository'}.`;
    document.getElementById('insp-source').textContent =
      node.source_line ? `${node.source_file}:${node.source_line}` : (node.source_file || '—');
    const commBtn = document.getElementById('insp-community-btn');
    commBtn.textContent = comm ? `${comm.label} (${comm.size})` : `Cluster ${node.community}`;
    commBtn.onclick = () => {
      activeCommunity = activeCommunity === node.community ? null : node.community;
      if (activeCommunity !== null) {
        fitGraph(nodes.filter(n => n.community === activeCommunity));
      } else {
        fitGraph();
      }
    };
    document.getElementById('insp-degree').textContent = String(node.degree);
    document.getElementById('insp-centrality').textContent = Number(node.centrality || 0).toFixed(3);

    const neighbors = adj.get(node.id) || [];
    document.getElementById('insp-edge-count').textContent = String(neighbors.length);
    const list = document.getElementById('insp-neighbors');
    list.innerHTML = '';
    for (const nb of neighbors) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'neighbor-btn';
      btn.innerHTML = `
        <span class="neighbor-left">
          <span class="status-dot" style="background:${catColor(nb.other.category)}"></span>
          <span class="neighbor-name">${escapeHtml(nb.other.label)}</span>
        </span>
        <span style="display:inline-flex;align-items:center;gap:6px;">
          <span class="neighbor-rel">${escapeHtml(nb.relation)}</span>
          <span class="conf-tag ${nb.confidence === 'INFERRED' ? 'conf-inferred' : ''}">${nb.confidence === 'INFERRED' ? 'INF' : 'EXT'}</span>
        </span>
      `;
      btn.addEventListener('click', () => selectNode(nb.other, true));
      li.appendChild(btn);
      list.appendChild(li);
    }

    document.getElementById('insp-trace-btn').onclick = () => {
      document.getElementById('path-source').value = node.id;
      switchView('path');
    };
    document.getElementById('insp-focus-btn').onclick = () => centerOn(node);

    inspector.hidden = false;
    if (center) centerOn(node);
    scheduleDraw();
  }

  function centerOn(node) {
    cam.k = Math.max(cam.k, 1.25);
    cam.x = -node.x * cam.k;
    cam.y = -node.y * cam.k;
    scheduleDraw();
  }

  function closeInspector() {
    selectedNode = null;
    inspector.hidden = true;
    scheduleDraw();
  }

  document.getElementById('close-inspector').addEventListener('click', closeInspector);

  // =========================================================================
  // View Switcher (Graph | Communities | Path Tracer)
  // =========================================================================
  const views = {
    graph: document.getElementById('canvas-stage'),
    communities: document.getElementById('communities-view'),
    path: document.getElementById('path-view'),
  };
  const bottomDock = document.getElementById('bottom-dock');
  const segBtns = Array.from(document.querySelectorAll('.seg-btn'));

  function switchView(name) {
    for (const btn of segBtns) {
      btn.setAttribute('aria-selected', String(btn.dataset.view === name));
    }
    views.communities.hidden = name !== 'communities';
    views.path.hidden = name !== 'path';
    bottomDock.style.display = name === 'graph' ? '' : 'none';
    if (name !== 'graph') inspector.hidden = true;
    else if (selectedNode) inspector.hidden = false;
  }

  for (const btn of segBtns) {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  }

  // =========================================================================
  // Communities & God Nodes View
  // =========================================================================
  function renderCommunitiesView() {
    document.getElementById('audit-summary').innerHTML =
      `<span>EXTRACTED: ${m.extracted_edges}</span><span>INFERRED: ${m.inferred_edges}</span><span>CLUSTERS: ${m.community_count}</span>`;

    const godGrid = document.getElementById('god-nodes-grid');
    godGrid.innerHTML = '';
    for (const g of DATA.godNodes) {
      const node = nodeMap.get(g.id);
      if (!node) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-btn';
      btn.innerHTML = `
        <div class="card-top">
          <span class="card-title">${escapeHtml(node.label)}</span>
          <span class="card-metric">${node.degree} edges</span>
        </div>
        <div class="card-sub">${escapeHtml(node.source_file || prettyCategory(node.category))}</div>
      `;
      btn.addEventListener('click', () => {
        switchView('graph');
        activeCategory = 'all';
        activeCommunity = null;
        selectNode(node, true);
      });
      godGrid.appendChild(btn);
    }

    const commGrid = document.getElementById('communities-grid');
    commGrid.innerHTML = '';
    for (const c of DATA.communities) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-btn';
      btn.innerHTML = `
        <div class="card-top">
          <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
            <span class="status-dot" style="background:${catColor(c.dominant_category)}"></span>
            <span class="card-title">${escapeHtml(c.label)}</span>
          </span>
          <span class="card-metric">${c.size} nodes</span>
        </div>
        <div class="card-sub">Cohesion ${c.cohesion.toFixed(2)} · Hub: ${escapeHtml(c.hub_label)}</div>
      `;
      btn.addEventListener('click', () => {
        switchView('graph');
        activeCategory = 'all';
        activeCommunity = c.id;
        syncFilterPills();
        fitGraph(nodes.filter(n => n.community === c.id));
        const hub = nodeMap.get(c.hub_id);
        if (hub) selectNode(hub, false);
      });
      commGrid.appendChild(btn);
    }

    const surprisesList = document.getElementById('surprises-list');
    surprisesList.innerHTML = '';
    for (const s of DATA.surprises) {
      const row = document.createElement('div');
      row.className = 'bridge-row';
      row.innerHTML = `
        <div><strong>${escapeHtml(s.source)}</strong><span class="bridge-rel">— ${escapeHtml(s.relation)} →</span><strong>${escapeHtml(s.target)}</strong></div>
        <div class="card-sub">${escapeHtml(s.why)}</div>
      `;
      surprisesList.appendChild(row);
    }
  }

  // =========================================================================
  // Shortest Path Tracer (BFS)
  // =========================================================================
  const sourceSel = document.getElementById('path-source');
  const targetSel = document.getElementById('path-target');
  const pathResult = document.getElementById('path-result');
  const pathBanner = document.getElementById('path-banner');
  const pathBannerText = document.getElementById('path-banner-text');

  function shortestPath(startId, endId) {
    if (startId === endId) return [startId];
    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length) {
      const chain = queue.shift();
      const last = chain[chain.length - 1];
      for (const nb of adj.get(last) || []) {
        if (nb.other.id === endId) return [...chain, endId];
        if (!visited.has(nb.other.id)) {
          visited.add(nb.other.id);
          queue.push([...chain, nb.other.id]);
        }
      }
    }
    return null;
  }

  function initPathTracer() {
    const sorted = [...nodes].sort((a, b) => b.degree - a.degree || a.label.localeCompare(b.label));
    for (const n of sorted) {
      const opt1 = new Option(`${n.label} (${prettyCategory(n.category)})`, n.id);
      const opt2 = new Option(`${n.label} (${prettyCategory(n.category)})`, n.id);
      sourceSel.add(opt1);
      targetSel.add(opt2);
    }
    if (nodeMap.has('dataset_helpsteer2')) sourceSel.value = 'dataset_helpsteer2';
    if (nodeMap.has('rq3b_bootstrap')) targetSel.value = 'rq3b_bootstrap';

    const presets = [
      { label: 'HelpSteer2 → RQ3B Bootstrap', from: 'dataset_helpsteer2', to: 'rq3b_bootstrap' },
      { label: 'Clef-27B → RQ4 Scaling Paradox', from: 'model_clef_27b', to: 'rq4_scaling' },
      { label: 'Colab Runner → Quarto Report', from: 'nb_colab_runner', to: 'quarto_final_report' },
      { label: 'RQ1 Dummy Bias → GRPO', from: 'rq1_dummy_bias', to: 'concept_grpo' },
    ];
    const presetRow = document.getElementById('path-presets');
    for (const p of presets) {
      if (!nodeMap.has(p.from) || !nodeMap.has(p.to)) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset-btn';
      b.textContent = p.label;
      b.addEventListener('click', () => {
        sourceSel.value = p.from;
        targetSel.value = p.to;
        runPathTrace();
      });
      presetRow.appendChild(b);
    }

    document.getElementById('swap-path-btn').addEventListener('click', () => {
      const tmp = sourceSel.value;
      sourceSel.value = targetSel.value;
      targetSel.value = tmp;
    });

    document.getElementById('path-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      runPathTrace();
    });
  }

  function runPathTrace() {
    const chain = shortestPath(sourceSel.value, targetSel.value);
    if (!chain) {
      pathResult.innerHTML = '<p class="overlay-subtitle">No path connects these two nodes.</p>';
      return;
    }

    const nodeIds = new Set(chain);
    const edgeKeys = new Set();
    for (let i = 0; i < chain.length - 1; i++) edgeKeys.add(edgeKey(chain[i], chain[i + 1]));
    highlightedPath = { nodeIds, edgeKeys, chain };

    const hops = chain.length - 1;
    const startNode = nodeMap.get(chain[0]);
    const endNode = nodeMap.get(chain[chain.length - 1]);
    pathBannerText.textContent = `Path (${hops} hops): ${startNode.label} → ${endNode.label}`;
    pathBanner.hidden = false;

    const wrap = document.createElement('div');
    wrap.className = 'path-chain';

    const showBtn = document.createElement('button');
    showBtn.type = 'button';
    showBtn.className = 'primary-btn';
    showBtn.style.alignSelf = 'flex-start';
    showBtn.textContent = `Highlight ${hops}-hop path on live graph`;
    showBtn.addEventListener('click', () => {
      switchView('graph');
      activeCategory = 'all';
      activeCommunity = null;
      syncFilterPills();
      fitGraph(chain.map(id => nodeMap.get(id)));
    });
    wrap.appendChild(showBtn);

    chain.forEach((id, idx) => {
      const n = nodeMap.get(id);
      const step = document.createElement('div');
      step.className = 'path-step';
      step.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <span class="status-dot" style="background:${catColor(n.category)}"></span>
          <div>
            <div class="card-title">${escapeHtml(n.label)}</div>
            <div class="card-sub">${escapeHtml(n.source_file || prettyCategory(n.category))}</div>
          </div>
        </div>
        <span class="card-metric">Step ${idx + 1}</span>
      `;
      wrap.appendChild(step);

      if (idx < chain.length - 1) {
        const nextId = chain[idx + 1];
        const edge = (adj.get(id) || []).find(nb => nb.other.id === nextId);
        const conn = document.createElement('div');
        conn.className = 'path-connector';
        conn.textContent = `${edge?.relation || 'connects'} · ${edge?.confidence || 'EXTRACTED'}`;
        wrap.appendChild(conn);
      }
    });

    pathResult.innerHTML = '';
    pathResult.appendChild(wrap);
    scheduleDraw();
  }

  document.getElementById('clear-path-btn').addEventListener('click', () => {
    highlightedPath = null;
    pathBanner.hidden = true;
    scheduleDraw();
  });

  // =========================================================================
  // Search, Filters & Dock Controls
  // =========================================================================
  const searchInput = document.getElementById('search-input');
  const searchDropdown = document.getElementById('search-results');

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { searchDropdown.hidden = true; return; }
    const hits = nodes
      .filter(n => n.label.toLowerCase().includes(q) || (n.source_file || '').toLowerCase().includes(q) || (n.summary || '').toLowerCase().includes(q))
      .slice(0, 8);
    searchDropdown.innerHTML = '';
    if (!hits.length) {
      searchDropdown.innerHTML = '<div style="padding:10px 12px;font-size:13px;color:var(--text-muted)">No matching nodes</div>';
    } else {
      for (const n of hits) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'search-item';
        item.setAttribute('role', 'option');
        item.innerHTML = `
          <span class="search-item-main">
            <span class="status-dot" style="background:${catColor(n.category)}"></span>
            <span class="search-item-label">${escapeHtml(n.label)}</span>
          </span>
          <span class="search-item-file">${escapeHtml((n.source_file || '').split('/').pop() || '')}</span>
        `;
        item.addEventListener('click', () => {
          searchDropdown.hidden = true;
          searchInput.value = '';
          activeCategory = 'all';
          activeCommunity = null;
          syncFilterPills();
          switchView('graph');
          selectNode(n, true);
        });
        searchDropdown.appendChild(item);
      }
    }
    searchDropdown.hidden = false;
  });

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.search-capsule')) searchDropdown.hidden = true;
  });

  const filterPills = Array.from(document.querySelectorAll('.filter-pill'));
  function syncFilterPills() {
    for (const p of filterPills) {
      p.setAttribute('aria-pressed', String(p.dataset.cat === activeCategory && activeCommunity === null));
    }
  }
  for (const pill of filterPills) {
    pill.addEventListener('click', () => {
      activeCommunity = null;
      activeCategory = pill.dataset.cat;
      syncFilterPills();
      const visible = nodes.filter(matchesFilter);
      if (visible.length) fitGraph(visible);
      scheduleDraw();
    });
  }

  document.getElementById('zoom-in').addEventListener('click', () => zoomAt(width / 2, height / 2, 1.25));
  document.getElementById('zoom-out').addEventListener('click', () => zoomAt(width / 2, height / 2, 0.8));
  document.getElementById('zoom-fit').addEventListener('click', () => {
    activeCommunity = null;
    activeCategory = 'all';
    syncFilterPills();
    fitGraph();
  });

  const labelsBtn = document.getElementById('toggle-labels');
  labelsBtn.addEventListener('click', () => {
    showLabels = !showLabels;
    labelsBtn.setAttribute('aria-pressed', String(showLabels));
    scheduleDraw();
  });

  document.getElementById('theme-toggle').addEventListener('click', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      switchView('graph');
      searchInput.focus();
      searchInput.select();
      return;
    }
    if (ev.key === 'Escape') {
      if (!searchDropdown.hidden) { searchDropdown.hidden = true; return; }
      if (!inspector.hidden) { closeInspector(); return; }
      if (highlightedPath) { highlightedPath = null; pathBanner.hidden = true; scheduleDraw(); }
      return;
    }
    if (ev.target.closest('input, select, textarea')) return;
    if (ev.key === '1') switchView('graph');
    else if (ev.key === '2') switchView('communities');
    else if (ev.key === '3') switchView('path');
    else if (ev.key === '0') fitGraph();
  });

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  // =========================================================================
  // Boot
  // =========================================================================
  seedLayout();
  for (let i = 0; i < 220; i++) stepPhysics(1 - i / 240);

  applyTheme(theme);
  resize();
  fitGraph();
  renderCommunitiesView();
  initPathTracer();
  window.addEventListener('resize', resize);

  // Open deep-linked node if specified in hash (e.g. #node=rq2_halo_effect)
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const linked = hash.get('node') && nodeMap.get(hash.get('node'));
  if (linked) selectNode(linked, true);
  else if (hash.get('view') === 'communities' || hash.get('view') === 'path') switchView(hash.get('view'));
})();
