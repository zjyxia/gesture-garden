/**
 * 手势驱动 / 键鼠模拟驱动共用的接口。
 *
 * 事件约定（两套驱动完全一致）：
 *   status      { state, text }                 驱动状态（加载模型 / 请求权限 / 运行 / 停止 / 报错）
 *   started     —                               驱动就绪
 *   stopped     —                               驱动停止
 *   tool:move   { x, y }                        锄头横向位置，归一化到窗口（0~1）
 *   sweep:done  { distance }                    松土手势完成
 *   seed:hint   { code, progress }              播种引导反馈，仅用于界面提示
 *                                               code: need-curl | curl-ok | need-open | holding | open-too-early
 *   seed:done   —                               播种手势完成
 *   pinch:start { x, y }                        捏合开始，两指中点（屏幕像素）
 *   pinch:move  { dx, dy, x, y }                两指中点相对上一帧的位移（屏幕像素）
 *   pinch:end   { reason }                      捏合松开 / 追踪丢失
 *   pick:done   { distance }                    采摘手势完成（拉够距离）
 *   hand:lost   —                               手离开画面
 *   debug       { landmarks, metrics, fps }     调试显示用（不参与游戏判定）
 *
 * 驱动只负责「手势是否完成」，游戏层负责判断当前地块 / 果实是否允许该动作。
 */
export class DriverBase {
  constructor(kind) {
    this.kind = kind;
    this.running = false;
    this._handlers = new Map();
  }

  on(type, fn) {
    if (!this._handlers.has(type)) this._handlers.set(type, new Set());
    this._handlers.get(type).add(fn);
    return () => this._handlers.get(type)?.delete(fn);
  }

  emit(type, payload) {
    const set = this._handlers.get(type);
    if (set) for (const fn of set) fn(payload);
  }

  start() {
    throw new Error('start() not implemented');
  }

  stop() {
    this.running = false;
  }
}
