import { GROWTH, GROWTH_BY_CROP } from './config.js?v=2026.12.03-17';
import * as art from './assets.js?v=2026.12.03-17';
import { MouseDriver } from './mouseDriver.js?v=gesture-sowing';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const CROP_NAME = { tomato: 'Tomatoes', corn: 'Corn' };
const CROP_ONE = { tomato: 'Tomato', corn: 'Corn' };
const STAGE_NAME = { seedling: 'Seedling', immature: 'Unripe', mature: 'Ripe' };
const STATE_NAME = { empty: 'Empty', tilled: 'Tilled', seedling: 'Seedling', immature: 'Growing', mature: 'Ready' };

const emptyPlot = () => ({ status: 'empty', crop: null, plantedAt: 0, picked: [false] });
// 番茄采收一颗果实；玉米逐穗采收，收完后地块恢复为空地。
const fruitTotal = (crop) => (art.FRUIT_SLOTS[crop] || []).length;
const fruitsLeft = (plot) => {
  if (!plot || !plot.crop) return 0;
  const total = fruitTotal(plot.crop);
  const picked = plot.picked || [];
  return total - picked.slice(0, total).filter(Boolean).length;
};

export class Game {
  constructor() {
    this.weeklyMode = new URLSearchParams(location.search).has("weekly") && !!window.parent.WeeklyGame;
    this.state = {
      screen: 'consent',
      counts: { tomato: 0, corn: 0 },
      plots: [emptyPlot(), emptyPlot()],
      mode: 'idle',
      activePlot: null,
      seedCrop: null,
      selected: null,
      drag: null,
      closeupStage: null,
      layer: 'a',
      frozen: false,
      durations: { ...GROWTH },
      durationsByCrop: { ...GROWTH_BY_CROP },
    };
    if(this.weeklyMode){const saved=window.parent.WeeklyGame.getState().garden;
      if(saved?.plots?.length===2)this.state.plots=saved.plots;
      if(saved?.counts)this.state.counts=saved.counts;
    }
    this.driver = new MouseDriver();
    this.gestureAttempt = null;
    this.timers = new Set();
    this.raf = 0;
    this.lastTick = 0;
    this.consentBusy = false;

    this.refs = {
      screens: {
        consent: $('#screenConsent'),
        overview: $('#screenOverview'),
        closeup: $('#screenCloseup'),
        result: $('#screenResult'),
      },
      // consent
      btnConsent: $('#btnConsent'),
      btnSkip: $('#btnSkip'),
      consentActions: $('#consentActions'),
      consentLoading: $('#consentLoading'),
      consentLoadingText: $('#consentLoadingText'),
      // overview
      btnGestureCamera: $('#btnGestureCamera'),
      btnGestureCameraC: $('#btnGestureCameraC'),
      gestureDock: $('#gestureDock'),
      gestureHub: $('#gestureHub'),
      gardenTip: $('#gardenTip'),
      plotsWrap: $('#plots'),
      // sheets
      tillingSheet: $('#tillingSheet'),
      tillingKicker: $('#tillingKicker'),
      tillingHint: $('#tillingHint'),
      plotActionTitle: $('#plotActionTitle'),
      plotActionArt: $('#plotActionArt'),
      plotActionStep1: $('#plotActionStep1'),
      plotActionStep2: $('#plotActionStep2'),
      plotActionProgress: $('#plotActionProgress'),
      btnCancelTill: $('#btnCancelTill'),
      seedMenu: $('#seedMenu'),
      seedOptions: $('#seedOptions'),
      btnSeedMenuClose: $('#btnSeedMenuClose'),
      btnSeedMenuCancel: $('#btnSeedMenuCancel'),
      btnSeedConfirm: $('#btnSeedConfirm'),
      seedSheet: $('#seedSheet'),
      seedKicker: $('#seedKicker'),
      seedHint: $('#seedHint'),
      seedStep1: $('#seedStep1'),
      seedStep2: $('#seedStep2'),
      seedProgress: $('#seedProgress'),
      btnCancelSeed: $('#btnCancelSeed'),
      // debug
      debugToggle: $('#debugToggle'),
      debugPanel: $('#debugPanel'),
      debugClose: $('#debugClose'),
      durA: $('#durA'),
      durB: $('#durB'),
      btnSkipGrowth: $('#btnSkipGrowth'),
      // closeup
      btnBack: $('#btnBack'),
      closeupTitle: $('#closeupTitle'),
      closeupKicker: $('#closeupKicker'),
      closeupStage: $('#closeupStage'),
      closeupTimer: $('#closeupTimer'),
      pickMeta: $('#pickMeta'),
      closeupBg: $('#closeupBg'),
      plantStage: $('#plantStage'),
      plantLayers: $$('.plant-layer'),
      fruitLayer: $('#fruitLayer'),
      pullTrail: $('#pullTrail'),
      dustLayer: $('#dustLayer'),
      pickBar: $('#pickBar'),
      pickHint: $('#pickHint'),
      rewardLayer: $('#rewardLayer'),
      // result
      resultTomato: $('#resultTomato'),
      resultCorn: $('#resultCorn'),
      btnReplay: $('#btnReplay'),
      toastStack: $('#toastStack'),
    };

    this.plotUI = [0, 1].map((i) => ({
      el: $(`.plot[data-plot="${i}"]`),
      card: $(`[data-plot-card="${i}"]`),
      id: $(`[data-plot-card="${i}"] .plot-id`),
      bed: $(`.plot[data-plot="${i}"] .plot-bg`),
      crop: $(`#plotCrop${i}`),
      hoe: $(`#plotHoe${i}`),
      tip: $(`#plotTip${i}`),
      state: $(`#plotState${i}`),
      timer: $(`#plotTimer${i}`),
      progressWrap: $(`#plotProgressWrap${i}`),
      progress: $(`#plotProgress${i}`),
      key: '',
    }));

    this.refs.btnGestureCamera.addEventListener('click', () => this.openGestureDock());
    this.refs.btnGestureCameraC.addEventListener('click', () => this.openGestureDock());
    this.refs.gestureHub.addEventListener('load', () => {
      this.refs.gestureHub.contentWindow?.setFarmGesture?.(this.gestureAttempt);
      if (this.refs.gestureDock.hidden) this.refs.gestureHub.contentWindow?.stopGestureCamera?.();
      else this.refs.gestureHub.contentWindow?.startGestureCamera?.();
    });
    window.setFarmGesture = (attempt) => {
      this.gestureAttempt = attempt;
      this.refs.gestureHub.contentWindow?.setFarmGesture?.(attempt);
    };
    window.onFarmGesture = (attempt) => this.onFarmGesture(attempt);

    this.injectArt();
    this.bind();
    window.addEventListener('garden:assets-updated', () => this.scheduleArtRefresh());
    window.addEventListener('garden:assets-idle', () => this.scheduleArtRefresh());
    this.syncDurationInputs();
    this.renderAll(true);
    this.setScreen('consent');
    this.startTick();

    const dateEl = $('#boardDate');
    if (dateEl) {
      dateEl.textContent = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        weekday: 'short',
      }).format(new Date());
    }
  }

  /* ---------------------------------------------------------------- */
  /* 初始化                                                            */
  /* ---------------------------------------------------------------- */

  injectArt() {
    const icons = {
      tomato: art.tomatoIcon(),
      corn: art.cornIcon(),
      'tomato-big': art.bigFruitSvg('tomato'),
      'corn-big': art.bigFruitSvg('corn'),
    };
    $$('[data-icon]').forEach((el) => {
      const svg = icons[el.dataset.icon];
      if (svg) el.innerHTML = svg;
    });

    const deco = {
      sprout: art.sproutIcon(),
      hoe: art.hoeSvg(),
      'hoe-mini': art.hoeSvg('icon'),
      seed: art.seedSvg(),
      'consent-scene': art.consentSceneSvg(),
      panorama: art.panoramaSvg(),
      basket: art.basketSvg(),
    };
    $$('[data-art]').forEach((el) => {
      const svg = deco[el.dataset.art];
      if (svg) el.innerHTML = svg;
    });

    this.refs.closeupBg.innerHTML = art.closeupBgSvg();
    this.plotUI.forEach((ui) => {
      ui.hoe.innerHTML = art.hoeSvg();
      const soil = $('.soil', ui.el);
      if (soil) soil.innerHTML = art.soilLayersSvg();
    });
  }

  bind() {
    this.refs.btnConsent.addEventListener('click', () => this.beginPreview(false));
    this.refs.btnSkip.addEventListener('click', () => this.beginPreview(true));

    this.refs.plotsWrap.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-plot]');
      if (btn) this.onPlotClick(Number(btn.dataset.plot));
    });

    this.refs.btnCancelTill.addEventListener('click', () => this.cancelPlotAction());
    this.refs.btnSeedMenuClose.addEventListener('click', () => this.closeSeedMenu());
    this.refs.btnSeedMenuCancel.addEventListener('click', () => this.closeSeedMenu());
    this.refs.seedMenu.addEventListener('click', (event) => {
      if (event.target === this.refs.seedMenu) this.closeSeedMenu();
    });
    this.refs.seedOptions.addEventListener('click', (event) => this.onSeedOptionClick(event));
    this.refs.btnSeedConfirm.addEventListener('click', () => this.openSeedSheet());
    this.refs.btnCancelSeed.addEventListener('click', () => this.cancelPlotAction());

    this.refs.debugToggle.addEventListener('click', () => {
      this.refs.debugPanel.hidden = !this.refs.debugPanel.hidden;
    });
    this.refs.debugClose.addEventListener('click', () => {
      this.refs.debugPanel.hidden = true;
    });
    this.refs.durA.addEventListener('change', () => this.applyDurations());
    this.refs.durB.addEventListener('change', () => this.applyDurations());
    this.refs.btnSkipGrowth.addEventListener('click', () => this.skipGrowth());

    this.refs.btnBack.addEventListener('click', () => this.backToGarden());
    this.refs.fruitLayer.addEventListener('click', (event) => this.onFruitClick(event));
    this.refs.btnReplay.addEventListener('click', () => this.replay());

    this.driver.on('tool:move', (payload) => this.onToolMove(payload));
    this.driver.on('sweep:done', () => this.onSweepDone());
    this.driver.on('pinch:start', (payload) => this.onPinchStart(payload));
    this.driver.on('pinch:move', (payload) => this.onPinchMove(payload));
    this.driver.on('pinch:end', (payload) => this.onPinchEnd(payload));
    this.driver.on('pick:done', (payload) => this.onPickDone(payload));
    this.driver.on('hand:lost', () => this.onHandLost());
  }

  syncDurationInputs() {
    this.refs.durA.value = String(Math.round(this.state.durations.seedlingToImmatureMs / 1000));
    this.refs.durB.value = String(Math.round(this.state.durations.immatureToMatureMs / 1000));
  }

  applyDurations() {
    const a = clamp(Number(this.refs.durA.value) || 8, 1, 180);
    const b = clamp(Number(this.refs.durB.value) || 18, 1, 300);
    this.refs.durA.value = String(a);
    this.refs.durB.value = String(b);
    this.state.durations = { seedlingToImmatureMs: a * 1000, immatureToMatureMs: b * 1000 };
    this.state.durationsByCrop = { tomato: { ...this.state.durations }, corn: { ...this.state.durations } };
    this.renderAll(true);
    if (this.state.screen === 'closeup') this.refreshCloseup(true);
  }

  later(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  clearTimers() {
    this.finishPlotAction = null;
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }

  toast(text, tone = '') {
    const node = document.createElement('div');
    node.className = `toast${tone ? ` toast--${tone}` : ''}`;
    node.textContent = text;
    this.refs.toastStack.appendChild(node);
    setTimeout(() => node.remove(), 2800);
  }

  setScreen(name) {
    this.state.screen = name;
    document.body.dataset.screen = name;
    Object.entries(this.refs.screens).forEach(([key, el]) => {
      el.classList.toggle('is-active', key === name);
    });
    if (name !== 'overview' && name !== 'closeup') {
      this.refs.debugPanel.hidden = true;
    }
    this.syncGestureTarget();

    // 切屏时按需补载该屏素材，加载完成后重绘（不阻塞首次渲染）
    const store = window.__gardenAssets;
    if (store && store.loadScreen) {
      const pending = store.loadScreen(name);
      if (pending && pending.then) {
        pending.then((count) => {
          if (count && this.state.screen === name) this.refreshArt();
        });
      }
    }
  }

  /** 素材补载后重绘当前屏，让图片替换掉程序化占位 */
  refreshArt() {
    if (!this.state) return;
    // 背景/图标等 data-art 节点只在 injectArt 时替换，必须重跑一次，
    // 否则懒加载晚到的 bg.overview / bg.closeup 永远停在 SVG 占位。
    this.injectArt();
    this.renderAll(true);
    if (this.state.screen === 'result') this.renderResult();
    if (this.state.screen === 'closeup' && this.state.activePlot != null) {
      const index = this.state.activePlot;
      this.state.closeupStage = null;
      this.openCloseup(index);
    }
  }

  scheduleArtRefresh() {
    clearTimeout(this._artTimer);
    this._artTimer = setTimeout(() => this.refreshArt(), 80);
  }

  /* ---------------------------------------------------------------- */
  /* 授权页                                                            */
  /* ---------------------------------------------------------------- */

  beginPreview(skip) {
    if (this.consentBusy) return;
    if (skip) {
      this.refs.toastStack.querySelector('.toast--camera-required')?.remove();
      this.toast('Please enable your camera to start the game.', 'camera-required');
      return;
    }
    this.consentBusy = true;
    this.refs.consentActions.hidden = true;
    this.refs.consentLoading.hidden = false;
    this.refs.consentLoadingText.textContent = 'Getting the garden ready…';
    this.later(() => {
      this.enterGarden('Garden ready.');
      this.openGestureDock();
    }, 850);
  }

  enterGarden(message) {
    this.consentBusy = false;
    this.refs.consentLoading.hidden = true;
    this.refs.consentActions.hidden = false;
    this.refs.btnConsent.disabled = false;
    this.state.frozen = false;
    this.setScreen('overview');
    this.driver.start();
    this.renderAll(true);
    this.updateGardenTip();
    if (message) this.toast(message);
  }

  openGestureDock() {
    this.refs.gestureDock.hidden = false;
    if (!this.refs.gestureHub.src) this.refs.gestureHub.src = './gesture-test-hub.html?mode=farm&view=preview';
    this.syncGestureTarget();
    this.refs.gestureHub.contentWindow?.setFarmGesture?.(this.gestureAttempt);
    this.refs.gestureHub.contentWindow?.startGestureCamera?.();
  }

  closeGestureDock() {
    this.refs.gestureDock.hidden = true;
    this.refs.gestureHub.contentWindow?.stopGestureCamera?.();
    window.setFarmGesture(null);
  }

  syncGestureTarget() {
    let target = null;
    if (!this.state.frozen && this.state.screen === 'overview' && this.state.mode === 'tilling') {
      target = { kind: 'soil', index: this.state.activePlot };
    } else if (!this.state.frozen && this.state.mode === 'seeding') {
      target = { kind: 'seed', index: this.state.activePlot, seed: this.state.seedCrop };
    } else if (!this.state.frozen && this.state.screen === 'overview' && this.state.mode === 'idle') {
      const index = this.state.activePlot;
      if (index != null && this.stageOf(this.state.plots[index])?.key === 'mature') target = { kind: 'pick', index };
    }
    const previous = this.gestureAttempt;
    if (previous?.kind === target?.kind && previous?.index === target?.index && previous?.seed === target?.seed) return;
    window.setFarmGesture(target);
  }

  onFarmGesture(attempt) {
    if (!attempt || attempt !== this.gestureAttempt || this.state.frozen) return;
    window.setFarmGesture(null);
    if (attempt.kind === 'soil') {
      this.onSweepDone();
    } else if (attempt.kind === 'seed') {
      this.onSeedDone();
    } else if (attempt.kind === 'pick' && this.state.screen === 'overview') {
      this.harvest(attempt.index);
    }
  }

  /* ---------------------------------------------------------------- */
  /* 总览渲染                                                          */
  /* ---------------------------------------------------------------- */

  stageOf(plot) {
    if (plot.status !== 'growing' || !plot.crop) return null;
    const elapsed = Math.max(0, Date.now() - plot.plantedAt);
    const timings = this.state.durationsByCrop[plot.crop] || this.state.durations;
    const d1 = timings.seedlingToImmatureMs;
    const d2 = timings.immatureToMatureMs;
    if (elapsed < d1) {
      return { key: 'seedling', elapsed, remain: d1 - elapsed, progress: elapsed / d1 };
    }
    if (elapsed < d1 + d2) {
      return { key: 'immature', elapsed, remain: d1 + d2 - elapsed, progress: (elapsed - d1) / d2 };
    }
    return { key: 'mature', elapsed, remain: 0, progress: 1 };
  }

  renderAll(force = false) {
    if(this.weeklyMode)window.parent.WeeklyGame.saveGarden({plots:this.state.plots,counts:this.state.counts});
    this.plotUI.forEach((_, i) => this.renderPlot(i, force));
    this.updateHud();
    this.updateGardenTip();
  }

  renderPlot(index, force = false) {
    const plot = this.state.plots[index];
    const ui = this.plotUI[index];
    if (this.state.mode === "harvesting" && this.state.activePlot === index && !force) return;
    const stage = this.stageOf(plot);
    const stageKey = stage ? stage.key : '';
    const left = plot.status === 'growing' ? fruitsLeft(plot) : 0;
    const key = `${plot.status}|${plot.crop || ''}|${stageKey}|${left}`;
    const previous = ui.key;

    if (force || key !== previous) {
      const stageChanged = previous && previous.split('|')[2] && stageKey && previous.split('|')[2] !== stageKey;
      ui.key = key;

      ui.el.classList.toggle('is-empty', plot.status === 'empty');
      ui.el.classList.toggle('is-tilled', plot.status === 'tilled');
      ui.el.classList.toggle('is-growing', plot.status === 'growing');
      ui.el.classList.toggle('is-mature', stageKey === 'mature');
      ui.el.dataset.stage = stageKey;
      ui.el.dataset.crop = plot.status === 'growing' ? (plot.crop || '') : '';

      if (ui.bed) {
        const bedKey = plot.status === 'empty' ? 'plot.bed.empty' : 'plot.bed.tilled';
        const hasBed = art.hasAsset(bedKey);
        ui.el.classList.toggle('has-art', hasBed);
        ui.bed.innerHTML = hasBed ? art.plotBedMarkup(plot.status) : '';
      }

      if (plot.status === 'growing' && stage) {
        ui.crop.innerHTML = art.plotCropSvg(plot.crop, stage.key, plot.picked || []);
      } else {
        ui.crop.innerHTML = '';
      }

      if (stageChanged && !force) {
        ui.el.classList.remove('is-stage-change');
        void ui.el.offsetWidth;
        ui.el.classList.add('is-stage-change');
        this.later(() => ui.el.classList.remove('is-stage-change'), 900);
      }
    }

    // Plot labels stay concise; crop and soil state appear in their own indicators.
    const plotName = `Plot ${index === 0 ? 'A' : 'B'}`;
    if (ui.id && (ui.id.textContent.trim() !== plotName || !ui.id.querySelector('.plot-id-label'))) {
      // Replace all tag contents so stale crop-name text nodes cannot survive.
      const dot = document.createElement('i');
      dot.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'plot-id-label';
      label.textContent = plotName;
      ui.id.replaceChildren(dot, label);
    }

    // 状态标签
    let tone = 'empty';
    if (plot.status === 'tilled') {
      tone = 'tilled';
    } else if (plot.status === 'growing' && stage) {
      tone = stage.key;
    }
    const stateText = STATE_NAME[tone] || 'Empty';
    if (ui.state.textContent !== stateText) ui.state.textContent = stateText;
    if (ui.state.dataset.tone !== tone) ui.state.dataset.tone = tone;

    // 倒计时 / 提示
    let timerText = '';
    if (plot.status === 'tilled') timerText = 'Pick a seed';
    else if (plot.status === 'growing' && stage) {
      if (stage.key === 'mature') timerText = `${left} left`;
      else timerText = `${Math.max(1, Math.ceil(stage.remain / 1000))}s to ${stage.key === 'seedling' ? 'sprout' : 'ripen'}`;
    }
    if (ui.timer && ui.timer.textContent !== timerText) ui.timer.textContent = timerText;

    ui.tip.textContent = plot.status === 'empty' ? 'Till soil' : plot.status === 'tilled' ? 'Sow seeds' : '';
    ui.tip.hidden = plot.status === 'growing';

    ui.progressWrap.hidden = plot.status !== 'growing';
    if (plot.status === 'growing' && stage) {
      ui.progress.style.width = `${clamp(stage.progress, 0, 1) * 100}%`;
    } else {
      ui.progress.style.width = '0%';
    }
  }

  updateHud() {
    $$('[data-count]').forEach((el) => {
      const value = this.state.counts[el.dataset.count] ?? 0;
      const text = String(value).padStart(2, '0');
      if (el.textContent !== text) el.textContent = text;
    });
  }

  updateCounts(crop) {
    this.updateHud();
    if (!crop) return;
    $$(`[data-count="${crop}"]`).forEach((el) => {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    });
  }

  updateGardenTip(override) {
    if (this.state.screen !== 'overview' && this.state.screen !== 'closeup') return;
    let text = override;
    if (!text) {
      if (this.state.mode === 'tilling') text = 'Hold and sweep';
      else if (this.state.mode === 'seeding' || this.state.mode === 'planting') text = 'Curl, then open palm down';
      else if (this.state.plots.some((p) => this.stageOf(p)?.key === 'mature')) text = 'Pinch and pull left or right to pick';
      else if (this.state.plots.some((p) => p.status === 'empty')) text = 'Choose a bed';
      else if (this.state.plots.some((p) => p.status === 'tilled')) text = 'Tap a tilled bed';
      else text = 'Growing quietly';
    }
    this.refs.gardenTip.textContent = text;
    this.syncPlotActionSheet();
    this.syncGestureTarget();
  }

  startTick() {
    const loop = (ts) => {
      if (!this.state.frozen && ts - this.lastTick > 180) {
        this.lastTick = ts;
        if (this.state.screen === 'overview') {
          this.plotUI.forEach((_, i) => this.renderPlot(i));
          if (this.state.mode === 'idle') this.updateGardenTip();
        } else if (this.state.screen === 'closeup') {
          this.refreshCloseup();
        }
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------- */
  /* 地块点击                                                          */
  /* ---------------------------------------------------------------- */

  onPlotClick(index) {
    const plot = this.state.plots[index];
    if (!plot || this.state.frozen || this.state.screen !== 'overview') return;
    this.finishPlotAction?.();
    const { mode, activePlot } = this.state;
    if (mode !== 'idle' && activePlot === index) return;
    if (mode === 'tilling') this.cancelTilling();
    else if (mode === 'seedMenu') this.closeSeedMenu();
    else if (mode === 'seeding') this.cancelSeeding();
    else if (mode === 'picking') this.onPinchEnd();

    this.state.activePlot = index;
    if (plot.status === 'empty') this.startTilling(index);
    else if (plot.status === 'tilled') this.openSeedMenu(index);
    else this.updateGardenTip();
  }

  holdPlotCompletion(settle, duration) {
    const finish = () => {
      this.finishPlotAction = null;
      settle();
    };
    this.finishPlotAction = finish;
    this.later(() => {
      if (this.finishPlotAction === finish) finish();
    }, duration);
  }

  cancelPlotAction() {
    if (this.finishPlotAction) this.finishPlotAction();
    else if (this.state.mode === 'tilling') this.cancelTilling();
    else if (this.state.mode === 'seeding') this.cancelSeeding();
    else {
      if (this.state.mode === 'picking') this.onPinchEnd();
      this.state.activePlot = null;
      this.updateGardenTip();
    }
  }

  syncPlotActionSheet() {
    const { screen, mode, activePlot } = this.state;
    const sheet = this.refs.tillingSheet;
    const plot = this.state.plots[activePlot];
    const tilling = mode === 'tilling' || mode === 'tillComplete';
    const show = screen === 'overview' && plot &&
      (tilling || mode === 'picking' || mode === 'harvesting' || (mode === 'idle' && plot.status === 'growing'));
    sheet.hidden = !show;
    if (!show) return;

    const stage = this.stageOf(plot)?.key;
    const action = tilling ? 'Tilling' : stage === 'mature' ? 'Harvesting' : 'Growing';
    const complete = mode === 'tillComplete' || mode === 'harvesting';
    const key = [action, activePlot, plot.crop, complete].join('|');
    if (sheet.dataset.actionKey === key) return;
    sheet.dataset.actionKey = key;
    this.refs.tillingKicker.textContent = [action, activePlot === 0 ? 'Plot A' : 'Plot B', CROP_ONE[plot.crop]]
      .filter(Boolean).join(' · ');
    this.refs.plotActionArt.innerHTML = tilling
      ? '<img src="./assets/img/ui/rake.png" alt="">'
      : action === 'Growing'
        ? (plot.crop === 'corn'
          ? '<img src="./assets/img/ui/unripe-corn.png" alt="">'
          : '<img src="./assets/img/ui/unripe-tomato.png" alt="">')
        : (plot.crop === 'corn'
          ? '<img src="./assets/img/ui/ripe-corn.png" alt="">'
          : '<img src="./assets/img/ui/ripe-tomato.png" alt="">');
    this.refs.plotActionTitle.textContent = tilling ? 'Turn your palm sideways and sweep'
      : action === 'Harvesting' ? 'Pinch, then pull' : 'Your crop is growing';
    this.refs.tillingHint.textContent = tilling
      ? (complete ? 'Soil ready.' : 'Hold your palm sideways and sweep your hand back and forth horizontally.')
      : action === 'Harvesting'
        ? (complete ? 'Harvest complete.' : 'Bring your fingertips together, then pull your hand left or right.')
        : 'Wait until the crop is ready to pick.';
    this.refs.plotActionStep1.textContent = tilling ? 'Side palm' : 'Pinch';
    this.refs.plotActionStep2.textContent = tilling ? 'Sweep back and forth' : 'Pull left or right';
    this.refs.plotActionStep1.closest('.seed-steps').hidden = action === 'Growing';
    this.refs.plotActionProgress.parentElement.hidden = action === 'Growing';
    this.refs.plotActionProgress.style.width = complete ? '100%' : '0%';
  }

  /* ---------------------------------------------------------------- */
  /* 松土                                                              */
  /* ---------------------------------------------------------------- */

  startTilling(index) {
    const plot = this.state.plots[index];
    if (!plot || plot.status !== 'empty') return;
    this.state.mode = 'tilling';
    this.state.activePlot = index;
    const ui = this.plotUI[index];
    ui.el.classList.add('is-tilling');
    ui.hoe.style.left = '50%';
    ui.hoe.style.top = '42%';
    this.refs.gardenTip.parentElement.hidden = true;
    this.updateGardenTip('Hold and sweep');
  }

  onToolMove({ x, y, clientX, clientY }) {
    if (this.state.mode !== 'tilling' || this.state.activePlot == null) return;
    const ui = this.plotUI[this.state.activePlot];
    const rect = ui.el.getBoundingClientRect();
    const px = clientX == null ? x * window.innerWidth : clientX;
    const py = clientY == null ? y * window.innerHeight : clientY;
    const pctX = clamp(((px - rect.left) / rect.width) * 100, 2, 98);
    /* 竖直方向只允许在土面暗带内跟随，避免锄头掉到花盆前壁 */
    const pctY = clamp(((py - rect.top) / rect.height) * 100, 30, 70);
    ui.hoe.style.left = `${pctX}%`;
    ui.hoe.style.top = `${pctY}%`;
  }

  onSweepDone() {
    if (this.state.mode !== 'tilling') return;
    const index = this.state.activePlot;
    const plot = this.state.plots[index];
    if (!plot || plot.status !== 'empty') return;
    plot.status = 'tilled';
    document.dispatchEvent(new CustomEvent('garden:success', { detail: 'till' }));
    const ui = this.plotUI[index];
    ui.el.classList.remove('is-tilling');
    this.refs.gardenTip.parentElement.hidden = false;
    this.state.mode = 'tillComplete';
    this.burstCrumbs(ui.el);
    this.renderPlot(index, true);
    this.updateGardenTip();
    this.toast('Soil ready.', 'good');
    this.holdPlotCompletion(() => {
      this.state.mode = 'idle';
      this.state.activePlot = null;
      this.updateGardenTip();
    }, 750);
  }

  cancelTilling() {
    if (this.state.mode !== 'tilling') return;
    const index = this.state.activePlot;
    if (index != null) this.plotUI[index].el.classList.remove('is-tilling');
    this.refs.tillingSheet.hidden = true;
    this.refs.gardenTip.parentElement.hidden = false;
    this.state.mode = 'idle';
    this.state.activePlot = null;
    this.updateGardenTip();
  }

  burstCrumbs(plotEl) {
    for (let n = 0; n < 14; n += 1) {
      const crumb = document.createElement('span');
      crumb.className = 'crumb';
      crumb.style.left = `${28 + Math.random() * 44}%`;
      crumb.style.bottom = `${28 + Math.random() * 24}%`;
      crumb.style.setProperty('--tx', `${(Math.random() * 2 - 1) * 150}px`);
      crumb.style.setProperty('--ty', `${-40 - Math.random() * 100}px`);
      crumb.style.setProperty('--rot', `${Math.random() * 320 - 160}deg`);
      crumb.style.animationDelay = `${Math.random() * 0.12}s`;
      plotEl.appendChild(crumb);
      this.later(() => crumb.remove(), 1300);
    }
  }

  /* ---------------------------------------------------------------- */
  /* 播种                                                              */
  /* ---------------------------------------------------------------- */

  openSeedMenu(index) {
    const plot = this.state.plots[index];
    if (!plot || plot.status !== 'tilled') return;
    this.state.mode = 'seedMenu';
    this.state.activePlot = index;
    this.state.seedCrop = null;
    this.refs.btnSeedConfirm.disabled = true;
    $$('.seed-option', this.refs.seedMenu).forEach((btn) => btn.classList.remove('is-selected'));
    const kicker = $('.sheet-kicker', this.refs.seedMenu);
    if (kicker) kicker.textContent = `PLOT ${index === 0 ? 'A' : 'B'} · TILLED`;
    this.refs.seedMenu.hidden = false;
    this.updateGardenTip('Pick one for this bed');
  }

  onSeedOptionClick(event) {
    const btn = event.target.closest('.seed-option');
    if (!btn) return;
    $$('.seed-option', this.refs.seedMenu).forEach((item) => {
      item.classList.toggle('is-selected', item === btn);
    });
    this.state.seedCrop = btn.dataset.crop;
    this.refs.btnSeedConfirm.disabled = false;
  }

  closeSeedMenu() {
    if (this.state.mode !== 'seedMenu') return;
    this.refs.seedMenu.hidden = true;
    this.state.mode = 'idle';
    this.state.seedCrop = null;
    this.state.activePlot = null;
    this.updateGardenTip();
  }

  openSeedSheet() {
    const crop = this.state.seedCrop;
    if (!crop) return;
    const index = this.state.activePlot;
    this.state.mode = 'seeding';
    this.refs.seedMenu.hidden = true;
    this.refs.seedSheet.hidden = false;
    this.refs.seedKicker.textContent = `Sowing · Plot ${index === 0 ? 'A' : 'B'} · ${CROP_ONE[crop]}`;
    this.refs.seedHint.textContent = 'Curl your fingers, turn your palm down, then open.';
    this.refs.seedStep1.className = 'seed-step is-active';
    this.refs.seedStep2.className = 'seed-step';
    this.refs.seedProgress.style.width = '0%';
    this.updateGardenTip('Curl, then open palm down');
  }

  onSeedHint({ code, progress }) {
    if (this.state.mode !== 'seeding') return;
    if (code === 'curl-ok') {
      this.refs.seedStep1.className = 'seed-step is-done';
      this.refs.seedStep2.className = 'seed-step is-active';
      this.refs.seedHint.textContent = 'Now turn your palm down and open.';
      this.refs.seedProgress.style.width = '35%';
    } else if (code === 'holding') {
      this.refs.seedStep1.className = 'seed-step is-done';
      this.refs.seedStep2.className = 'seed-step is-active';
      this.refs.seedHint.textContent = 'Keep your palm down and open…';
      this.refs.seedProgress.style.width = `${35 + 65 * clamp(progress, 0, 1)}%`;
    } else if (code === 'open-too-early') {
      this.refs.seedHint.textContent = 'Curl fingers first, then open palm down.';
      this.refs.seedStep1.className = 'seed-step is-active';
      this.refs.seedStep2.className = 'seed-step';
    }
  }

  onSeedDone() {
    if (this.state.mode !== 'seeding') return;
    this.plantSeed();
  }

  plantSeed() {
    const index = this.state.activePlot;
    const crop = this.state.seedCrop;
    const plot = this.state.plots[index];
    if (!plot || plot.status !== 'tilled' || !crop) return;

    if(this.weeklyMode&&!window.parent.WeeklyGame.setSeedCount(crop,-1)){this.toast('No seeds left. Visit the shop.');this.hideOverlays();this.state.mode='idle';return;}
    this.state.mode = 'planting';
    document.dispatchEvent(new CustomEvent('garden:success', { detail: 'sow' }));
    plot.status = 'growing';
    plot.crop = crop;
    plot.plantedAt = Date.now();
    plot.picked = [false];
    const ui = this.plotUI[index];
    ui.key = '';
    this.renderPlot(index, true);
    ui.el.classList.add('is-planted');
    this.dropSeed(ui.el);

    this.refs.seedProgress.style.width = '100%';
    this.refs.seedHint.textContent = 'Sown — waiting for the first sprout…';
    this.holdPlotCompletion(() => {
      ui.el.classList.remove('is-planted');
      this.refs.seedSheet.hidden = true;
      this.refs.btnCancelSeed.disabled = false;
      this.state.mode = 'idle';
      this.state.seedCrop = null;
      this.state.activePlot = null;
      this.updateGardenTip();
      const seconds = Math.round((this.state.durationsByCrop[crop]?.seedlingToImmatureMs || this.state.durations.seedlingToImmatureMs) / 1000);
      this.toast(`${CROP_ONE[crop]} sown — sprouts in ${seconds}s.`, 'good');
    }, 1000);
  }

  dropSeed(plotEl) {
    const seed = document.createElement('span');
    seed.className = 'seed-drop';
    plotEl.appendChild(seed);
    this.later(() => seed.remove(), 900);
  }

  cancelSeeding() {
    if (this.state.mode !== 'seeding') return;
    this.refs.seedSheet.hidden = true;
    this.refs.btnCancelSeed.disabled = false;
    this.state.mode = 'idle';
    this.state.seedCrop = null;
    this.state.activePlot = null;
    this.updateGardenTip();
  }

  /* ---------------------------------------------------------------- */
  /* 生长                                                              */
  /* ---------------------------------------------------------------- */

  /* ---------------------------------------------------------------- */
  /* 特写                                                              */
  /* ---------------------------------------------------------------- */

  openCloseup(index) {
    const plot = this.state.plots[index];
    if (!plot || plot.status !== 'growing') return;
    this.state.mode = 'idle';
    this.state.activePlot = index;
    this.state.selected = null;
    this.state.drag = null;
    this.state.closeupStage = null;
    this.state.layer = 'a';

    this.refs.closeupTitle.textContent = CROP_NAME[plot.crop];
    this.refs.closeupKicker.textContent = `PLOT ${index === 0 ? 'A' : 'B'}`;
    this.refs.fruitLayer.innerHTML = '';
    this.refs.fruitLayer.classList.remove('is-swapping');
    this.refs.pullTrail.hidden = true;
    this.refs.dustLayer.innerHTML = '';
    this.refs.pickBar.classList.remove('is-active');

    this.refs.plantLayers.forEach((layer) => {
      layer.innerHTML = '';
      layer.classList.remove('is-on');
    });
    const stage = this.stageOf(plot);
    const layer = this.refs.plantLayers[0];
    layer.innerHTML = art.plantSvg(plot.crop, stage.key);
    layer.classList.add('is-on');
    this.refs.fruitLayer.innerHTML = this.fruitHtml(plot.crop, stage.key, plot.picked || []);
    this.state.closeupStage = stage.key;
    // 番茄/玉米各阶段高度与成熟期土盆缩放都在 CSS 里按 data-stage 取值
    this.refs.screens.closeup.dataset.stage = stage.key;
    // 番茄素材 alpha 顶部留白更多，CSS 按 data-crop 单独放开高度
    this.refs.plantStage.dataset.crop = plot.crop || '';

    this.setScreen('closeup');
    this.updateCloseupBadges(stage);
    this.updatePickHint();
  }

  fruitHtml(crop, stageKey, picked = []) {
    return stageKey === 'seedling' ? '' : art.fruitButtonLayer(crop, stageKey, picked);
  }

  refreshCloseup(force = false) {
    if (this.state.screen !== 'closeup' || this.state.activePlot == null) return;
    const plot = this.state.plots[this.state.activePlot];
    if (!plot || plot.status !== 'growing') return;
    const stage = this.stageOf(plot);
    if (!stage) return;
    if (force || stage.key !== this.state.closeupStage) {
      this.setCloseupStage(stage.key);
    }
    this.updateCloseupBadges(stage);
  }

  setCloseupStage(stageKey) {
    const plot = this.state.plots[this.state.activePlot];
    if (!plot || plot.status !== 'growing') return;
    if (this.state.closeupStage === stageKey) return;

    const from = this.state.layer;
    const to = from === 'a' ? 'b' : 'a';
    const prev = this.refs.plantLayers[from === 'a' ? 0 : 1];
    const next = this.refs.plantLayers[to === 'a' ? 0 : 1];
    next.innerHTML = art.plantSvg(plot.crop, stageKey);
    next.classList.remove('is-on');
    void next.offsetWidth;
    next.classList.add('is-on');
    prev.classList.remove('is-on');
    this.state.layer = to;
    this.state.closeupStage = stageKey;
    this.refs.screens.closeup.dataset.stage = stageKey;

    this.later(() => {
      if (this.state.layer === to) prev.innerHTML = '';
    }, 650);

    // 果实图层淡出再换新
    this.refs.fruitLayer.classList.add('is-swapping');
    this.later(() => {
      if (this.state.screen !== 'closeup') return;
      this.refs.fruitLayer.innerHTML = this.fruitHtml(plot.crop, stageKey, plot.picked || []);
      this.refs.fruitLayer.classList.remove('is-swapping');
    }, 220);

    if (stageKey === 'mature') this.toast('Ripe — time to pick.', 'good');
  }

  updateCloseupBadges(stage) {
    const plot = this.state.plots[this.state.activePlot];
    const label = STAGE_NAME[stage.key];
    if (this.refs.closeupStage.textContent !== label) this.refs.closeupStage.textContent = label;
    if (this.refs.closeupStage.dataset.stage !== stage.key) this.refs.closeupStage.dataset.stage = stage.key;

    const plotName = `PLOT ${this.state.activePlot === 0 ? 'A' : 'B'}`;
    const kicker = `${plotName} · ${stage.key === 'mature' ? 'READY TO PICK' : stage.key.toUpperCase()}`;
    if (this.refs.closeupKicker.textContent !== kicker) this.refs.closeupKicker.textContent = kicker;

    let text = '';
    if (stage.key === 'seedling') text = `${Math.max(1, Math.ceil(stage.remain / 1000))}s to sprout`;
    else if (stage.key === 'immature') text = `${Math.max(1, Math.ceil(stage.remain / 1000))}s to ripen`;
    else text = 'Pinch, then pull';
    if (this.refs.closeupTimer.textContent !== text) this.refs.closeupTimer.textContent = text;

    const total = (art.FRUIT_SLOTS[plot?.crop] || []).length;
    let meta = 'No fruit yet';
    if (stage.key === 'immature') meta = `0 ripe · ${total} growing`;
    else if (stage.key === 'mature') meta = `${total} ripe · ready`;
    if (this.refs.pickMeta && this.refs.pickMeta.textContent !== meta) this.refs.pickMeta.textContent = meta;
    this.syncGestureTarget();
  }

  updatePickHint() {
    const plot = this.state.plots[this.state.activePlot];
    const stage = plot ? this.stageOf(plot) : null;
    let hint = 'No fruit yet.';
    let active = false;
    if (this.state.selected) {
      hint = this.state.drag ? 'Keep pulling left or right…' : 'Pinch, then pull left or right.';
      active = true;
    } else if (stage?.key === 'mature') {
      hint = 'Pinch, then pull left or right.';
      active = true;
    } else if (stage?.key === 'immature') {
      hint = 'Not ripe yet — green is still growing.';
    }
    if (this.refs.pickHint && this.refs.pickHint.textContent !== hint) this.refs.pickHint.textContent = hint;
    this.refs.pickBar.classList.toggle('is-active', active);
  }

  onFruitClick(event) {
    const btn = event.target.closest('[data-fruit]');
    if (!btn || this.state.screen !== 'closeup') return;
    if (this.state.mode !== 'idle') return;
    const plot = this.state.plots[this.state.activePlot];
    const stage = plot ? this.stageOf(plot) : null;
    if (!stage) return;
    if (stage.key !== 'mature') {
      this.shakeFruit(btn);
      this.toast('Not ripe yet.', 'warn');
      return;
    }
    this.selectFruit(btn);
  }

  shakeFruit(el) {
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
    this.later(() => el.classList.remove('is-shaking'), 600);
  }

  selectFruit(el) {
    this.state.mode = 'picking';
    const rect = el.getBoundingClientRect();
    const stageRect = this.refs.plantStage.getBoundingClientRect();
    this.state.selected = {
      el,
      dx: 0,
      dy: 0,
      base: {
        left: rect.left - stageRect.left,
        top: rect.top - stageRect.top,
        w: rect.width,
        h: rect.height,
      },
    };
    el.classList.add('is-selected');
    this.refs.pullTrail.hidden = true;
    this.refs.pickBar.classList.add('is-active');
    this.updatePickHint();
  }

  updatePullTrail() {
    // 采摘特效改为纯淡出，不再绘制光带
    this.refs.pullTrail.hidden = true;
  }

  onPinchStart({ x, y } = {}) {
    if (this.state.screen !== 'overview' || this.state.mode !== 'idle') return;
    const index = this.plotUI.findIndex((ui, i) => {
      const rect = ui.el.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
        && this.stageOf(this.state.plots[i])?.key === 'mature';
    });
    if (index < 0 || index !== this.state.activePlot) return;
    this.state.mode = 'picking';
    this.state.activePlot = index;
    this.state.drag = { dx: 0, dy: 0 };
    this.plotUI[index].el.classList.add('is-picking');
    this.syncGestureTarget();
  }

  onPinchMove({ dx, dy }) {
    if (this.state.mode !== 'picking' || !this.state.drag) return;
    this.state.drag.dx += dx;
    this.state.drag.dy += dy;
  }

  onPinchEnd() {
    if (this.state.mode !== 'picking') return;
    if (this.state.activePlot != null) this.plotUI[this.state.activePlot].el.classList.remove('is-picking');
    this.state.drag = null;
    this.state.mode = 'idle';
    this.updateGardenTip();
  }

  onPickDone() {
    if (this.state.mode !== 'picking' || this.state.activePlot == null) return;
    this.harvest(this.state.activePlot);
  }

  onHandLost() {
    if (this.state.mode === 'picking' && this.state.drag) this.onPinchEnd();
  }

  harvest(index) {
    if (this.state.screen !== 'overview' || this.state.mode === 'harvesting') return;
    const plotIndex = Number.isInteger(index) ? index : this.state.activePlot;
    const plot = this.state.plots[plotIndex];
    if (!plot || this.stageOf(plot)?.key !== 'mature') return;

    this.state.mode = 'harvesting';
    document.dispatchEvent(new CustomEvent('garden:success', { detail: 'harvest' }));
    this.state.activePlot = plotIndex;
    this.updateGardenTip();
    const crop = plot.crop;
    const ui = this.plotUI[plotIndex];
    const fruit = ui.crop.querySelector('.crop-fruit-slot');
    const fruitRect = fruit?.getBoundingClientRect();
    const total = fruitTotal(crop);

    this.state.counts[crop] += total;
    if(this.weeklyMode)window.parent.WeeklyGame.addHarvest(crop,total);
    this.updateCounts(crop);

    if (!Array.isArray(plot.picked)) plot.picked = [];
    for (let i = 0; i < total; i += 1) if (plot.picked[i] === undefined) plot.picked[i] = false;
    const fruitIndex = plot.picked.findIndex((picked) => !picked);
    plot.picked = Array(total).fill(true);

    ui.el.classList.remove('is-picking');
    const remaining = fruitsLeft(plot);
    if (remaining > 0) fruit?.classList.add('is-harvesting');
    else ui.crop.classList.add('is-harvesting');
    this.refs.pullTrail.hidden = true;
    if (fruitRect) this.spawnReward(fruitRect.left + fruitRect.width / 2, fruitRect.top + fruitRect.height / 2 - 34, crop);
    this.toast(`${CROP_NAME[crop]} +${total}`, 'good');

    // 玉米果穗逐颗淡出；最后一穗收完后整株消失并清空地块。
    this.holdPlotCompletion(() => {
      if (this.state.screen !== 'overview' || this.state.plots[plotIndex] !== plot) return;
      if (fruitsLeft(plot) > 0) {
        this.state.mode = 'idle';
        this.state.activePlot = null;
        ui.key = '';
        this.renderPlot(plotIndex, true);
        this.updateGardenTip();
        return;
      }
      plot.status = 'empty';
      plot.crop = null;
      plot.plantedAt = 0;
      plot.picked = [false];
      this.state.selected = null;
      this.state.drag = null;
      this.state.mode = 'idle';
      this.state.closeupStage = null;
      this.refs.pullTrail.hidden = true;
      this.refs.dustLayer.innerHTML = '';
      this.state.activePlot = null;
      ui.crop.classList.remove('is-harvesting');
      this.renderAll(true);
      this.updateGardenTip();
    }, 850);
  }

  spawnReward(x, y, crop) {
    const node = document.createElement('div');
    node.className = `reward reward--simple reward--${crop}`;
    node.innerHTML = `${art.fruitSvg(crop, true)}<b>+1</b>`;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    this.refs.rewardLayer.appendChild(node);
    this.later(() => node.remove(), 900);
  }

  backToGarden() {
    if (this.state.screen !== 'closeup' || this.state.mode === 'harvesting') return;
    this.closeupCleanup();
    this.setScreen('overview');
    this.renderAll(true);
    this.updateGardenTip();
  }

  closeupCleanup() {
    if (this.state.selected) {
      this.state.selected.el.classList.remove('is-selected', 'is-dragging');
      this.state.selected.el.style.transform = '';
    }
    this.state.selected = null;
    this.state.drag = null;
    this.state.mode = 'idle';
    this.state.closeupStage = null;
    this.state.activePlot = null;
    this.refs.pullTrail.hidden = true;
    this.refs.dustLayer.innerHTML = '';
    this.refs.pickBar.classList.remove('is-active');
    this.refs.fruitLayer.innerHTML = '';
    this.refs.plantLayers.forEach((layer) => {
      layer.innerHTML = '';
      layer.classList.remove('is-on');
    });
    this.refs.rewardLayer.innerHTML = '';
  }

  /* ---------------------------------------------------------------- */
  /* 调试                                                              */
  /* ---------------------------------------------------------------- */

  skipGrowth() {
    const targets = [];
    if (this.state.screen === 'closeup' && this.state.activePlot != null) {
      targets.push(this.state.plots[this.state.activePlot]);
    } else {
      this.state.plots.forEach((p) => p.status === 'growing' && targets.push(p));
    }
    if (!targets.length) {
      this.toast('Nothing is growing right now.', 'warn');
      return;
    }
    const total = this.state.durations.seedlingToImmatureMs + this.state.durations.immatureToMatureMs;
    targets.forEach((plot) => {
      plot.plantedAt = Date.now() - total - 50;
    });
    this.renderAll(true);
    if (this.state.screen === 'closeup') this.refreshCloseup(true);
    this.toast('Jumped straight to ripe.');
  }

  /* ---------------------------------------------------------------- */
  /* 结束 / 重开                                                       */
  /* ---------------------------------------------------------------- */

  endGame(advance=false) {
    if(this.weeklyMode){this.leaveWeeklyFarm(advance);return;}
    if (this.state.screen === 'result') return;
    this.state.frozen = true;
    this.state.mode = 'idle';
    this.driver.stop();
    this.closeGestureDock();
    this.clearTimers();
    this.hideOverlays();
    this.closeupCleanup();
    this.plotUI.forEach((ui) => ui.el.classList.remove('is-tilling', 'is-planted', 'is-stage-change'));
    this.setScreen('result');
    this.renderResult();
  }

  leaveWeeklyFarm(advance=false) {
    if(['harvesting','planting'].includes(this.state.mode)){this.toast('Just a moment…');return;}
    this.driver.stop();this.closeGestureDock();this.hideOverlays();
    this.state.mode='idle';this.state.frozen=true;
    window.parent.WeeklyGame.saveGarden({plots:this.state.plots,counts:this.state.counts});
    window.parent.WeeklyGame.finishFarm(advance);
  }
  resumeWeeklyFarm(){
    this.state.frozen=false;
    if(this.state.screen!=='consent'){this.setScreen('overview');this.driver.start();this.renderAll(true);}
  }
  hideOverlays() {
    this.refs.tillingSheet.hidden = true;
    this.refs.seedMenu.hidden = true;
    this.refs.seedSheet.hidden = true;
    this.refs.debugPanel.hidden = true;
    this.refs.gardenTip.parentElement.hidden = false;
    this.refs.btnCancelSeed.disabled = false;
  }

  renderResult() {
    this.refs.resultTomato.textContent = String(this.state.counts.tomato).padStart(2, '0');
    this.refs.resultCorn.textContent = String(this.state.counts.corn).padStart(2, '0');
  }

  replay() {
    this.clearTimers();
    this.state.counts = { tomato: 0, corn: 0 };
    this.state.plots = [emptyPlot(), emptyPlot()];
    this.state.mode = 'idle';
    this.state.activePlot = null;
    this.state.seedCrop = null;
    this.state.selected = null;
    this.state.drag = null;
    this.state.closeupStage = null;
    this.state.layer = 'a';
    this.state.frozen = false;
    this.closeGestureDock();
    this.hideOverlays();
    this.closeupCleanup();
    this.plotUI.forEach((ui) => {
      ui.el.classList.remove('is-tilling', 'is-planted', 'is-stage-change', 'is-mature');
      ui.el.dataset.stage = '';
      ui.hoe.style.left = '50%';
      ui.hoe.style.top = '42%';
      ui.crop.classList.remove('is-harvesting');
      ui.crop.innerHTML = '';
      ui.key = '';
    });
    this.refs.seedProgress.style.width = '0%';
    this.refs.seedStep1.className = 'seed-step is-active';
    this.refs.seedStep2.className = 'seed-step';
    this.updateCounts();
    this.updateHud();
    this.renderAll(true);
    this.setScreen('consent');
    this.driver.stop();
  }
}
