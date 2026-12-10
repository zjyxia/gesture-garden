"use strict";
const INGREDIENTS = {tomato:"Tomato",corn:"Corn",egg:"Egg",beef:"Beef"};
const RECIPES = [
 {id:"corn",name:"Tomato & corn skillet",ingredients:["tomato","corn"]},
 {id:"egg",name:"Tomato & eggs",ingredients:["tomato","egg"]},
 {id:"beef",name:"Tomato & beef",ingredients:["tomato","beef"]}
];
const THEMES = [
 {title:"The first coffee by the window",lines:[
 "Mara: I forgot to introduce myself. I am Mara. I run the bicycle repair shop by the old bridge. The blue bicycle outside is mine. I have ridden it for years, and it always squeaks a little.",
 "You: So next time I hear a squeak, I will know it is you?",
 "Mara: Perhaps! It was quiet today. Maybe it knew I was coming for lunch.",
 "(She smiles and takes a sip of coffee.)",
 "Which keeps you busier: gardening or running the kitchen?"
 ],facts:["Runs a bicycle repair shop by the old bridge","Rides a blue bicycle"]},
 {title:"After closing",lines:[
 "(Mara mentions that her own bicycle bell has been broken for two months.)",
 "When I close early, I take some bread to the river. Yesterday I bought a rather expensive jam and remembered a spoon. Only when I got there did I realise the bread was still in the shop.",
 "What about you? Where do you like to go on a free Sunday?"
 ],facts:["Takes bread to the river after work","Her bicycle bell is still broken"]},
 {title:"Back by the old bridge",lines:[
 "(Mara left the village at seventeen to learn bicycle repairs in town. When her boss turned the shop into a new bicycle showroom, she came home and rented the little shop by the old bridge.)",
 "In my first week, I earned money from just one puncture repair. It was Saturday evening. The customer thanked me three times. I counted those coins twice.",
 "Do you remember your first customer here? What were you thinking after they left?"
 ],facts:["Left at seventeen to learn bicycle repairs","Returned home when the old shop became a showroom","Earned one puncture repair fee in her first week"]},
 {title:"The blue bicycle",lines:[
 "That blue bicycle belonged to my sister. Before she moved to the city, she lowered the saddle for me. We were arguing that day. Even while she tightened the bolt, I was still saying things I did not mean.",
 "Yesterday she asked whether I had fixed the bell. I said, almost. She said that was my answer last year, too.",
 "I might ask her to come back for a ride next week. We could cross the bridge. I would love to show you the other side sometime."
 ],facts:["The blue bicycle belonged to her sister","Her sister moved to the city","Wants to invite her sister home for a ride"]}
];
const TODO_ITEMS = [
 "Monday, Wednesday and Friday: tend the garden and visit the shop.",
 "Tuesday, Thursday and Saturday: cook lunch for your neighbors.",
 "Sunday: share coffee and a conversation with Mara.",
 "Garden, shop and kitchen share one pantry and one purse.",
 "Click story pages to continue. Your first dinner has no time limit.",
 "Your progress is saved in this browser."
];
const RETURN_OPENING = [
 "(Mara taps twice on the window and points to her usual seat. You wave her in.)",
 "Mara: My usual spot is free. May I stay a little?",
 "You: Of course. Coffee as usual?",
 "Mara: As usual. I brought bread this time. I checked my pockets before leaving: remembered the bread, almost forgot my keys. Here, half for you.",
 "(She breaks the bread and slides half across the table.)"
];
const MARA_FACTS = [
 {id:"job",field:"Work",theme:0,text:"Bicycle mechanic",pattern:/bicycle repair|puncture repair/i},
 {id:"shop",field:"Work",theme:0,text:"Runs a repair shop by the old bridge",pattern:/shop by the old bridge/i},
 {id:"bike",field:"Everyday",theme:0,text:"Rides a blue bicycle",pattern:/blue bicycle outside is mine/i},
 {id:"river",field:"Hobbies",theme:1,text:"Takes bread to the river after work",pattern:/bread to the river/i},
 {id:"bell",field:"Everyday",theme:1,text:"Her own bicycle bell is still broken",pattern:/bell has been broken/i},
 {id:"apprentice",field:"History",theme:2,text:"Left at seventeen to learn bicycle repairs",pattern:/seventeen to learn/i},
 {id:"return",field:"History",theme:2,text:"Returned when the shop became a showroom",pattern:/showroom.*came home/i},
 {id:"firstsale",field:"History",theme:2,text:"Earned one puncture repair fee in her first week",pattern:/first week.*puncture repair/i},
 {id:"sister",field:"Family",theme:3,text:"Has an older sister",pattern:/my sister/i},
 {id:"sisterbike",field:"Family",theme:3,text:"Her blue bicycle belonged to her sister",pattern:/blue bicycle belonged to my sister/i},
 {id:"sistermove",field:"Family",theme:3,text:"Her sister moved to the city",pattern:/moved to the city/i}
];
