/**
 * Animated Kruskal's Algorithm simulation for 720p vertical Shorts (660x750 canvas).
 */

const NODES = [
  { id: "A", x: 165, y: 120 },
  { id: "B", x: 485, y: 120 },
  { id: "C", x: 330, y: 265 },
  { id: "D", x: 145, y: 405 },
  { id: "E", x: 515, y: 405 },
];

const EDGES = [
  { id: "AB", u: "A", v: "B", w: 1, oy: -18 },
  { id: "BC", u: "B", v: "C", w: 2, ox: 18, oy: 12 },
  { id: "AC", u: "A", v: "C", w: 3, ox: -18, oy: 12 },
  { id: "BD", u: "B", v: "D", w: 4, ox: 20, oy: 28 },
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

function drawEdgeQueue(ctx, widgets, { order, activeId, accepted, rejected, y = 520, title = "SORTED EDGE QUEUE" }) {
  const { COLORS, drawRoundedRect } = widgets;
  ctx.save();
  drawRoundedRect(ctx, 24, y, 612, 198, 18);
  ctx.fillStyle = "rgba(6, 10, 20, 0.85)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  ctx.font = '700 13px "Cascadia Code", monospace';
  ctx.fillStyle = COLORS.cyan;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 44, y + 26);

  const edgeById = new Map(EDGES.map((e) => [e.id, e]));
  const pillW = 74;
  const pillH = 66;
  const gap = 10;
  const startX = 44;
  const rowY = y + 52;

  order.forEach((id, i) => {
    const e = edgeById.get(id);
    const px = startX + i * (pillW + gap);
    const isActive = activeId === id;
    const isAcc = accepted.has(id);
    const isRej = rejected.has(id);

    drawRoundedRect(ctx, px, rowY, pillW, pillH, 12);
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
          : "rgba(148, 163, 184, 0.25)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = '700 14px "Cascadia Code", monospace';
    ctx.fillStyle = isRej ? COLORS.rose : COLORS.muted;
    ctx.fillText(`${e.u}-${e.v}`, px + pillW / 2, rowY + 22);

    ctx.font = '800 22px "Cascadia Code", monospace';
    ctx.fillStyle = isActive ? COLORS.amber : isAcc ? COLORS.emerald : isRej ? COLORS.rose : "#ffffff";
    ctx.fillText(String(e.w), px + pillW / 2, rowY + 47);
  });

  // Status bar at bottom of queue card
  const accCount = accepted.size;
  const totalCost = EDGES.filter((e) => accepted.has(e.id)).reduce((s, e) => s + e.w, 0);
  ctx.font = '700 15px "Cascadia Code", monospace';
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`EDGES PICKED: ${accCount} / 4 (V-1)`, 44, y + 162);

  ctx.textAlign = "right";
  ctx.fillStyle = COLORS.emerald;
  ctx.fillText(`MST COST: ${totalCost}`, 616, y + 162);
  ctx.restore();
}

export function renderScene({ ctx, width, scene, progress, widgets }) {
  const { COLORS, easeOutCubic, drawGraph, drawBadge, drawCodeCard, drawComplexityCards } = widgets;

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

    drawBadge(ctx, "5 NODES  •  7 WEIGHTED EDGES", width / 2, 480, {
      color: COLORS.cyan,
      border: COLORS.cyan,
    });
    drawEdgeQueue(ctx, widgets, {
      order: UNSORTED_ORDER,
      activeId: null,
      accepted: new Set(),
      rejected: new Set(),
      title: "UNSORTED GRAPH EDGES",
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

    drawBadge(
      ctx,
      sorted ? "UNION-FIND: {A} {B} {C} {D} {E}" : "SORTING EDGES BY WEIGHT ↑",
      width / 2,
      480,
      {
        color: sorted ? COLORS.emerald : COLORS.amber,
        border: sorted ? COLORS.emerald : COLORS.amber,
      }
    );

    drawEdgeQueue(ctx, widgets, {
      order: sorted ? SORTED_ORDER : UNSORTED_ORDER,
      activeId: sorted ? "AB" : null,
      accepted: new Set(),
      rejected: new Set(),
      title: sorted ? "SORTED EDGE QUEUE (ASCENDING)" : "SORTING EDGES...",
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

    const nodeColors = {
      A: accepted.has("AB") ? SET_PALETTE.MERGED : SET_PALETTE.A,
      B: accepted.has("AB") ? SET_PALETTE.MERGED : SET_PALETTE.B,
      C: accepted.has("BC") ? SET_PALETTE.MERGED : SET_PALETTE.C,
      D: SET_PALETTE.D,
      E: SET_PALETTE.E,
    };

    drawGraph(ctx, {
      nodes: NODES,
      edges: EDGES,
      acceptedIds: accepted,
      activeEdgeId,
      activeProgress,
      nodeColors,
    });

    const msg = accepted.has("BC")
      ? "UNION(B, C)  ->  {A, B, C}  {D}  {E}"
      : accepted.has("AB")
        ? "UNION(A, B)  ->  {A, B}  {C}  {D}  {E}"
        : "CHECK EDGE A-B (WEIGHT 1) -> SAFE!";

    drawBadge(ctx, msg, width / 2, 480, {
      color: COLORS.emerald,
      border: COLORS.emerald,
    });

    drawEdgeQueue(ctx, widgets, {
      order: SORTED_ORDER,
      activeId: activeEdgeId,
      accepted,
      rejected: new Set(),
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
    drawBadge(
      ctx,
      isRejected ? "CYCLE! find(A) == find(C) -> SKIP A-C" : "CHECK EDGE A-C (WEIGHT 3)...",
      width / 2,
      480,
      {
        color: isRejected ? COLORS.rose : COLORS.amber,
        border: isRejected ? COLORS.rose : COLORS.amber,
        bg: isRejected ? "rgba(251, 113, 133, 0.16)" : "rgba(251, 191, 36, 0.16)",
      }
    );

    drawEdgeQueue(ctx, widgets, {
      order: SORTED_ORDER,
      activeId: activeEdgeId,
      accepted,
      rejected,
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

    drawBadge(
      ctx,
      done ? "MST COMPLETE: 4 EDGES • COST = 12" : `ADDING ${activeEdgeId === "BD" ? "B-D (4)" : "C-E (5)"}...`,
      width / 2,
      480,
      {
        color: done ? COLORS.emerald : COLORS.amber,
        border: done ? COLORS.emerald : COLORS.amber,
        bg: done ? "rgba(52, 211, 153, 0.18)" : "rgba(251, 191, 36, 0.16)",
      }
    );

    drawEdgeQueue(ctx, widgets, {
      order: SORTED_ORDER,
      activeId: activeEdgeId,
      accepted,
      rejected,
    });
    return;
  }

  // Final takeaway scene: mini completed MST + pseudocode + Big-O
  ctx.save();
  ctx.translate(75, -18);
  ctx.scale(0.76, 0.76);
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
  ctx.restore();

  const activeLine = Math.min(4, Math.floor(progress * 5));
  drawCodeCard(ctx, {
    title: "KRUSKAL'S ALGORITHM (GREEDY + DSU)",
    y: 332,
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
    y: 598,
  });
}
