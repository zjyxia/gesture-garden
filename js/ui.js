/* Shared language and icon presentation for the map and embedded activities. */
(() => {
  const storageKey = 'little-garden-language';
  let language = 'en';
  try { language = localStorage.getItem(storageKey) === 'zh' ? 'zh' : 'en'; } catch {}
  const words = {
    'Little Garden':'小小田园', 'Grow by Hand':'手作田园', 'Gesture Garden':'手作田园',
    'A NEW BEGINNING':'新的开始', 'A few seeds. A warm kitchen. A village to call home.':'几粒种子，一间温暖的厨房，一个可以安家的村庄。',
    'Start a new game':'开始新游戏', 'Continue your game':'继续游戏', 'Save slots':'存档槽位',
    'Saved diaries':'往日手记', 'Your finished games will appear here.':'结束的游戏会记在这里。',
    'Use Save slots to keep your progress.':'选择存档槽位，保存游戏进度。',
    'Today':'今天', 'Tomorrow':'明天', 'Monday':'周一', 'Tuesday':'周二', 'Wednesday':'周三', 'Thursday':'周四', 'Friday':'周五', 'Saturday':'周六', 'Sunday':'周日',
    'Mon':'周一', 'Tue':'周二', 'Wed':'周三', 'Thu':'周四', 'Fri':'周五', 'Sat':'周六', 'Sun':'周日',
    'Garden · Shop':'菜园 · 商店', 'Mara · Garden · Shop':'玛拉 · 菜园 · 商店',
    'COINS':'金币', 'Garden':'菜园', 'Kitchen':'厨房', 'Shop':'商店', 'Mara':'玛拉',
    'Village map':'村庄地图', 'VILLAGE MAP':'村庄地图', 'Village Shop':'村庄商店', 'Village Kitchen':'村庄厨房', 'Your Cottage':'你的小屋',
    'Back to the cottage':'返回小屋', 'Your first day begins.':'你的第一天开始了。', 'Make today your own.':'按自己的心意过一天。',
    'The kitchen is waiting.':'厨房等你开张。', 'A good day’s work.':'今天辛苦了。', 'Time for company.':'和朋友坐坐吧。',
    'Choose any path. Harvest a crop, visit the shop, and cook a meal—in any order.':'收一次作物，逛一逛商店，再做一顿饭。顺序由你决定。',
    'Choose a destination on the map.':'在地图上选择想去的地方。',
    'The restaurant is closed. Visit Mara, tend the garden, or take a walk into town.':'今天餐厅休息。可以和玛拉聊天、照看菜园，或去商店逛逛。',
    'Tuesday, Thursday & Saturday · Open for lunch.':'周二、周四、周六 · 午餐营业',
    'Harvest your first crop':'收获第一份作物', 'Meet the shopkeeper':'认识店主', 'Cook your first meal':'做第一顿饭',
    'First harvest complete':'已完成首次收获', 'Shop visited':'已逛过商店', 'First meal complete':'已完成第一顿饭',
    'Tend your two plots':'照看两块菜地', 'Buy seeds · trade harvest':'买种子 · 卖收成', 'Open for lunch':'开始营业',
    'Meet Mara':'与玛拉见面', 'Coffee & conversation':'喝杯咖啡，聊聊天', 'Rest until tomorrow':'休息到明天', 'Take today off':'今天休息', 'Move to the next day':'进入下一天',
    'A Letter from the Village':'村庄来信', 'Your First Day':'你的第一天',
    'A letter arrives with a brass key. Your grandmother has left you her farm, cottage, and village kitchen.':'一封信，附着一把黄铜钥匙。奶奶把农场、小屋和村里的厨房留给了你。',
    'Harvest a crop, visit the shop, and cook your first meal. Do them in any order.':'收一次作物，逛一逛商店，做出你的第一顿饭。顺序由你决定。',
    'Good night, Little Garden':'晚安，小小田园', 'A new morning':'新的一天',
    'The windows glow, the paths grow quiet, and the village settles beneath the stars. Tomorrow is another beginning.':'窗里亮着暖光，小路渐渐安静。村庄在星空下入睡，明天又是新的开始。',
    'The first light slips over the rooftops. The village wakes, and a new day is yours to make.':'晨光越过屋顶，村庄苏醒了。新的一天，等你慢慢安排。',
    'Shall we visit the garden?':'去菜园看看吗？', 'Loosen the soil, sow a seed, and gather your first harvest.':'松松土，播下种子，收获自己种的作物。',
    'Shall we visit the shop?':'去商店逛逛吗？', 'Buy seeds and ingredients, or sell your harvest.':'买些种子和食材，也可以卖掉收成。',
    'Ready to cook your first dinner?':'准备好做第一顿饭了吗？', 'Make a tomato and corn skillet before the day ends.':'在今天结束前，做一份番茄炒玉米。',
    'Ready to open for lunch?':'准备好开门营业了吗？', 'Check your pantry, then welcome your neighbors.':'看看食材库存，准备迎接邻居们。',
    'Someone is at the door':'有人来敲门了', 'The kitchen is closed today. There is time for coffee and a conversation.':'今天厨房休息，可以喝杯咖啡，聊聊天。',
    'A knock at the door':'一阵敲门声', 'You hear a knock. A woman in a blue work jacket is waiting outside.':'你听见敲门声。一位穿着蓝色工装的女士正在门外等候。',
    'The Day Is Done':'今天辛苦了', 'That’s enough work for today. Time to get some rest.':'今天的活儿就做到这里吧，该好好休息了。',
    'Sure':'好', 'Confirm':'确定', 'Cancel':'取消', 'Maybe later':'稍后', 'Yes':'是', 'No':'否',
    'Menu':'菜单', 'Pause':'暂停', 'Paused':'已暂停', 'Return to game':'返回游戏', 'Save':'保存', 'Load':'加载', 'End game':'结束游戏', 'End the game':'结束游戏', 'Restart':'重新开始',
    'Language':'语言', 'Start again?':'重新开始吗？', 'Start a new game from the beginning?':'要从第一天重新开始吗？',
    'Saved games':'游戏存档', 'Loading slots…':'正在读取存档……', 'Empty slot':'空槽位', 'Unreadable save':'存档无法读取', 'Overwrite':'覆盖', 'Close':'关闭',
    'Could not access saved games. Start the game with its launcher and try again.':'无法读取存档。请通过游戏启动器启动后重试。',
    'Could not save to file. Open Save slots to retry.':'存档保存失败，请打开存档菜单重试。',
    'Rest until which day?':'想休息到哪一天？', 'Meet Mara first':'请先完成与玛拉的初次见面', 'Rest for several days':'连续休息',
    'Background music':'背景音乐', 'Pause background music':'关闭背景音乐', 'Play background music':'开启背景音乐', 'Turn the page':'继续',
    'THE VILLAGE PANTRY':'村庄商店', 'Good things for the week.':'为这一周备些好东西。',
    'Bring your harvest to the counter, or stock up for the kitchen.':'把收成带来，也可以为厨房添些食材。', 'Your purse':'你的钱包',
    'Seeds for your plots':'菜园种子', 'Pantry goods':'厨房食材', 'Fresh from your garden':'菜园里的新鲜收成',
    'Keep tomatoes and corn for your next meal. Buy seeds to keep your garden growing.':'留些番茄和玉米做饭，再买些种子，让菜园继续生长。',
    'Tomato seeds':'番茄种子', 'Corn seeds':'玉米种子', 'Tomatoes':'番茄', 'Tomato':'番茄', 'Corn':'玉米', 'Farm eggs':'鸡蛋', 'Eggs':'鸡蛋', 'Egg':'鸡蛋', 'Beef':'牛肉',
    'Buy':'购买', 'Sell 1':'卖出一个', 'Leave the shop':'离开商店', 'Keep one for your first dinner.':'留一个来做第一顿饭吧。',
    'Welcome back! Seeds for the garden, or something for dinner?':'欢迎回来！买些种子，还是备点做饭的食材？',
    'Here you go. Hope you make something lovely!':'拿好啦，希望你做出一顿好饭！', 'Fresh from your garden? These look wonderful.':'刚从菜园收的？看着真新鲜。',
    'Visit notes':'来访笔记', 'Chat connection':'聊天连接', 'Mara chat settings':'玛拉聊天设置',
    'Enter your DeepSeek API key to enable live replies. It stays in the local server memory for this session; enter it again after restarting the server.':'输入 DeepSeek API 密钥，开启实时聊天。密钥仅在本次服务运行期间保存在内存中，重启服务后需要重新输入。',
    'API key':'API 密钥', 'Enter your API key to connect Mara.':'输入 API 密钥，与玛拉开始聊天。', 'Back':'返回',
    "Mara's Visit Notes":'玛拉的来访笔记', 'About Mara':'关于玛拉', 'Conversations':'聊天进度', 'Our conversations':'对话记录', 'Close notebook':'合上笔记',
    'Name':'姓名', 'Gender':'性别', 'Female':'女', 'Age':'年龄', 'Height':'身高', 'Work':'工作', 'Family':'家庭', 'History':'经历', 'Hobbies':'爱好', 'Everyday':'日常',
    'Not yet discovered':'尚未解锁', 'No introductions yet.':'还没有互相介绍。', 'No conversations yet.':'还没有对话记录。',
    'Completed':'已完成', 'In progress':'进行中', 'We have started this conversation.':'我们已经聊起了这个话题。',
    'New acquaintance':'初次见面', 'Getting acquainted':'渐渐认识', 'Familiar friends':'熟悉的朋友', 'Trusted friends':'信任的朋友', 'Close companions':'亲密的伙伴',
    'The First Coffee by the Window':'窗边的第一杯咖啡', 'After Closing':'收摊以后', 'Back by the Old Bridge':'回到旧桥边', 'The Blue Bicycle':'蓝色自行车',
    'Bicycle mechanic':'自行车修理师', 'Runs a repair shop by the old bridge':'在旧桥旁开自行车修理铺', 'Rides a blue bicycle with chipped paint':'骑一辆掉漆的蓝色自行车',
    'Takes bread to the river after work':'收摊后会带面包去河边', 'Her own bicycle bell is still broken':'自己的车铃一直没修',
    'Left at seventeen to learn bicycle repairs':'十七岁离村学修自行车', 'Returned when the shop became a showroom':'车行改成新车卖场后回到村里',
    'Earned one puncture repair fee in her first week':'开张第一周只挣到一笔补胎钱', 'Has an older sister':'有一个姐姐', 'Her blue bicycle belonged to her sister':'蓝色自行车是姐姐留下的', 'Her sister moved to the city':'姐姐搬去了城里',
    'Player':'玩家', 'Narration':'旁白', 'Continue':'继续', 'Send':'发送', 'What would you like to tell Mara?':'想和玛拉聊些什么？', 'Your reply':'你的回复',
    'Tomato & corn skillet':'番茄炒玉米', 'Tomato & Corn Stir-Fry':'番茄炒玉米', 'Tomato & eggs':'番茄炒蛋', 'Tomato & Eggs':'番茄炒蛋', 'Tomato & beef':'番茄牛肉', 'Tomato & Beef':'番茄牛肉',
    'Waiting to open':'等待开门', 'Waiting for customers':'等待顾客', 'Finishing up':'准备收工', 'Recipes':'菜谱', 'View recipes':'查看菜谱',
    'What shall we cook with?':'今天用哪些食材？', 'Each selected ingredient uses one portion. Both clocks are paused.':'每种勾选的食材消耗一份，选择期间暂停计时。', 'Confirm ingredients':'确定食材',
    'Click the board, choose your ingredients, and confirm.':'点击菜板，选择食材后确认。', 'Tap Space repeatedly to chop each ingredient. Chopped food stays on the board.':'连续按空格切菜，切好的食材会留在菜板上。',
    'The pantry is empty':'食材用完了', 'There are no ingredients for another dish. Close for today and restock at the shop.':'食材已经不够再做一道菜了，收工后去商店补货吧。',
    'Close for today':'今天收工', 'Back to the start':'返回开始界面', 'How to play':'玩法说明', 'Tap Space repeatedly · Progress falls when you stop':'连续按空格，停下时进度会回落',
    'Release to discard':'松手丢弃', 'Chopping board':'菜板', 'Pan':'锅', 'Plate':'盘子', 'Waste bin':'垃圾桶',
    'Choose ingredients or chop':'选择食材或切菜', 'Select the pan and press Space to cook':'选中锅，按空格翻炒', 'Drag cooked food to the plate':'将炒好的菜拖到盘子里',
    'Lend a hand,':'伸出手，', 'grow a little':'种出一片', 'garden.':'小菜园。', 'Till, sow and pick with one hand.':'用手势松土、播种和采摘。',
    'Camera, only for hands':'摄像头只用于识别手势', 'Nothing is recorded.':'不会录制任何内容。', 'No face data, no photos, no upload. Close the tab and it is gone.':'不收集人脸、不拍照、不上传。关闭网页后结束使用。',
    'Agree & Start Camera':'同意并开启摄像头', 'Not Now':'暂不开启', 'Getting the garden ready…':'正在准备菜园……', 'Public demo':'演示版',
    'Till':'松土', 'Sow':'播种', 'Pick':'采摘', 'TOMATOES':'番茄', 'CORN':'玉米', 'Hand / mouse':'手势 / 鼠标', 'Use hand gestures':'使用手势',
    'Side palm · sweep':'侧掌 · 横扫', 'Curl · palm down · open':'握指 · 掌心朝下 · 张开', 'Pinch · move left or right':'捏合 · 向左或右拉动',
    'Plot A':'菜地 A', 'Plot B':'菜地 B', 'Empty':'未开垦', 'Tilled':'已松土', 'Till soil':'松土', 'Sow seeds':'播种',
    'Tap an empty bed to start':'点击空地，开始种植', 'What should we grow?':'想种些什么？', 'Plant it':'播种',
    'Curl, then open palm down':'先握指，再掌心朝下张开', 'Curl your fingers, turn your palm down, then open.':'弯曲手指，掌心转向下方，再张开手掌。',
    'Now turn your palm down and open.':'现在掌心朝下，张开手掌。', 'Curl fingers':'握起手指', 'Palm down + open':'掌心朝下并张开',
    'Turn your palm sideways and sweep':'手掌侧立，左右横扫', 'Pinch, then pull left or right':'捏合后，向左或向右拉动', 'Side palm':'侧掌', 'Pinch':'捏合', 'Pull left or right':'向左或向右拉动', 'Sweep back and forth':'来回横扫',
    'Demo controls':'演示控制', 'Seedling → Unripe':'幼苗 → 生长', 'Unripe → Ripe':'生长 → 成熟', 'Ripen the current crop':'让当前作物成熟',
    '← Back to Garden':'← 返回菜园', 'Seedling':'幼苗', 'Unripe':'生长中', 'Ripe':'成熟', 'Pinch, then pull':'捏合后拉动', 'Good harvest.':'收成不错。', 'Play Again':'再玩一次'
  };
  Object.assign(words, {
    'Click story pages to continue. Finish your first dinner before the day ends.':'点击过场页面继续。请在收工前完成第一顿饭。',
    'Use the pause menu to save your progress.':'通过暂停菜单保存游戏进度。',
    'Hold and sweep':'侧立手掌，来回横扫','Choose a bed':'选择一块菜地','Tap a tilled bed':'点击已松土的菜地','Growing quietly':'作物正在慢慢生长',
    'Pinch and pull left or right to pick':'捏合手指，向左或向右拉动采摘','Pick one for this bed':'为这块地选一种种子',
    'Your crop is growing':'作物正在生长','Soil ready.':'土松好了。','Harvest complete.':'采摘完成。',
    'Hold your palm sideways and sweep your hand back and forth horizontally.':'将手掌侧立，沿水平方向来回横扫。',
    'Bring your fingertips together, then pull your hand left or right.':'捏合指尖，再把手向左或向右拉动。',
    'Wait until the crop is ready to pick.':'等作物成熟后再采摘。',
    'Keep your palm down and open…':'保持掌心朝下并张开……','Curl fingers first, then open palm down.':'先弯曲手指，再掌心朝下张开。',
    'No seeds left. Visit the shop.':'种子用完了，去商店补充吧。','Sown — waiting for the first sprout…':'已播种，等待发芽……',
    'Ripe — time to pick.':'成熟了，可以采摘啦。','Not ripe yet.':'还没成熟。','Nothing is growing right now.':'目前没有正在生长的作物。','Jumped straight to ripe.':'已直接推进到成熟。',
    'Select the board and tap Space repeatedly to chop the tomato.':'选中菜板，连续按空格切番茄。',
    'Hold and drag the egg into the pan first, then add the chopped tomato.':'先按住鸡蛋拖进锅里，再加入切好的番茄。',
    'Chop everything, then hold and drag the ingredients together into the pan.':'把食材全部切好，再按住并一起拖进锅里。',
    'Select the pan and tap Space until the cooking bar is full.':'选中锅，连续按空格，直到翻炒进度条填满。',
    'Drag the cooked dish onto a plate, then serve the first customer.':'把炒好的菜拖到盘子上，再端给第一位顾客。',
    'Choose a Save slot to keep a file copy.':'请选择存档槽位保存游戏。',
    'Progress saves on this browser.':'通过暂停菜单保存或加载游戏。',
    'Shared inventory':'共用库存','Current activity':'当前活动','Places to visit':'可去的地方',
    'Grow by Hand home':'手作田园首页',
    'Village map: shop on the left, kitchen at the top, garden on the right, riverside coffee table below left and cottage below right':'村庄地图：左侧商店，上方厨房，右侧菜园，左下河边咖啡桌，右下小屋。',
    'Mon / Wed / Fri · Garden & shop   |   Tue / Thu / Sat · Kitchen   |   Sun · Company':'周一、三、五 · 菜园和商店　|　周二、四、六 · 厨房　|　周日 · 与朋友相聚',
    'Story scene':'过场画面','Village Kitchen':'村庄厨房','A warm country kitchen':'温暖的乡村厨房',
    'API key is configured. Send a message to check the connection.':'API 密钥已设置，发送消息即可检查连接。',
    'Key saved for this session. Send a message to test live replies.':'密钥已保存，发送消息试试吧。',
    'Could not save the connection. Start the local chat service and try again.':'连接保存失败，请启动本地聊天服务后重试。',
    'Chat server is not running. Close the old game terminal and restart Start-Little-Garden.command.':'聊天服务未运行，请关闭旧后台后重新启动游戏。',
    'Close recipes':'关闭菜谱',
    'LITTLE GARDEN':'小小田园','Your First Dinner':'你的第一顿饭','Sunday with Mara':'周日与玛拉相聚',
    'Visit the garden':'去菜园','Visit the shop':'去商店','Start cooking':'开始做饭','Open the kitchen':'开门营业','Say hello':'打个招呼','Open the door':'开门',
    'Choose ingredients at the board. Hold food briefly to drag it. Menus pause the clock.':'点击菜板选择食材，稍按住食物即可拖动。打开菜单时暂停计时。',
    'An order is here. Choose ingredients at the board.':'有订单了，点击菜板选择食材。',
    'The pantry is empty. Closing early today.':'食材用完了，今天提前收工。',
    'The customer left. Your prepared food is still on the counter.':'顾客离开了，准备好的食物仍留在台面上。',
    'Keep tapping Space while chopping or cooking. Both clocks are paused while this menu is open.':'切菜和翻炒时连续按空格。打开这个菜单时暂停计时。',
    'Wait for the first customer to order.':'先等第一位顾客点菜吧。','Choose at least one ingredient.':'请至少选择一种食材。',
    'Everything is chopped. Hold and drag it into the pan.':'食材都切好了，按住并拖进锅里。','Drag the egg into the pan.':'把鸡蛋拖进锅里。',
    'Drag ingredients into the pan first.':'先把食材拖进锅里。','Add all selected ingredients before cooking.':'先把选好的食材全部放入锅里，再开始翻炒。',
    'Ready! Hold and drag the dish onto a plate.':'炒好了！按住菜肴，拖到盘子上。','Ingredients are ready. Hold and drag them together into the pan.':'食材切好了，按住并一起拖进锅里。',
    'Discarding food':'丢弃食物','Food has returned to the counter. Continue this order or prepare a new dish.':'食物已放回台面。可以继续这份订单，也可以重新做菜。',
    'Continue the order':'继续订单','Discarded. The order continues; used ingredients are not returned.':'已丢弃。订单继续，已消耗的食材不会退回。',
    'The egg is in the pan. Add the chopped ingredients.':'鸡蛋已入锅，再加入切好的食材。','Add the egg first, then the chopped ingredients.':'先放鸡蛋，再放切好的食材。',
    'Ingredients are in the pan. Select it to start cooking.':'食材已入锅，点击锅开始翻炒。','Chop everything first. If using an egg, add it to the pan first.':'先把食材切好。如果有鸡蛋，先把鸡蛋放进锅里。',
    'Plated! Hold and drag it to the first customer.':'装盘好了！按住盘子，拖给第一位顾客。','Food returned to the counter.':'食物已放回台面。',
    'Drag your dish onto a plate, then serve the first customer.':'把菜拖到盘子里，再端给第一位顾客。',
    'Mara is thinking…':'玛拉正在想怎么说……','Reply saved.':'已保存回复。','Sending…':'发送中……',
    'Your saved conversations have been restored.':'已恢复保存的对话。','Your message is saved. Check Chat connection and try again.':'你的消息已保留，请检查聊天连接后重试。',
    'Getting the kitchen ready':'正在准备厨房','Loading neighbors and ingredients…':'正在准备顾客和食材……','Some images could not load':'部分图片加载失败','Please reload the page to try again.':'请刷新页面重试。',
    'Recipes · Pauses the clock':'菜谱 · 暂停计时','A little guide to life in the village.':'村庄生活小指南。',
    'Monday, Wednesday and Friday: tend the garden and visit the shop.':'周一、周三、周五：照看菜园，逛逛商店。',
    'Tuesday, Thursday and Saturday: cook lunch for your neighbors.':'周二、周四、周六：为邻居们做午饭。','Sunday: share coffee and a conversation with Mara.':'周日：与玛拉喝咖啡、聊聊天。',
    'Garden, shop and kitchen share one pantry and one purse.':'菜园、商店和厨房共用食材库存与金币。',
    'Click story pages to continue. Your first dinner has no time limit.':'点击过场页面继续。请在收工前完成第一顿饭。','Your progress is saved in this browser.':'可通过暂停菜单将进度保存到存档槽位。',
    'Choose ingredients at the board. Tap Space to chop and cook. Hold food briefly to drag it. Chop everything before adding it to the pan, then plate and serve the first customer.':'在菜板上选择食材，按空格切菜和翻炒。稍按住食物即可拖动。食材切好后放入锅中，再装盘，端给第一位顾客。',
    'Chopping':'切菜中','Cooking':'翻炒中','Chop':'切菜','Cook':'翻炒','Ready to serve':'可以上菜',
    'PLOT IN FOCUS':'查看菜地','PLOT A':'菜地 A','PLOT B':'菜地 B','READY TO PICK':'可以采摘','TILLED':'已松土','Growing':'生长中','Mature':'成熟','Sowing':'播种中','Harvest':'收获',
    'Tap a plot to till, sow, or harvest.':'点击菜地，进行松土、播种或采摘。','Just a moment…':'稍等一下……',
    'ONE LAST PAGE':'最后一页','Close your diary for today?':'今天的手记就写到这里吗？',
    'Save your progress and look back on your harvests, meals and friendships. This game will be kept in your saved diaries.':'保存进度，回顾收成、饭菜和朋友间的点滴。这段游戏经历会保留在手记里。',
    'End & open diary':'结束并查看手记','Keep playing':'继续游戏','My village diary':'我的村庄手记','A little life, well lived':'把小日子过好','What I grew & made':'种下的，做出的',
    'I came here with a few seeds. These are the little things I made along the way.':'带着几粒种子来到这里，慢慢有了这些收获。',
    'From my garden':'菜园里的收成','Tomatoes harvested':'番茄收获数','Corn harvested':'玉米收获数','From my kitchen':'厨房里的饭菜','The first meal is still ahead of me.':'还没做出第一顿饭。',
    'The things I will remember':'想记住的事','A living & a friendship':'生计与友情','My little earnings':'我的收入','Harvest sales':'出售收成','Kitchen earnings':'餐厅收入','Total earned':'总收入','Supplies bought':'采购支出','Coins in my purse':'现有金币',
    'Starting money is not counted as earnings.':'初始金币不计入收入。','Getting to know Mara':'慢慢认识玛拉','A familiar face in the village':'村里熟悉的身影','We have yet to meet':'我们还没见过面',
    'The first coffee':'第一杯咖啡','After closing':'收摊以后','The old bridge':'旧桥','The blue bicycle':'蓝色自行车',
    'Your progress is saved. You can safely close this tab.':'进度已保存，可以关闭网页。','Save & return to start':'保存并返回开始界面',
    'Could not save your diary. Free browser storage and try again; this game is still open.':'手记保存失败，请腾出浏览器存储空间后重试，当前游戏仍保留。',
    'TILL · SOW · HARVEST AT LEAST ONE CROP':'松土 · 播种 · 至少收获一次','CHOP · COOK · PLATE':'切菜 · 翻炒 · 装盘','A LITTLE COUNTRY LIFE':'乡村日常',
    'Connected. Mara can reply now.':'已连接，可以和玛拉聊天了。','Connecting…':'连接中……'
  });

  Object.assign(words, {
    'A few seeds. A warm kitchen. A village to call home.':'播下几粒种子，做一顿热饭，在村里安个家。',
    'A letter arrives with a brass key. Your grandmother has left you her farm, cottage, and village kitchen.':'信里附着一把黄铜钥匙。奶奶把农场、小屋和村里的厨房留给了你。',
    'Good things for the week.':'备好这一周的种子和食材。','Your purse':'现有金币',
    'Keep tomatoes and corn for your next meal. Buy seeds to keep your garden growing.':'留些番茄和玉米做饭，再买些种子接着种。',
    'Here you go. Hope you make something lovely!':'拿好啦，祝你做出一顿好饭！','Chat connection':'聊天设置',
    'Getting acquainted':'逐渐熟悉','Trusted friends':'知心朋友','Close companions':'亲密好友',
    'Grow by Hand':'手势菜园','Grow with your hands':'用手势照料菜园','Camera':'摄像头','Enable Camera':'开启摄像头',
    'Camera access':'开启摄像头','Camera preview':'摄像头预览','Camera gesture tracking':'摄像头手势识别',
    'Plant, grow and harvest with your hands.':'用手势播种、照料和收获。',
    'Used only to recognize hand gestures. Video stays on this device and is never recorded or uploaded.':'摄像头仅用于识别手势。画面只在本机处理，不会录制或上传。',
    'Curl your fingers, then open':'先弯曲手指，再张开手掌','Curl · open':'握指 · 张开',
    'Pinch · pull left or right':'捏合 · 向左或右拉动','Tilling':'正在松土','Picking':'正在采摘','Harvesting':'正在采摘',
    'EMPTY':'未开垦','SEEDLING':'幼苗','GROWING':'生长中','READY':'已成熟','Ready':'已成熟',
    'Young plant next':'距离长大','Mature next':'距离成熟','Choose a seed':'选择种子',
    'Harvest Summary':'收获统计','Harvest Complete!':'收获完成！','Your garden’s harvest':'菜园收成',
    'A basket of tomatoes and corn':'一篮番茄和玉米','YOUR CHOICE':'选择活动',
    'All three complete · Rest until tomorrow':'三项体验已完成 · 休息到明天',
    'Storage is unavailable. Keep this tab open to retain progress.':'暂时无法保存，请保持页面打开，避免进度丢失。',
    'Could not access saved games. Start the game with its launcher and try again.':'存档服务暂时无法连接。请重新运行 Start-Little-Garden 启动文件，并在自动打开的新页面中重试。',
    'homemade dinner':'顿家常饭','meals served':'份餐点','meals served with care.':'份用心做好的餐点。',
    'conversations completed':'次对话已完成','personal replies shared. Every conversation brings us a little closer.':'次自由交谈。每次聊天，都让彼此更熟悉。',
    'crops harvested in total.':'份作物，都是菜园里的收获。','crops harvested':'份作物已收获','crop harvested':'份作物已收获',
    'crops':'份收成','coins in purse':'金币结余',
    'Not enough coins.':'金币不足。','Not enough seeds.':'种子不足。','No harvest to sell.':'暂时没有可出售的收成。'
  });
  Object.assign(words, {"Coffee with Mara": "和玛拉喝咖啡", "Please enable your camera to start the game.": "请先开启摄像头，再开始游戏。", "No fruit yet": "还没有果实", "No fruit yet.": "还没有果实。", "Keep pulling left or right…": "继续向左或向右拉动……", "Not ripe yet — green is still growing.": "还没成熟，青色果实仍在生长。", "Plant image unavailable": "植物图片暂时无法显示", "Saved automatically": "已自动保存", "Storage unavailable. Keep this tab open.": "暂时无法保存，请保持页面打开。", "Choose an activity": "选择活动", "Connect with Mara": "和玛拉聊天", "Live chat needs the optional local chat service. You can still enjoy the written conversations.": "自由聊天需要启动本地聊天服务。现在仍可体验已编写的剧情对话。", "This slot will be replaced. Other slots will stay as they are.": "将覆盖这个槽位中的存档，其他槽位不受影响。", "New game · Monday": "新游戏 · 周一", "Try cooking · Tuesday": "试试做饭 · 周二", "Chat with Mara": "和玛拉聊天", "What would you like to do today?": "今天想做些什么？", "Take your time. The day starts when you choose.": "慢慢选，选好活动再开始。", "Out of ingredients": "食材用完了", "Out of ingredients · Closing early": "食材用完了 · 提前收工", "A good day of cooking": "忙碌又充实的一天", "Time to put your feet up.": "该歇一歇了。", "First dinner · No time limit": "第一顿饭 · 不限时", "What else would you like to share with Mara?": "还想和玛拉聊些什么？", "You: I have an errand to run. Back soon.": "你：我出去办点事，一会儿就回来。", "Mara: All right. I will stay a little longer. See you soon.": "玛拉：好，我再坐会儿。一会儿见。", "Return to the cottage to visit the garden or shop.": "先回到地图，再选择菜园或商店。", "Where next?": "接下来去哪儿？", "Live chat needs the optional local chat service": "自由聊天需要启动本地聊天服务", "Add your API key in Mara chat settings": "请在玛拉的聊天设置中填写 API 密钥", "DeepSeek rejected the API key (401)": "API 密钥无效，请检查后重试（401）", "Insufficient DeepSeek balance (402)": "DeepSeek 账户余额不足（402）", "Too many DeepSeek requests (429)": "请求过于频繁，请稍后重试（429）", "Could not connect to DeepSeek": "暂时无法连接 DeepSeek", "The chat request timed out": "回复超时，请重试", "DeepSeek returned an empty reply": "没有收到回复，请重试", "Chat server unavailable. Restart the game using Start-Little-Garden.command": "聊天服务未启动，请重新运行游戏启动文件", "Mara is still answering another message. Please try again": "玛拉还在回复上一条消息，请稍后再试", "The reply could not be read. Please try again": "无法读取回复，请重试", "The reply was incomplete. Please try again": "回复不完整，请重试", "The chat service returned an invalid reply": "聊天服务返回了无效回复", "Mara: Seven already! Time to head home. Thank you for a lovely afternoon.": "玛拉：已经七点了！我该回家了，今天下午聊得很开心。", "You: Bye, Mara. See you next week.": "你：再见，玛拉。下周见。", "Close demo controls": "关闭演示控制", "Plot in focus": "当前菜地", "Mara by the window": "窗边的玛拉", "Open food waste bin": "打开的厨余垃圾桶", "Pauses the clock": "暂停计时", "More": "更多", "Thinking…": "正在想……", "You": "你"});
  Object.assign(words, {"Seven already! Time to head home. Thank you for a lovely afternoon.": "已经七点了！我该回家了，今天下午聊得很开心。", "Bye, Mara. See you next week.": "再见，玛拉。下周见。", "I have an errand to run. Back soon.": "我出去办点事，一会儿就回来。", "All right. I will stay a little longer. See you soon.": "好，我再坐会儿。一会儿见。", "Grow by Hand garden": "手势菜园", "Grow by Hand kitchen": "村庄厨房", "Consent": "摄像头使用说明", "Waiting customer": "等候的顾客", "First dinner · No time limit": "第一顿饭 · 19:00 收工", "Grow by Hand home": "小小田园首页"});
  Object.assign(words,{'First dinner · Closes at 19:00':'第一顿饭 · 19:00 收工','Start':'开始','Choose a slot for your new game.':'请选择新游戏的存档槽位。'});
  Object.assign(words,{'Well done!':'干得好！','You’ve successfully cooked your first meal!':'你成功完成了第一次烹饪！','All out of ingredients':'食材已经清空了','That’s all for today. Stock up on ingredients tomorrow.':'今天的营业结束，明天去准备些食材吧'});
  for(const name of ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'])words[name.toUpperCase()]=words[name];
  const controlIcons={
    'Visit notes':'▤','Chat connection':'⚙','About Mara':'▤','Conversations':'⚑','Our conversations':'▱',
    'Start a new game':'↻','Continue your game':'▶','Save slots':'▣','Save':'▣','Load':'▤','Overwrite':'▣',
    'Visit the garden':'♧','Visit the shop':'♜','Start cooking':'♨','Open the kitchen':'♨',
    'Say hello':'✋','Open the door':'☏','Leave the shop':'↶','Buy':'+','Sell 1':'−',
    'Continue':'➜','Send':'➤','Back':'↶','Close':'×','Close notebook':'×','Close recipes':'×',
    'Village map':'⌂','Recipes':'▤','How to play':'?','Back to the start':'⌂',
    'Use hand gestures':'✋','Agree & Start Camera':'◉','Plant it':'♧','Play Again':'↻','Demo controls':'⚙',
    'Confirm ingredients':'✓','Continue the order':'▶','Continue the day':'▶','Chat with Mara':'☏',
    'Garden':'♧','Shop':'♜','Close for today':'☾','End & open diary':'⏻','Keep playing':'▶',
    'Save & return to start':'▣','Background music':'♫','Pause background music':'♫','Play background music':'♫',
    'Menu':'☰','Rest until tomorrow':'☾','Rest for several days':'▦','Pause':'Ⅱ'
  };
  const controlLabels={
    notesButton:'Visit notes',chatConnectionButton:'Chat connection',nextLine:'Continue',
    returnHub:'Village map',skipDay:'Rest until tomorrow',multiRest:'Rest for several days',
    saveSlots:'Menu',recipeButton:'Recipes',btnConsent:'Agree & Start Camera',
    btnBack:'Village map',btnReplay:'Play Again',sceneNext:'Continue'
  };
  function controlPresentation(element){
    if(element.tagName!=='BUTTON'||element.dataset.pause)return;
    // Content choices and calendar dates keep their names and supporting information.
    if(element.matches('.destination,.seed-option,.plot,[data-day],[data-diary]'))return;
    const previous=attributes.get(element)||{};
    const attribute=name=>{
      const value=element.getAttribute(name),last=previous[name];
      return last&&value===last.output?last.original:value;
    };
    const label=controlLabels[element.id]||attribute('aria-label')||attribute('title')||element.textContent.trim();
    const icon=controlIcons[label];
    if(!icon)return;
    if(!element.classList.contains('smart-control')||!element.querySelector('.control-label')||element.dataset.controlLabel!==label){
      const picture=document.createElement('span');
      picture.className='control-icon';picture.setAttribute('aria-hidden','true');picture.textContent=icon;
      if(label==='Rest for several days'){picture.textContent='';picture.classList.add('calendar-symbol');}
      if(label==='Pause'){picture.textContent='';picture.classList.add('pause-symbol');}
      if(label==='Our conversations'){picture.textContent='';picture.classList.add('bubble-symbol');}
      const text=document.createElement('span');text.className='control-label';text.textContent=label;
      element.replaceChildren(picture,text);
      element.classList.add('smart-control');
      element.dataset.controlLabel=label;
    }
    element.title=label;element.setAttribute('aria-label',label);
    element.classList.toggle('compact-control',['multiRest','sceneNext','nextLine','modalClose','btnSeedMenuClose','sceneHomeButton','musicButton','restButton'].includes(element.id));
  }
  let phrasePairs = Object.entries(words).sort((a,b)=>b[0].length-a[0].length);
  const translationCache=new Map();
  function translateUncached(value) {
    if(language !== 'zh') return value;
    const trimmed=value.trim();
    if(words[trimmed])return value.replace(trimmed,words[trimmed]);
    let text=value.replace(/(\d+) coins each · (\d+) in bag/g,'每份 $1 金币 · 持有 $2 份').replace(/^(\d+) s$/,'$1 秒').replace(/Progress saved to Slot (\d+)\./g,'进度已保存到槽位 $1。').replace(/Saved to Slot (\d+)\./g,'已保存到槽位 $1。').replace(/(\d+) crops · (\d+) coins in purse/g,'收获 $1 份 · 结余 $2 金币')
      .replace(/Income and purchases are recorded from Day (\d+); earlier transactions were not saved\./g,'收支从第 $1 天开始记录，此前的交易未保存。')
      .replace(/(\d+) of 4 conversations completed/g,'已完成 $1 / 4 次对话')
      .replace(/(\d+)s · (Young plant next|Mature next)/g,(_,n,stage)=>n+' 秒后'+(stage==='Young plant next'?'长大':'成熟'));
    for(const [en,zh] of phrasePairs){
      const escaped=en.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      text=text.replace(new RegExp((/^[A-Za-z]/.test(en)?'(?<![A-Za-z])':'')+escaped+(/[A-Za-z]$/.test(en)?'(?![A-Za-z])':''),'g'),()=>zh);
    }
    return text.replace(/\bDay (\d+)/gi,'第 $1 天').replace(/\bDAY (\d+)/g,'第 $1 天')
      .replace(/\bSlot (\d+)/g,'槽位 $1').replace(/\bStock: (\d+) portions/g,'库存 $1 份')
      .replace(/(\d+) coins/g,'$1 金币').replace(/in bag (\d+)/g,'持有 $1')
      .replace(/(\d+)s to sprout/g,'$1 秒后发芽').replace(/(\d+)s to ripen/g,'$1 秒后成熟')
      .replace(/ sown — sprouts in (\d+)s\./g,'已播种，$1 秒后发芽。')
      .replace(/A happy customer! Earned (\d+) 金币\./g,'顾客很满意！获得 $1 金币。')
      .replace(/ is ready\. Next:/g,'切好了，接下来切').replace(/added to your pantry\./g,'已放入库存。')
      .replace(/Harvest sold · \+(\d+) 金币\./g,'已售出收成，获得 $1 金币。')
      .replace(/Completed: /g,'已完成：').replace(/ conversations/g,' 次对话')
      .replace(/Progress saved to 槽位 (\d+)\./g,'进度已保存到槽位 $1。').replace(/Saved to 槽位 (\d+)\./g,'已保存到槽位 $1。')
      .replace(/Choose a Save slot to keep a file copy\./g,'请选择存档槽位保存游戏。')
      .replace(/周日 (\d+)/g,'第 $1 次周日来访').replace(/\bWEEK (\d+)/g,'第 $1 周');
  }
  function translate(value){
    if(language!=='zh')return value;
    if(translationCache.has(value))return translationCache.get(value);
    const output=translateUncached(value);
    if(translationCache.size>3000)translationCache.clear();
    translationCache.set(value,output);return output;
  }
  const originals=new WeakMap();
  // Translate authored lines fully; preserve free chat while localizing speaker labels.
  function translateRecord(value) {
    if(words[value.trim()])return translate(value);
    if(language==='zh')return value.replace(/^You:\s*/, '你：').replace(/^Mara:\s*/, '玛拉：');
    return value.replace(/^你[：:]\s*/, 'You: ').replace(/^玛拉[：:]\s*/, 'Mara: ');
  }
  const attributes=new WeakMap();
  function textNode(node) {
    if(!node.parentElement || node.parentElement.closest('script,style,[data-no-translate],input,textarea'))return;
    const previous=originals.get(node);
    const original=previous && node.nodeValue===previous.output ? previous.original : node.nodeValue;
    const recorded=node.parentElement.closest('[data-dialogue-record]');
    const output=recorded ? translateRecord(original) : translate(original);
    if(node.nodeValue!==output)node.nodeValue=output;
    originals.set(node,{original,output});
  }
  function decorate(element) {
    if(element.closest('[data-no-translate]'))return;
    controlPresentation(element);
    let saved=attributes.get(element)||{};
    for(const name of ['title','aria-label','placeholder','alt']){
      if(!element.hasAttribute(name))continue;
      const value=element.getAttribute(name),last=saved[name];
      const original=last&&value===last.output?last.original:value;
      const output=translate(original);
      if(value!==output)element.setAttribute(name,output);
      saved[name]={original,output};
    }
    attributes.set(element,saved);
  }
  let observer;
  const dirty=new Set();
  const observe=()=>observer?.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder','alt']});
  function translateRoot(root){
    if(root.nodeType===3){textNode(root);return;}
    if(root.nodeType!==1||root.closest('script,style,[data-no-translate]'))return;
    if(root.matches('button,[title],[aria-label],[placeholder],[alt]'))decorate(root);
    root.querySelectorAll('button,[title],[aria-label],[placeholder],[alt]').forEach(decorate);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())textNode(walker.currentNode);
  }
  function flush(){
    observer?.disconnect();
    for(const root of dirty)if(root.isConnected)translateRoot(root);
    dirty.clear();observe();
  }
  function changed(records){
    for(const record of records){
      if(record.type==='childList'){
        // A button may have been rewritten by its controller.
        if(record.target.tagName==='BUTTON')dirty.add(record.target);
        else for(const node of record.addedNodes)dirty.add(node);
      }else dirty.add(record.target);
    }
    // MutationObserver already batches synchronous writes. Translate in this
    // microtask, before paint; waiting for rAF exposes raw English for a frame.
    if(dirty.size)flush();
  }
  function refresh(){
    if(!document.body)return;
    observer?.disconnect();dirty.clear();
    document.documentElement.lang=language==='zh'?'zh-CN':'en';
    translateRoot(document.body);observe();
  }
  function setLanguage(value){
    language=value==='zh'?'zh':'en';
    try{localStorage.setItem(storageKey,language);}catch{}
    refresh();
    for(const frame of document.querySelectorAll('iframe')){
      try{frame.contentWindow.GameUI?.setLanguage(language);}catch{}
    }
  }
  function setText(element,source){
    const output=translate(source);
    if(element.textContent!==output)element.textContent=output;
    if(element.firstChild?.nodeType===3)originals.set(element.firstChild,{original:source,output});
  }
  window.GameUI={setText,translate,translateRecord,setLanguage,refresh,get language(){return language;},addTranslations(values){Object.assign(words,values);translationCache.clear();phrasePairs=Object.entries(words).sort((a,b)=>b[0].length-a[0].length);refresh();}};
  window.addEventListener('storage',event=>{if(event.key===storageKey)setLanguage(event.newValue);});
  function start(){
    const style=document.createElement('style');
    style.textContent=`
      html[lang=zh-CN] body,html[lang=zh-CN] button,html[lang=zh-CN] input,html[lang=zh-CN] textarea,html[lang=zh-CN] p,html[lang=zh-CN] span,html[lang=zh-CN] small,html[lang=zh-CN] li,html[lang=zh-CN] label{font-family:DengXian,'Microsoft YaHei',sans-serif!important}
      html[lang=zh-CN] h1,html[lang=zh-CN] h2,html[lang=zh-CN] h3,html[lang=zh-CN] .summary-title,html[lang=zh-CN] .wordmark{font-family:SimSun,'Songti SC',serif!important;line-height:1.35}
      .calendar-symbol{position:relative;width:20px;height:19px;border:2px solid currentColor;border-radius:3px;box-sizing:border-box;margin:3px}
      .calendar-symbol:before{content:'';position:absolute;left:-2px;right:-2px;top:4px;border-top:2px solid currentColor}
      .calendar-symbol:after{content:'';position:absolute;left:3px;right:3px;top:-5px;height:6px;border-left:2px solid currentColor;border-right:2px solid currentColor}
      .pause-symbol{width:17px;height:19px;border-left:6px solid currentColor;border-right:6px solid currentColor;box-sizing:border-box;margin:3px}
      #friendship{width:max-content!important;max-width:1050px;height:auto!important;min-height:88px;gap:14px!important;padding:16px 22px!important;border-radius:18px!important;flex-wrap:wrap}
      #friendshipValue{white-space:normal!important;max-width:320px;line-height:1.4}
      #friendship button{flex-shrink:0}
      .note-tabs{position:absolute!important;left:100%!important;top:60px!important;flex-direction:column!important;flex-wrap:nowrap;width:58px!important;margin:0 0 0 8px}
      .note-tabs button{border-radius:10px!important}
      .smart-control{display:inline-flex;align-items:center;justify-content:center;gap:.4em;min-height:36px}
      .smart-control .control-icon{display:none;font-size:1.2em;line-height:1}
      .smart-control .control-label{display:inline;white-space:normal;overflow-wrap:normal}
      .compact-control .control-icon{display:inline}
      .compact-control .control-label{display:none}
      #dialoguePage{display:none!important}
      .dialog-card,#modalContent,#replyForm{container-type:inline-size}
      @container(max-width:340px){
        .smart-control:not([data-text-button]) .control-icon{display:inline}
        .smart-control:not([data-text-button]) .control-label{display:none}
        .smart-control{min-width:38px;padding-inline:10px}
      }
      .weekly-hud .smart-control .control-label{display:none}
      .weekly-hud .smart-control .control-icon{display:inline}
      @media(min-width:1800px){.weekly-hud .smart-control .control-label{display:inline;font-size:13px}}
      #friendship .smart-control .control-icon{display:inline}
      #friendship .smart-control .control-label{display:none}
      @media(min-width:1200px){
        #friendship{width:max-content!important;max-width:1050px}
        #friendship .smart-control .control-label{display:inline;font-size:17px}
      }
      #modalCard:has(.notebook){max-width:calc(100% - 180px);overflow:visible}
      #modalCard:has(.notebook) #modalContent{container-type:normal}
      .notebook{position:static;max-height:720px;overflow:auto}
      .bubble-symbol{position:relative;box-sizing:border-box;width:25px;height:19px;border:2px solid currentColor;border-radius:6px;margin:3px 0 6px}
      .note-tabs .smart-control .bubble-symbol{display:inline-block!important}
      .bubble-symbol:after{content:'';position:absolute;left:4px;bottom:-6px;width:7px;height:7px;border-left:2px solid currentColor;transform:skewY(-35deg)}
      .note-tabs{gap:8px!important}
      .note-tabs .smart-control{width:54px!important;min-width:0!important;max-width:54px!important;font-size:25px!important;min-height:54px;padding:8px!important;box-sizing:border-box}
      .note-tabs .smart-control .control-icon{display:inline-block}
      .note-tabs .smart-control .control-label{display:none}
      @media(max-width:1000px){
        .note-tabs{width:48px!important}
        .note-tabs .smart-control{width:48px!important;max-width:48px!important;font-size:22px!important}
        .note-tabs .smart-control .control-icon{display:inline}
        .note-tabs .smart-control .control-label{display:none}
      }
    `;
    document.head.append(style);
    observer=new MutationObserver(changed);
    refresh();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
