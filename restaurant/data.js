"use strict";
const INGREDIENTS = {tomato:"Tomato",corn:"Corn",egg:"Egg",beef:"Beef"};
const RECIPES = [
 {id:"corn",name:"Tomato & corn skillet",ingredients:["tomato","corn"]},
 {id:"egg",name:"Tomato & eggs",ingredients:["tomato","egg"]},
 {id:"beef",name:"Tomato & beef",ingredients:["tomato","beef"]}
];
const THEMES = [
 {title:"The First Coffee by the Window",lines:[
 "Mara: I forgot to introduce myself. I am Mara. I run a bicycle repair shop by the old bridge. That blue bike with chipped paint outside is mine. I have ridden it for years, and it usually squeaks a little along the way.",
 "Player: So next time I hear a squeak, I will know it is you?",
 "Mara: I would not count on it. It has been quiet today. Maybe it knows I came here for a meal.",
 "(She smiles and takes a sip of coffee.)",
 "Mara: Which tires you out more, gardening or running the restaurant?"
 ]},
 {title:"After Closing",lines:[
 "(Once seated, Mara mentions that her bicycle bell still has not been fixed.)",
 "Mara: I fix other people's brakes all day, but my own bell has been broken for two months. After work, I like an evening bicycle ride. Lately I turn back at the old bridge, although there is a stretch of road I like on the other side.",
 "Mara: Sometimes, when I close early, I take some bread down to the river. Yesterday I bought a rather expensive jar of jam and made a point of bringing a spoon. When I got there, I realized the bread was still at the shop.",
 "Mara: What about you? When you have some free time on Sunday, where do you like to spend it?"
 ]},
 {title:"Back by the Old Bridge",lines:[
 "Player: You mentioned your shop by the old bridge. Did you always work here?",
 "Mara: I left the village at seventeen to learn bicycle repair at a shop in town. The owner later turned it into a showroom for new bicycles, so I came home and rented a small shop by the old bridge.",
 "Mara: In my first week, all I earned was the fee for one puncture repair. The customer came in on Saturday evening and thanked me three times. I counted those few coins twice.",
 "Mara: Do you remember when your restaurant first opened? What were you thinking after your first customer left?"
 ]},
 {title:"The Blue Bicycle",lines:[
 "(Mara looks at the blue bicycle outside, then toward the road across the old bridge.)",
 "Mara: My older sister left me that blue bike. Before she moved to the city, she lowered the saddle for me. We were still arguing that day about whether she should go. Even while she crouched down to adjust it, I was still saying things out of anger.",
 "Mara: We used to cycle across the old bridge together every Sunday. We still exchange messages now and then. Sometimes I open the dial screen to call her, then close it again.",
 "Mara: She messaged me yesterday to ask whether I had fixed the bell. I said, soon. She said, you said that last year too.",
 "(She smiles a little and draws her cup closer.)",
 "Mara: I want to ask if she would come back for a ride next week. When we cross the bridge, I can show you what it is like on the other side."
 ]}
];
const TODO_ITEMS = [
 "Monday, Wednesday and Friday: tend the garden and visit the shop.",
 "Tuesday, Thursday and Saturday: cook lunch for your neighbors.",
 "Sunday: share coffee and a conversation with Mara.",
 "Garden, shop and kitchen share one pantry and one purse.",
 "Click story pages to continue. Finish your first dinner before the day ends.",
 "Use the pause menu to save your progress."
];
const RETURN_OPENING = [
 "(Mara taps twice on the window and points to the seat beside it. Only after you wave her in does she walk around to the door.)",
 "Mara: I had a look from outside. My usual seat is still free. Can I stay for a while?",
 "Player: Of course. Coffee as usual?",
 "Mara: Yes, as usual. I brought bread today too. I checked my pockets before leaving this time. The bread was there; I nearly forgot my keys. Here, half is yours.",
 "(She breaks the bread in half and pushes one piece toward you.)"
];
const MARA_FACTS = [
 {id:"job",field:"Work",theme:0,text:"Bicycle mechanic",pattern:/bicycle repair|puncture repair|自行车修理|修自行车|给别人修|修车/i},
 {id:"shop",field:"Work",theme:0,text:"Runs a repair shop by the old bridge",pattern:/shop by the old bridge|旧桥.{0,12}(铺|店)|修理铺/i},
 {id:"bike",field:"Everyday",theme:0,text:"Rides a blue bicycle with chipped paint",pattern:/blue (?:bicycle|bike).*outside is mine|蓝.{0,5}(车|自行车)/i},
 {id:"river",field:"Hobbies",theme:1,text:"Takes bread to the river after work",pattern:/bread (?:down )?to the river|(面包.{0,12}河边|河边.{0,12}面包)/i},
 {id:"bell",field:"Everyday",theme:1,text:"Her own bicycle bell is still broken",pattern:/bell has been broken|车铃.{0,12}(坏|没修|未修)/i},
 {id:"apprentice",field:"History",theme:2,text:"Left at seventeen to learn bicycle repairs",pattern:/seventeen to learn|十七岁.{0,20}(学|修车)/i},
 {id:"return",field:"History",theme:2,text:"Returned when the shop became a showroom",pattern:/showroom.*came home|卖场.{0,30}回|车行.{0,20}改.{0,20}回/i},
 {id:"firstsale",field:"History",theme:2,text:"Earned one puncture repair fee in her first week",pattern:/first week.*puncture repair|第一周.{0,20}补胎/i},
 {id:"sister",field:"Family",theme:3,text:"Has an older sister",pattern:/my (?:older )?sister|我姐|我的姐姐|我姐姐/i},
 {id:"sisterbike",field:"Family",theme:3,text:"Her blue bicycle belonged to her sister",pattern:/blue bicycle belonged to my sister|my older sister left me that blue bike|蓝车.{0,10}(我姐|姐姐)|姐姐.{0,10}(留|蓝车)|我姐.{0,10}(留|蓝车)/i},
 {id:"sistermove",field:"Family",theme:3,text:"Her sister moved to the city",pattern:/moved to the city|(姐姐|我姐).{0,12}(搬去城|搬到城)/i}
];
