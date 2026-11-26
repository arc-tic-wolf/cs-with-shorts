import * as widgets from "./widgets.js";

const canvas = document.getElementById("sim-canvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("sim-overlay");
const progressFill = document.getElementById("progress-fill");
const conceptTag = document.getElementById("concept-tag");
const sceneCounter = document.getElementById("scene-counter");
const conceptTitle = document.getElementById("concept-title");
const sceneLabel = document.getElementById("scene-label");
const captionBox = document.getElementById("caption-box");
const captionLine = document.getElementById("caption-line");
const footerHint = document.getElementById("footer-hint");

const LOGICAL_W = 1216;
const LOGICAL_H = 486;
const DPR = 2;

let timeline = null;
let sceneModule = null;
let config = { showCaptions: true, captionWordsPerGroup: 7 };
let wordGroups = [];

function groupWords(words, groupSize) {
  const groups = [];
  for (let i = 0; i < words.length; i += groupSize) {
    const slice = words.slice(i, i + groupSize);
    if (!slice.length) continue;
    groups.push({
      words: slice,
      start: slice[0].start,
      end: slice[slice.length - 1].end,
    });
  }
  return groups;
}

function renderCaptions(timeSec) {
  if (!config.showCaptions || !wordGroups.length) {
    captionBox.style.visibility = "hidden";
    return;
  }
  captionBox.style.visibility = "visible";

  // Find active group (keep previous group briefly during small pauses)
  let activeGroup = null;
  for (let i = 0; i < wordGroups.length; i++) {
    const g = wordGroups[i];
    const nextStart = i + 1 < wordGroups.length ? wordGroups[i + 1].start : g.end + 0.6;
    if (timeSec >= g.start - 0.04 && timeSec < nextStart - 0.04) {
      activeGroup = g;
      break;
    }
  }

  if (!activeGroup) {
    captionLine.innerHTML = "";
    return;
  }

  const html = activeGroup.words
    .map((w) => {
      let cls = "caption-word";
      if (timeSec >= w.start - 0.02 && timeSec <= w.end + 0.06) {
        cls += " active";
      } else if (timeSec > w.end + 0.06) {
        cls += " spoken";
      }
      return `<span class="${cls}">${escapeHtml(w.word)}</span>`;
    })
    .join("");
  captionLine.innerHTML = html;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function findScene(timeSec) {
  const scenes = timeline.scenes;
  for (let i = 0; i < scenes.length; i++) {
    if (timeSec < scenes[i].end || i === scenes.length - 1) {
      return scenes[i];
    }
  }
  return scenes[0];
}

window.__initStage = async function ({ timelineData, sceneModuleUrl, styleConfig }) {
  timeline = timelineData;
  config = { ...config, ...(styleConfig || {}) };
  wordGroups = groupWords(timeline.words || [], config.captionWordsPerGroup || 4);

  conceptTitle.textContent = timeline.title || "CS Concept";
  conceptTag.textContent = (timeline.subtitle || "CS SHORT").toUpperCase();

  sceneModule = await import(sceneModuleUrl);

  canvas.width = LOGICAL_W * DPR;
  canvas.height = LOGICAL_H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  return {
    totalDuration: timeline.totalDuration,
    sceneCount: timeline.scenes.length,
  };
};

window.__renderFrame = function (timeSec) {
  if (!timeline || !sceneModule) return;

  const total = Math.max(timeline.totalDuration, 0.001);
  const clampedT = Math.max(0, Math.min(timeSec, total));
  const globalProgress = clampedT / total;

  progressFill.style.width = `${(globalProgress * 100).toFixed(3)}%`;

  const scene = findScene(clampedT);
  const localTime = Math.max(0, clampedT - scene.start);
  const progress = Math.max(0, Math.min(1, localTime / Math.max(scene.duration, 0.001)));

  const num = String(scene.index + 1).padStart(2, "0");
  const den = String(timeline.scenes.length).padStart(2, "0");
  sceneCounter.textContent = `${num} / ${den}`;
  sceneLabel.textContent = scene.title || "";
  if (scene.tag) {
    footerHint.textContent = scene.tag.toUpperCase();
  }

  ctx.save();
  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
  overlay.innerHTML = "";

  sceneModule.renderScene({
    ctx,
    width: LOGICAL_W,
    height: LOGICAL_H,
    scene,
    localTime,
    progress,
    totalTime: clampedT,
    globalProgress,
    timeline,
    widgets,
    overlay,
  });

  ctx.restore();
  renderCaptions(clampedT);
};
