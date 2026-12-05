# Grow by Hand

摄像头手势种植小游戏，使用 HTML、CSS、JavaScript 和 MediaPipe Hand Landmarker，支持两块菜地分别种植番茄和玉米。本文更新于 2026-12-05。

## 启动方式

需要 Python 3、支持摄像头的现代浏览器和可用摄像头。

- Windows 双击 Start-Garden-Edge.cmd，通过 start_garden_edge.py 启动本地 HTTP 服务并打开 Edge。服务窗口需保持开启，Ctrl+C 停止服务。
- macOS 双击 Start Garden.command。如缺少执行权限，在终端执行 chmod +x "Start Garden.command"。
- 手动启动可在根目录执行 python -m http.server 8123 --bind 127.0.0.1，随后打开 http://127.0.0.1:8123/index.html。macOS 可使用 python3。

页面使用 ES modules 和 fetch，需要通过 HTTP 服务访问。远程部署需要 HTTPS 以使用摄像头。本地可使用 localhost 或 127.0.0.1。修改文件后按 Ctrl+F5 强制刷新。

## 开始界面与摄像头

- Enable Camera 启动摄像头流程，按浏览器提示授权。
- Not Now 留在开始界面，顶部居中显示 “Please enable your camera to start the game.”，约 2.8 秒后消失。
- 游戏顶部 Camera 按钮切换摄像头预览的显示状态。
- 摄像头用于本地手势识别，视频不录制或上传。

## 玩法

1. 点击空菜地，手掌侧向摄像头并水平扫动，完成松土。
2. 点击已松土菜地，选择 Tomato 或 Corn，再点击 Plant it。
3. 收拢手指，将掌心朝下后张开，完成播种。
4. 等待幼苗、生长期和成熟期。
5. 选择成熟菜地，指尖捏合后向左或向右拉动，完成采摘。
6. 收获数量增加，出现收获反馈，菜地恢复为空地，可继续种植。
7. End Game 打开结算，Play Again 重新开始。

默认生长时间由 js/config.js 中 GROWTH_BY_CROP 设置。

| 作物 | 幼苗阶段 | 后续生长至成熟 |
| --- | --- | --- |
| 番茄 | 5 秒 | 5 秒 |
| 玉米 | 3 秒 | 5 秒 |

## 最新界面与反馈

- 选种弹窗使用写实番茄和玉米透明 PNG，调整图片高度及英文名称间距。
- 播种弹窗使用种子 PNG。
- 生长提示分别使用青番茄和青玉米 PNG。
- 采摘提示分别使用成熟番茄和玉米 PNG。
- 松土、播种、生长和采摘显示对应提示，操作完成后提供动画和状态反馈。
- 选种弹窗保持场景亮度，结算数量与 Play Again 按钮分开显示。

## 音乐与音效

音频播放逻辑位于 js/main.js，操作成功事件由 js/game.js 发出。

- 首次与页面交互后循环播放 BGM。
- Camera 左侧的 ♫ 按钮控制 BGM，点击暂停，再次点击从暂停处继续。
- 切换到其他标签页时暂停，返回后按音乐开关状态继续播放。
- 松土、播种、采摘成功时分别触发对应音效。
- BGM 常规音量为 0.08，成功音效播放期间暂降到 0.035，结束后恢复。
- 成功音效使用响度平衡后的 WAV，播放音量为 0.8。
- 播种音效已恢复最初的响度调整版本，后续柔化处理已撤回。

实际听感受系统音量和播放设备影响，展示前需在实际设备上确认混音。

## 文件结构

| 路径 | 用途 |
| --- | --- |
| index.html | 页面入口和基础界面 |
| css/ | 基础样式、各界面样式 |
| css/reference.css | 当前场景布局、弹窗、音乐按钮等覆盖样式 |
| js/main.js | 初始化、BGM、音乐开关、成功音效 |
| js/game.js | 游戏状态、操作处理、计数、弹窗 |
| js/referenceUI.js | 开始、游戏、结算界面及交互 |
| js/config.js | 生长时间等配置 |
| js/assets.js、js/assetLoader.js | 图形生成及资源加载 |
| assets/img/ui/ | UI 图片，包括番茄、玉米、青果、种子和钉耙 PNG |
| assets/audio/bgm.wav | 背景音乐 |
| assets/audio/ | 原始音效松土.wav、播种.wav、采摘.wav |
| assets/audio/till.wav、sow.wav、harvest.wav | 游戏实际播放的调音版，三个文件均位于 assets/audio |
| assets/source/ | 场景源素材 |
| assets/manifest.json | 资源清单 |
| assets/hand_landmarker.task | 手部识别模型 |
| vendor/tasks-vision/ | MediaPipe 运行文件及 WASM |
| gesture-test-hub.html | 摄像头手势识别页面 |
| Start-Garden-Edge.cmd、start_garden_edge.py | Windows 启动器 |
| Start Garden.command | macOS 启动器 |

根目录的图片和音频已移至 assets 对应子目录，并更新代码引用。交付时复制完整项目文件夹，保留目录关系。

## 交付检查与当前状态

- 从启动器打开游戏，确认摄像头授权和预览。
- 验证 Not Now 留在开始页并显示提示。
- 对番茄和玉米各完成一次松土、播种、生长、采摘。
- 检查弹窗图片、收获数量、结算和重新开始。
- 检查 BGM、暂停续播、操作音效和混音音量。
- 使用开发者工具检查资源 404 和运行错误。

开发过程中已进行相关 JavaScript 语法和资源路径检查，尚需在交付设备上完整试玩。此前 GitHub 推送因无法解析 github.com 而未完成，远程分支尚未确认包含这些更新。

仓库 https://github.com/zjyxia/gesture-garden

本次目标分支 gameplay-feedback-update。