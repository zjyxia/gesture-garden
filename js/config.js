/**
 * 手势菜园 · 两人共用接入点
 * ------------------------------------------------------------
 * 三个动作的判定阈值集中在本文件：
 *   1. SWEEP —— 松土（手掌侧立 + 横向扫动）
 *   2. SEED  —— 播种（先收拢，再掌心朝下张开并稳定）
 *   3. PICK  —— 采摘（拇指 / 食指捏合 + 向右拉动）
 *
 * 手势层只向外抛「sweep:done / seed:done / pick:done」三个结果，
 * 以及锄头位置、捏合中点位移等连续量；地块 / 果实是否可操作由游戏层校验。
 */

export const SWEEP = {
  // 掌面法向的 z 分量接近 0、x 分量较大 → 视为手掌侧立
  palmSideMaxFacing: 0.45,
  palmSideMinLateral: 0.55,
  // 横扫位移阈值（相对窗口宽度，0~1）：调低，轻扫即完成
  doneDistance: 0.08,
};

export const SEED = {
  // 至少 4 根手指伸直 = 张开
  openMinFingers: 4,
  // 最多 2 根手指伸直 = 已收拢（至少 2 根弯曲）
  curlMaxFingers: 2,
  // 掌心朝下：掌面法向判定值需大于该阈值
  palmDownFacing: 0.45,
  // 张开掌心朝下需要稳定的时长（毫秒）
  stableMs: 120,
};

export const PICK = {
  // 捏合比例 = 拇指食指指尖距离 / 手掌宽度
  pinchStartRatio: 0.38,
  pinchReleaseRatio: 0.58,
  // 拉够该距离（相对窗口宽度）即判定脱离：调低，小幅拖动即可采摘
  pullDistance: 0.05,
  // 左右任一方向横向拉动均可采摘
  onlyRight: false,
};

export const HAND = {
  // 关键点平滑系数（0~1，越大越跟手，越小越稳）
  smoothing: 0.55,
  // 指尖到手腕距离 > 指节到手腕距离 * 该系数 → 伸直
  fingerExtendRatio: 1.08,
  // 掌面法向符号；若在另一台电脑上掌向判定整体相反，改成 -1
  normalSign: 1,
  maxHands: 1,
};

/** 生长时间，做成参数方便按演示节奏修改 */
export const GROWTH = {
  seedlingToImmatureMs: 5000,
  immatureToMatureMs: 5000,
};

export const GROWTH_BY_CROP = Object.freeze({
  tomato: Object.freeze({ seedlingToImmatureMs: 5000, immatureToMatureMs: 5000 }),
  corn: Object.freeze({ seedlingToImmatureMs: 3000, immatureToMatureMs: 5000 }),
});

export const MODEL = {
  wasmPath: new URL('../vendor/tasks-vision/wasm', import.meta.url).href,
  taskPath: new URL('../assets/hand_landmarker.task', import.meta.url).href,
};
