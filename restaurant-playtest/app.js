"use strict";

const $ = (id) => document.getElementById(id);
const STORE = new URLSearchParams(location.search).get("test") === "1" ? "gesture-garden-restaurant-test" : "gesture-garden-restaurant-v1";
const asset = (name) => `assets/${name}.png`;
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
let lastWorkInput = -Infinity;
const customerNodes = new Map();

function resize() {
  const scale = Math.min(innerWidth / 1671, (innerHeight - 48) / 941);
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
const MODE = STORE.endsWith("-test") ? "test" : "game";
const offlineFile = location.protocol === "file:";
const slots = new Map();

async function gameRequest(path, data) {
  const response = await fetch(path, {
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify(data), signal:AbortSignal.timeout(25000)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "backend");
  return result;
}

function save() {
  if (!state || !activeSlot || pendingMaraReply) return Promise.resolve();
  return saveSnapshot(activeSlot, state);
}

function saveSnapshot(slot, value) {
  const record = slots.get(slot);
  if (!record) return Promise.resolve();
  const snapshot = JSON.stringify(value);
  record.state = value;
  record.latest = snapshot;
  if (!record.inFlight && !record.conflict && record.saved !== snapshot) {
    record.inFlight = flushSlot(slot, record).finally(() => { record.inFlight = null; });
  }
  return record.inFlight || Promise.resolve();
}

async function flushSlot(slot, record) {
  try {
    while (!record.conflict && record.latest !== record.saved) {
      const snapshot = record.latest;
      const result = await gameRequest("/api/save/write", {
        mode:MODE, slot, revision:record.revision, state:JSON.parse(snapshot)
      });
      record.revision = result.revision;
      record.saved = snapshot;
      record.backupFailed = result.backupFailed;
    }
    record.failed = false;
    if (activeSlot === slot) {
      $("saveStatus").textContent = record.backupFailed ? "Saved; automatic backup failed" : "Saved automatically";
    }
  } catch (error) {
    record.failed = true;
    record.conflict = error.message === "save_conflict";
    $("saveStatus").textContent = record.conflict
      ? `Slot ${slot} changed in another window. Reload to continue.`
      : `Could not save slot ${slot}. Retrying...`;
  }
}

function normalizeSave(data) {
  if (data?.version !== 1 || !data.inventory || !Array.isArray(data.queue)) return null;
  data.maraTurns ??= [];
  if (!data.noteHistory) {
    data.legacyNotes = true;
    data.noteHistory = [
      ...(data.dialogueHistory || []).map(e => ({...e,text:/^(（|玩家：|玛拉：)/.test(e.text) ? e.text : `玛拉：${e.text}`})),
      ...data.maraTurns.flatMap(e => [{day:e.day,text:`玩家：${e.text}`},{day:e.day,text:`玛拉：${e.reply}`}]),
      ...(data.replies || []).filter(e => !data.maraTurns.some(t => t.day === e.day && t.text === e.text))
        .map(e => ({day:e.day,text:`玩家：${e.text}`}))
    ].sort((a,b) => a.day-b.day);
  }
  if (data.config) data.config = {spawn:4,cutHits:7,cookHits:10,decay:15,discard:"continue",shortage:"available"};
  syncMaraKnowledge(data);
  return data;
}

function legacySlot(slot) {
  try {
    return normalizeSave(JSON.parse(localStorage.getItem(`${STORE}-slot-${slot}`)));
  } catch {
    return null;
  }
}

async function loadSlots() {
  const remote = await Promise.all([1,2,3].map(slot => gameRequest("/api/save/read", {mode:MODE,slot})));
  for (const [index, result] of remote.entries()) {
    const slot = index + 1;
    const saved = JSON.stringify(result.state);
    const data = normalizeSave(result.state);
    slots.set(slot, {...result,state:data,saved,latest:saved});
    if (!result.state) {
      const old = legacySlot(slot);
      if (old) await saveSnapshot(slot, old);
    }
  }
}

function readSave(slot=activeSlot) {
  const data = slots.get(slot)?.state;
  return data ? structuredClone(data) : null;
}

function hint(text, duration = 3) {
  $("hint").textContent = text;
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
  return `<button type="button" class="activity-icon" data-action="activity-choice" aria-label="Switch activity"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 10h20m-6-6 6 6-6 6M25 23H5m6-6-6 6 6 6"/></svg><span class="tooltip">Switch activity</span></button>`;
}
function button(label, action, primary = false) {
  return `<button type="button" data-action="${action}" class="${primary ? "primary" : ""}">${label}</button>`;
}

async function apiSettings() {
  if(location.protocol==="file:") {
    showModal("settings",`<h2>Connect with Mara</h2><p>Double-click launch-restaurant.vbs in the game folder to start the local service.</p><div class="actions">${button("Back","close")}</div>`);
    return;
  }
  showModal("settings",`<h2>Mara Chat Settings</h2><p>Your DeepSeek API key is encrypted and saved under your Windows account. It will be available the next time you start the game.</p><form id="keyForm"><label class="field">API key<input id="apiKey" type="password" autocomplete="off" required maxlength="500"></label><p id="keyStatus" role="status"></p><div class="actions"><button class="primary">Save connection</button>${button("Back","close")}</div></form>`);
  $("keyForm").onsubmit=async event=>{
    event.preventDefault();
    const input=$("apiKey"), key=input.value.trim(), status=$("keyStatus");
    const submit=event.target.querySelector("button");submit.disabled=true;
    try {
      const response=await fetch("/api/config/key",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key})});
      const result=await response.json();
      if(!response.ok || !result.saved) throw Error();
      input.value="";status.textContent="API key saved securely. Send a message to check the connection.";
    } catch {status.textContent="Could not save the key. Start the game with launch-restaurant.vbs and try again.";}
    finally {submit.disabled=false;}
  };
}
function slotMenu(mode,day=1) {
  save();slotDay=day;
  showModal("slots",`<h2>${mode==="load"?"Load Game":"Choose a Save Slot"}</h2>${[1,2,3].map(i=>{
    const data=readSave(i);
    return `<div class="note-entry"><strong>Slot ${i}</strong><p>${data?`Day ${data.day} · ${data.served} orders served` : "Empty slot"}</p>${mode==="load" ? (data?button("Load",`load-slot-${i}`):"") : button(data?"Use slot (overwrite)":"Start",`choose-slot-${i}`)}</div>`;
  }).join("")}<div class="actions">${button("Back","home")}</div>`);
}
function chooseSlot(slot) {
  const action="new-confirm-";
  if(readSave(slot)) return showModal("overwrite",`<h2>Overwrite Slot ${slot}?</h2><p>This will replace the progress saved in this slot. Your other slots will be kept.</p><div class="actions">${button("Confirm overwrite",action+slot)}${button("Cancel","home")}</div>`);
  finishSlot(slot);
}
function finishSlot(slot) {
  save();sequence=null;cancelDrag();activeSlot=slot;
  begin(slotDay);
}
function showHome() {
  if (pendingMaraReply) return;
  save();
  showModal("home",`<h1>A Day at the Restaurant</h1><div class="actions">${button("Load Game","load-slots",true)}${button("New Game · Monday","new-week")}${button("Try Cooking · Tuesday","new-cook")}${button("Meet Mara · First Sunday","new-chat")}</div><div class="actions">${button("Mara Chat Settings","api-settings")}${button("Help & Pending Features","todos")}</div>`);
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
    choices = button("Open restaurant","open",true) + button("Stay closed and skip today","next-day");
  } else {
    choices = button("Go gardening","farm") + button("Go shopping","shop");
    if (day === 7) choices += button("Chat with Mara","chat",true);
    else choices += button("Skip today","next-day");
  }
  showModal("morning", `<h2>${clockText()}</h2><p>What would you like to do today?</p><div class="actions">${choices}</div><p class="muted">Time is paused while you choose. The final morning timing rule is pending.</p>`);
  save();
}
function nextDay() {
  closeModal();
  cancelDrag();
  sequence = null;
  state.scriptedSequence = null;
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
  hint("Click the board to choose ingredients. Hold food to drag it. Recipes and ingredient selection pause time.", 6);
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
  state.order = choices[Math.floor(Math.random() * choices.length)].id;
  const customer = state.queue[0];
  if (customer.characterId === "mara") {
    state.events.push({day:state.day, customerId:"mara", orderId:customer.id,
      recipe:state.order, outcome:"ordered"});
  }
  state.remaining = 17;
  hint("New order! Click the board to prepare ingredients.");
  save();
}
function handleShortage() {
  if (state.stopReason) return;
  state.stopReason = "缺货";
  if (state.config.shortage === "pending" && state.queue.length) {
    showModal("pending", `<h2>Pending · Out-of-stock queue handling</h2><p>No dishes can be made, so new orders have stopped. Queue handling is pending.</p><div class="actions">${button("End today's session","end-day")}${button("Back to main menu","home")}</div>`);
    return;
  }
  for (const customer of state.queue) {
    customer.status = "neutral";
    customer.exit = 1;
  }
  hint("Not enough ingredients. Closing early.", 5);
  if (!state.queue.length) endDay();
}
function resolveOrder(success, reason = "wrong_dish") {
  if (!state.order || !state.queue.length) return;
  const customer = state.queue[0];
  customer.status = success ? "happy" : "sad";
  customer.exit = 1.6;
  const visit = customer.characterId === "mara" && state.events.findLast((entry) =>
    entry.day === state.day && entry.customerId === "mara" && entry.orderId === customer.id);
  if (visit) Object.assign(visit, {success, outcome:success ? "served" : reason});
  else state.events.push({day:state.day, recipe:state.order, success});
  if (success) state.served++;
  else state.failed++;
  state.order = null;
  // Customer lifecycle never deletes workstation food.
  cancelDrag();
  renderFoods();
  hint(success ? "A happy customer! Earnings will be added once dish prices are set." : "The customer left unhappy. Food you have not served stays on the worktop.", 3);
  save();
}
function endDay() {
  cancelDrag();
  state.phase = "ended";
  state.work = null;
  showModal("end", `<h2>${state.stopReason === "缺货" ? "Out of Ingredients · Closing Early" : "A Full Day's Work"}</h2>
    <p>After a busy day, it is time for a good rest.</p><p class="muted">Served ${state.served} orders; missed ${state.failed}. Earnings await dish pricing.</p><div class="actions">${button("Rest until tomorrow","next-day",true)}</div>`);
  save();
}

function recipeModal(index = null) {
  if (!state || state.phase !== "cooking") return;
  if (index === null) recipeIndex = Math.max(0, RECIPES.findIndex((r) => r.id === state.order));
  else recipeIndex = (index + RECIPES.length) % RECIPES.length;
  const recipe = RECIPES[recipeIndex];
  const steps = ["Click the board, select the ingredients, and confirm.", "Tap Space to chop each ingredient in turn. Chopped ingredients stay on the board."];
  if (recipe.id === "egg") {
    steps[1] = "Select the board and tap Space to chop the tomato.";
    steps.push("Hold the egg and drag it into the pan to crack it. Then add the chopped tomato.");
  } else steps.push("Once everything is chopped, hold and drag the ingredients into the pan together.");
  steps.push("Click the pan and tap Space until the cooking bar fills.", "Drag the cooked food onto the plate, then drag the plate to the first customer.");
  showModal("recipe", `<img class="recipe-photo" src="${asset(`dish-${recipe.id}`)}" alt="${recipe.name}"><h2>${recipe.name}</h2><p>${recipe.ingredients.map((x) => `${INGREDIENTS[x]} × 1`).join("　")}</p><ol class="steps">${steps.map((x) => `<li>${x}</li>`).join("")}</ol><p class="muted">Chopping and cooking progress falls when you stop tapping. Both clocks are paused here.</p><div class="actions">${button("← Previous","prev-recipe")}${button("Next →","next-recipe")}${button("Close recipe","close",true)}</div>`);
}
function ingredientModal() {
  if (!state.order) return hint("Wait for the first customer to order.");
  const round = state.round;
  if (round.board.length || round.eggTable) {
    selectBoard();
    return;
  }
  showModal("ingredients", `<h2>Choose Your Ingredients</h2><p class="muted">Confirming uses one of each selected ingredient. Both clocks are paused.</p><form id="ingredientForm"><div class="ingredients">${Object.entries(INGREDIENTS).map(([key,name]) => `<label class="ingredient"><img src="${asset(key)}" alt="${name}"><input type="checkbox" name="item" value="${key}" ${state.inventory[key] < 1 ? "disabled" : ""}> ${name}<span>${state.inventory[key]} in stock</span></label>`).join("")}</div><div class="actions"><button class="primary">Confirm ingredients</button>${button("Cancel","close")}</div></form>`);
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
  if (!round.pan.length) return hint("Drag the ingredients into the pan first.");
  if (round.board.length || round.eggTable) return hint("Add all the selected ingredients before cooking.");
  if (round.cooked) return hint("The food is ready. Hold and drag it onto the plate.");
  state.work = "cook";
  state.progress = 0;
  updateWork();
}
function onSpace(event) {
  if (event.code !== "Space" || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (!state || state.phase !== "cooking" || modalType || !state.work || drag) return;
  event.preventDefault();
  if (event.repeat) return;
  lastWorkInput = performance.now();
  const hits = state.work === "cut" ? state.config.cutHits : state.config.cookHits;
  state.progress += 100 / hits;
  if (state.progress >= 99.999) {
    if (state.work === "cut") {
      const item = state.round.board.find((x) => !state.round.cut.includes(x));
      if (item) state.round.cut.push(item);
      state.progress = 0;
      const next = state.round.board.find((x) => !state.round.cut.includes(x));
      if (next) hint(`${INGREDIENTS[item]} is chopped. Now chop ${INGREDIENTS[next]}.`);
      else {
        state.work = null;
        hint("Once everything is chopped, hold and drag it into the pan together.");
      }
    } else {
      state.round.cooked = true;
      state.work = null;
      state.progress = 0;
      hint("Ready! Hold the cooked food and drag it onto the plate.");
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
  $("progressLabel").textContent = state.work === "cut" ? `Chop ${INGREDIENTS[item] || ""}` : "Stir-fry";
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
  element.setAttribute("aria-label", `${items.map((x) => INGREDIENTS[x]).join(", ")} — hold to drag`);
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
      showModal("pending", `<h2>Pending · Orders after discarding</h2><p>The food has returned to its place. Discard and inventory rules must be set first.</p><div class="actions">${button("Continue this order","close")}</div>`);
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
    hint("Discarded. The order continues; used ingredients are not refunded.");
  } else if (inside(pointer,[880,625,270,140])) {
    if (id === "egg" && !round.pan.length) {
      round.eggTable=false;
      round.pan.push("egg");
      hint("The egg is in the pan. Add the chopped ingredients.");
    } else if (id.startsWith("board-") && mode === "cut" && !round.cooked) {
      if (round.eggTable) hint("Drag the egg into the pan first, then add the chopped ingredients.");
      else {
        round.pan.push(...items);
        round.board=[];
        round.cut=[];
        hint("Ingredients added. Click the pan to start cooking.");
      }
    } else hint("Chop all the ingredients first. If using an egg, crack it into the pan first.");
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
    hint("The food has returned to its place.");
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
  $("activityNav").innerHTML = activitySwitchButton();
  $("friendshipValue").textContent=`Friendship ${state.completed.length} / 4`;
  renderFoods();
  updateHUD();
}
function updateHUD() {
  if (!state) return;
  $("clock").textContent=clockText();
  const recipe=RECIPES.find((r) => r.id===state.order);
  $("orderName").textContent=recipe?.name || (state.seconds>=160 ? "Closing up" : "Waiting for customers");
  $("remaining").textContent=recipe ? `${Math.max(0,Math.ceil(state.remaining))} s` : "";
  $("orderImage").style.visibility=recipe ? "visible" : "hidden";
  if (recipe) $("orderImage").src=asset(`dish-${recipe.id}`);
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
      node.innerHTML=`<img class="body" alt="Customer in line"><img class="eyes" src="${asset(`${customer.type}-blink`)}" alt="">`;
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

function startIntro() {
  closeModal();
  state.phase="intro";
  state.activity=null;

  renderScene();
  const eaten=state.events.findLast(e=>e.customerId==="mara" && e.outcome==="served");
  const dish=RECIPES.find(r=>r.id===eaten?.recipe)?.name;
  playSequence([
    "(You push open the half-closed wooden door. Mara stands on the doorstep, one hand resting lightly on the doorframe.)",
    "Player: Hello! We are closed today. We open again on Tuesday.",
    dish ? `Mara: Oh, you are closed today? Sorry... I kept thinking about that ${dish} I had last time. I was cycling past and turned in without even checking the opening hours.` : "Mara: Oh, you are closed today? Sorry... I was cycling past and turned in without even checking the opening hours.",
    "Player: No worries. Since you are here, come in and sit for a while. The kitchen is closed, but I have just made coffee.",
    "Mara: Then I will take you up on that."
  ],()=>{state.introIndex=null; startChat(); $("stage").classList.add("enter-room"); setTimeout(()=>$("stage").classList.remove("enter-room"),900);},"intro",state.introIndex ?? 0);
  save();
}
function startChat() {
  closeModal();
  const wasMet=state.metMara;
  state.activity="chat"; state.phase="chat"; state.metMara=true;
  syncMaraKnowledge();
  if(state.visitedDay!==state.day) {
    state.visitedDay=state.day;
    const remaining=THEMES.map((_,i)=>i).filter(i=>!state.completed.includes(i) && (!wasMet || i!==0));
    state.theme=wasMet ? (remaining[0]??null) : 0;
    state.line=0;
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
  $("replyInput").disabled = !allowed || pendingMaraReply;
  $("replyInput").required = true;
  const send = $("replyForm").querySelector("button");
  send.disabled = !allowed || pendingMaraReply;
  send.textContent = state.pendingChat ? "Retry" : "Send";
}
function showChatLine() {
  if (sequence) return;
  const theme=THEMES[state.theme];
  if(theme) state.line=Math.min(state.line,theme.lines.length-1);
  updateChatInput();
  if (!theme || state.line>=theme.lines.length) {
    const lastTurn = state.maraTurns.at(-1);
    $("dialogueText").textContent = lastTurn?.day === state.day
      ? `Mara: ${lastTurn.reply}` : (state.noteHistory?.at(-1)?.text || RETURN_OPENING.at(-1));
    $("nextLine").disabled=true;
  } else {
    const line=theme.lines[state.line];
    $("dialogueText").textContent=/^(\(|Player:|Mara:)/.test(line) ? line : `Mara: ${line}`;
    $("nextLine").disabled=state.line===theme.lines.length-1;
    $("nextLine").textContent="Continue";
    recordNote($("dialogueText").textContent, `theme-${state.day}-${state.theme}-${state.line}`);
    const key=`${state.day}-${state.theme}-${state.line}`;
    if (!state.dialogueHistory.some((entry) => entry.key===key)) state.dialogueHistory.push({key,day:state.day,text:line});
  }
  if (canFreeChat() && state.lastChat?.day === state.day) {
    $("dialogueText").textContent = `Mara: ${state.lastChat.reply}`;
  }
  if (canFreeChat() && state.pendingChat) {
    $("replyInput").value = state.pendingChat.text;
  } else {
    $("replyInput").value = "";
  }
}
function advanceChat() {
  if (sequence) {
    sequence.index++;
    if (state.scriptedSequence) state.scriptedSequence.index = sequence.index;
    if(sequence.kind==="return") state.openingIndex=sequence.index;
    if(sequence.kind==="intro") state.introIndex=sequence.index;
    if (sequence.index>=sequence.lines.length) {
      const done=sequence.done;
      sequence=null;
      state.scriptedSequence=null;
      $("replyForm").classList.remove("hidden");
      done();
    } else {
      $("dialogueText").textContent=sequence.lines[sequence.index];
      recordNote(sequence.lines[sequence.index],sequence.kind ? `${sequence.recordPrefix || `${sequence.kind}-${state.day}`}-${sequence.index}` : null);
      if (sequence.kind === "return" && !THEMES[state.theme] && sequence.index === sequence.lines.length - 1) {
        state.openingIndex = null;
        sequence = null;
        showChatLine();
      }
    }
    save();
    return;
  }
  const theme=THEMES[state.theme];
  if (!theme) return;
  if(state.line>=theme.lines.length-1) return;
  state.line++;
  if (state.line>=theme.lines.length && !state.completed.includes(state.theme)) {
    state.completed.push(state.theme);
    $("friendshipValue").textContent=`Friendship ${state.completed.length} / 4`;
  }
  showChatLine();
  save();
}
function playSequence(lines, done, kind=null, index=0, activity=null) {
  sequence={lines,index,done,kind};
  if (kind === "switch" || kind === "end") {
    const key = state.scriptedSequence?.key || `${kind}-${state.day}-${state.noteHistory?.length || 0}`;
    state.scriptedSequence = {kind,index,activity,key};
    sequence.recordPrefix = key;
  }
  $("dialogue").classList.remove("hidden");
  $("replyForm").classList.add("hidden");
  $("nextLine").disabled=false;
  $("nextLine").textContent="Continue";
  $("dialogueText").textContent=lines[index];
  recordNote(lines[index],kind ? `${sequence.recordPrefix || `${kind}-${state.day}`}-${index}` : null);
}
function switchActivity(activity, index=0) {
  if (sequence || state.phase==="ended" || state.phase==="cooking") return;
  if (activity===state.activity) return;
  if (state.activity==="chat" && activity!=="chat") {
    playSequence(["Player: I am stepping out to take care of a few things. I will be back soon.","Mara: Sure, I will stay here a little longer. See you in a bit."],() => enterActivity(activity),"switch",index,activity);
    save();
  } else enterActivity(activity);
}
function endChatDay(index=0) {
  playSequence(["Mara: It is seven already. I should head home. Thank you for having me; I really enjoyed our chat.","Player: Goodbye, Mara. See you next week."],endDay,"end",index);
  save();
}
function enterActivity(activity) {
  if (activity==="chat") return startChat();
  closeModal();
  state.activity=activity;
  state.phase="activity";
  renderScene();
  showModal("activity", `<h2>${activity==="farm" ? "Gardening" : "Shopping"} · Coming Soon</h2><p>You can select this activity and switch freely. Its scene, transactions, and gardening connection are still pending.</p><div class="actions">${button("Continue the day","close",true)}${activitySwitchButton()}${button("Rest until tomorrow","next-day")}</div>`);
  save();
}
function activityChoice() {
  showModal("activity-choice", `<h2>Where Next?</h2><div class="actions">${button("Gardening","switch-farm")}${button("Shopping","switch-shop")}${weekday()===7 ? button("Chat with Mara","switch-chat") : ""}${button("Back","close")}</div>`);
}
function syncMaraKnowledge(target=state) {
  target.knownFactIds ??= [];
  target.startedThemes ??= [];
  for(const entry of target.noteHistory||[]) {
    if(!/^(玛拉：|（|Mara:|\()/.test(entry.text)) continue;
    for(const item of entry.disclosures||[]) if(MARA_FACTS.some(f=>f.id===item.id) && entry.text.includes(item.quote) && !target.knownFactIds.includes(item.id)) target.knownFactIds.push(item.id);
    for(const fact of MARA_FACTS) {
      if(fact.pattern.test(entry.text) && !target.knownFactIds.includes(fact.id)) target.knownFactIds.push(fact.id);
    }
    const match=entry.key?.match(/^theme-\d+-(\d+)-(\d+)$/);
    if(match) {
      const theme=Number(match[1]);
      for (const id of THEME_FACT_IDS[theme]?.[Number(match[2])] || []) {
        if (!target.knownFactIds.includes(id)) target.knownFactIds.push(id);
      }
      if(!target.startedThemes.includes(theme)) target.startedThemes.push(theme);
      if(Number(match[2])>=THEMES[theme].lines.length-1 && !target.completed.includes(theme)) target.completed.push(theme);
    }
  }
  for(const fact of MARA_FACTS.filter(f=>target.knownFactIds.includes(f.id))) {
    if(!target.startedThemes.includes(fact.theme)) target.startedThemes.push(fact.theme);
  }
  // AI disclosure completes a topic once all its core facts have actually been revealed.
  for(const [i,ids] of [[0,["job","bike"]],[1,["river","bell"]],[2,["apprentice","firstsale"]],[3,["sister","sisterbike"]]]) {
    if(ids.every(id=>target.knownFactIds.includes(id)) && !target.completed.includes(i)) target.completed.push(i);
  }
  target.completed.sort((a,b)=>a-b);
}
function recordNote(text, key=null) {
  state.noteHistory ??= [];
  if(key && state.noteHistory.some(e=>e.key===key)) return;
  state.noteHistory.push({day:state.day,text,key});
  syncMaraKnowledge();
  $("friendshipValue").textContent=`Friendship ${state.completed.length} / 4`;
}
function notesModal(tab="info") {
  state.noteHistory ??= [];
  syncMaraKnowledge();
  const done=state.completed;
  const field=(label,value,unlocked)=>`<p><strong>${label}</strong>　${unlocked ? escapeHTML(value) : "🔒 Locked"}</p>`;
  let body="";
  if(tab==="info") {
    body=field("Name","Mara",state.metMara)+field("Gender","Female",state.metMara)+field("Age","26 years old",state.metMara)+field("Height","167 cm",state.metMara);
    for(const label of ["Occupation","Family","Background","Interests","Daily life"]) {
      const facts=MARA_FACTS.filter(f=>f.field===label && state.knownFactIds.includes(f.id));
      body+=field(label,facts.map(f=>f.text).join("; "),facts.length>0);
    }
  }
  if(tab==="progress") body=`<p>${done.length} / 4 conversations completed</p>`+THEMES.map((t,i)=>{
    const started=state.startedThemes.includes(i);
    const status=done.includes(i)?"Completed":started?"Unlocked · In progress":"🔒 Locked";
    const facts=MARA_FACTS.filter(f=>f.theme===i && state.knownFactIds.includes(f.id));
    return `<div class="note-entry ${started||done.includes(i)?"":"muted"}">${status} · ${escapeHTML(t.title)}${facts.length?`<p>${escapeHTML(facts.map(f=>f.text).join("; "))}</p>`:""}</div>`;
  }).join("");
  if(tab==="history") {
    const entries=state.noteHistory;
    const days=[...new Set(entries.map(e=>e.day))].sort((a,b)=>a-b);
    body=days.map(day=>`<details class="archive"><summary>Sunday ${Math.ceil(day/7)}</summary>${entries.filter(e=>e.day===day).map(e=>`<p>${escapeHTML(e.text)}</p>`).join("")}</details>`).join("") || "<p>No conversations recorded yet.</p>";
    if(state.legacyNotes) body+="<p class='muted'>Older records have been migrated. Replies that were never saved cannot be recovered.</p>";
  }
  showModal("notes",`<div class="notebook"><nav class="note-tabs">${[["info","Profile"],["progress","Progress"],["history","History"]].map(([id,label])=>`<button data-action="notes-${id}" class="${tab===id?'primary':''}">${label}</button>`).join("")}</nav><h2>Mara's Visit Notes</h2>${body}<div class="actions">${button("Close notes","close")}</div></div>`);
}
function maraContext() {
  const query = state.replies.at(-1)?.text || "";
  const weekStart = state.day - weekday() + 1;
  const grams = [...new Set(query.toLowerCase().match(/[\p{Script=Han}]|[a-z0-9]+/gu) || [])];
  const rank = (text) => grams.filter((word) => text.toLowerCase().includes(word)).length;
  // Keep source messages intact. Retrieval changes what is sent, never the archive.
  const memories = state.replies.map(({day,text}, index) => ({
    id:"player-" + index, day, text, source:"player_statement",
    kind:/打算|准备|想|计划|下周|明天|\b(plan|planning|want|going to|next week|tomorrow|will)\b/i.test(text) ? "plan" : "statement",
    score:rank(text)
  })).slice(0,-1);
  const relevant = memories.filter((item) => item.score >= 2)
    .sort((a,b) => b.score-a.score || b.day-a.day).slice(0,6);
  const recent = memories.slice(-3);
  const selected = [...new Map([...relevant,...recent].map((item) => [item.id,item])).values()]
    .sort((a,b) => a.day-b.day).map(({score,...item}) => item);
  const allOrders = state.events.filter((entry) => entry.customerId === "mara");
  let orders = allOrders;
  if (/上周|\blast week\b/i.test(query)) orders = orders.filter((entry) => entry.day >= weekStart-7 && entry.day < weekStart);
  if (/这周|本周|\bthis week\b/i.test(query)) orders = orders.filter((entry) => entry.day >= weekStart);
  const weekdays = {一:1,二:2,三:3,四:4,五:5,六:6,日:7,天:7};
  const dayMatch = query.match(/周([一二三四五六日天])/);
  if (dayMatch) orders = orders.filter((entry) => ((entry.day-1)%7)+1 === weekdays[dayMatch[1]]);
  const englishDay = query.toLowerCase().match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);
  if (englishDay) {
    const day = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"].indexOf(englishDay[1]) + 1;
    orders = orders.filter((entry) => ((entry.day-1)%7)+1 === day);
  }
  const describe = (entry) => entry ? {
    day:entry.day, dish:RECIPES.find(({id}) => id === entry.recipe)?.name,
    outcome:entry.outcome
  } : null;
  const week = state.events.filter((entry) => entry.day >= weekStart);
  return {
    day:state.day,
    scene:{location:"At the window table inside the player's restaurant",clock:clockText(),activity:state.activity,
      playerRole:"Restaurant owner who also gardens, hosting Mara at their own restaurant",maraRole:"Bicycle mechanic visiting on Sunday",
      met:state.metMara,theme:THEMES[state.theme]?.title||"Free conversation",closedToday:true,
      visible:["A coffee cup in front of Mara","Mara's blue bicycle outside the window"],
      unknown:["How the player travels","The player's appearance","Actions and feelings the player has not shared"]},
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
  save_conflict: "This slot changed in another window. Reload to continue",
  save_failed: "The game could not save your progress",
  file: "Start the game with launch-restaurant.vbs",
  missing_key: "Save your API key in Mara Chat Settings on the main menu",
  deepseek_401: "DeepSeek rejected the API key (401)",
  deepseek_402: "The DeepSeek account has insufficient credit (402)",
  deepseek_429: "Too many requests to DeepSeek (429)",
  network: "The local service could not connect to DeepSeek",
  timeout: "The request to DeepSeek timed out",
  empty_reply: "DeepSeek returned an empty reply after one automatic retry",
  reply_format: "DeepSeek returned dialogue in an unsupported format after one automatic retry",
  reply_truncated: "DeepSeek's reply was cut off after one automatic retry",
  invalid_response: "The chat service returned an unreadable response",
  invalid_request: "The chat request was invalid",
  backend: "Cannot reach the chat service. Restart with launch-restaurant.vbs"
};
$("replyForm").onsubmit = async (event) => {
  event.preventDefault();
  if (!canFreeChat() || pendingMaraReply) return;
  const text = $("replyInput").value.trim();
  if (!text) return;
  const slot = activeSlot;
  const previous = state.pendingChat;
  let pending = previous;
  pendingMaraReply = true;
  updateChatInput();
  hint("Mara is thinking...",25);
  const record = slots.get(slot);
  try {
    // Reconcile a reply that committed before a browser timeout before editing.
    let current = await gameRequest("/api/save/read", {mode:MODE,slot});
    const edited = previous && text !== previous.text;
    if (edited && current.state?.lastChat?.id === previous.id) {
      const saved = JSON.stringify(current.state);
      Object.assign(record, current, {saved,latest:saved,conflict:false,failed:false});
      state = normalizeSave(current.state);
      record.state = state;
    }
    if (!previous || edited) {
      state.replies.push({day:state.day,text});
      recordNote(`Player: ${text}`);
      state.pendingChat = {id:crypto.randomUUID(), day:state.day, text, context:maraContext()};
    }
    pending = state.pendingChat;
    if (current.state?.lastChat?.id !== pending.id) {
      await saveSnapshot(slot, state);
      if (record.conflict) throw new Error("save_conflict");
      if (record.saved !== record.latest) throw new Error("save_failed");
      current = await gameRequest("/api/mara/chat", {mode:MODE,slot,id:pending.id});
    }
    const saved = JSON.stringify(current.state);
    Object.assign(record, current, {saved,latest:saved,conflict:false,failed:false});
    state = normalizeSave(current.state);
    record.state = state;
    $("dialogueText").textContent = `Mara: ${state.lastChat.reply}`;
    $("replyInput").value = "";
    $("friendshipValue").textContent = `Friendship ${state.completed.length} / 4`;
    hint(current.backupFailed ? "Reply saved; automatic backup failed." : "Reply saved.");
  } catch (error) {
    const reason = maraChatErrors[error.message] ||
      (/^deepseek_\d+$/.test(error.message) ? "DeepSeek request failed (HTTP " + error.message.slice(9) + ")" :
        error.name === "TimeoutError" ? maraChatErrors.timeout : maraChatErrors.backend);
    hint(`${reason}. Click Retry to send again.`,12);
    $("replyInput").value = pending?.text || text;
  } finally {
    pendingMaraReply = false;
    updateChatInput();
  }
};

function showTodos() {
  showModal("todos", `<h2>Help & Pending Features</h2><p class="muted">The following features are awaiting settings or assets.</p><ul class="todo-list">${TODO_ITEMS.map((item) => `<li>${item}</li>`).join("")}</ul><p>Click the board to choose ingredients. Tap Space to chop and cook. Hold food for about 0.2 seconds to drag it. Chop all ingredients before moving them into the pan together. Plate the food, then drag it to the first customer.</p><div class="actions">${button("Back","return-from-todos")}</div>`);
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
  if (pendingMaraReply) return;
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
      if (state.phase==="chat") {
        syncMaraKnowledge();
        if (state.scriptedSequence?.kind === "switch") switchActivity(state.scriptedSequence.activity,state.scriptedSequence.index);
        else if (state.scriptedSequence?.kind === "end") endChatDay(state.scriptedSequence.index);
        else resumeChat();
      }
      if (state.phase==="cooking" && !state.config) showConfig();
    },
    "api-settings":apiSettings, open:showConfig, morning, "next-day":nextDay, "end-day":endDay,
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
$("plate").onclick=()=>{ selectedStation="plate"; updateWork(); $("plate").classList.add("selected"); hint("Drag cooked food onto the plate, then drag it to the first customer."); };
$("recipeButton").onclick=()=>recipeModal();
$("notesButton").onclick=()=>notesModal();
$("nextLine").onclick=advanceChat;
$("homeButton").onclick=showHome;
$("sceneHomeButton").onclick=showHome;
$("todoButton").onclick=showTodos;
$("musicButton").onclick=()=>hint("Background music is awaiting an audio file.",4);
$("restButton").onclick=()=>{ if (state && !pendingMaraReply) nextDay(); };
document.addEventListener("dragstart",(event) => event.preventDefault());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
});
addEventListener("beforeunload", (event) => {
  if ([...slots.values()].some(record => record.failed && record.latest !== record.saved)) {
    event.preventDefault();
    event.returnValue = "";
  }
});
addEventListener("pagehide", () => {
  if (!state || !activeSlot || pendingMaraReply) return;
  const record = slots.get(activeSlot);
  if (!record || record.conflict) return;
  const snapshot = JSON.stringify(state);
  if (record.saved === snapshot) return;
  const flush = () => {
    const body = JSON.stringify({mode:MODE,slot:activeSlot,revision:record.revision,state:JSON.parse(snapshot)});
    fetch("/api/save/write", {
      method:"POST", headers:{"Content-Type":"application/json"}, body,
      keepalive:new Blob([body]).size < 60_000
    }).catch(() => {});
  };
  if (record.inFlight) void record.inFlight.then(flush);
  else flush();
});

function tickCooking(dt) {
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
  if (state.work && performance.now()-lastWorkInput>250) state.progress=Math.max(0,state.progress-state.config.decay*dt);
  state.spawnElapsed+=dt;
  if (state.spawnElapsed>=state.config.spawn) { addCustomer(); state.spawnElapsed=0; }
  assignOrder();
  if (!state.queue.length && (state.seconds>=160 || state.stopReason)) endDay();
  else if (!state.order && !state.queue.length && !availableRecipes().length) handleShortage();
  updateWork();
}
function frame(now) {
  const dt=Math.min((now-lastFrame)/1000,.1);
  lastFrame=now;
  if (state) {
    if (down && !drag && now-down.time>=220) startDrag();
    const paused=Boolean(modalType) || document.hidden || Boolean(sequence) || pendingMaraReply;
    if (!paused && ["cooking","chat","activity"].includes(state.phase)) {
      state.seconds+=dt;
      if (state.phase==="cooking") tickCooking(dt);
      else if (state.seconds>=180) {
        state.seconds=180;
        if (state.activity==="chat") {
          endChatDay();
        } else endDay();
      }
    }
    renderCustomers(now);
    if (state.activity==="chat") $("maraBlink").classList.toggle("hidden",now%4300>=140);
    updateHUD();
    if (now-savedAt>1000) { save(); savedAt=now; }
  }
  if (now>toastUntil) $("hint").textContent="";
  requestAnimationFrame(frame);
}
async function preloadAssets() {
  const names=["kitchen","chat","mara","mara-blink","intro","egg-pan","trash-open",
    ...Object.keys(INGREDIENTS), "tomato-cut","corn-cut","beef-cut",
    ...RECIPES.map((recipe) => `dish-${recipe.id}`),
    ...customerTypes.flatMap((type) => ["idle","blink","happy","sad"].map((status) => `${type}-${status}`))];
  const failed=[];
  showModal("loading","<h2>Getting the Restaurant Ready</h2><p>Loading characters and ingredients...</p>");
  await Promise.all(names.map((name) => new Promise((resolve) => {
    const image=new Image();
    image.onload=resolve;
    image.onerror=()=>{ failed.push(name); resolve(); };
    image.src=asset(name);
  })));
  if (failed.length) {
    showModal("assets",`<h2>Some Assets Could Not Load</h2><p>${failed.map(escapeHTML).join(", ")}</p><p>Keep the assets folder alongside the game page.</p>`);
  } else if (offlineFile) {
    showModal("offline", "<h2>Start with the Launcher</h2><p>Double-click launch-restaurant.vbs to start the local game service.</p>");
  } else {
    try {
      await loadSlots();
      showHome();
      const health = await fetch("/api/health").then(response => response.json());
      if (health.recovered) $("saveStatus").textContent = "Damaged save detected. Restored the latest backup.";
      if (health.legacySaveConflict) {
        showModal("save-location", `<h2>Two Save Locations Found</h2><p>This game is using its own data/saves.sqlite3. Different older saves also exist in the Windows user data folder. Both copies have been kept.</p><p>No older slots have been copied over your current progress.</p><div class="actions">${button("Continue with this game's saves","home",true)}</div>`);
      }
    } catch {
      showModal("offline","<h2>Could Not Read Local Saves</h2><p>Restart the game using launch-restaurant.vbs.</p>");
    }
  }
}
preloadAssets();
requestAnimationFrame(frame);
