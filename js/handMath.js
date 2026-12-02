import { HAND, PICK, SEED, SWEEP } from './config.js?v=2026.12.03-1600';

/**
 * MediaPipe 手部关键点索引
 */
const L = {
  wrist: 0,
  thumbTip: 4,
  indexMcp: 5,
  indexPip: 6,
  indexTip: 8,
  middleMcp: 9,
  middlePip: 10,
  middleTip: 12,
  ringMcp: 13,
  ringPip: 14,
  ringTip: 16,
  pinkyMcp: 17,
  pinkyPip: 18,
  pinkyTip: 20,
};

const FINGERS = [
  [L.indexTip, L.indexPip],
  [L.middleTip, L.middlePip],
  [L.ringTip, L.ringPip],
  [L.pinkyTip, L.pinkyPip],
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function toMetric(p, aspect) {
  return { x: p.x * aspect, y: p.y, z: (p.z ?? 0) * aspect };
}

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function norm(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1e-6;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** 对关键点做指数平滑，避免手势判定抖动 */
export function smoothLandmarks(prev, next, alpha = HAND.smoothing) {
  if (!prev || prev.length !== next.length) {
    return next.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0 }));
  }
  return next.map((p, i) => {
    const q = prev[i];
    return {
      x: q.x + (p.x - q.x) * alpha,
      y: q.y + (p.y - q.y) * alpha,
      z: (q.z ?? 0) + ((p.z ?? 0) - (q.z ?? 0)) * alpha,
    };
  });
}

/**
 * 分析单手关键点。
 * @param {Array<{x:number,y:number,z:number}>} landmarks 归一化关键点
 * @param {'Left'|'Right'} handedness MediaPipe 给出的手性
 * @param {number} aspect 视频宽高比
 */
export function analyzeHand(landmarks, handedness = 'Right', aspect = 16 / 9) {
  const pts = landmarks.map((p) => toMetric(p, aspect));
  const wrist = pts[L.wrist];

  const a = sub(pts[L.indexMcp], wrist);
  const b = sub(pts[L.pinkyMcp], wrist);
  const normal = norm(cross(a, b));

  // 约定：facing > 0 表示掌心朝下（手背朝向摄像头）
  const flip = HAND.normalSign * (handedness === 'Left' ? 1 : -1);
  const facing = normal.z * flip;
  const lateral = normal.x;

  const palmWidth = dist(pts[L.indexMcp], pts[L.pinkyMcp]);

  const fingers = FINGERS.map(([tip, pip]) => dist(wrist, pts[tip]) > dist(wrist, pts[pip]) * HAND.fingerExtendRatio);
  const extendedCount = fingers.filter(Boolean).length;
  const curledCount = 4 - extendedCount;

  const pinchGap = dist(pts[L.thumbTip], pts[L.indexTip]);
  const pinchRatio = palmWidth > 1e-6 ? pinchGap / palmWidth : 99;
  const pinchMid = {
    x: (landmarks[L.thumbTip].x + landmarks[L.indexTip].x) / 2,
    y: (landmarks[L.thumbTip].y + landmarks[L.indexTip].y) / 2,
  };

  const palmCenter = {
    x: (landmarks[L.indexMcp].x + landmarks[L.middleMcp].x + landmarks[L.ringMcp].x + landmarks[L.pinkyMcp].x) / 4,
    y: (landmarks[L.indexMcp].y + landmarks[L.middleMcp].y + landmarks[L.ringMcp].y + landmarks[L.pinkyMcp].y) / 4,
  };

  const palmDown = facing >= SEED.palmDownFacing;
  const openPalm = extendedCount >= SEED.openMinFingers;
  const curled = extendedCount <= SEED.curlMaxFingers;
  const palmSide =
    Math.abs(facing) <= SWEEP.palmSideMaxFacing && Math.abs(normal.x) >= SWEEP.palmSideMinLateral;

  return {
    facing,
    lateral,
    normal,
    palmWidth,
    palmCenter,
    fingers,
    extendedCount,
    curledCount,
    pinchGap,
    pinchRatio,
    pinchMid,
    palmDown,
    openPalm,
    curled,
    palmOpenDown: palmDown && openPalm,
    palmSide,
    pinchStart: pinchRatio <= PICK.pinchStartRatio,
    pinchRelease: pinchRatio >= PICK.pinchReleaseRatio,
    palmCenterX: clamp01(palmCenter.x),
  };
}

export const HAND_MATH_INDEX = L;
