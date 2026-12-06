# Grow by Hand — 运行与提交说明

本项目是一个浏览器手势种植游戏，支持番茄和玉米。完整源码、图片、音频、MediaPipe 手部模型、配置及运行依赖均包含在本文件夹中。项目无需 npm 安装或在线下载模型。摄像头访问需要通过本地 HTTP 地址（或 HTTPS）打开，不能直接双击 `index.html`。

## macOS 启动（推荐，避免启动文件安全提示）

1. 解压提交 ZIP，并在 Finder 中打开解压后的 `gesture-garden-main` 文件夹。
2. 打开“终端”（Finder → 应用程序 → 实用工具 → 终端）。
3. 输入 `cd `，注意 `cd` 后面有一个空格；把 `gesture-garden-main` 文件夹从 Finder 拖到终端窗口，然后按回车。终端会自动填入该文件夹路径。
4. 输入以下命令并按回车：

   ```bash
   python3 -m http.server 8123 --bind 127.0.0.1
   ```

5. 保持终端窗口打开。在 Safari 或 Chrome 地址栏输入完整地址：

   ```text
   http://127.0.0.1:8123/index.html
   ```

6. 点击游戏里的 **Enable Camera**，并在浏览器弹窗中允许摄像头。手势识别在本机浏览器运行，视频不会录制或上传。
7. 游戏结束后，回到终端按 `Control + C` 停止服务。

注意：地址必须以 `http://` 开头；使用 `127.0.0.1`，不要写成 `www.127.0.0.1`。如果提示端口 8123 正被占用，把命令中的 `8123` 改成 `8124`，并在浏览器地址中使用相同端口。

### macOS 双击启动（可选）

也可以双击 `Start Garden.command`。如果 macOS 显示“无法验证开发者”或阻止打开：在 Finder 中按住 Control 并点按该文件，选择“打开”，在确认框中再点“打开”。如果仍被阻止，进入“系统设置 → 隐私与安全性”，在安全提示旁选择“仍要打开”。启动后保持终端窗口打开。也可以始终使用上面的终端命令，无需运行这个启动文件。

## Windows 启动

1. 安装 Python 3（安装时勾选将 Python 添加到 PATH）。
2. 双击 `Start-Garden-Edge.cmd`。它会开启本地网页服务并尝试用 Edge 打开游戏。
3. 保持打开的命令窗口运行；结束时在窗口按 `Ctrl + C`。

如果启动器无法工作，在项目文件夹空白处打开终端/命令提示符，运行：

```text
py -3 -m http.server 8123 --bind 127.0.0.1
```

然后用浏览器打开 `http://127.0.0.1:8123/index.html`。如果没有 `py` 命令，可使用 `python -m http.server 8123 --bind 127.0.0.1`。

## 游戏玩法

1. 点击空地块并侧立手掌水平扫动，完成松土。
2. 点击已松土的地块，选择 Tomato 或 Corn。
3. 先收拢手指，再掌心朝下张开，完成播种。
4. 等待作物依次经过幼苗、青年/生长期和成熟期。
5. 对成熟作物捏合手指并向左或向右拉动，完成采摘；无需点击作物。
6. 收获后可继续种植。点击 **End Game** 查看结算，点击 **Play Again** 重新开始。

也可用鼠标操作：点击地块和菜单，按住并横向拖动进行松土/采摘。生长时间可在 `js/config.js` 调整。

## 项目内容

- `index.html`：网页入口。
- `css/`、`js/`：界面样式、游戏逻辑、手势识别接入与资源加载。
- `assets/`：游戏图片、音频、配置清单及 `hand_landmarker.task` 手部识别模型。
- `vendor/tasks-vision/`：MediaPipe 浏览器运行文件和 WASM。
- `gesture-test-hub.html`：摄像头手势识别页面。
- `Start Garden.command`、`Start-Garden-Edge.cmd`、`start_garden_edge.py`：本地启动辅助文件。

请保留整个文件夹结构；不要只单独移动 `index.html`。首次打开时浏览器可能询问摄像头权限，选择允许即可。

