// Regenerates worlddata.json from the game. Run after changing monsters or spawns:
//   NODE_PATH=$(npm root -g) node tools/extract-world.js /full/path/to/index.html /full/path/to/server/worlddata.json
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800}});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{try{localStorage.setItem('ashen-guest-v1','1')}catch(e){}});
await pg.goto('file://'+process.argv[2]+'');await pg.waitForTimeout(800);await pg.click('#pick-warrior');await pg.click('#ccNext');await pg.click('#ccNext');await pg.click('#enter');await pg.waitForTimeout(2500);
const out=await pg.evaluate(()=>{
 const W=AREAS.world; const bl=[]; let tot=0, walls=0;
 for(const [k,list] of W.blockers){ for(const o of list){ tot++; if(o.wall)walls++; bl.push([Math.round(o.x),Math.round(o.y),Math.round(o.r*10)/10,o.wall?1:0]); } }
 // dedupe (an object may be listed in several tiles)
 const seen=new Set(), uniq=[]; for(const o of bl){const k=o.join(','); if(!seen.has(k)){seen.add(k);uniq.push(o);}}
 const sp=SPAWNS.map((g,i)=>({gi:i,type:g.type,tile:g.tile,r:g.r,n:g.n,lv:g.lv,respawn:g.respawn,area:g.area||"world",evt:g.evt||''}));
 const types={}; for(const g of sp) if(g.area==="world"){const d=ENEMIES[g.type]; types[g.type]={name:d.name,hp:d.hp,damage:d.damage,speed:d.speed,xp:d.xp,radius:d.radius,aggro:d.aggro||250,boss:!!d.boss,poison:!!d.poison,chill:!!d.chill,trick:d.trick||''};}
 const pt=[];for(let i=0;i<W.W;i++){let r='';for(let j=0;j<W.H;j++){const v=W.biome[i]&&W.biome[i][j];r+=(v===B.ROAD||v===B.PLAZA||v===B.SNOWPATH||v===B.WOOD)?'1':'0';}pt.push(r);}
 return {pt,W:W.W,H:W.H,tot,walls,bl:uniq,sp,types,MARSH_HUBS,EVENTS:EVENTS,AMBUSH:AMBUSH,FROST_I0,FROST_HUBS:FROST_HUBS.map(h=>({i:h.i,j:h.j,safe:h.safe})),KILL_XP:typeof KILL_XP!=='undefined'?KILL_XP:null,spawnsLen:SPAWNS.length};});
console.log(out.W,out.H,out.tot,out.walls,out.bl.length,out.sp.length,Object.keys(out.types).length,out.spawnsLen,errs);
console.log(JSON.stringify(out.sp.filter(g=>g.area==="world"&&out.types[g.type].boss)));
console.log(new Set(out.sp.map(g=>g.area)));
require('fs').writeFileSync(''+process.argv[3]+'',JSON.stringify({W:out.W,H:out.H,pt:out.pt,bl:out.bl,sp:out.sp.filter(g=>g.area==="world"),types:out.types,MARSH_HUBS:out.MARSH_HUBS,EVENTS:out.EVENTS,AMBUSH:out.AMBUSH,FROST_I0:out.FROST_I0,FROST_HUBS:out.FROST_HUBS}));
await b.close();})();
