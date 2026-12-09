"use strict";
const INGREDIENTS = { tomato: "Tomato", corn: "Corn", egg: "Egg", beef: "Beef" };
const RECIPES = [
  { id:"corn", name:"Tomato & Corn Stir-Fry", ingredients:["tomato","corn"] },
  { id:"egg", name:"Tomato & Egg Stir-Fry", ingredients:["tomato","egg"] },
  { id:"beef", name:"Tomato & Beef Stir-Fry", ingredients:["tomato","beef"] }
];
const THEMES = [
  { title:"The First Coffee by the Window", lines:[
    "Mara: I forgot to introduce myself. I am Mara. I run a bicycle repair shop by the old bridge. That blue bike outside is mine. I have ridden it for years, and it usually squeaks a little along the way.",
    "Player: So next time I hear a squeak, I will know it is you?",
    "Mara: I would not count on it. It has been quiet today. Maybe it knows I came here for a meal.",
    "(She smiles and takes a sip of coffee.)",
    "Which tires you out more, gardening or running the restaurant?"
  ], facts:["Runs a bicycle repair shop by the old bridge","Rides a blue bicycle"] },
  { title:"After Closing", lines:[
    "(After sitting down, Mara mentions her bicycle bell, which has been broken for two months and is still unfixed.)",
    "Sometimes, when I close early, I take some bread down to the river. Yesterday I bought a rather expensive jar of jam and made a point of bringing a spoon. When I got there, I realized the bread was still at the shop.",
    "What about you? When you have some free time on Sunday, where do you like to spend it?"
  ], facts:["Likes taking bread to the river when she closes early","Her bicycle bell has been broken for two months"] },
  { title:"Back by the Old Bridge", lines:[
    "(Mara talks about leaving the village at seventeen to learn bicycle repair at a shop in town. When the owner turned it into a showroom for new bicycles, she came back and rented a little shop by the old bridge.)",
    "In my first week, all I earned was the fee for one puncture repair. The customer came in on Saturday evening and thanked me three times. I counted those few coins twice.",
    "Do you remember when your restaurant first opened? What were you thinking after your first customer left?"
  ], facts:["Left the village at seventeen to learn bicycle repair in town","Returned to open her shop when the bicycle shop switched to selling new bikes","Earned only one puncture repair fee in her first week"] },
  { title:"The Blue Bicycle", lines:[
    "My older sister left me that blue bike. Before she moved away, she lowered the saddle for me. We were still arguing that day. Even while she crouched down to adjust it, I was still saying things out of anger.",
    "She messaged me yesterday to ask whether I had fixed the bell. I said, soon. She said, you said that last year too.",
    "I want to ask if she would come back for a ride next week. When we cross the bridge, I can show you what it is like on the other side."
  ], facts:["The blue bicycle originally belonged to her older sister","The sisters argued over her sister's decision to move to the city","Wants to invite her sister back for a ride"] }
];
const TODO_ITEMS = [
  "Dish prices and earnings are pending. Coins currently stay at 1000.",
  "Gardening and shopping scenes are awaiting connection. Inventory is not replenished automatically.",
  "The final morning-menu timing rule is pending. Time is currently paused.",
  "A background music file is still needed.",
  "Mara's opening-day visit frequency, food preferences, and forms of address are pending.",
  "Improvised dishes and the dragged plate still use code-drawn effects.",
  "Mara's opening-day visits and ordering rules are pending."
];

// Authored returning-visit opening from the latest dialogue document.
const RETURN_OPENING = [
  "(Mara taps twice on the window and points to the seat beside it. Only after you wave her in does she walk around to the door.)",
  "Mara: I had a look from outside. My usual seat is still free. Can I stay for a while?",
  "Player: Of course. Coffee as usual?",
  "Mara: Yes, as usual. I brought bread today too. I checked my pockets before leaving this time. The bread was there; I nearly forgot my keys. Here, half is yours.",
  "(She breaks the bread in half and pushes one piece toward you.)"
];
// Chinese patterns preserve recognition of already-saved dialogue.
// New AI replies reveal facts through validated disclosures, not keyword guesses.
const MARA_FACTS = [
 {id:"job",field:"Occupation",theme:0,text:"Bicycle mechanic",pattern:/自行车.{0,8}(修理|维修)|修车(铺|店|师|行)|我.{0,8}(补胎|调刹车)/},
 {id:"shop",field:"Occupation",theme:0,text:"Runs a repair shop by the old bridge",pattern:/旧桥.{0,12}(铺|店|修车)/},
 {id:"bike",field:"Daily life",theme:0,text:"Rides a blue bicycle",pattern:/蓝.{0,6}车.{0,12}(我的|我骑|骑了)|我.{0,8}(蓝车|蓝色.{0,3}车)/},
 {id:"river",field:"Interests",theme:1,text:"Likes taking bread to the river after closing",pattern:/(我|她).{0,25}(面包.{0,12}河边|河边.{0,12}面包)/},
 {id:"bell",field:"Daily life",theme:1,text:"Has not fixed her own bicycle bell yet",pattern:/(自己|我的|我那|车铃).{0,20}(车铃.{0,12}(没|坏)|没修|坏了两个月)/},
 {id:"apprentice",field:"Background",theme:2,text:"Left the village at seventeen to learn bicycle repair in town",pattern:/(十七|17).{0,25}(学|车行|修车)|镇上.{0,15}(学修车|学徒)/},
 {id:"return",field:"Background",theme:2,text:"Returned to open her shop when the bicycle shop switched to selling new bikes",pattern:/(车行|老板).{0,30}(新车|卖场).{0,30}(回|租)/},
 {id:"firstsale",field:"Background",theme:2,text:"Earned only one puncture repair fee in her first week",pattern:/开张第一周.{0,20}(补胎|一笔)/},
 {id:"sister",field:"Family",theme:3,text:"Has an older sister",pattern:/我(姐|的姐姐)|姐姐.{0,12}(留下|留给|搬走)/},
 {id:"sisterbike",field:"Family",theme:3,text:"The blue bicycle originally belonged to her older sister",pattern:/蓝车.{0,15}(姐|留下)|姐姐.{0,15}(蓝车|留给我的车)/},
 {id:"sistermove",field:"Family",theme:3,text:"Her older sister moved to the city",pattern:/姐.{0,15}(搬去城|搬到城)/}
];
// Facts actually stated by each authored line; theme and line indices stay stable.
const THEME_FACT_IDS = [
  [["job","shop","bike"], [], [], [], []],
  [["bell"], ["river"], []],
  [["apprentice","return"], ["firstsale"], []],
  [["sister","sisterbike"], [], []]
];
