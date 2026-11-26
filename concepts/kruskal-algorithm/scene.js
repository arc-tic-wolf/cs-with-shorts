/**
 * Animated Kruskal's Algorithm simulation for 720p landscape 16:9 Shorts (1216x486 canvas).
 * Left pane (x: 24..620): Live weighted graph + Union-Find color rings.
 * Right pane (x: 644..1192): Live edge queue, status badge, pseudocode & Big-O.
 */

const NODES = [
  { id: "A", x: 155, y: 108 },
  { id: "B", x: 475, y: 108 },
  { id: "C", x: 315, y: 246 },
  { id: "D", x: 135, y: 382 },
  { id: "E", x: 495, y: 382 },
];

const EDGES = [
  { id: "AB", u: "A", v: "B", w: 1, oy: -18 },
  { id: "BC", u: "B", v: "C", w: 2, ox: 18, oy: 10 },
  { id: "AC", u: "A", v: "C", w: 3, ox: -18, oy: 10 },
  { id: "BD", u: "B", v: "D", w: 4, ox: 20, oy: 24 },
  { id: "CE", u: "C", v: "E", w: 5, ox: 18, oy: -12 },
  { id: "DE", u: "D", v: "E", w: 6, oy: 20 },
  { id: "AD", u: "A", v: "D", w: 7, ox: -22 },
];

const UNSORTED_ORDER = ["AD", "BC", "DE", "AB", "CE", "AC", "BD"];
const SORTED_ORDER = ["AB", "BC", "AC", "BD", "CE", "DE", "AD"];

const SET_PALETTE = {
  A: "#38bdf8",
  B: "#a78bfa",
  C: "#fbbf24",
  D: "#fb7185",
  E: "#f97316",
  MERGED: "#34d399",
};

function drawDivider(ctx) {
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(618, 28);
  ctx.lineTo(618, 458);
  ctx.stroke();
  ctx.restore();
}

function drawEdgeQueuePanel(ctx, widgets, { order, activeId, accepted, rejected, title, statusText, statusColor }) {
  const { COLORS, drawRoundedRect, drawBadge } = widgets;
  const x = 646;
  const w = 542;

  ctx.save();
  drawRoundedRect(ctx, x, 30, w, 426, 20);
  ctx.fillStyle = "rgba(6, 10, 20, 0.85)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.font = '700 14px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.cyan;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 24, 62);

  const edgeById = new Map(EDGES.map((e) => [e.id, e]));
  const pillW = 114;
  const pillH = 74;
  const gapX = 14;
  const gapY = 14;

  order.forEach((id, i) => {
    const e = edgeById.get(id);
    const col = i % 4;
    const row = Math.floor(i / 4);
    const px = x + 22 + col * (pillW + gapX);
    const py = 92 + row * (pillH + gapY);

    const isActive = activeId === id;
    const isAcc = accepted.has(id);
    const isRej = rejected.has(id);

    drawRoundedRect(ctx, px, py, pillW, pillH, 13);
    ctx.fillStyle = isActive
      ? "rgba(251, 191, 36, 0.24)"
      : isAcc
        ? "rgba(52, 211, 153, 0.2)"
        : isRej
          ? "rgba(251, 113, 133, 0.18)"
          : "rgba(30, 41, 59, 0.85)";
    ctx.fill();
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.strokeStyle = isActive
      ? COLORS.amber
      : isAcc
        ? COLORS.emerald
        : isRej
          ? COLORS.rose
          : "rgba(148, 163, 184, 0.26)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = '700 15px "Cascadia Code", monospace';
    ctx.fillStyle = isRej ? COLORS.rose : COLORS.muted;
    ctx.fillText(`${e.u} — ${e.v}`, px + pillW / 2, py + 24);

    ctx.font = '800 24px "Cascadia Code", monospace';
    ctx.fillStyle = isActive ? COLORS.amber : isAcc ? COLORS.emerald : isRej ? COLORS.rose : "#ffffff";
    ctx.fillText(`w=${e.w}`, px + pillW / 2, py + 52);
  });

  // Live status badge inside right panel
  if (statusText) {
    drawBadge(ctx, statusText, x + w / 2, 314, {
      color: statusColor || COLORS.cyan,
      border: statusColor || COLORS.cyan,
      bg: "rgba(15, 23, 42, 0.92)",
      font: '700 15px "Cascadia Code", monospace',
      height: 38,
      padX: 18,
    });
  }

  // Metrics row at bottom of panel
  const accCount = accepted.size;
  const totalCost = EDGES.filter((e) => accepted.has(e.id)).reduce((s, e) => s + e.w, 0);

  drawRoundedRect(ctx, x + 22, 364, 240, 68, 14);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = '700 12px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText("EDGES PICKED", x + 22 + 120, 384);
  ctx.font = '800 24px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText(`${accCount} / 4 (V-1)`, x + 22 + 120, 412);

  drawRoundedRect(ctx, x + 280, 364, 240, 68, 14);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(52, 211, 153, 0.35)";
  ctx.stroke();

  ctx.font = '700 12px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText("MST TOTAL COST", x + 280 + 120, 384);
  ctx.font = '800 24px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.emerald;
  ctx.fillText(String(totalCost), x + 280 + 120, 412);

  ctx.restore();
}

export function renderScene({ ctx, scene, progress, widgets }) {
  const { COLORS, easeOutCubic, drawGraph, drawCodeCard, drawComplexityCards } = widgets;

  drawDivider(ctx);

  if (scene.id === "hook") {
    const reveal = easeOutCubic(Math.min(1, progress * 1.4));
    ctx.save();
    ctx.globalAlpha = reveal;
    drawGraph(ctx, {
      nodes: NODES,
      edges: EDGES,
      nodeColors: { A: COLORS.cyan, B: COLORS.cyan, C: COLORS.cyan, D: COLORS.cyan, E: COLORS.cyan },
    });
    ctx.restore();

    drawEdgeQueuePanel(ctx, widgets, {
      order: UNSORTED_ORDER,
      activeId: null,
      accepted: new Set(),
      rejected: new Set(),
      title: "UNSORTED GRAPH EDGES (5 NODES, 7 EDGES)",
      statusText: "GOAL: MINIMUM SPANNING TREE",
      statusColor: COLORS.cyan,
    });
    return;
  }

  if (scene.id === "sort") {
    const sorted = progress > 0.35;
    drawGraph(ctx, {
      nodes: NODES,
      edges: EDGES,
      nodeColors: {
        A: SET_PALETTE.A,
        B: SET_PALETTE.B,
        C: SET_PALETTE.C,
        D: SET_PALETTE.D,
        E: SET_PALETTE.E,
      },
    });

    drawEdgeQueuePanel(ctx, widgets, {
      order: sorted ? SORTED_ORDER : UNSORTED_ORDER,
      activeId: sorted ? "AB" : null,
      accepted: new Set(),
      rejected: new Set(),
      title: sorted ? "SORTED EDGE QUEUE (ASCENDING WEIGHT)" : "SORTING EDGES BY WEIGHT...",
      statusText: sorted ? "UNION-FIND: {A} {B} {C} {D} {E}" : "SORTING EDGES ↑",
      statusColor: sorted ? COLORS.emerald : COLORS.amber,
    });
    return;
  }

  if (scene.id === "pick_small") {
    const phase2 = progress >= 0.5;
    const accepted = new Set();
    let activeEdgeId = null;
    let activeProgress = 0;

    if (!phase2) {
      const localP = progress / 0.5;
      if (localP < 0.65) {
        activeEdgeId = "AB";
        activeProgress = localP / 0.65;
      } else {
        accepted.add("AB");
      }
    } else {
      accepted.add("AB");
      const localP = (progress - 0.5) / 0.5;
      if (localP < 0.65) {
        activeEdgeId = "BC";
        activeProgress = localP / 0.65;
      } else {
        accepted.add("BC");
      }
    }

    drawGraph(ctx, {
      nodes: NODES,
      edges: EDGES,
      acceptedIds: accepted,
      activeEdgeId,
      activeProgress,
      nodeColors: {
        A: accepted.has("AB") ? SET_PALETTE.MERGED : SET_PALETTE.A,
        B: accepted.has("AB") ? SET_PALETTE.MERGED : SET_PALETTE.B,
        C: accepted.has("BC") ? SET_PALETTE.MERGED : SET_PALETTE.C,
        D: SET_PALETTE.D,
        E: SET_PALETTE.E,
      },
    });

    const msg = accepted.has("BC")
      ? "UNION(B, C) -> {A, B, C} {D} {E}"
      : accepted.has("AB")
        ? "UNION(A, B) -> {A, B} {C} {D} {E}"
        : "CHECK A-B (w=1) -> SAFE TO ADD";

    drawEdgeQueuePanel(ctx, widgets, {
      order: SORTED_ORDER,
      activeId: activeEdgeId,
      accepted,
      rejected: new Set(),
      title: "GREEDY SELECTION + UNION-FIND",
      statusText: msg,
      statusColor: COLORS.emerald,
    });
    return;
  }

  if (scene.id === "cycle_skip") {
    const accepted = new Set(["AB", "BC"]);
    const rejected = new Set();
    let activeEdgeId = null;
    let activeProgress = 0;

    if (progress < 0.45) {
      activeEdgeId = "AC";
      activeProgress = progress / 0.45;
    } else {
      rejected.add("AC");
    }

    drawGraph(ctx, {
      nodes: NODES,
      edges: EDGES,
      acceptedIds: accepted,
      rejectedIds: rejected,
      activeEdgeId,
      activeProgress,
      nodeColors: {
        A: SET_PALETTE.MERGED,
        B: SET_PALETTE.MERGED,
        C: SET_PALETTE.MERGED,
        D: SET_PALETTE.D,
        E: SET_PALETTE.E,
      },
    });

    const isRejected = rejected.has("AC");
    drawEdgeQueuePanel(ctx, widgets, {
      order: SORTED_ORDER,
      activeId: activeEdgeId,
      accepted,
      rejected,
      title: "CYCLE DETECTION VIA FIND(U) == FIND(V)",
      statusText: isRejected ? "CYCLE! find(A) == find(C) -> SKIP A-C" : "CHECKING A-C (w=3)...",
      statusColor: isRejected ? COLORS.rose : COLORS.amber,
    });
    return;
  }

  if (scene.id === "finish_mst") {
    const accepted = new Set(["AB", "BC"]);
    const rejected = new Set(["AC"]);
    let activeEdgeId = null;
    let activeProgress = 0;

    if (progress < 0.35) {
      activeEdgeId = "BD";
      activeProgress = progress / 0.35;
    } else if (progress < 0.65) {
      accepted.add("BD");
      activeEdgeId = "CE";
      activeProgress = (progress - 0.35) / 0.3;
    } else {
      accepted.add("BD");
      accepted.add("CE");
    }

    const done = accepted.size === 4;
    drawGraph(ctx, {
      nodes: NODES,
      edges: EDGES,
      acceptedIds: accepted,
      rejectedIds: rejected,
      activeEdgeId,
      activeProgress,
      dimUnused: done,
      nodeColors: {
        A: SET_PALETTE.MERGED,
        B: SET_PALETTE.MERGED,
        C: SET_PALETTE.MERGED,
        D: accepted.has("BD") ? SET_PALETTE.MERGED : SET_PALETTE.D,
        E: accepted.has("CE") ? SET_PALETTE.MERGED : SET_PALETTE.E,
      },
    });

    drawEdgeQueuePanel(ctx, widgets, {
      order: SORTED_ORDER,
      activeId: activeEdgeId,
      accepted,
      rejected,
      title: "COMPLETING THE SPANNING TREE",
      statusText: done
        ? "MST COMPLETE: 4 EDGES • COST = 12"
        : `ADDING ${activeEdgeId === "BD" ? "B-D (w=4)" : "C-E (w=5)"}...`,
      statusColor: done ? COLORS.emerald : COLORS.amber,
    });
    return;
  }

  // Final takeaway scene: completed MST on left + pseudocode & Big-O on right
  drawGraph(ctx, {
    nodes: NODES,
    edges: EDGES,
    acceptedIds: new Set(["AB", "BC", "BD", "CE"]),
    rejectedIds: new Set(["AC"]),
    dimUnused: true,
    nodeColors: {
      A: SET_PALETTE.MERGED,
      B: SET_PALETTE.MERGED,
      C: SET_PALETTE.MERGED,
      D: SET_PALETTE.MERGED,
      E: SET_PALETTE.MERGED,
    },
  });

  const activeLine = Math.min(4, Math.floor(progress * 5));
  drawCodeCard(ctx, {
    title: "KRUSKAL'S ALGORITHM (GREEDY + DSU)",
    x: 646,
    y: 34,
    w: 542,
    activeLine,
    lines: [
      "1. sort(edges, key = weight)",
      "2. for (u, v, w) in edges:",
      "3.   if find(u) != find(v):",
      "4.     union(u, v); mst.add(u, v)",
      "5.     if len(mst) == V - 1: break",
    ],
  });

  drawComplexityCards(ctx, {
    time: "O(E log E)",
    space: "O(V)",
    x: 646,
    y: 332,
    w: 542,
  });
}
