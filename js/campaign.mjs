export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const weekday=day=>((day-1)%7)+1;
export const isBusiness=day=>[2,4,6].includes(weekday(day));
export const freshState=()=>({version:2,day:1,money:1000,tutorial:'arrival',firstDay:{farm:false,shop:false,meal:false},restaurantDone:false,introSeen:false,harvested:0,inventory:{tomato:3,corn:3,tomatoSeed:3,cornSeed:3,egg:0,beef:0,carrots:0,chicken:0,fish:0,pork:0,apple:0,rice:0,flour:0},garden:null,kitchen:null,friendship:null,ended:false,atStart:false,journal:{sinceDay:1,legacy:false,harvest:{tomato:0,corn:0},shopIncome:0,kitchenIncome:0,spent:0}});
export function hydrate(value){
 const base=freshState(); if(!value||value.version!==2)return base;
 const s={...base,...value,inventory:{...base.inventory,...value.inventory}};
 s.day=Number.isSafeInteger(s.day)&&s.day>0?s.day:1;
 s.money=Number.isFinite(s.money)?Math.max(0,Math.floor(s.money)):1000;
 for(const k of Object.keys(base.inventory))s.inventory[k]=Number.isFinite(s.inventory[k])?Math.max(0,Math.floor(s.inventory[k])):base.inventory[k];
 const j=value.journal||{};
 const count=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
 s.journal={sinceDay:j.sinceDay||s.day,legacy:j.legacy??!value.journal,harvest:{tomato:count(j.harvest?.tomato??s.garden?.counts?.tomato),corn:count(j.harvest?.corn??s.garden?.counts?.corn)},shopIncome:count(j.shopIncome),kitchenIncome:count(j.kitchenIncome),spent:count(j.spent)};
 s.ended=value.ended===true;
 s.atStart=value.atStart===true;
 if(!['arrival','garden','market','meal','explore','done'].includes(s.tutorial))s.tutorial='arrival';
 const progress=value.firstDay||{};
 s.firstDay={farm:progress.farm===true||s.harvested>0||['market','meal','done'].includes(s.tutorial),shop:progress.shop===true||['meal','done'].includes(s.tutorial),meal:progress.meal===true||s.tutorial==='done'||(s.kitchen?.served>0)};
 if(s.day===1&&s.tutorial!=='arrival')s.tutorial=Object.values(s.firstDay).every(Boolean)?'done':'explore';
 return s;
}
export function nextDay(s){return {...s,day:s.day+1,restaurantDone:false,kitchen:null};}
export function canEnter(s,target){
 if(target==='restaurant')return isBusiness(s.day)&&!s.restaurantDone;
 if(target==='social')return weekday(s.day)===7;
 if(target==='tutorial')return s.day===1&&!s.firstDay.meal;
 return ['farm','market'].includes(target)&&!isBusiness(s.day);
}
