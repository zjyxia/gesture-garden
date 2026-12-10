# Little Garden

A cozy village game combining gesture gardening, shopping, cooking and Sunday conversations with Mara. All game interfaces are in English.

## Windows

1. Install Python 3.10 or newer from https://www.python.org/downloads/windows/ and select **Add python.exe to PATH**.
2. Extract the entire ZIP.
3. Double-click **Start-Little-Garden.cmd**. Keep the command window open while playing.
4. If the browser does not open automatically, visit http://127.0.0.1:8123/index.html.

## macOS

Run **Start-Little-Garden.command** and keep its terminal window open. Alternatively, run `python3 game_server.py --port 8123 --open-browser` from the extracted game directory.

Do not open index.html directly. No additional Python packages or Node.js installation are needed to play. Allow camera access to use hand gestures; mouse controls are also available.

## Your first day

A letter and a key bring you to the farm inherited from your grandmother. Read the opening story at your own pace, then choose destinations on the village map.

Harvest a crop, visit the shop and cook a meal in any order. Starting ingredients let you cook first. Each completed goal is marked on the map. After all three goals are complete, choose to rest. Night and morning animations mark each new day; click the arrow to continue.

## Village life

- Monday, Wednesday and Friday: garden and shop.
- Tuesday, Thursday and Saturday: serve customers in the kitchen.
- Sunday: share coffee and conversation with Mara.
- Orders are chosen equally from recipes you can currently make. The first dinner is a tomato and corn skillet, with no time limit.
- Music is shared across scenes. If the browser blocks autoplay, click once to start it.
- **End the game** opens a diary of harvests, meals, earnings and friendship. **Save & return to start** archives the game.

## Saves and conversations

Progress and diaries are saved in the current browser. Use the same browser and local address each time. Copying the ZIP to another computer does not transfer browser saves.

Sunday free-form conversation requires an internet connection and your own DeepSeek API key. Enter it through **Chat connection**. The key stays in server memory for the session; enter it again after restarting the server. No private API key is included in this project.

## Validation

Run `node tests/campaign.test.mjs`, `node tests/kitchen.test.mjs`, `node tests/audio.test.mjs` and `node tests/presentation.test.mjs` for controller checks. Backend checks run with `python3 -m unittest discover -s tests -p test_mara_api.py`.

The automated checks cover all six first-day activity orders, day transitions, saves, shared inventory, cooking and mocked chat responses. Real camera input, visual animation and Windows launch still require manual testing.
