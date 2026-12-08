'use strict';
// Edit these English lines and conversation branches to customize the shopkeeper.
const SHOP_DIALOGUE = {
 welcome: ['Hey there! How’s the garden coming along? Come in — there’s always room at my counter.', 'Good to see you! Here to pick something up, or sell a little of your harvest?'],
 browse: ['Take your time. Seeds on the left, supper on the right — and good things all around.', 'Looking for something? Choose an item and I’ll tell you about it.'],
 bag: ['Let’s have a look at what you’re taking home. Your garden harvest is in there too.'],
 sell: ['Let’s see what you picked today! I pay 3 coins for every tomato or ear of corn.'],
 empty: ['An empty basket today? No worries. You’re always welcome to browse or stop for a chat.'],
 thanks: ['All packed up. Thank you kindly! Anything else catch your eye?', 'There you go! I hope it makes something wonderful.'],
 sold: ['Beautiful produce! Here’s your money. Always a pleasure trading with you.', 'Now that’s a fine harvest. Your coins are ready — thank you!'],
 short: ['A little short on coins? You can sell your garden harvest first. No rush at all.'],
 farewell: ['Take care out there! Stop by anytime — I’ll keep a place at the counter for you.', 'See you around, neighbour. May your next harvest be a good one!'],
 return: ['Back already? Wonderful! Let’s see what else you need.'],
 reset: ['A fresh start and a full basket. Welcome back, neighbour!']
};
// The automatic bubble sequence. Timings live in shop.js: 2.2 s welcome, 3.2 s thanks.
const SHOP_FLOW = {
 greeting: "Hey there! Welcome to my shop. It’s good to see you!",
 question: "What brings you in today? Would you like to buy something, or sell your harvest?",
 bought: "All packed up — here you go! Thank you for shopping with me.",
 sold: "What a lovely harvest! Here’s your money. Thank you kindly!",
 goodbye: "Take care, neighbour. Come back anytime. Goodbye!"
};
