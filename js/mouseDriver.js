import { DriverBase } from './driverBase.js?v=2026.12.03-1600';
import { PICK, SWEEP } from './config.js?v=2026.12.03-1600';

/**
 * 2D 预览用的键鼠驱动。
 * 与手势驱动共用 DriverBase 的事件接口，之后接入 MediaPipe 时游戏层不用改。
 *
 * 鼠标：
 *   移动          → tool:move（锄头跟手）
 *   按住左键横拖  → sweep:done
 *   按住左键拖拽  → pinch:start / pinch:move / pinch:end / pick:done
 * 键盘：
 *   空格          → 模拟「收拢 → 张开」的播种序列
 */
export class MouseDriver extends DriverBase {
  constructor() {
    super('mouse');
    this.dragging = false;
    this.downX = 0;
    this.lastX = 0;
    this.sweepDone = false;
    this.pinchActive = false;
    this.pickDone = false;
    this.seedRunning = false;
    this.seedTimers = [];

    this.handleMove = this.handleMove.bind(this);
    this.handleDown = this.handleDown.bind(this);
    this.handleUp = this.handleUp.bind(this);
    this.handleKey = this.handleKey.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    window.addEventListener('pointermove', this.handleMove, { passive: true });
    window.addEventListener('pointerdown', this.handleDown);
    window.addEventListener('pointerup', this.handleUp);
    window.addEventListener('pointercancel', this.handleUp);
    window.addEventListener('keydown', this.handleKey);
    this.emit('started');
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    window.removeEventListener('pointermove', this.handleMove);
    window.removeEventListener('pointerdown', this.handleDown);
    window.removeEventListener('pointerup', this.handleUp);
    window.removeEventListener('pointercancel', this.handleUp);
    window.removeEventListener('keydown', this.handleKey);
    this.seedTimers.forEach((t) => clearTimeout(t));
    this.seedTimers = [];
    this.seedRunning = false;
    this.resetDrag();
    this.emit('stopped');
  }

  resetDrag() {
    this.dragging = false;
    this.sweepDone = false;
    this.pinchActive = false;
    this.pickDone = false;
  }

  isUiTarget(target) {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest(
        '.hud, .sheet, .seed-menu, .debug-panel, .debug-toggle, .consent-copy, .consent-drawing, .garden-intro, .closeup-info, .result-layout, .toast-stack'
      )
    );
  }

  handleMove(event) {
    if (!this.running) return;
    this.emit('tool:move', {
      x: event.clientX / window.innerWidth,
      y: event.clientY / window.innerHeight,
      clientX: event.clientX,
      clientY: event.clientY,
    });

    if (!this.dragging) return;

    if (!this.sweepDone) {
      const dx = Math.abs(event.clientX - this.downX);
      if (dx >= SWEEP.doneDistance * window.innerWidth) {
        this.sweepDone = true;
        this.emit('sweep:done', { distance: dx });
      }
    }

    if (this.pinchActive) {
      const dx = event.clientX - this.lastX;
      const dy = event.clientY - this.lastY;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.emit('pinch:move', { dx, dy, x: event.clientX, y: event.clientY });

      const pull = Math.abs(event.clientX - this.downX);
      if (!this.pickDone && pull >= PICK.pullDistance * window.innerWidth) {
        this.pickDone = true;
        this.emit('pick:done', { distance: pull, direction: Math.sign(event.clientX - this.downX) });
      }
    }
  }

  handleDown(event) {
    if (!this.running || event.button !== 0) return;
    if (this.isUiTarget(event.target)) return;

    this.dragging = true;
    this.downX = event.clientX;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.sweepDone = false;
    this.pickDone = false;
    this.pinchActive = true;
    this.emit('pinch:start', { x: event.clientX, y: event.clientY });
  }

  handleUp() {
    if (!this.dragging) return;
    if (this.pinchActive) {
      this.emit('pinch:end', { reason: 'release' });
    }
    this.resetDrag();
  }

  handleKey(event) {
    if (!this.running || event.code !== 'Space') return;
    if (event.target instanceof Element && event.target.closest('input, textarea')) return;
    event.preventDefault();
    this.playSeedSequence();
  }

  /** 播种序列：收拢后立即张开，不再人为等待 */
  playSeedSequence() {
    if (this.seedRunning) return;
    this.seedRunning = true;
    this.emit('seed:hint', { code: 'holding', progress: 1 });
    this.seedTimers.push(
      setTimeout(() => {
        this.emit('seed:done', {});
        this.seedRunning = false;
      }, 60)
    );
  }
}
