"use strict";

const $ = (id) => document.getElementById(id);
const STORE = new URLSearchParams(location.search).get("test") === "1" ? "gesture-garden-restaurant-test" : "gesture-garden-restaurant-v1";
const weeklyMode = new URLSearchParams(location.search).get("weekly") === "1";
const asset = (name) => name === "intro" ? "assets/mara-door.webp" : `assets/${name}.png`;
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const customerTypes = ["woman1", "man", "woman2"];
const positions = [
  { left:520, top:90, width:650, height:975 },
  { left:290, top:155, width:560, height:840 },
  { left:140, top:210, width:480, height:720 }
];
const eyeClips = { woman1:"inset(12.2% 42% 85.5% 44%)", man:"inset(11.1% 43% 86.3% 44%)", woman2:"inset(10.5% 42% 86.4% 42%)" };
let activeSlot = null;
let slotDay = 1;
let state = null;
let modalType = null;
let recipeIndex = 0;
let drag = null;
let down = null;
let pointer = { x:0, y:0 };
let savedAt = 0;
let sequence = null;
let selectedStation = null;
let lastFrame = performance.now();
let toastUntil = 0;
let weeklySkipRequested = false;
let weeklyReady = false;
let weeklyStartPending = false;
const customerNodes = new Map();

function resize() {
  const scale = Math.min(innerWidth / 1671, (innerHeight - (weeklyMode ? 0 : 48)) / 941);
  $("viewport").style.width = `${1671 * scale}px`;
  $("viewport").style.height = `${941 * scale}px`;
  $("stage").style.transform = `scale(${scale})`;
}
addEventListener("resize", resize);
resize();

function freshState(day) {
  return {
    version:1, day, seconds:0, phase:"morning", activity:null,
    inventory:day === 1 ? {tomato:3,corn:3,egg:0,beef:0} : {tomato:10,corn:10,egg:10,beef:10}, money:1000,
    queue:[], nextId:1, spawnElapsed:0, served:0, failed:0, events:[],
    order:null, remaining:17, round:emptyRound(), progress:0, work:null,
    config:null, metMara:false, completed:[], theme:null, line:0,
    visitedDay:null, replies:[], dialogueHistory:[], maraTurns:[], stopReason:null
  };
}
function emptyRound() {
  return { selected:[], board:[], cut:[], eggTable:false, pan:[], cooked:false, plate:null };
}
function save() {
  if (!state) return;
  if (weeklyMode) {
    try { if (window.parent !== window) window.parent.WeeklyGame?.syncRestaurant({inventory:state.inventory,money:state.money,served:state.served,kitchen:state}); } catch {}
    return;
  }
  if (!activeSlot) return;
  try {
    localStorage.setItem(`${STORE}-slot-${activeSlot}`, JSON.stringify(state));
    setHudText("saveStatus","Saved automatically");
  } catch {
    setHudText("saveStatus","Storage unavailable. Keep this tab open.");
  }
}
function readSave(slot=activeSlot) {
  try {
    const data = JSON.parse(localStorage.getItem(slot ? `${STORE}-slot-${slot}` : STORE));
    if (data?.version === 1 && data.inventory && Array.isArray(data.queue)) {
      data.maraTurns ??= [];
      if(!data.noteHistory) {
        data.legacyNotes=true;
        data.noteHistory=[...(data.dialogueHistory||[]).map(e=>({...e,text:/^(\(|You: |Mara: )/.test(e.text)?e.text:`Mara: ${e.text}`})), ...data.maraTurns.flatMap(e=>[{day:e.day,text:`You: ${e.text}`},{day:e.day,text:`Mara: ${e.reply}`}]),...(data.replies||[]).filter(e=>!data.maraTurns.some(t=>t.day===e.day&&t.text===e.text)).map(e=>({day:e.day,text:`You: ${e.text}`}))].sort((a,b)=>a.day-b.day);
      }
      if(data.config) data.config={spawn:4,cutHits:7,cookHits:10,decay:15,discard:"continue",shortage:"available"};
      syncMaraKnowledge(data);
      return data;
    }
  } catch { /* A missing or invalid save leaves the entry screen available. */ }
  return null;
}
function hint(text, duration = 3) {
  setHudText("hint",text);
  toastUntil = performance.now() + duration * 1000;
}
function showModal(type, html) {
  cancelDrag();
  modalType = type;
  $("modalContent").innerHTML = html;
  $("modalClose").classList.toggle("hidden", !["notes","recipe","ingredients","todos","settings"].includes(type));
  $("modal").classList.remove("hidden");
}
function closeModal() {
  modalType = null;
  $("modal").classList.add("hidden");
  $("stage").focus();
}
function activitySwitchButton() {
  return `<button type="button" class="activity-icon" data-action="activity-choice" aria-label="Choose an activity"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 10h20m-6-6 6 6-6 6M25 23H5m6-6-6 6 6 6"/></svg><span class="tooltip">Choose an activity</span></button>`;
}
function button(label, action, primary = false) {
  return `<button type="button" data-action="${action}" class="${primary ? "primary" : ""}">${label}</button>`;
}

$("chatConnectionButton").onclick=apiSettings;
async function apiSettings() {
  if(location.protocol==="file:") {
    showModal("settings",`<h2>Connect with Mara</h2><p>Live chat needs the optional local chat service. You can still enjoy the written conversations.</p><div class="actions">${button("Back","close")}</div>`);
    return;
  }
  showModal("settings",`<h2>Mara chat settings</h2><p>Enter your DeepSeek API key to enable live replies. It stays in the local server memory for this session; enter it again after restarting the server.</p><form id="keyForm"><label class="field">API key<input id="apiKey" type="password" autocomplete="off" required maxlength="500"></label><p id="keyStatus" role="status"></p><div class="actions"><button class="primary" data-text-button>Save</button>${button("Back","close")}</div></form>`);
  fetch('/api/health').then(r=>r.ok?r.json():Promise.reject()).then(info=>{
    if(info.app!=='little-garden'||!info.chat)throw Error();
    $('keyStatus').textContent=info.configured?'API key is configured. Send a message to check the connection.':'Enter your API key to connect Mara.';
  }).catch(()=>{$('keyStatus').textContent='Chat server is not running. Close the old game terminal and restart Start-Little-Garden.command.';});
  $("keyForm").onsubmit=async event=>{
    event.preventDefault();
    const input=$("apiKey"), key=input.value.trim(), status=$("keyStatus");
    const submit=event.target.querySelector("button");submit.disabled=true;
    try {
      const response=await fetch("/api/config/key",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key})});
      const result=await response.json();
      if(!response.ok || !result.saved) throw Error();
      input.value="";status.textContent="Key saved for this session. Send a message to test live replies.";
    } catch {status.textContent="Could not save the connection. Start the local chat service and try again.";}
    finally {submit.disabled=false;}
  };
}
function slotMenu(mode,day=1) {
  save();slotDay=day;
  showModal("slots",`<h2>${mode==="load"?"Load game":"Choose a save slot"}</h2>${[1,2,3].map(i=>{
    const data=readSave(i);
    return `<div class="note-entry"><strong>Slot ${i}</strong><p>${data?`Day ${data.day} · ${data.served} orders served` : "Empty slot"}</p>${mode==="load" ? (data?button("Load",`load-slot-${i}`):"") : button(data?"Use this slot (replace)":"Start",`choose-slot-${i}`)}</div>`;
  }).join("")}<div class="actions">${button("Back","home")}</div>`);
}
function chooseSlot(slot) {
  const action="new-confirm-";
  if(readSave(slot)) return showModal("overwrite",`<h2>Replace slot ${slot}?</h2><p>This slot will be replaced. Other slots will stay as they are.</p><div class="actions">${button("Replace save",action+slot)}${button("Cancel","home")}</div>`);
  finishSlot(slot);
}
function finishSlot(slot) {
  save();sequence=null;cancelDrag();activeSlot=slot;
  begin(slotDay);
}
function showHome() {
  if(weeklyMode) {save();window.parent.WeeklyGame.returnHome();return;}
  save();
  showModal("home",`<h1>A day in the kitchen</h1><div class="actions">${button("Load game","load-slots",true)}${button("New game · Monday","new-week")}${button("Try cooking · Tuesday","new-cook")}${button("Meet Mara · Sunday","new-chat")}</div><div class="actions">${button("Mara chat settings","api-settings")}${button("How to play","todos")}</div>`);
}
function begin(day) {
  state = freshState(day);
  customerNodes.clear();
  $("customers").replaceChildren();
  closeModal();
  morning();
}
function weekday() { return ((state.day - 1) % 7) + 1; }
function clockText() {
  if(weeklyMode && window.parent.WeeklyGame?.clock)return window.parent.WeeklyGame.clock;
  const minutes = 600 + Math.floor(state.seconds / 10) * 30;
  return `${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][weekday() - 1]} ${String(Math.floor(minutes / 60)).padStart(2,"0")}:${String(minutes % 60).padStart(2,"0")}`;
}
function morning() {
  state.phase = "morning";
  state.activity = null;
  state.seconds = 0;
  state.queue = [];
  state.order = null;
  state.round ??= emptyRound();
  state.work = null;
  state.progress = 0;
  state.stopReason = null;
  renderScene();
  if (state.day === 7 && !state.metMara) {
    startIntro();
    return;
  }
  const day = weekday();
  let choices;
  if ([2,4,6].includes(day)) {
    choices = button("Open for lunch","open",true) + button("Stay closed today","next-day");
  } else {
    choices = button("Visit the garden","farm") + button("Visit the shop","shop");
    if (day === 7) choices += button("Chat with Mara","chat",true);
    else choices += button("Rest until tomorrow","next-day");
  }
  showModal("morning", `<h2>${clockText()}</h2><p>What would you like to do today?</p><div class="actions">${choices}</div><p class="muted">Take your time. The day starts when you choose.</p>`);
  save();
}
function nextDay() {
  if(weeklyMode) { endDay(); return; }
  closeModal();
  cancelDrag();
  sequence = null;
  state.day++;
  morning();
}

function showConfig() {
  state.config={spawn:4,cutHits:7,cookHits:10,decay:15,discard:"continue",shortage:"available"};
  startCooking();
  return;
}

function startCooking() {
  closeModal();
  state.phase = "cooking";
  state.activity = "cooking";
  state.spawnElapsed = 0;
  addCustomer();
  renderScene();
  hint("Choose ingredients at the board. Hold food briefly to drag it. Menus pause the clock.", 6);
  save();
}
function availableRecipes() {
  const r=state.round;
  const prepared=[r.plate||[], r.pan, [...r.board,...(!r.cooked?r.pan:[]),...(r.eggTable?["egg"]:[])]];
  return RECIPES.filter(recipe => recipe.ingredients.every(item=>state.inventory[item]>=1) || prepared.some(items=>recipeFor(items)?.id===recipe.id));
}
function resetEmptyWorktop() {
  const r=state.round;
  if(!r.board.length&&!r.eggTable&&!r.pan.length&&!r.plate) state.round=emptyRound();
}
function addCustomer() {
  if(weeklyMode && window.parent.WeeklyGame.activity==="tutorial" && state.queue.length) return;
  if (state.queue.length >= 3 || state.seconds >= 160 || state.stopReason || !availableRecipes().length) return;
  const id = state.nextId++;
  state.queue.push({id, type:customerTypes[(id - 1) % 3], status:"waiting", move:0.9, exit:0});
}
function assignOrder() {
  if (state.order || !state.queue.length || state.queue[0].move > 0 || state.queue[0].status !== "waiting") return;
  const choices = availableRecipes();
  if (!choices.length) {
    handleShortage();
    return;
  }
  state.order = weeklyMode && window.parent.WeeklyGame.activity==="tutorial" ? "corn" : choices[Math.floor(Math.random() * choices.length)].id;
  const customer = state.queue[0];
  if (customer.characterId === "mara") {
    state.events.push({day:state.day, customerId:"mara", orderId:customer.id,
      recipe:state.order, outcome:"ordered"});
  }
  state.remaining = 17;
  hint("An order is here. Choose ingredients at the board.");
  save();
}
function handleShortage() {
  if (state.stopReason) return;
  state.stopReason = "Out of ingredients";
  for (const customer of state.queue) {customer.status="neutral";customer.exit=1;}
  endDay();
}
function resolveOrder(success, reason = "wrong_dish") {
  if (!state.order || !state.queue.length) return;
  const servedRecipe=state.order;
  const customer = state.queue[0];
  customer.status = success ? "happy" : "sad";
  customer.exit = 1.6;
  const visit = customer.characterId === "mara" && state.events.findLast((entry) =>
    entry.day === state.day && entry.customerId === "mara" && entry.orderId === customer.id);
  if (visit) Object.assign(visit, {success, outcome:success ? "served" : reason});
  else state.events.push({day:state.day, recipe:state.order, success});
  if (success) {
    state.served++;
    if(!(weeklyMode && window.parent.WeeklyGame.activity==="tutorial")) state.money += ({corn:8,egg:7,beef:10}[servedRecipe] || 7);
  }
  else state.failed++;
  if(success && weeklyMode && window.parent.WeeklyGame.activity==="tutorial") {state.order=null; save();endDay();return;}
  state.order = null;
  // Customer lifecycle never deletes workstation food.
  cancelDrag();
  renderFoods();
  hint(success ? `A happy customer! Earned ${({corn:8,egg:7,beef:10}[servedRecipe]||7)} coins.` : "The customer left. Your prepared food is still on the counter.", 3);
  save();
}
function endDay(confirmed=false) {
  cancelDrag();
  state.phase = "ended";
  state.work = null;
  const firstMeal=weeklyMode && window.parent.WeeklyGame.activity==="tutorial" && state.served>0;
  if(!confirmed && (firstMeal || state.stopReason==="Out of ingredients")){
    stopFrying();
    showModal("service-notice",`<h2>${firstMeal?'Well done!':'All out of ingredients'}</h2><p>${firstMeal?"You’ve successfully cooked your first meal!":"That’s all for today. Stock up on ingredients tomorrow."}</p><div class="actions">${button("Sure","confirm-service-end",true)}</div>`);
    save();return;
  }
  closeModal();
  if (weeklyMode) {
    save();
    try { if (window.parent !== window) window.parent.WeeklyGame?.finishRestaurant(weeklySkipRequested); } catch {}
    weeklySkipRequested=false;
    return;
  }
  showModal("end", `<h2>${state.stopReason === "Out of ingredients" ? "Out of ingredients · Closing early" : "A good day of cooking"}</h2>
    <p>Time to put your feet up.</p><p class="muted">Orders served: ${state.served}. Missed orders: ${state.failed}.</p><div class="actions">${button("Rest until tomorrow","next-day",true)}</div>`);
  save();
}

function recipeModal(index = null) {
  if (!state || state.phase !== "cooking") return;
  if (index === null) recipeIndex = Math.max(0, RECIPES.findIndex((r) => r.id === state.order));
  else recipeIndex = (index + RECIPES.length) % RECIPES.length;
  const recipe = RECIPES[recipeIndex];
  const steps = ["Click the board, choose your ingredients, and confirm.", "Tap Space repeatedly to chop each ingredient. Chopped food stays on the board."];
  if (recipe.id === "egg") {
    steps[1] = "Select the board and tap Space repeatedly to chop the tomato.";
    steps.push("Hold and drag the egg into the pan first, then add the chopped tomato.");
  } else steps.push("Chop everything, then hold and drag the ingredients together into the pan.");
  steps.push("Select the pan and tap Space until the cooking bar is full.", "Drag the cooked dish onto a plate, then serve the first customer.");
  showModal("recipe", `<img class="recipe-photo" src="${asset(`dish-${recipe.id}`)}" alt="${recipe.name}"><h2>${recipe.name}</h2><p>${recipe.ingredients.map((x) => `${INGREDIENTS[x]} × 1`).join("　")}</p><ol class="steps">${steps.map((x) => `<li>${x}</li>`).join("")}</ol><p class="muted">Keep tapping Space while chopping or cooking. Both clocks are paused while this menu is open.</p><div class="actions">${button("←","prev-recipe")}${button("→","next-recipe")}${button("Close recipes","close",true)}</div>`);
}
function ingredientModal() {
  if (!state.order) return hint("Wait for the first customer to order.");
  const round = state.round;
  if (round.board.length || round.eggTable) {
    selectBoard();
    return;
  }
  showModal("ingredients", `<h2>What shall we cook with?</h2><p class="muted">Each selected ingredient uses one portion. Both clocks are paused.</p><form id="ingredientForm"><div class="ingredients">${Object.entries(INGREDIENTS).map(([key,name]) => `<label class="ingredient"><img src="${asset(key)}" alt="${name}"><input type="checkbox" name="item" value="${key}" ${state.inventory[key] < 1 ? "disabled" : ""}> ${name}<span>Stock: ${state.inventory[key]} portions</span></label>`).join("")}</div><div class="actions"><button class="primary">Confirm ingredients</button>${button("Cancel","close")}</div></form>`);
  $("ingredientForm").onsubmit = (event) => {
    event.preventDefault();
    const items = new FormData(event.target).getAll("item");
    if (!items.length) return hint("Choose at least one ingredient.");
    if (items.some((item) => state.inventory[item] < 1)) return;
    for (const item of items) state.inventory[item]--;
    Object.assign(state.round,{selected:items,board:items.filter(item=>item!=="egg"),cut:[],eggTable:items.includes("egg")});
    closeModal();
    selectBoard();
    renderFoods();
    save();
  };
}
function selectBoard() {
  selectedStation="board";
  const uncut = state.round.board.find((item) => !state.round.cut.includes(item));
  state.work = uncut ? "cut" : null;
  if (!uncut) hint(state.round.board.length ? "Everything is chopped. Hold and drag it into the pan." : "Drag the egg into the pan.");
  updateWork();
}
function selectPan() {
  selectedStation="pan"; updateWork();
  if (!state.order) return;
  const round = state.round;
  if (!round.pan.length) return hint("Drag ingredients into the pan first.");
  if (round.board.length || round.eggTable) return hint("Add all selected ingredients before cooking.");
  if (round.cooked) return hint("Ready! Hold and drag the dish onto a plate.");
  state.work = "cook";
  state.progress = 0;
  updateWork();
}
function onSpace(event) {
  if (event.code !== "Space" || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (!state || state.phase !== "cooking" || modalType || !state.work || drag) return;
  event.preventDefault();
  if (event.repeat) return;
  const hits = state.work === "cut" ? state.config.cutHits : state.config.cookHits;
  kitchenSound(state.work === "cut" ? "chop" : "fry");
  state.progress += 100 / hits;
  if (state.progress >= 99.999) {
    if (state.work === "cut") {
      const item = state.round.board.find((x) => !state.round.cut.includes(x));
      if (item) state.round.cut.push(item);
      state.progress = 0;
      const next = state.round.board.find((x) => !state.round.cut.includes(x));
      if (next) hint(`${INGREDIENTS[item]} is ready. Next: ${INGREDIENTS[next]}.`);
      else {
        state.work = null;
        hint("Ingredients are ready. Hold and drag them together into the pan.");
      }
    } else {
      state.round.cooked = true;
      state.work = null;
      state.progress = 0;
      hint("Ready! Hold and drag the dish onto a plate.");
    }
    renderFoods();
    save();
  }
  updateWork();
}
addEventListener("keydown", onSpace);
function updateWork() {
  if (!state) return;
  $("board").classList.toggle("selected", selectedStation === "board");
  $("pan").classList.toggle("selected", selectedStation === "pan");
  $("plate").classList.toggle("selected", selectedStation === "plate");
  $("progressPanel").classList.toggle("hidden", !state.work);
  const item = state.round.board.find((x) => !state.round.cut.includes(x));
  setHudText("progressLabel",state.work === "cut" ? `Chopping ${INGREDIENTS[item] || ""}` : "Cooking");
  $("workProgress").value = state.progress;
}
function recipeFor(items) {
  return RECIPES.find((recipe) => recipe.ingredients.length === items.length && recipe.ingredients.every((x) => items.includes(x))) || null;
}
function foodMarkup(items, mode) {
  if (mode === "cooked") {
    const recipe = recipeFor(items);
    if (recipe) return `<img src="${asset(`dish-${recipe.id}`)}" alt="${recipe.name}">`;
  }
  return items.map((item) => `<img class="${items.length > 1 ? "part" : ""}" src="${asset(item === "egg" && mode !== "raw" ? "egg-pan" : item + (mode === "raw" ? "" : "-cut"))}" alt="${INGREDIENTS[item]}">`).join("");
}
function makeFood(id, items, mode, box, extra = "") {
  const element = document.createElement("div");
  element.className = `food ${extra}`;
  element.dataset.food = id;
  Object.assign(element.style, {left:`${box[0]}px`,top:`${box[1]}px`,width:`${box[2]}px`,height:`${box[3]}px`});
  element.innerHTML = foodMarkup(items, mode);
  element.setAttribute("aria-label", `${items.map((x) => INGREDIENTS[x]).join(", ")} · Hold to drag`);
  $("foods").append(element);
}
function renderFoods() {
  $("foods").replaceChildren();
  if (!state) return;
  const round = state.round;
  round.board.forEach((item,index) => {
    const width = round.board.length > 2 ? 95 : 130;
    makeFood(`board-${item}`, [item], round.cut.includes(item) ? "cut" : "raw", [55 + index * (width - 8),745,width,88]);
  });
  if (round.eggTable) makeFood("egg",["egg"],"raw",[395,756,78,91]);
  if (round.pan.length) {
    const mode = round.cooked ? "cooked" : "cut";
    const dark = round.cooked && !recipeFor(round.pan) ? "dark" : "";
    makeFood("pan",round.pan,mode,[915,642,190,66],dark);
  }
  if (round.plate) makeFood("plate",round.plate,"cooked",[551,716,144,67],recipeFor(round.plate) ? "" : "dark");
  updateWork();
}
function localPoint(event) {
  const rect = $("stage").getBoundingClientRect();
  return {x:(event.clientX-rect.left)*1671/rect.width,y:(event.clientY-rect.top)*941/rect.height};
}
function inside(point, box) {
  return point.x >= box[0] && point.x <= box[0]+box[2] && point.y >= box[1] && point.y <= box[1]+box[3];
}
function startDrag() {
  if (!down || modalType || state.phase!=="cooking") return;
  const id = down.element.dataset.food;
  const round = state.round;
  let items;
  let mode;
  if (id.startsWith("board-")) {
    items = [...round.board];
    mode = items.every((x) => round.cut.includes(x)) ? "cut" : "raw";
  } else if (id === "egg") { items = ["egg"]; mode = "raw"; }
  else if (id === "pan") { items = [...round.pan]; mode = round.cooked ? "cooked" : "cut"; }
  else { items = [...round.plate]; mode = "cooked"; }
  drag = {id,items,mode,element:document.createElement("div")};
  drag.element.className = `food dragging ${id === "plate" ? "plated" : ""} ${mode === "cooked" && !recipeFor(items) ? "dark" : ""}`;
  drag.element.style.width = "180px";
  drag.element.style.height = "100px";
  drag.element.innerHTML = foodMarkup(items,mode);
  $("stage").append(drag.element);
  for (const node of $("foods").children) {
    if (node.dataset.food === id || (id.startsWith("board-") && node.dataset.food.startsWith("board-"))) node.style.visibility="hidden";
  }
  moveDrag();
}
function moveDrag() {
  if (!drag) return;
  drag.element.style.left = `${pointer.x-90}px`;
  drag.element.style.top = `${pointer.y-55}px`;
  $("trash").classList.toggle("over",inside(pointer,[1305,744,275,125]));
}
function cancelDrag() {
  down = null;
  if (drag) drag.element.remove();
  drag = null;
  $("trash").classList.remove("over");
  for (const node of $("foods").children) node.style.visibility="visible";
}
function dropFood() {
  if (!drag) return;
  const {id,items,mode} = drag;
  const round = state.round;
  if (inside(pointer,[1305,744,275,125])) {
    if (state.config.discard === "pending") {
      cancelDrag();
      showModal("pending", `<h2>Discarding food</h2><p>Food has returned to the counter. Continue this order or prepare a new dish.</p><div class="actions">${button("Continue the order","close")}</div>`);
      return;
    }
    const discarded = drag.element;
    discarded.style.left = "1350px";
    discarded.style.top = "755px";
    discarded.classList.add("discarding");
    drag = null;
    down = null;
    if (id.startsWith("board-")) { round.board=[]; round.cut=[]; }
    else if (id === "egg") round.eggTable=false;
    else if (id === "pan") { round.pan=[]; round.cooked=false; }
    else round.plate=null;
    state.work=null;
    state.progress=0;
    if (!round.board.length && !round.eggTable && !round.pan.length && !round.plate) state.round=emptyRound();
    setTimeout(() => { discarded.remove(); $("trash").classList.remove("over"); },320);
    hint("Discarded. The order continues; used ingredients are not returned.");
  } else if (inside(pointer,[880,625,270,140])) {
    if (id === "egg" && !round.pan.length) {
      round.eggTable=false;
      round.pan.push("egg");
      kitchenSound("egg");
      hint("The egg is in the pan. Add the chopped ingredients.");
    } else if (id.startsWith("board-") && mode === "cut" && !round.cooked) {
      if (round.eggTable) hint("Add the egg first, then the chopped ingredients.");
      else {
        round.pan.push(...items);
        round.board=[];
        round.cut=[];
        hint("Ingredients are in the pan. Select it to start cooking.");
      }
    } else hint("Chop everything first. If using an egg, add it to the pan first.");
    cancelDrag();
  } else if (inside(pointer,[525,710,200,150]) && id === "pan" && round.cooked && !round.plate) {
    round.plate=[...items];
    round.pan=[];
    round.cooked=false;
    cancelDrag();
    hint("Plated! Hold and drag it to the first customer.");
  } else if (inside(pointer,[700,140,350,405]) && id === "plate" && state.order) {
    const result = recipeFor(items);
    round.plate=null;
    resetEmptyWorktop();
    cancelDrag();
    resolveOrder(result?.id === state.order);
  } else {
    cancelDrag();
    hint("Food returned to the counter.");
  }
  resetEmptyWorktop();
  renderFoods();
  save();
}
$("stage").addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !state || state.phase !== "cooking" || modalType) return;
  const element = event.target.closest(".food");
  if (!element) return;
  event.preventDefault();
  pointer = localPoint(event);
  down = {element,time:performance.now()};
  $("stage").setPointerCapture(event.pointerId);
});
$("stage").addEventListener("pointermove", (event) => { pointer=localPoint(event); moveDrag(); });
$("stage").addEventListener("pointerup", () => {
  if (drag) dropFood();
  else if (down?.element.dataset.food.startsWith("board-")) selectBoard();
  else if (down?.element.dataset.food === "pan") selectPan();
  down=null;
});
$("stage").addEventListener("pointercancel",cancelDrag);
addEventListener("blur",cancelDrag);

function renderScene() {
  if (!state) return;
  const chat = state.activity === "chat";
  const intro = state.phase === "intro";
  $("stage").classList.toggle("intro",intro);
  $("stage").classList.toggle("chat-scene",chat);
  $("background").src=asset(intro ? "intro" : chat ? "chat" : "kitchen");
  $("counter").classList.toggle("hidden",chat || intro);
  $("customers").classList.toggle("hidden",state.activity !== "cooking");
  $("mara").classList.toggle("hidden",!chat);
  $("maraBlink").classList.add("hidden");
  $("order").classList.toggle("hidden",chat || intro);
  $("recipeButton").classList.toggle("hidden",chat || intro);
  $("friendship").classList.toggle("hidden",!chat);
  $("dialogue").classList.toggle("hidden",!chat && !sequence);
  $("workstations").classList.toggle("hidden",state.activity !== "cooking");
  $("activityNav").classList.toggle("hidden",!["chat","farm","shop"].includes(state.activity));
  $("activityNav").innerHTML=chat ? activitySwitchButton() : button("Garden","switch-farm")+button("Shop","switch-shop")+(weekday()===7 ? button("Chat with Mara","switch-chat") : "");
  setHudText("friendshipValue",friendshipLabel());
  renderFoods();
  updateHUD();
}
function startWeeklyRestaurant() {
  if (!weeklyMode || window.parent === window) return;
  if (!weeklyReady) { weeklyStartPending=true; return; }
  const campaign=window.parent.WeeklyGame?.getState?.();
  if (!campaign) return;
  if(state?.day===campaign.day && ["cooking","chat","intro"].includes(state.phase)) {state.inventory={...state.inventory,...campaign.inventory};state.money=campaign.money;closeModal();renderScene();if(state.phase==="chat")resumeChat();if(state.phase==="intro")startIntro();return;}
  state=campaign.kitchen?.day===campaign.day && campaign.kitchen.phase!=="ended" ? campaign.kitchen : freshState(campaign.day||1);
  if(campaign.friendship) Object.assign(state,campaign.friendship);
  state.inventory={tomato:0,corn:0,egg:0,beef:0,...campaign.inventory};
  state.money=campaign.money||0;
  activeSlot=null;
  weeklySkipRequested=false;
  customerNodes.clear();
  $("customers").replaceChildren();
  document.body.classList.add("weekly-embedded");
  if(window.parent.WeeklyGame.activity==='social') { if(!state.metMara&&!state.doorIntroSeen)startIntro();else startChat(); }
  else if(state.phase==='cooking') { closeModal();renderScene(); }
  else showConfig();
}
window.weeklyStartRestaurant=startWeeklyRestaurant;
window.weeklySkipToday=()=>{
  if (!weeklyMode || !state) return;
  weeklySkipRequested=true;
  if (state.phase==="ended") {
    try { window.parent.WeeklyGame?.finishRestaurant(true); } catch {}
  } else endDay();
};
function setHudText(id,source){
  const element=$(id);
  if(window.GameUI?.setText)window.GameUI.setText(element,source);
  else if(element.textContent!==source)element.textContent=source;
}
function updateHUD() {
  if (!state) return;
  setHudText("clock",clockText());
  const recipe=RECIPES.find((r) => r.id===state.order);
  setHudText("orderName",recipe?.name || ((!weeklyMode && state.seconds>=160) ? "Finishing up" : "Waiting for customers"));
  setHudText("remaining",weeklyMode && window.parent.WeeklyGame.activity==="tutorial" ? "First dinner · Closes at 19:00" : recipe ? `${Math.max(0,Math.ceil(state.remaining))} s` : "");
  $("orderImage").style.visibility=recipe ? "visible" : "hidden";
  if (recipe && $("orderImage").dataset.recipe!==recipe.id){$("orderImage").dataset.recipe=recipe.id;$("orderImage").src=asset(`dish-${recipe.id}`);}
  $("orderTrack").firstElementChild.style.width=recipe ? `${Math.max(0,state.remaining/17*100)}%` : "0%";
}
function renderCustomers(now) {
  const active=new Set();
  state.queue.forEach((customer,index) => {
    active.add(customer.id);
    let node=customerNodes.get(customer.id);
    if (!node) {
      node=document.createElement("div");
      node.className="customer";
      node.innerHTML=`<img class="body" alt="Waiting customer"><img class="eyes" src="${asset(`${customer.type}-blink`)}" alt="">`;
      node.querySelector(".eyes").style.clipPath=eyeClips[customer.type];
      const destination=positions[Math.min(index,2)];
      node.style.left=`${destination.left-80}px`;
      node.style.top=`${destination.top+20}px`;
      node.style.width=`${destination.width*.95}px`;
      node.style.height=`${destination.height*.95}px`;
      $("customers").append(node);
      void node.offsetWidth;
      customerNodes.set(customer.id,node);
    }
    const position=positions[Math.min(index,2)];
    const leaving=customer.exit>0 && customer.exit<0.85;
    node.style.left=`${position.left-(leaving ? 350 : 0)}px`;
    node.style.top=`${position.top}px`;
    node.style.width=`${position.width}px`;
    node.style.height=`${position.height}px`;
    node.style.zIndex=String(4-index);
    node.classList.toggle("walking",customer.move>0 || leaving);
    node.classList.toggle("leaving",leaving);
    node.classList.toggle("blink",customer.status==="waiting" && (now+customer.id*1100)%4700<145);
    const visual=["happy","sad"].includes(customer.status) ? customer.status : "idle";
    const source=asset(`${customer.type}-${visual}`);
    if (node.querySelector(".body").getAttribute("src")!==source) node.querySelector(".body").src=source;
  });
  for (const [id,node] of customerNodes) if (!active.has(id)) { node.remove(); customerNodes.delete(id); }
}

function lastMaraMeal() {
 return (state.events||[]).findLast(e=>e.customerId==="mara" && e.outcome==="served" && e.success!==false && Number.isInteger(e.day) && e.day<state.day && RECIPES.some(r=>r.id===e.recipe));
}
function rememberedDish() {
 return ({corn:"Tomato & Corn Stir-Fry",egg:"Tomato & Eggs",beef:"Tomato & Beef"})[lastMaraMeal()?.recipe];
}
function setDialogue(text) {
 const match=text.match(/^(Mara|Player|You):\s*(.*)$/s);
 setHudText("dialogueSpeaker",match?(match[1]==="You"?"Player":match[1]):"Narration");
 setHudText("dialogueText",match?match[2]:text.replace(/^\(|\)$/g,""));
 $("dialogue").dataset.speaker=match?match[1]:"Narration";
 $("dialoguePage").textContent=sequence?`${sequence.index+1} / ${sequence.lines.length}`:"";
 // Continue control keeps its stable icon and label nodes.
 $("nextLine").setAttribute("aria-label","Continue dialogue");
}
function themeLine(theme,index) {
 const dish=rememberedDish();
 if(theme===0 && index===4 && dish)return `Mara: By the way, did you grow the tomatoes in that ${dish} I had last time?`;
 if(theme===2 && index===2 && dish)return THEMES[theme].lines[index]+` I also remember the ${dish} you made for me when I visited here.`;
 return THEMES[theme].lines[index];
}
function startIntro() {
 closeModal();state.phase="intro";state.activity=null;renderScene();
 const dish=rememberedDish();
 const lines=[
 "Player: Hello! We are closed today. We open again on Tuesday.",
 dish?`Mara: Oh, you are closed today? Sorry... I kept thinking about that ${dish} I had last time. I was cycling past and turned in without even checking the opening hours.`:"Mara: Oh, you are closed today? Sorry... I was cycling past and turned in without even checking the opening hours.",
 "Player: No worries. Since you are here, come in and sit for a while. The kitchen is closed, but I have just made coffee.",
 "Mara: Then I will take you up on that."
 ];
 const index=Math.max(0,Math.min(lines.length-1,Number.isInteger(state.doorIntroIndex)?state.doorIntroIndex:0));
 playSequence(lines,()=>{state.doorIntroSeen=true;state.doorIntroIndex=null;startChat();$("stage").classList.add("enter-room");setTimeout(()=>$("stage").classList.remove("enter-room"),900);},"door",index);
 save();
}
function startChat() {
  closeModal();
  const wasMet=state.metMara;
  state.activity="chat"; state.phase="chat"; state.metMara=true;
  syncMaraKnowledge();
  if(state.visitedDay!==state.day) {
    state.visitedDay=state.day;
    const remaining=THEMES.map((_,i)=>i).filter(i=>!state.completed.includes(i));
    const nextTheme=wasMet ? (remaining[0]??null) : 0;
    state.line=nextTheme===state.theme?state.line:0;
    state.theme=nextTheme;
    state.openingIndex=wasMet ? 0 : null;
  }
  renderScene();
  resumeChat();
  save();
}
function resumeChat() {
  if(Number.isInteger(state.openingIndex) && state.openingIndex<RETURN_OPENING.length) {
    playSequence(RETURN_OPENING,()=>{state.openingIndex=null; showChatLine(); save();},"return",state.openingIndex);
  } else showChatLine();
}
function canFreeChat() {
  const theme=THEMES[state?.theme];
  return state?.phase==="chat" && !sequence && (!theme || state.line>=theme.lines.length-1);
}
function updateChatInput() {
  const allowed=canFreeChat();
  $("replyForm").classList.toggle("hidden",!allowed);
  $("replyInput").disabled=!allowed;
}
function showChatLine() {
  if (sequence) return;
  const theme=THEMES[state.theme];
  if(theme) state.line=Math.min(state.line,theme.lines.length-1);
  updateChatInput();
  if (!theme || state.line>=theme.lines.length) {
    const lastTurn = state.maraTurns.at(-1);
    setDialogue(lastTurn?.day === state.day ? `Mara: ${lastTurn.reply}` : "What else would you like to share with Mara?");
    $("nextLine").disabled=true;
  } else {
    const line=themeLine(state.theme,state.line);
    setDialogue(line);
    $("nextLine").disabled=state.line===theme.lines.length-1;
    // Continue control keeps its stable icon and label nodes.
    recordNote(line, `theme-${state.day}-${state.theme}-${state.line}`);
    const key=`${state.day}-${state.theme}-${state.line}`;
    if (!state.dialogueHistory.some((entry) => entry.key===key)) state.dialogueHistory.push({key,day:state.day,text:line});
  }
}
function advanceChat() {
  if (sequence) {
    sequence.index++;
    if(sequence.kind==="return") state.openingIndex=sequence.index;
    if(sequence.kind==="door") state.doorIntroIndex=sequence.index;
    if (sequence.index>=sequence.lines.length) {
      const done=sequence.done;
      sequence=null;
      $("replyForm").classList.remove("hidden");
      done();
    } else { setDialogue(sequence.lines[sequence.index]); recordNote(sequence.lines[sequence.index],sequence.kind ? `${sequence.kind}-${state.day}-${sequence.index}` : null); }
    save();
    return;
  }
  const theme=THEMES[state.theme];
  if (!theme) return;
  if(state.line>=theme.lines.length-1) return;
  state.line++;
  if (state.line>=theme.lines.length && !state.completed.includes(state.theme)) {
    state.completed.push(state.theme);
    setHudText("friendshipValue",friendshipLabel());
  }
  showChatLine();
  save();
}
function playSequence(lines, done, kind=null, index=0) {
  sequence={lines,index,done,kind};
  $("dialogue").classList.remove("hidden");
  $("replyForm").classList.add("hidden");
  $("nextLine").disabled=false;
  // Continue control keeps its stable icon and label nodes.
  setDialogue(lines[index]);
  recordNote(lines[index],kind ? `${kind}-${state.day}-${index}` : null);
}
function switchActivity(activity) {
  if (sequence || state.phase==="ended" || state.phase==="cooking") return;
  if (activity===state.activity) return;
  if (state.activity==="chat" && activity!=="chat") {
    playSequence(["You: I have an errand to run. Back soon.","Mara: All right. I will stay a little longer. See you soon."],() => enterActivity(activity));
  } else enterActivity(activity);
}
function enterActivity(activity) {
  if(weeklyMode) { save();window.parent.WeeklyGame.route(activity==="shop"?"market":activity);return;}
  if (activity==="chat") return startChat();
  closeModal();
  state.activity=activity;
  state.phase="activity";
  renderScene();
  showModal("activity", `<h2>${activity==="farm" ? "Garden" : "Shop"} · A little outing</h2><p>Return to the cottage to visit the garden or shop.</p><div class="actions">${button("Continue the day","close",true)}${activitySwitchButton()}${button("Rest until tomorrow","next-day")}</div>`);
  save();
}
function activityChoice() {
  showModal("activity-choice", `<h2>Where next?</h2><div class="actions">${button("Garden","switch-farm")}${button("Shop","switch-shop")}${weekday()===7 ? button("Chat with Mara","switch-chat") : ""}${button("Back","close")}</div>`);
}
function friendshipLabel(){return `${state.completed.length} / 4 · ${["New acquaintance","Getting acquainted","Familiar friends","Trusted friends","Close companions"][Math.min(4,state.completed.length)]}`;}
function syncMaraKnowledge(target=state) {
  target.knownFactIds ??= [];
  target.startedThemes ??= [];
  for(const entry of target.noteHistory||[]) {
    if(!/^(Mara: |玛拉[：:]|\()/.test(entry.text)) continue;
    for(const item of entry.disclosures||[]) if(MARA_FACTS.some(f=>f.id===item.id) && entry.text.includes(item.quote) && !target.knownFactIds.includes(item.id)) target.knownFactIds.push(item.id);
    for(const fact of MARA_FACTS) {
      if(fact.pattern.test(entry.text) && !target.knownFactIds.includes(fact.id)) target.knownFactIds.push(fact.id);
    }
    const match=entry.key?.match(/^theme-\d+-(\d+)-(\d+)$/);
    if(match) {
      const theme=Number(match[1]);
      if(!target.startedThemes.includes(theme)) target.startedThemes.push(theme);
      if(Number(match[2])>=THEMES[theme].lines.length-1 && !target.completed.includes(theme)) target.completed.push(theme);
    }
  }
  for(const fact of MARA_FACTS.filter(f=>target.knownFactIds.includes(f.id))) {
    if(!target.startedThemes.includes(fact.theme)) target.startedThemes.push(fact.theme);
  }
  target.completed.sort((a,b)=>a-b);
}
function recordNote(text, key=null) {
  state.noteHistory ??= [];
  if(key && state.noteHistory.some(e=>e.key===key)) return;
  state.noteHistory.push({day:state.day,text,key});
  syncMaraKnowledge();
  setHudText("friendshipValue",friendshipLabel());
}
function notesModal(tab="info") {
  state.noteHistory ??= [];
  syncMaraKnowledge();
  const done=state.completed;
  const field=(label,value,unlocked)=>`<p><strong>${label}</strong>　${unlocked ? escapeHTML(value) : "🔒 Not yet discovered"}</p>`;
  let body="";
  if(tab==="info") {
    body=field("Name","Mara",state.metMara)
      +field("Gender","Female",true)+field("Age","26",true)+field("Height","167 cm",true);
    for(const category of new Set(MARA_FACTS.map(f=>f.field))){
      const facts=MARA_FACTS.filter(f=>f.field===category);
      const known=[...new Set(facts.filter(f=>state.knownFactIds.includes(f.id)).map(f=>f.text))];
      body+=field(category,known.join("; "),known.length>0);
    }
  }
  if(tab==="progress") body=`<p>Completed: ${done.length} / 4 conversations</p>`+THEMES.map((t,i)=>{
    const started=state.startedThemes.includes(i);
    const status=done.includes(i)?"Completed":started?"In progress":"🔒 Not yet discovered";
    const facts=MARA_FACTS.filter(f=>f.theme===i && state.knownFactIds.includes(f.id));
    return started||done.includes(i)?`<details class="note-entry"><summary>${status} · ${escapeHTML(t.title)}</summary><p>${escapeHTML(facts.map(f=>f.text).join("; ")||"We have started this conversation.")}</p></details>`:`<div class="note-entry muted">🔒 ${escapeHTML(t.title)}</div>`;
  }).join("");
  if(tab==="history") {
    const entries=state.noteHistory;
    const days=[...new Set(entries.map(e=>e.day))].sort((a,b)=>a-b);
    body=days.map(day=>`<details class="archive"><summary>Sunday ${Math.ceil(day/7)}</summary>${entries.filter(e=>e.day===day).map(e=>`<p data-dialogue-record>${escapeHTML(e.text)}</p>`).join("")}</details>`).join("") || "<p>No conversations yet.</p>";
    if(state.legacyNotes) body+="<p class='muted'>Your saved conversations have been restored.</p>";
  }
  showModal("notes",`<div class="notebook"><nav class="note-tabs">${[["info","About Mara"],["progress","Conversations"],["history","Our conversations"]].map(([id,label])=>`<button data-action="notes-${id}" class="${tab===id?'primary':''}" title="${label}" aria-label="${label}">${({info:"▤",progress:"⚑",history:"▱"})[id]}</button>`).join("")}</nav><h2>Mara's Visit Notes</h2><p>${friendshipLabel()}</p>${body}<div class="actions">${button("Close notebook","close")}</div></div>`);
}
function maraContext() {
  const query = $("replyInput").value.trim() || state.replies.at(-1)?.text || "";
  const weekStart = state.day - weekday() + 1;
  const grams = [...new Set(query.match(/[\p{Script=Han}]/gu) || [])];
  const rank = (text) => grams.filter((word) => text.includes(word)).length;
  // Keep source messages intact. Retrieval changes what is sent, never the archive.
  const memories = state.replies.map(({day,text}, index) => ({
    id:"player-" + index, day, text, source:"player_statement",
    kind:/plan|going to|want to|next week|tomorrow/i.test(text) ? "plan" : "statement",
    score:rank(text)
  })).slice(0,-1);
  const relevant = memories.filter((item) => item.score >= 2)
    .sort((a,b) => b.score-a.score || b.day-a.day).slice(0,6);
  const recent = memories.slice(-3);
  const selected = [...new Map([...relevant,...recent].map((item) => [item.id,item])).values()]
    .sort((a,b) => a.day-b.day).map(({score,...item}) => item);
  const allOrders = state.events.filter((entry) => entry.customerId === "mara");
  let orders = allOrders;
  if (/last week/i.test(query)) orders = orders.filter((entry) => entry.day >= weekStart-7 && entry.day < weekStart);
  if (/this week/i.test(query)) orders = orders.filter((entry) => entry.day >= weekStart);
  const weekdays = {monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,sunday:7};
  const dayMatch = query.toLowerCase().match(/(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
  if (dayMatch) orders = orders.filter((entry) => ((entry.day-1)%7)+1 === weekdays[dayMatch[1]]);
  const describe = (entry) => entry ? {
    day:entry.day, dish:RECIPES.find(({id}) => id === entry.recipe)?.name,
    outcome:entry.outcome
  } : null;
  const week = state.events.filter((entry) => entry.day >= weekStart);
  return {
    language:window.GameUI?.language||"en",
    day:state.day,
    scene:{location:"At the window table in the player's restaurant",clock:clockText(),activity:state.activity,
      playerRole:"The restaurant owner and gardener, welcoming Mara",maraRole:"A bicycle mechanic visiting on Sunday",
      met:state.metMara,theme:THEMES[state.theme]?.title||"A quiet conversation",closedToday:true,
      visible:["Mara's cup of coffee","Mara's blue bicycle outside"],
      unknown:["The player's transport","The player's appearance","Unshared player actions and feelings"]},
    completedThemes:state.completed.length,
    disclosedSettingIds:state.completed.map((index) => "theme-" + index),
    knownFacts:MARA_FACTS.filter(f=>(state.knownFactIds||[]).includes(f.id)).map(f=>f.text),
    shownDialogue:(state.noteHistory||[]).slice(-12).map(({day,text})=>({day,text})),
    gameEvents:{
      matchingMaraOrders:orders.slice(-12).map(describe),
      latestOrdered:describe(orders.at(-1)),
      latestEaten:describe(orders.filter((entry) => entry.outcome === "served").at(-1)),
      servedThisWeek:week.filter((entry) => entry.success === true).length,
      failedThisWeek:week.filter((entry) => entry.success === false).length
    },
    longTermMemories:selected
  };
}

let pendingMaraReply = false;
const maraChatErrors = {
  file: "Live chat needs the optional local chat service",
  missing_key: "Add your API key in Mara chat settings",
  deepseek_401: "DeepSeek rejected the API key (401)",
  deepseek_402: "Insufficient DeepSeek balance (402)",
  deepseek_429: "Too many DeepSeek requests (429)",
  network: "Could not connect to DeepSeek",
  timeout: "The chat request timed out",
  empty_reply: "DeepSeek returned an empty reply",
  backend: "Chat server unavailable. Restart the game using Start-Little-Garden.command",
  busy: "Mara is still answering another message. Please try again",
  reply_format: "The reply could not be read. Please try again",
  reply_truncated: "The reply was incomplete. Please try again",
  invalid_response: "The chat service returned an invalid reply"
};
$("replyForm").onsubmit=async (event) => {
  event.preventDefault();
  if (!canFreeChat() || pendingMaraReply) return;
  const text=$("replyInput").value.trim();
  if (!text) return;
  const activeSave = state;
  const day = state.day;
  const send = $("replyForm").querySelector("button");
  const history = state.maraTurns.slice(-6).flatMap((turn) => [
    {role:"user",content:turn.text}, {role:"assistant",content:turn.reply}
  ]);
  state.replies.push({day,text});
  recordNote(`You: ${text}`);
  $("replyInput").value="";
  save();
  pendingMaraReply = true;
  send.disabled = true;
  hint("Mara is thinking…",12);
  let reply;
  let disclosures=[];
  let error = "file";
  try {
    if (location.protocol !== "file:") {
      error = "backend";
      const response = await fetch("/api/mara/chat", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message:text,history,context:maraContext()}),
        signal:AbortSignal.timeout(30000)
      });
      const result = await response.json();
      if (response.ok) {reply=result.reply;disclosures=Array.isArray(result.disclosures)?result.disclosures:[];}
      error = result.error || error;
    }
  } catch (failure) {
    if (failure.name === "TimeoutError") error = "timeout";
  } finally {
    pendingMaraReply = false;
    send.disabled = false;
  }
  if (state !== activeSave || state.day !== day || state.phase !== "chat" || sequence || modalType === "home") return;
  if (typeof reply === "string" && reply.trim()) {
    state.maraTurns.push({day,text,reply});
    save();
    hint("Reply saved.");
  } else {
    const reason = maraChatErrors[error] || `Chat service error (${error})`;
    $("replyInput").value=text;
    hint(`${reason}. Your message is saved. Check Chat connection and try again.`,12);
    return;
  }
  setDialogue(`Mara: ${reply}`);
  recordNote(`Mara: ${reply}`);
  for(const item of disclosures) {
    if(MARA_FACTS.some(f=>f.id===item.id) && typeof item.quote==="string" && item.quote.length>=4 && reply.includes(item.quote)) {
      if(!state.knownFactIds.includes(item.id)) state.knownFactIds.push(item.id);
      state.noteHistory.at(-1).disclosures ??= [];
      state.noteHistory.at(-1).disclosures.push(item);
    }
  }
  syncMaraKnowledge();
  setHudText("friendshipValue",friendshipLabel());
  save();
};

function showTodos() {
  showModal("todos", `<h2>How to play</h2><p class="muted">A little guide to life in the village.</p><ul class="todo-list">${TODO_ITEMS.map((item) => `<li>${item}</li>`).join("")}</ul><p>Choose ingredients at the board. Tap Space to chop and cook. Hold food briefly to drag it. Chop everything before adding it to the pan, then plate and serve the first customer.</p><div class="actions">${button("Back","return-from-todos")}</div>`);
}
$("modalContent").addEventListener("click",(event) => {
  const action=event.target.closest("[data-action]")?.dataset.action;
  if (action) handleAction(action);
});
$("activityNav").addEventListener("click",(event) => {
  const action=event.target.closest("[data-action]")?.dataset.action;
  if (action) handleAction(action);
});
function handleAction(action) {
  for(const [prefix,fn] of [["choose-slot-",i=>chooseSlot(i)],["new-confirm-",i=>finishSlot(i)],["load-slot-",i=>{save();cancelDrag();sequence=null;activeSlot=i;handleAction("resume");}]]) {
    if(action.startsWith(prefix)) {const i=Number(action.slice(prefix.length));if([1,2,3].includes(i))fn(i);return;}
  }
  if(action==="load-slots") return slotMenu("load");
  if(action.startsWith("notes-")) return notesModal(action.slice(6));
  if (action.startsWith("switch-")) { closeModal(); switchActivity(action.slice(7)); return; }
  const actions={
    "new-cook":()=>slotMenu("new",2), "new-chat":()=>slotMenu("new",7), "new-week":()=>slotMenu("new",1),
    resume:()=>{
      state=readSave();
      closeModal();
      if (!state) return showHome();
      renderScene();
      if (state.phase==="morning") morning();
      if (state.phase==="ended") endDay();
      if (state.phase==="intro") startIntro();
      if (state.phase==="chat") {syncMaraKnowledge();resumeChat();}
      if (state.phase==="cooking" && !state.config) showConfig();
    },
    "confirm-service-end":()=>endDay(true), "api-settings":apiSettings, open:showConfig, morning, "next-day":nextDay, "end-day":endDay,
    farm:()=>enterActivity("farm"), shop:()=>enterActivity("shop"), chat:startChat,
    "activity-choice":activityChoice, close:closeModal, home:showHome, todos:showTodos,
    "prev-recipe":()=>recipeModal(recipeIndex-1), "next-recipe":()=>recipeModal(recipeIndex+1),
    "return-from-todos":()=>{ if (!state || state.phase==="morning") showHome(); else closeModal(); }
  };
  actions[action]?.();
}
$("modalClose").onclick=closeModal;
$("board").onclick=()=>{selectedStation="board";updateWork();ingredientModal();};
$("pan").onclick=selectPan;
$("plate").onclick=()=>{ selectedStation="plate"; updateWork(); $("plate").classList.add("selected"); hint("Drag your dish onto a plate, then serve the first customer."); };
$("recipeButton").onclick=()=>recipeModal();
$("notesButton").onclick=()=>notesModal();
$("nextLine").onclick=advanceChat;
$("dialogue").addEventListener("click",event=>{if(event.target.closest?.("button,input,form,details"))return;if(sequence || state?.phase==="chat")advanceChat();});
document.addEventListener("keydown",event=>{if(!["Space","Enter"].includes(event.code)||event.repeat||modalType||event.target.closest?.("button,input,textarea,form"))return;if(sequence||state?.phase==="chat"){event.preventDefault();advanceChat();}});
$("homeButton").onclick=showHome;
$("sceneHomeButton").onclick=showHome;
$("todoButton").onclick=showTodos;
$("musicButton").onclick=()=>window.parent.GameAudio?.toggle();
for(const event of ["pointerdown","keydown"])document.addEventListener(event,()=>window.parent.GameAudio?.unlock(),{capture:true});
$("restButton").onclick=()=>{ if (state) nextDay(); };
document.addEventListener("dragstart",(event) => event.preventDefault());
addEventListener("beforeunload",save);

function tickCooking(dt) {
  if(weeklyMode && window.parent.WeeklyGame.activity==="tutorial") {state.remaining=17;}
  for (const customer of state.queue) {
    customer.move=Math.max(0,customer.move-dt);
    if (customer.exit>0) customer.exit=Math.max(0,customer.exit-dt);
  }
  const before=state.queue.length;
  state.queue=state.queue.filter((customer) => customer.status==="waiting" || customer.exit>0);
  if (state.queue.length<before) for (const customer of state.queue) customer.move=.9;
  if (state.order) {
    state.remaining=Math.max(0,state.remaining-dt);
    if (state.remaining<=0) resolveOrder(false,"timed_out");
  }
  if (state.work) state.progress=Math.max(0,state.progress-state.config.decay*dt);
  state.spawnElapsed+=dt;
  if (state.spawnElapsed>=state.config.spawn) { addCustomer(); state.spawnElapsed=0; }
  assignOrder();
  if (!state.queue.length && ((!weeklyMode && state.seconds>=160) || state.stopReason)) endDay();
  else if (!state.order && !state.queue.length && !availableRecipes().length) handleShortage();
  updateWork();
}
function frame(now) {
  const dt=Math.min((now-lastFrame)/1000,.1);
  lastFrame=now;
  if (state && (!weeklyMode || ["restaurant","social","tutorial"].includes(window.parent.WeeklyGame?.activity))) {
    if (down && !drag && now-down.time>=220) startDrag();
    const paused=Boolean(window.parent.WeeklyGame?.transitioning) || Boolean(modalType) || document.hidden || Boolean(sequence) || (state.activity==="chat" && !canFreeChat());
    if (!paused && ["cooking","chat","activity"].includes(state.phase)) {
      if(weeklyMode)state.seconds=window.parent.WeeklyGame.elapsed;else state.seconds+=dt;
      if (state.phase==="cooking") tickCooking(dt);
      else if (!weeklyMode && state.seconds>=180) {
        state.seconds=180;
        if (state.activity==="chat") {
          playSequence(["Mara: Seven already! Time to head home. Thank you for a lovely afternoon.","You: Bye, Mara. See you next week."],endDay);
        } else endDay();
      }
    }
    renderCustomers(now);
    if (state.activity==="chat") $("maraBlink").classList.toggle("hidden",now%4300>=140);
    updateHUD();
    if (now-savedAt>1000) { save(); savedAt=now; }
  }
  if (now>toastUntil && $("hint").textContent) $("hint").textContent="";
  requestAnimationFrame(frame);
}
async function preloadAssets() {
  const names=["kitchen","chat","mara","mara-blink","intro","egg-pan","trash-open",
    ...Object.keys(INGREDIENTS), "tomato-cut","corn-cut","beef-cut",
    ...RECIPES.map((recipe) => `dish-${recipe.id}`),
    ...customerTypes.flatMap((type) => ["idle","blink","happy","sad"].map((status) => `${type}-${status}`))];
  const failed=[];
  showModal("loading","<h2>Getting the kitchen ready</h2><p>Loading neighbors and ingredients…</p>");
  await Promise.all(names.map((name) => new Promise((resolve) => {
    const image=new Image();
    image.onload=resolve;
    image.onerror=()=>{ failed.push(name); resolve(); };
    image.src=asset(name);
  })));
  if (failed.length && !weeklyMode) {
    showModal("assets",`<h2>Some images could not load</h2><p>${failed.map(escapeHTML).join(", ")}</p><p>Please reload the page to try again.</p>`);
  } else if (weeklyMode) { document.body.classList.add("weekly-embedded"); weeklyReady=true; if(weeklyStartPending) startWeeklyRestaurant(); }
  else showHome();
}
preloadAssets();
requestAnimationFrame(frame);

window.weeklyPause=()=>{save();};
window.weeklyStopAudio=stopFrying;

const kitchenSounds=Object.fromEntries(['chop','fry','egg'].map(k=>[k,new Audio('../assets/audio/'+k+'.wav')]));
let fryStopTimer;
function stopFrying(){
 clearTimeout(fryStopTimer);
 kitchenSounds.fry.pause();
 kitchenSounds.fry.currentTime=0;
}
function kitchenSound(key){
 const sound=kitchenSounds[key];
 sound.volume=.32;
 sound.currentTime=0;
 sound.play().catch(()=>{});
 if(key==='fry'){
  clearTimeout(fryStopTimer);
  fryStopTimer=setTimeout(stopFrying,1000);
 }
}

window.weeklyClockPaused=()=>Boolean(modalType)||Boolean(sequence)||(state?.activity==="chat"&&!canFreeChat());
