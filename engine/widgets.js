/**
 * Reusable CS visualization primitives for 720p landscape 16:9 Shorts (1216x486 canvas).
 */

export const COLORS = {
  bg: "#0b1222",
  panel: "#111c33",
  panelBorder: "rgba(148, 163, 184, 0.22)",
  text: "#f8fafc",
  muted: "#94a3b8",
  cyan: "#38bdf8",
  emerald: "#34d399",
  amber: "#fbbf24",
  rose: "#fb7185",
  violet: "#a78bfa",
  indigo: "#818cf8",
  slate: "#334155",
};

export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutCubic = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOutBack = (t) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function drawRoundedRect(ctx, x, y, w, h, r = 14) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawBadge(ctx, text, x, y, opts = {}) {
  const {
    bg = "rgba(56, 189, 248, 0.16)",
    border = COLORS.cyan,
    color = COLORS.cyan,
    font = '700 15px "Cascadia Code", monospace',
    padX = 14,
    height = 32,
    align = "center",
  } = opts;

  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  const drawX = align === "center" ? x - w / 2 : align === "right" ? x - w : x;

  drawRoundedRect(ctx, drawX, y - height / 2, w, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, drawX + w / 2, y + 0.5);
  ctx.restore();
}

export function drawGraph(ctx, opts) {
  const {
    nodes = [],
    edges = [],
    acceptedIds = new Set(),
    rejectedIds = new Set(),
    activeEdgeId = null,
    activeProgress = 1,
    nodeColors = {},
    dimUnused = false,
  } = opts;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // Draw edges first
  for (const edge of edges) {
    const a = nodeMap.get(edge.u);
    const b = nodeMap.get(edge.v);
    if (!a || !b) continue;

    const isAccepted = acceptedIds.has(edge.id);
    const isRejected = rejectedIds.has(edge.id);
    const isActive = activeEdgeId === edge.id;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);

    if (isActive) {
      ctx.strokeStyle = COLORS.amber;
      ctx.lineWidth = 6;
      ctx.shadowColor = COLORS.amber;
      ctx.shadowBlur = 18;
      ctx.stroke();
    } else if (isAccepted) {
      ctx.strokeStyle = COLORS.emerald;
      ctx.lineWidth = 5.5;
      ctx.shadowColor = "rgba(52, 211, 153, 0.7)";
      ctx.shadowBlur = 14;
      ctx.stroke();
    } else if (isRejected) {
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.65)";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.strokeStyle = dimUnused ? "rgba(148, 163, 184, 0.16)" : "rgba(148, 163, 184, 0.36)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();

    // Animated pulse dot traveling along active edge
    if (isActive) {
      const px = lerp(a.x, b.x, clamp(activeProgress));
      const py = lerp(a.y, b.y, clamp(activeProgress));
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = COLORS.amber;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.restore();
    }

    // Weight pill at edge midpoint
    if (edge.w !== undefined) {
      const mx = (a.x + b.x) / 2 + (edge.ox || 0);
      const my = (a.y + b.y) / 2 + (edge.oy || 0);
      ctx.save();
      drawRoundedRect(ctx, mx - 18, my - 14, 36, 28, 9);
      ctx.fillStyle = isActive
        ? COLORS.amber
        : isAccepted
          ? "#064e3b"
          : isRejected
            ? "#4c0519"
            : "#0f172a";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = isActive
        ? "#fef08a"
        : isAccepted
          ? COLORS.emerald
          : isRejected
            ? COLORS.rose
            : "rgba(148, 163, 184, 0.35)";
      ctx.stroke();

      ctx.font = '800 15px "Cascadia Code", monospace';
      ctx.fillStyle = isActive ? "#060a14" : isRejected ? COLORS.rose : "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(edge.w), mx, my + 0.5);
      ctx.restore();
    }
  }

  // Draw nodes on top
  for (const n of nodes) {
    const ringColor = nodeColors[n.id] || COLORS.cyan;
    const radius = n.r || 28;

    ctx.save();
    ctx.beginPath();
    ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1325";
    ctx.shadowColor = ringColor;
    ctx.shadowBlur = 16;
    ctx.fill();

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = ringColor;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(n.label || n.id, n.x, n.y + 1);
    ctx.restore();
  }
}

export function drawArray(ctx, opts) {
  const {
    items = [],
    x = 40,
    y = 320,
    cellW = 68,
    cellH = 64,
    gap = 10,
    activeIndices = new Set(),
    doneIndices = new Set(),
    pointers = [],
  } = opts;

  const totalW = items.length * cellW + Math.max(0, items.length - 1) * gap;
  const startX = x === "center" ? (1216 - totalW) / 2 : x;

  items.forEach((val, idx) => {
    const cx = startX + idx * (cellW + gap);
    const isActive = activeIndices.has(idx);
    const isDone = doneIndices.has(idx);

    ctx.save();
    drawRoundedRect(ctx, cx, y, cellW, cellH, 12);
    ctx.fillStyle = isActive
      ? "rgba(251, 191, 36, 0.2)"
      : isDone
        ? "rgba(52, 211, 153, 0.16)"
        : "rgba(30, 41, 59, 0.8)";
    ctx.fill();
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.strokeStyle = isActive
      ? COLORS.amber
      : isDone
        ? COLORS.emerald
        : "rgba(148, 163, 184, 0.3)";
    ctx.stroke();

    ctx.font = '800 24px "Cascadia Code", monospace';
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(val), cx + cellW / 2, y + cellH / 2 + 1);

    ctx.font = '600 13px "Cascadia Code", monospace';
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(String(idx), cx + cellW / 2, y + cellH + 18);
    ctx.restore();
  });

  for (const ptr of pointers) {
    const cx = startX + ptr.index * (cellW + gap) + cellW / 2;
    drawBadge(ctx, ptr.label, cx, y - 26, {
      color: ptr.color || COLORS.cyan,
      border: ptr.color || COLORS.cyan,
      bg: "rgba(15, 23, 42, 0.92)",
    });
  }
}

export function drawCodeCard(ctx, opts) {
  const { lines = [], activeLine = -1, x = 32, y = 440, w = 596, title = "PSEUDOCODE" } = opts;
  const lineH = 34;
  const h = 48 + lines.length * lineH + 16;

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = "rgba(6, 10, 20, 0.92)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
  ctx.stroke();

  ctx.font = '700 13px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.cyan;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 20, y + 24);

  lines.forEach((line, idx) => {
    const ly = y + 54 + idx * lineH;
    if (idx === activeLine) {
      drawRoundedRect(ctx, x + 12, ly - 15, w - 24, 30, 8);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.fillStyle = COLORS.cyan;
      ctx.fillRect(x + 12, ly - 15, 4, 30);
    }
    ctx.font = '600 17px "Cascadia Code", monospace';
    ctx.fillStyle = idx === activeLine ? "#ffffff" : "#cbd5e1";
    ctx.fillText(line, x + 24, ly);
  });
  ctx.restore();
}

export function drawComplexityCards(ctx, opts) {
  const { time = "O(E log E)", space = "O(V)", x = 32, y = 500, w = 596 } = opts;
  const gap = 16;
  const cardW = (w - gap) / 2;
  const cardH = 116;

  const cards = [
    { label: "TIME COMPLEXITY", value: time, color: COLORS.cyan },
    { label: "SPACE COMPLEXITY", value: space, color: COLORS.violet },
  ];

  cards.forEach((c, i) => {
    const cx = x + i * (cardW + gap);
    ctx.save();
    drawRoundedRect(ctx, cx, y, cardW, cardH, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = c.color;
    ctx.stroke();

    ctx.font = '700 13px "Cascadia Code", monospace';
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(c.label, cx + cardW / 2, y + 32);

    ctx.font = '800 30px "Cascadia Code", monospace';
    ctx.fillStyle = c.color;
    ctx.fillText(c.value, cx + cardW / 2, y + 76);
    ctx.restore();
  });
}
