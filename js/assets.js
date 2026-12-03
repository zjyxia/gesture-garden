/**
 * 手绘纸面美术：按图像设定 PDF 的墨线 + 淡彩风格绘制。
 * 全部为内联 SVG，植株与果实分层导出，方便特写页分别做动画。
 *
 * 替换素材：assets/manifest.json 中对应项 status 改为 ready 后，
 * 优先输出预渲染 <img>；缺图时自动回退到这里的内联 SVG。
 */

import { assetStore } from './assetLoader.js?v=2026.12.03-1600';

const NS = 'xmlns="http://www.w3.org/2000/svg"';

function artImg(key, fallback, options = {}) {
  return assetStore.markup(key, fallback, options);
}

export function hasAsset(key) {
  return assetStore.has(key);
}

const INK = '#26251f';
const PAPER = '#fbf8ee';
const TOMATO = '#d9543a';
const TOMATO_DK = '#b53f2b';
const GREEN = '#8aa76a';
const GREEN_DK = '#5f7f4b';
const GREEN_LT = '#b7cb9d';
const CORN = '#e9bd4f';
const CORN_DK = '#c6952d';
const SOIL = '#d9c4a3';
const SOIL_DK = '#a8835e';
const STEM = '#6d8a54';

/* ------------------------------------------------------------------
   果实槽位（番茄单株一颗；玉米每株一穗）
   坐标系：植株画布 400 × 460，x/y 为果实中心点，w/h 为果实框尺寸。
   美术出图请按同一坐标放置果实，保证总览与特写的果实落在同一位置。

   番茄单株挂一颗果实；玉米三株各挂一穗，便于逐个采摘。
   ------------------------------------------------------------------ */

export const FRUIT_SLOTS = {
  tomato: [
    { x: 126, y: 300, w: 88, h: 88, rot: -9 },
  ],
  corn: [
    { x: 112, y: 276, w: 46, h: 78, rot: -8 },
    { x: 202, y: 246, w: 46, h: 78, rot: -5 },
    { x: 292, y: 276, w: 46, h: 78, rot: -7 },
  ],
};

/* 槽位 → 画布百分比（400 × 460），供 DOM 定位复用 */
function slotRect(s) {
  return {
    left: ((s.x - s.w / 2) / 400) * 100,
    top: ((s.y - s.h / 2) / 460) * 100,
    w: (s.w / 400) * 100,
    h: (s.h / 460) * 100,
  };
}

/* ------------------------------------------------------------------ */
/* 基础笔触                                                            */
/* ------------------------------------------------------------------ */

function leaf(x, y, rot, scale, fill = GREEN, vein = GREEN_DK) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
    <path d="M0 0C18 -30 58 -34 86 -8C62 14 20 18 0 0Z" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M8 -1C30 -10 58 -14 78 -7" fill="none" stroke="${vein}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M28 -8L34 -18M48 -11L54 -21M66 -9L70 -18" fill="none" stroke="${vein}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
  </g>`;
}

function flower(x, y, s = 1) {
  let petals = '';
  for (let i = 0; i < 5; i += 1) {
    petals += `<ellipse cx="0" cy="-7" rx="4.4" ry="6.4" transform="rotate(${i * 72})" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})">${petals}<circle cx="0" cy="0" r="3" fill="${CORN}" stroke="${INK}" stroke-width="1"/></g>`;
}

function stemPath(d, width = 3) {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 1.6}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${STEM}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/* ------------------------------------------------------------------ */
/* 植株                                                                */
/* ------------------------------------------------------------------ */

export function tomatoBody(stage) {
  if (stage === 'seedling') {
    return `
      <g>
        <path d="M200 442C198 418 199 390 201 364" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        ${leaf(201, 414, 168, 0.58, GREEN_LT)}
        ${leaf(201, 392, 6, 0.64, GREEN)}
        ${leaf(200, 372, 176, 0.52, GREEN_DK)}
        ${leaf(202, 352, -12, 0.44, GREEN_LT)}
        <path d="M202 352C198 342 199 334 203 328" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="204" cy="326" r="6.5" fill="${GREEN_LT}" stroke="${INK}" stroke-width="1.6"/>
      </g>`;
  }

  const mature = stage === 'mature';
  return `
    <g>
      <path d="M232 444L230 190M240 444L238 188" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>
      <path d="M228 196C226 184 232 176 238 178" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".5"/>
      ${stemPath('M200 444C196 396 199 342 199 292C198 244 201 200 201 162', 4)}
      ${stemPath('M199 372C172 360 150 336 138 308', 2.6)}
      ${stemPath('M201 338C232 324 254 298 266 268', 2.6)}
      ${stemPath('M200 294C174 282 154 258 144 230', 2.4)}
      ${stemPath('M201 252C226 240 244 218 252 194', 2.2)}
      ${stemPath('M200 210C184 200 172 184 166 166', 2)}
      ${leaf(138, 308, 158, 0.94, GREEN)}
      ${leaf(266, 268, -14, 0.92, GREEN_LT)}
      ${leaf(144, 230, 168, 0.84, GREEN_DK)}
      ${leaf(252, 194, -22, 0.8, GREEN)}
      ${leaf(166, 166, 176, 0.7, GREEN_LT)}
      ${leaf(201, 350, 96, 0.74, GREEN)}
      ${leaf(200, 312, 116, 0.68, GREEN_DK)}
      ${leaf(199, 272, 84, 0.6, GREEN_LT)}
      ${leaf(200, 236, 108, 0.52, GREEN)}
      <path d="M201 162C199 152 202 144 208 140" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      ${mature ? '' : `${flower(150, 250, 0.9)}${flower(246, 214, 0.8)}${flower(206, 172, 0.7)}`}
      <path d="M120 444C168 436 232 436 282 444" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>
    </g>`;
}

export function cornBody(stage) {
  if (stage === 'seedling') {
    return `
      <g>
        ${stemPath('M200 442C198 402 198 362 200 330', 3)}
        <path d="M200 414C170 396 148 366 140 332C174 342 194 368 202 398Z" fill="${GREEN}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M201 392C232 370 254 340 262 306C228 318 208 344 199 372Z" fill="${GREEN_LT}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M200 360C180 340 170 314 170 288C190 302 200 326 202 350Z" fill="${GREEN_DK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M201 336C220 316 232 292 234 268C214 280 204 304 200 324Z" fill="${GREEN}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      </g>`;
  }

  const mature = stage === 'mature';
  return `
    <g>
      ${stemPath('M201 444C197 380 199 300 201 216C202 160 201 122 202 88', 4)}
      ${stemPath('M202 88C200 74 201 62 205 50', 2.4)}
      <g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round">
        <path d="M205 58C196 38 186 26 174 16"/>
        <path d="M205 54C206 32 209 18 215 8"/>
        <path d="M207 60C218 38 228 26 240 18"/>
        <path d="M204 64C190 50 180 44 166 42"/>
        <path d="M208 66C222 54 234 50 248 50"/>
      </g>
      <g fill="${mature ? CORN : GREEN_LT}" stroke="${INK}" stroke-width="1.3">
        <circle cx="174" cy="16" r="2.6"/><circle cx="215" cy="8" r="2.6"/>
        <circle cx="240" cy="18" r="2.6"/><circle cx="166" cy="42" r="2.4"/>
        <circle cx="248" cy="50" r="2.4"/>
      </g>
      <path d="M201 404C152 388 114 348 100 302C152 316 188 350 203 388Z" fill="${GREEN}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M203 364C256 348 296 310 312 264C260 276 226 306 204 342Z" fill="${GREEN_LT}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M201 324C158 310 126 278 112 240C156 252 188 280 203 308Z" fill="${GREEN_DK}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M203 288C244 274 274 246 288 212C248 222 222 246 205 270Z" fill="${GREEN}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M201 248C172 236 150 210 142 182C172 192 194 212 203 232Z" fill="${GREEN_LT}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M203 214C228 202 248 180 256 152C228 162 210 182 204 202Z" fill="${GREEN}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M201 178C184 168 174 150 170 130C188 138 200 154 204 170Z" fill="${GREEN_DK}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M203 146C218 136 228 120 232 102C216 108 206 124 204 138Z" fill="${GREEN_LT}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <g fill="none" stroke="${INK}" stroke-width="1.2" opacity=".4" stroke-linecap="round">
        <path d="M198 388C160 370 128 338 112 304"/>
        <path d="M206 344C250 326 286 296 302 262"/>
        <path d="M201 300C168 286 142 258 128 232"/>
        <path d="M206 258C240 242 266 218 276 192"/>
      </g>
      <path d="M118 444C168 436 234 436 286 444" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>
    </g>`;
}

export function plantBody(crop, stage) {
  return crop === 'tomato' ? tomatoBody(stage) : cornBody(stage);
}

export function plantSvg(crop, stage) {
  const label = crop === 'tomato' ? 'Tomato' : 'Corn';
  const stageLabel = { seedling: 'Seedling', immature: 'Unripe', mature: 'Ripe' }[stage] || '';
  const fallback = `<svg ${NS} viewBox="0 0 400 460" class="plant-svg" role="img" aria-label="${label} ${stageLabel}">${plantBody(crop, stage)}</svg>`;
  return artImg(`plant.${crop}.${stage}`, fallback, {
    className: 'plant-svg',
    fit: 'contain',
    alt: `${label} ${stageLabel}`,
  });
}

/* ------------------------------------------------------------------ */
/* 果实                                                                */
/* ------------------------------------------------------------------ */

function tomatoFruitInner(ripe) {
  const base = ripe ? TOMATO : '#a9c184';
  const shade = ripe ? TOMATO_DK : '#82a066';
  const line = INK;
  return `
    <g>
      <circle cx="51" cy="56" r="34" fill="${shade}" stroke="${line}" stroke-width="2.8"/>
      <circle cx="50" cy="54" r="31.5" fill="${base}" stroke="${line}" stroke-width="1.4"/>
      <path d="M33 47C38 37 48 32 58 33" fill="none" stroke="${PAPER}" stroke-width="3" stroke-linecap="round" opacity=".65"/>
      <path d="M36 68C41 75 50 79 58 78" fill="none" stroke="${shade}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
      <g fill="${GREEN_DK}" stroke="${line}" stroke-width="1.4" stroke-linejoin="round">
        <path d="M50 25C42 14 30 13 22 19C30 26 41 28 50 25Z"/>
        <path d="M50 25C58 14 70 12 78 18C70 26 59 28 50 25Z"/>
        <path d="M50 25C49 13 53 5 60 2C59 12 55 20 50 25Z"/>
        <path d="M50 25C44 13 38 8 31 6C36 15 42 22 50 25Z"/>
        <path d="M50 25C54 15 62 11 68 12C62 19 56 23 50 25Z"/>
      </g>
      <path d="M50 23C50 15 51 9 55 4" fill="none" stroke="${GREEN_DK}" stroke-width="3" stroke-linecap="round"/>
    </g>`;
}

function cornFruitInner(ripe) {
  const cob = ripe ? CORN : '#c3d49a';
  const cobDark = ripe ? CORN_DK : '#9cb577';
  const kernel = ripe ? '#f7df9a' : '#dbe6bd';
  const husk = ripe ? '#8aa76a' : '#a3b97f';
  const huskDark = ripe ? '#6d8a54' : '#88a167';
  let kernels = '';
  for (let row = 0; row < 8; row += 1) {
    const y = 34 + row * 15;
    for (let col = 0; col < 5; col += 1) {
      const x = 42 + col * 11 + (row % 2 ? 5 : 0);
      if (x > 80) continue;
      kernels += `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="4.4" fill="${kernel}" stroke="${INK}" stroke-width=".7" opacity=".9"/>`;
    }
  }
  return `
    <g>
      <path d="M60 164C46 146 42 118 48 90C58 112 64 136 64 162Z" fill="${husk}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M60 164C76 148 86 122 88 94C76 112 66 136 62 160Z" fill="${huskDark}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M44 160C34 142 32 118 36 96C46 116 54 138 58 158Z" fill="${huskDark}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="60" cy="92" rx="29" ry="66" fill="${cob}" stroke="${INK}" stroke-width="2.6"/>
      <ellipse cx="60" cy="91" rx="26" ry="62" fill="none" stroke="${cobDark}" stroke-width="1.2" opacity=".7"/>
      ${kernels}
      <path d="M60 26C58 18 56 12 50 6M60 26C62 16 66 10 72 6M60 26C60 16 60 10 60 4" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    </g>`;
}

export function plotCropSvg(crop, stage, picked = []) {
  const ripe = stage === 'mature';
  const plantFallback = `<svg ${NS} viewBox="0 0 400 460" class="crop-art" role="img" aria-label="${crop}">${plantBody(crop, stage)}</svg>`;
  const plant = artImg(`crop.${crop}.${stage}.plant`, plantFallback, {
    className: 'crop-plant-art',
    fit: 'contain',
    alt: '',
  });

  // 果实逐颗渲染：摘掉的槽位直接不输出，总览随剩余数量减少
  let fruit = '';
  if (stage !== 'seedling') {
    const inner = crop === 'tomato' ? tomatoFruitInner(ripe) : cornFruitInner(ripe);
    const vb = crop === 'tomato' ? '0 0 100 100' : '0 0 120 190';
    const fallback = `<svg ${NS} viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    const img = artImg(`fruit.${crop}.${ripe ? 'ripe' : 'unripe'}`, fallback, {
      fit: 'contain',
      alt: '',
    });
    fruit = FRUIT_SLOTS[crop]
      .map((s, i) => {
        if (picked[i]) return '';
        const r = slotRect(s);
        return `<span class="crop-fruit-slot" data-fruit="${i}" style="left:${r.left.toFixed(2)}%;top:${r.top.toFixed(2)}%;width:${r.w.toFixed(2)}%;height:${r.h.toFixed(2)}%;--rot:${s.rot}deg">${img}</span>`;
      })
      .join('');
    fruit = `<span class="crop-fruit">${fruit}</span>`;
  }

  const plantLayers = crop === 'corn'
    ? ['left', 'center', 'right'].map((position) =>
      `<span class="crop-plant-instance crop-plant-instance--${position}">${plant}</span>`
    ).join('')
    : plant;
  return `<span class="crop-plant">${plantLayers}</span>${fruit}`;
}

export function fruitButtonLayer(crop, stage, picked = []) {
  const ripe = stage === 'mature';
  const slots = FRUIT_SLOTS[crop];
  const inner = crop === 'tomato' ? tomatoFruitInner(ripe) : cornFruitInner(ripe);
  const vb = crop === 'tomato' ? '0 0 100 100' : '0 0 120 190';
  const fallback = `<svg ${NS} viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  const fruitArt = artImg(`fruit.${crop}.${ripe ? 'ripe' : 'unripe'}`, fallback, {
    fit: 'contain',
    alt: '',
  });
  return slots
    .map((s, i) => {
      if (picked[i]) return '';
      // 成熟果实放大 20%，仍以槽位中心为锚点挂在原处
      const scale = ripe ? 1.2 : 0.76;
      const w = s.w * scale;
      const h = s.h * scale;
      const left = ((s.x - w / 2) / 400) * 100;
      const top = ((s.y - h / 2) / 460) * 100;
      const wp = (w / 400) * 100;
      const hp = (h / 460) * 100;
      return `<button class="fruit ${ripe ? 'fruit--ripe' : 'fruit--unripe'}" data-fruit="${i}" type="button"
        style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;width:${wp.toFixed(2)}%;height:${hp.toFixed(2)}%;--rot:${s.rot}deg"
        aria-label="${crop === 'tomato' ? 'Tomato' : 'Corn'} ${i + 1}">
        <span class="fruit-art">${fruitArt}</span>
        <span class="fruit-ring" aria-hidden="true"></span>
        <span class="fruit-tag" aria-hidden="true">Pinch</span>
      </button>`;
    })
    .join('');
}

export function fruitSvg(crop, ripe = true) {
  const inner = crop === 'tomato' ? tomatoFruitInner(ripe) : cornFruitInner(ripe);
  const vb = crop === 'tomato' ? '0 0 100 100' : '0 0 120 190';
  const fallback = `<svg ${NS} viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  return artImg(`fruit.${crop}.${ripe ? 'ripe' : 'unripe'}`, fallback, { fit: 'contain', alt: '' });
}

export function bigFruitSvg(crop) {
  const inner = crop === 'tomato' ? tomatoFruitInner(true) : cornFruitInner(true);
  const vb = crop === 'tomato' ? '0 0 100 100' : '0 0 120 190';
  const fallback = `<svg ${NS} viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  return artImg(`icon.${crop}.big`, fallback, { fit: 'contain', alt: '' });
}

export function plusOneMarkup() {
  return artImg('fx.plus1', '<b>+1</b>', {
    className: 'plus-one',
    fit: 'contain',
    alt: '+1',
  });
}

/* ------------------------------------------------------------------ */
/* 图标 / 道具                                                         */
/* ------------------------------------------------------------------ */

export function tomatoIcon() {
  const fallback = `<svg ${NS} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="28" r="15" fill="${TOMATO}" stroke="${INK}" stroke-width="2"/>
    <path d="M18 22C20 18 24 16 28 17" fill="none" stroke="${PAPER}" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
    <g fill="${GREEN_DK}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round">
      <path d="M24 15C20 9 15 8 10 10C15 14 20 16 24 15Z"/>
      <path d="M24 15C28 9 33 7 38 9C33 14 28 16 24 15Z"/>
      <path d="M24 15C23 9 25 5 29 2C29 8 27 13 24 15Z"/>
    </g>
    <path d="M24 14V8" stroke="${GREEN_DK}" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
  return artImg('icon.tomato', fallback, { fit: 'contain', alt: 'Tomato' });
}

export function cornIcon() {
  const fallback = `<svg ${NS} viewBox="0 0 48 48" aria-hidden="true">
    <ellipse cx="24" cy="25" rx="10.5" ry="17" fill="${CORN}" stroke="${INK}" stroke-width="1.9"/>
    <g fill="#f7e2a4" stroke="${INK}" stroke-width=".6" opacity=".95">
      <ellipse cx="20" cy="15" rx="1.7" ry="2.1"/><ellipse cx="25" cy="17" rx="1.7" ry="2.1"/>
      <ellipse cx="28" cy="22" rx="1.7" ry="2.1"/><ellipse cx="20" cy="23" rx="1.7" ry="2.1"/>
      <ellipse cx="24" cy="26" rx="1.7" ry="2.1"/><ellipse cx="27" cy="31" rx="1.7" ry="2.1"/>
      <ellipse cx="20" cy="31" rx="1.7" ry="2.1"/><ellipse cx="23" cy="36" rx="1.7" ry="2.1"/>
    </g>
    <path d="M24 41C18 41 13 37 11 31C17 34 22 36 24 36Z" fill="${GREEN}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M24 41C30 41 35 37 37 31C31 34 26 36 24 36Z" fill="${GREEN_DK}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M24 9C23 6 22 4 20 2M24 9C25 5 27 3 29 2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;
  return artImg('icon.corn', fallback, { fit: 'contain', alt: 'Corn' });
}

export function sproutIcon() {
  const fallback = `<svg ${NS} viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 37V19" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M20 26C12 26 6 21 5 12C14 13 19 18 20 26Z" fill="${GREEN_LT}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M20 21C28 21 34 16 35 7C26 8 21 13 20 21Z" fill="${GREEN}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M20 15C19 11 20 7 23 4" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;
  return artImg('icon.sprout', fallback, { fit: 'contain', alt: '' });
}

export function hoeSvg(kind = 'tool') {
  const fallback = `<svg ${NS} viewBox="0 0 160 180" aria-hidden="true">
    <path d="M133 16L50 128" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
    <path d="M133 16L50 128" stroke="#c9a473" stroke-width="7" stroke-linecap="round"/>
    <path d="M120 6C128 12 134 20 138 28" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M44 118L104 142L82 172L20 146Z" fill="#e7e3d6" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M20 146C34 152 46 158 54 166C62 160 72 158 82 172" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M58 132L44 158M78 141L64 165" stroke="${INK}" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>
  </svg>`;
  return artImg(kind === 'icon' ? 'icon.hoe' : 'tool.hoe', fallback, {
    fit: 'contain',
    alt: kind === 'icon' ? 'Hoe' : '',
  });
}

export function seedSvg() {
  const fallback = `<svg ${NS} viewBox="0 0 40 40" aria-hidden="true">
    <ellipse cx="20" cy="22" rx="8" ry="12" fill="#c9a473" stroke="${INK}" stroke-width="1.8" transform="rotate(18 20 22)"/>
    <path d="M16 14C19 18 22 26 23 32" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".5"/>
    <path d="M25 10C28 8 31 9 33 12" stroke="${GREEN_DK}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
  </svg>`;
  return artImg('icon.seed', fallback, { fit: 'contain', alt: 'Seed' });
}

/* ------------------------------------------------------------------ */
/* 土面                                                                */
/* ------------------------------------------------------------------ */

export function soilSvg(tone = 'empty') {
  if (tone === 'tilled') {
    let clods = '';
    for (let i = 0; i < 26; i += 1) {
      const x = 24 + ((i * 53) % 352);
      const y = 36 + ((i * 37) % 104);
      const r = 3 + ((i * 7) % 5);
      clods += `<ellipse cx="${x}" cy="${y}" rx="${r + 4}" ry="${r}" fill="${SOIL}" stroke="${INK}" stroke-width="1" opacity=".55" transform="rotate(${(i * 29) % 40 - 20} ${x} ${y})"/>`;
    }
    return `<svg ${NS} viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">
      <path d="M8 26C110 14 290 14 392 28L376 164C270 176 132 176 24 162Z" fill="${SOIL}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".55">
        <path d="M22 58C120 44 276 48 378 60"/>
        <path d="M26 92C126 78 272 84 374 94"/>
        <path d="M30 126C130 114 266 120 370 130"/>
        <path d="M34 154C132 146 264 148 366 156"/>
      </g>
      ${clods}
    </svg>`;
  }
  return `<svg ${NS} viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">
    <path d="M8 26C110 14 290 14 392 28L376 164C270 176 132 176 24 162Z" fill="#eee3cc" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <g fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".38">
      <path d="M22 58C120 44 276 48 378 60"/>
      <path d="M26 92C126 78 272 84 374 94"/>
      <path d="M30 126C130 114 266 120 370 130"/>
      <path d="M34 154C132 146 264 148 366 156"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity=".22">
      <path d="M96 70L100 112M180 64L182 108M268 68L270 110M330 72L332 106"/>
    </g>
  </svg>`;
}

export function soilLayersSvg() {
  return `<span class="soil-layer soil-layer--empty">${soilSvg('empty')}</span>
    <span class="soil-layer soil-layer--tilled">${soilSvg('tilled')}</span>`;
}

export function plotBedMarkup(status) {
  const tone = status === 'empty' ? 'empty' : 'tilled';
  return artImg(`plot.bed.${tone}`, soilLayersSvg(), { fit: 'cover', className: 'plot-bed-art' });
}

/* ------------------------------------------------------------------ */
/* 背景                                                                */
/* ------------------------------------------------------------------ */

export function panoramaSvg() {
  const fallback = `<svg ${NS} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" class="panorama-art" aria-hidden="true">
    <rect width="1600" height="900" fill="${PAPER}"/>
    <ellipse cx="1280" cy="168" rx="176" ry="168" fill="#f6ecc4" opacity=".55"/>
    <circle cx="1280" cy="168" r="72" fill="none" stroke="${INK}" stroke-width="2"/>
    <circle cx="1280" cy="168" r="66" fill="#f7edc8" opacity=".6"/>
    <g fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".45">
      <path d="M1280 62V82M1280 254V274M1174 168H1194M1366 168H1386M1205 93L1219 107M1341 229L1355 243M1355 93L1341 107M1219 229L1205 243"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".5">
      <path d="M300 210C330 196 366 198 394 210"/>
      <path d="M360 184C386 172 416 174 440 184"/>
      <path d="M980 150C1004 138 1034 140 1056 150"/>
    </g>
    <path d="M0 520C150 470 280 486 420 512C560 538 660 500 800 486C940 472 1060 502 1180 516C1300 530 1440 512 1600 490V900H0Z" fill="#eef0dd" stroke="${INK}" stroke-width="2"/>
    <path d="M0 580C170 544 300 562 440 588C590 616 700 574 850 560C1010 546 1140 578 1280 592C1400 604 1500 596 1600 584V900H0Z" fill="#e6ecd4" stroke="${INK}" stroke-width="2" opacity=".9"/>
    <g fill="none" stroke="${INK}" stroke-width="1.5" opacity=".28" stroke-linecap="round">
      <path d="M120 640C230 600 340 618 440 656"/>
      <path d="M980 660C1090 626 1200 640 1310 674"/>
      <path d="M620 700C720 672 810 680 900 706"/>
    </g>
    <path d="M0 690C260 668 520 690 780 712C1040 734 1320 706 1600 686V900H0Z" fill="#f2edda" stroke="${INK}" stroke-width="2"/>
    <g fill="none" stroke="${INK}" stroke-width="1.7" opacity=".5" stroke-linecap="round">
      <path d="M60 640L92 560M128 646L156 566M196 650L222 570M264 654L288 574M332 658L354 578M400 660L420 580M468 664L486 584M536 666L552 586M604 668L618 588M672 670L684 590M740 670L750 590M808 670L816 590M876 670L882 590M944 668L948 588M1012 664L1014 584M1080 660L1080 580M1148 656L1146 576M1216 650L1212 570M1284 646L1278 566M1352 640L1344 560M1420 634L1410 554M1488 628L1476 548M1556 622L1542 542"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.4" opacity=".2" stroke-linecap="round">
      <path d="M24 620C160 604 300 616 440 630M1160 640C1300 620 1440 622 1580 636"/>
    </g>
    <g fill="${GREEN_DK}" opacity=".55">
      <path d="M150 596C144 574 146 552 154 534C162 552 162 576 158 596Z"/>
      <path d="M180 596C176 578 178 560 184 546C190 562 190 580 186 596Z"/>
      <path d="M1400 600C1394 574 1398 550 1408 530C1416 550 1416 578 1410 600Z"/>
      <path d="M1434 600C1430 580 1432 562 1438 548C1444 564 1444 584 1440 600Z"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.6" opacity=".42" stroke-linecap="round">
      <path d="M760 300C776 288 794 288 808 300M812 300C828 288 846 288 860 300"/>
    </g>
  </svg>`;
  return artImg('bg.overview', fallback, { fit: 'cover', alt: '' });
}

export function closeupBgSvg() {
  const fallback = `<svg ${NS} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" class="closeup-bg-art" aria-hidden="true">
    <rect width="1440" height="900" fill="${PAPER}"/>
    <circle cx="1110" cy="176" r="86" fill="#f7edc8" opacity=".7"/>
    <circle cx="1110" cy="176" r="80" fill="none" stroke="${INK}" stroke-width="2"/>
    <g fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".45">
      <path d="M1110 64V88M1110 264V288M998 176H1022M1198 176H1222M1031 97L1048 114M1172 238L1189 255M1189 97L1172 114M1048 238L1031 255"/>
    </g>
    <path d="M0 420C180 372 320 396 470 424C620 452 720 414 860 398C1010 382 1150 414 1290 430C1360 438 1410 436 1440 430V900H0Z" fill="#eef0dd" stroke="${INK}" stroke-width="2"/>
    <path d="M0 492C190 456 330 478 480 504C640 532 750 490 900 476C1060 462 1200 494 1340 510C1390 516 1420 514 1440 510V900H0Z" fill="#e6ecd4" stroke="${INK}" stroke-width="2"/>
    <g fill="none" stroke="${INK}" stroke-width="1.5" opacity=".3" stroke-linecap="round">
      <path d="M90 556C220 520 340 538 450 570M1010 560C1120 530 1230 540 1330 568M540 604C640 580 740 586 830 606"/>
    </g>
    <path d="M0 606C240 584 480 606 720 626C960 646 1220 620 1440 602V900H0Z" fill="#f2edda" stroke="${INK}" stroke-width="2"/>
    <g fill="none" stroke="${INK}" stroke-width="1.7" opacity=".45" stroke-linecap="round">
      <path d="M60 588L92 508M140 592L170 512M220 596L248 516M300 600L326 520M380 604L404 524M460 606L482 526M540 608L560 528M620 610L638 530M700 610L716 530M780 610L794 530M860 608L872 528M940 606L950 526M1020 602L1028 522M1100 598L1106 518M1180 594L1184 514M1260 590L1262 510M1340 586L1340 506M1420 582L1418 502"/>
    </g>
    <path d="M0 690C240 660 500 690 760 712C1020 734 1260 700 1440 682V900H0Z" fill="#efe6d0" stroke="${INK}" stroke-width="2"/>
    <g fill="none" stroke="${INK}" stroke-width="1.8" opacity=".4" stroke-linecap="round">
      <path d="M80 786C240 762 420 778 600 796C780 814 960 806 1140 790C1240 780 1340 782 1400 788"/>
      <path d="M60 836C240 810 440 828 640 846C840 864 1040 852 1240 836C1320 830 1380 832 1420 836"/>
      <path d="M120 744C280 726 460 740 640 756C820 772 1000 762 1180 748C1260 742 1330 742 1380 746"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.3" opacity=".25" stroke-linecap="round">
      <path d="M180 814L184 852M420 806L424 848M700 820L704 858M980 812L984 850M1240 804L1244 844"/>
      <path d="M300 862L304 890M610 856L614 888M900 864L904 892M1180 858L1184 888"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity=".7">
      <path d="M130 632C126 610 130 592 140 578M144 630C148 606 156 592 168 584M120 634C112 620 110 606 114 594"/>
      <path d="M1310 628C1306 606 1310 590 1320 576M1324 628C1328 604 1336 590 1348 582"/>
    </g>
  </svg>`;
  return artImg('bg.closeup', fallback, { fit: 'cover', alt: '' });
}

export function consentSceneSvg() {
  const fallback = `<svg ${NS} viewBox="0 0 760 560" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <rect width="760" height="560" fill="${PAPER}"/>
    <circle cx="608" cy="112" r="54" fill="#f7edc8" opacity=".75"/>
    <circle cx="608" cy="112" r="49" fill="none" stroke="${INK}" stroke-width="1.8"/>
    <path d="M0 300C140 262 270 282 400 304C530 326 630 296 760 282V560H0Z" fill="#eef0dd" stroke="${INK}" stroke-width="2"/>
    <path d="M0 352C150 324 280 344 420 364C560 384 660 360 760 348V560H0Z" fill="#e8eed6" stroke="${INK}" stroke-width="2"/>
    <g fill="none" stroke="${INK}" stroke-width="1.6" opacity=".45" stroke-linecap="round">
      <path d="M70 366L96 300M126 370L150 304M182 374L204 308M238 378L258 312M294 380L312 314M350 382L366 316M406 384L420 318M462 384L474 318M518 384L528 318M574 382L582 316M630 380L636 314M686 378L690 312"/>
    </g>
    <path d="M0 412C180 396 380 414 570 434C650 442 710 440 760 436V560H0Z" fill="#f2edda" stroke="${INK}" stroke-width="2"/>
    <path d="M196 470C230 458 330 456 372 468L356 546C312 554 250 554 214 546Z" fill="#e3d3b6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M458 470C496 458 586 458 622 468L604 546C562 554 502 554 472 546Z" fill="#e3d3b6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <g fill="none" stroke="${INK}" stroke-width="1.6" opacity=".45" stroke-linecap="round">
      <path d="M216 494C258 486 322 486 356 492M220 516C262 508 324 510 354 516M226 534C264 528 320 530 350 536"/>
      <path d="M474 494C512 486 570 486 606 492M478 516C516 510 568 510 602 516M482 534C518 528 566 530 598 536"/>
    </g>
    <g transform="translate(360 214) scale(0.72)">
      <path d="M56 96C40 82 28 60 26 42C24 30 38 24 46 36C58 52 72 72 82 84Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M42 142C26 132 14 116 10 100C8 88 20 82 28 94C38 108 50 122 62 130Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M44 92C62 80 90 86 100 108L108 140C114 162 100 178 80 182C58 186 42 174 38 154L36 122C35 110 38 102 44 92Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M108 86C124 80 138 90 134 104C130 116 116 118 106 110Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M112 110C128 106 140 116 136 130C132 142 118 144 108 136Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M52 178V192H82V174Z" fill="${PAPER}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M64 18C56 8 54 2 54 -6M76 16C74 4 76 -4 82 -10M90 20C94 8 100 2 108 -2" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" opacity=".5" stroke-dasharray="4 7"/>
    </g>
    <g fill="${INK}" opacity=".65">
      <circle cx="438" cy="286" r="3"/><circle cx="462" cy="306" r="2.6"/>
      <circle cx="486" cy="278" r="2.2"/><circle cx="446" cy="330" r="2.2"/>
    </g>
    <path d="M540 420C538 402 540 384 546 370M540 420C532 408 528 396 530 386M540 420C548 408 554 398 554 388" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M530 422C536 414 546 412 552 418" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;
  return artImg('consent.illustration', fallback, { fit: 'contain', alt: '' });
}

export function basketSvg() {
  const fallback = `<svg ${NS} viewBox="0 0 560 460" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <rect width="560" height="460" fill="${PAPER}"/>
    <path d="M148 244C160 142 400 142 412 244" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
    <path d="M148 244C160 142 400 142 412 244" fill="none" stroke="#c9a473" stroke-width="8" stroke-linecap="round"/>
    <path d="M96 232C150 218 410 218 466 232L436 392C380 414 182 414 126 392Z" fill="#e8d8ba" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g fill="none" stroke="${INK}" stroke-width="1.8" opacity=".5">
      <path d="M112 268C190 256 370 256 450 268M104 306C184 294 376 294 456 306M116 344C188 334 372 334 444 344M136 374C200 366 362 366 424 374"/>
      <path d="M178 240L160 402M244 236L234 410M312 236L320 410M382 240L394 402"/>
    </g>
    <g transform="translate(210 142) scale(0.92) rotate(-8)">
      <circle cx="50" cy="54" r="34" fill="${TOMATO}" stroke="${INK}" stroke-width="2.6"/>
      <path d="M33 47C38 37 48 32 58 33" fill="none" stroke="${PAPER}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <g fill="${GREEN_DK}" stroke="${INK}" stroke-width="1.2">
        <path d="M50 25C42 14 30 13 22 19C30 26 41 28 50 25Z"/>
        <path d="M50 25C58 14 70 12 78 18C70 26 59 28 50 25Z"/>
        <path d="M50 25C49 13 53 5 60 2C59 12 55 20 50 25Z"/>
      </g>
    </g>
    <g transform="translate(308 106) scale(0.78) rotate(12)">
      <ellipse cx="60" cy="92" rx="29" ry="66" fill="${CORN}" stroke="${INK}" stroke-width="2.6"/>
      <g fill="#f7e2a4" stroke="${INK}" stroke-width=".6">
        <ellipse cx="48" cy="60" rx="3.4" ry="4.2"/><ellipse cx="58" cy="66" rx="3.4" ry="4.2"/>
        <ellipse cx="68" cy="58" rx="3.4" ry="4.2"/><ellipse cx="52" cy="78" rx="3.4" ry="4.2"/>
        <ellipse cx="64" cy="84" rx="3.4" ry="4.2"/><ellipse cx="74" cy="76" rx="3.4" ry="4.2"/>
        <ellipse cx="56" cy="96" rx="3.4" ry="4.2"/><ellipse cx="68" cy="102" rx="3.4" ry="4.2"/>
      </g>
      <path d="M60 162C46 146 42 120 48 94C58 114 64 138 64 160Z" fill="${GREEN}" stroke="${INK}" stroke-width="2"/>
      <path d="M60 162C76 146 84 122 86 96C76 112 66 136 62 158Z" fill="${GREEN_DK}" stroke="${INK}" stroke-width="2"/>
      <path d="M60 28C58 20 56 14 50 8M60 28C62 18 66 12 72 8" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="1.4" opacity=".25" stroke-linecap="round">
      <path d="M96 420C160 430 400 430 466 420"/>
      <path d="M60 438C170 452 390 452 500 438"/>
    </g>
  </svg>`;
  return artImg('result.basket', fallback, { fit: 'contain', alt: '' });
}
