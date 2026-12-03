# 手势菜园 · 可运行包

**BUILD 2026.12.03-14** · 本地静态页面，无需构建，入口 `index.html`。

> 打开后先看右下角：应显示 `● BUILD 2026.12.03-14`。
> 若显示 2026.11.30-1756、2026.11.26 或没有徽章，说明打开的是旧包。

## 启动

**macOS 双击**：`Start Garden.command`

- 首次可能被 Gatekeeper 拦截：右键 → 打开 → 仍要打开。
- 若提示没有权限：`chmod +x "Start Garden.command"` 后再双击。
- 脚本自动选空闲端口（8123 起），启动本地服务并打开浏览器；Ctrl+C 或关闭终端停止。

**手动**：

```bash
cd 本目录
python3 -m http.server 8123 --bind 127.0.0.1
# http://127.0.0.1:8123/index.html
```

必须用 HTTP，不能 `file://`：页面是 ES modules，且素材清单走 `fetch`。
`file://` 下只能看到 CSS 布局（按钮等样式与 HTTP 一致），图片与交互不会加载。

## 目录结构

```
index.html              入口（含 BUILD 徽章、<meta name="build">）
BUILD.txt               本包版本与来源
css/                    style → paper → screens（后者覆盖前者，无 clay.css）
js/                     main / game / assets / assetLoader / mouseDriver / driverBase / handMath / config
assets/                 manifest.json（61 项，大图已转 WebP）、hand_landmarker.task
vendor/tasks-vision/    MediaPipe bundle 与 wasm
gesture-test-hub.html   摄像头手势追踪器（离线使用项目内 MediaPipe 模型）
Start Garden.command    一键启动
README.md
```

## 缓存与版本

- 三份 CSS 与 JS 入口统一带 `?v=2026.12.03-14`，ES module 内部 import 也带同一版本，避免旧缓存混用。
- 改动样式后把 index.html 与 js 里的 `2026.12.03-14` 统一替换成新值即可强制刷新。

## 界面适配

- 按钮文字不换行并使用响应式字号和内边距，窄屏时菜单按钮自动分栏。
- 作物标签图标与文字采用正常行内排布，避免标签变长时互相遮挡。
- 手势教程集中在总览左侧卡片；字体优先使用 Avenir Next，并回退到系统中文字体。

## 加载性能

| 指标 | 改前 | 改后 |
| --- | --- | --- |
| 首屏请求数 | 72 | 45 |
| 首屏字节 | 7.88 MB | 0.98 MB |
| 全部素材就绪 | 7.88 MB / 阻塞建 Game | 2.48 MB / 后台补载 |
| 4Mbps + 150ms 首屏可用 | 6.22 s（`?assets=all` 复现旧行为） | 3.14 s |

- `assetLoader` 首屏只等 `consent + ui`，其余按屏 ensure、空闲补载，加载完成自动重绘。
- 12 张大图 PNG → WebP q86：6.03MB → 0.62MB（原图备份在源目录 `work/archive/png-20261201/`）。
- 调试需要一次载全：网址加 `?assets=all`。

## 玩法与操作

- 两块地可分别种番茄或玉米；每盆番茄一株，玉米三株错落生长。
- 作物依次经历幼苗、青年期和成熟期；番茄播种后 5 秒进入青年期、10 秒成熟，玉米 3 秒进入青年期、8 秒成熟。
- 点击空地后做侧掌横扫松土；选种后先收拢手指，再掌心朝下张开播种；成熟后在总览中捏合并向左或向右拉动采摘，无需点击作物。
- 鼠标在成熟地块上按住并向左或向右拖动即可采摘，空格仍可预览播种；作物淡出后地块恢复为空地。
- `End Game` 结算，`Play Again` 重开；结束时会停止摄像头。

## 摄像头手势

- 首次点“Agree & Start Camera”进入菜园后，打开右上角相机面板并点击“开启摄像头”。浏览器会请求摄像头权限。
- 识别流程沿用测试页的 MediaPipe Hand Landmarker 判定，包括侧掌往返松土、收拢后掌心朝下张开播种、捏合后横向拉动采摘，以及追踪丢失时清空候选动作。
- 手部图像在本机浏览器内处理。模型使用项目 `vendor/tasks-vision/` 与 `assets/hand_landmarker.task`。

## 素材

- `assets/manifest.json`：61 项全部 `status: ready`，文件均存在。
- `?assets=all` 走完全部五屏：无 404、无控制台错误。
- 缺图/解码失败会自动回退到 `assets.js` 的程序化 SVG。

## 已知事项

- 特写背景 `assets/img/closeup/bg-closeup@2x.webp` 仍是临时木盆版本，素材侧出新版后直接替换文件即可，无需改代码。
- 本包不含 `outputs/design/` 概念图。
- 无音频。
