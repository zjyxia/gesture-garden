/**
 * 素材加载器：读取 assets/manifest.json，按屏分组预加载替换图。
 * 任何一项缺失、404、解码失败都静默回退到 assets.js 里的程序化占位。
 *
 * 加载策略：
 *   - 首屏只等 consent + ui 两组（授权页真正用到的素材），随后立即建 Game；
 *   - overview / seed / closeup / result 在空闲时后台补载，切屏时再按需 ensure；
 *   - URL 加 ?assets=all 可强制首屏加载全部（调试/截图用）。
 *
 * 清单项 status:
 *   "todo"  —— 尚未交付，直接用占位（默认）
 *   "ready" —— 文件已就位，加载成功后替换占位
 */

const MANIFEST_URL = new URL('../assets/manifest.json', import.meta.url);
const LOAD_TIMEOUT = 8000;

const SCREEN_GROUPS = {
  consent: ['consent', 'ui'],
  overview: ['overview', 'seed', 'ui'],
  seed: ['seed', 'ui'],
  closeup: ['closeup', 'ui'],
  result: ['result', 'ui'],
};

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timeout`)), ms);
    }),
  ]);
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

class AssetStore {
  constructor() {
    this.manifest = null;
    this.items = [];
    this.ready = new Map();
    this.failed = new Set();
    this.requested = new Set();
    this.loaded = false;
    this.allLoaded = false;
    this.error = null;
    this._pumping = false;
  }

  async load() {
    if (this.loaded) return this;

    const forceAll = new URLSearchParams(window.location.search).get('assets') === 'all';
    this.forceAll = forceAll;

    try {
      const res = await withTimeout(fetch(MANIFEST_URL, { cache: 'no-store' }), LOAD_TIMEOUT, 'manifest');
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      this.manifest = await res.json();
    } catch (error) {
      this.error = error;
      this.loaded = true;
      this.allLoaded = true;
      console.warn('[garden] 未读取到素材清单，继续使用程序化占位。', error);
      return this;
    }

    this.items = (this.manifest.assets || []).filter(
      (item) => item && item.file && (forceAll || item.status === 'ready')
    );

    if (forceAll) {
      await this.loadGroups(['consent', 'ui', 'overview', 'seed', 'closeup', 'result']);
      this.allLoaded = true;
    } else {
      await this.loadGroups(SCREEN_GROUPS.consent);
    }

    this.loaded = true;
    if (this.items.length) {
      console.info(
        `[garden] 首屏素材：${this.ready.size}/${this.items.length} 就绪` +
          (forceAll ? '（?assets=all 强制全量）' : '；其余后台补载')
      );
    }
    return this;
  }

  /** 按屏加载一组素材；返回本次新增成功的数量 */
  async loadScreen(name) {
    const groups = SCREEN_GROUPS[name] || [name];
    return this.loadGroups(groups);
  }

  async loadGroups(names) {
    const want = [];
    for (const item of this.items) {
      if (names.includes(item.screen) && !this.requested.has(item.key)) {
        this.requested.add(item.key);
        want.push(item);
      }
    }
    if (!want.length) return 0;

    await Promise.all(want.map((item) => this.loadOne(item)));
    this.applyCssVars();
    this.emit();
    return want.length;
  }

  /** 空闲时把其余屏素材补载完，不阻塞首屏 */
  loadRemainingInBackground() {
    if (this.forceAll || this.allLoaded) return;
    const run = async () => {
      if (this._pumping) return;
      this._pumping = true;
      for (const name of ['overview', 'seed', 'closeup', 'result']) {
        await this.loadScreen(name);
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      this.allLoaded = true;
      console.info(`[garden] 后台素材完成：${this.ready.size}/${this.items.length}`);
      window.dispatchEvent(new CustomEvent('garden:assets-idle'));
    };
    if ('requestIdleCallback' in window) {
      requestIdleCallback(run, { timeout: 1200 });
    } else {
      setTimeout(run, 300);
    }
  }

  emit() {
    window.dispatchEvent(new CustomEvent('garden:assets-updated'));
  }

  async loadOne(item) {
    const src = new URL(item.file, document.baseURI).href;
    try {
      const res = await withTimeout(fetch(src, { cache: 'no-cache' }), LOAD_TIMEOUT, item.key);
      if (!res.ok) {
        this.failed.add(item.key);
        return;
      }
      const blob = await res.blob();
      if (!blob.size) {
        this.failed.add(item.key);
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.decoding = 'async';
      const ok = await new Promise((resolve) => {
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = objectUrl;
      });

      if (!ok) {
        URL.revokeObjectURL(objectUrl);
        this.failed.add(item.key);
        return;
      }

      this.ready.set(item.key, { url: objectUrl, entry: item, image });
      document.documentElement.classList.add(`asset-${item.key.replace(/[^a-z0-9]+/gi, '-')}`);
    } catch (error) {
      this.failed.add(item.key);
    }
  }

  has(key) {
    return this.ready.has(key);
  }

  get(key) {
    return this.ready.get(key) || null;
  }

  markup(key, fallback, options = {}) {
    const hit = this.ready.get(key);
    if (!hit) return fallback;

    const entry = hit.entry;
    const fit = options.fit || entry.fit || 'contain';
    const anchor = options.anchor || entry.anchor || [0.5, 0.5];
    const position = `${Math.round(anchor[0] * 100)}% ${Math.round(anchor[1] * 100)}%`;
    const classes = ['asset-img', options.className || ''].filter(Boolean).join(' ');
    const extra = options.style ? `;${options.style}` : '';
    const alt = escapeAttr(options.alt || '');

    return `<img class="${classes}" src="${hit.url}" alt="${alt}" draggable="false" style="object-fit:${fit};object-position:${position}${extra}" />`;
  }

  applyCssVars() {
    for (const { url, entry } of this.ready.values()) {
      if (entry.cssVar) {
        document.documentElement.style.setProperty(entry.cssVar, `url("${url}")`);
      }
    }
  }
}

export const assetStore = new AssetStore();
