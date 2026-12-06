(function(){
const $=id=>document.getElementById(id);
const sel=document.createElement("div");sel.id="select";sel.className="sel-login";sel.innerHTML=`<canvas id="loginBg" aria-hidden="true"></canvas>
  <aside id="news" aria-label="News board"><button id="newsHead" type="button"><span>News &amp; Progress</span><i id="newsCaret">&#9662;</i></button><div id="newsBody"></div></aside>
  <div class="wrap">
    <h1>Ashen Realms</h1>
    <div class="orn" id="lgOrn"><i></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" fill="#e8702a"/><path d="M12 11c.6 2 2.4 2.6 2.4 5a2.4 2.4 0 0 1-4.8 0c0-1.4 1.6-2 2.4-5z" fill="#ffd36b"/></svg><i></i></div>
    <div id="login" hidden>
      <h2 id="lgTitle">Enter the Gates</h2>
      <label for="lgUser">Username<input id="lgUser" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
      <label for="lgPass">Password<input id="lgPass" type="password" maxlength="100" autocomplete="current-password"></label>
      <label for="lgPass2" id="lgRow2" hidden>Repeat password<input id="lgPass2" type="password" maxlength="100" autocomplete="new-password"></label>
      <div class="lg-err" id="lgErr" role="alert"></div>
      <button id="lgGo" class="lg-btn">Log in</button>
      <div class="lg-alt"><span id="lgAlt1"></span> &middot; <button id="lgGuest" class="lg-link">Play as guest</button></div>
    </div>
    <div id="heroes" hidden>
      <div class="hcards" id="hcards"></div>
      <div class="ro-play"><button id="heroEnter" class="lg-btn" disabled>Loading the world&hellip;</button><div class="ro-hint">Pick a hero, then Enter. Each hero keeps its own level, gear and talents.</div></div>
    </div>
  </div>
  <div id="acct" hidden></div>`;document.body.appendChild(sel);
const SRVQ=(new URLSearchParams(location.search).get("server")||"wss://ashen-realms-online.onrender.com").trim().replace(/\/+$/,""),API=SRVQ.replace(/^ws/,"http");
const AUTHK="ashen-auth-v1",GUESTK="ashen-guest-v1",CLASSES=["Paladin","Mage","Rogue"];
const keyOf=c=>c==="Paladin"?"ashen3d_char_v1":"ashen3d_char_v1_"+c;
let auth=null;try{auth=JSON.parse(localStorage.getItem(AUTHK)||"null");if(!auth||!auth.token)auth=null}catch(e){}
let guest=false;try{guest=localStorage.getItem(GUESTK)==="1"}catch(e){}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let lgMode="login";
// ---- news board
const NEWS_PROGRESS=[["1-10",70,"#7fd16a"],["10-20",0,"#d6c24a"],["20-30",0,"#f0a030"],["30-40",0,"#ee7a30"],["40-50",0,"#e8501a"]];
const NEWS_ITEMS=["<b>Ashen Realms is now 3D.</b> Walk the fort and the farms in third person.","<b>Heroes:</b> Paladin, Mage and Rogue, each with their own gear, talents and saved progress.","<b>Online:</b> sign in with your 2D account to keep heroes in the cloud and meet other players.","More classes, zones and dungeons are on the way."];
{const n=$("news");let closed=innerWidth<760;try{const v=localStorage.getItem("ashen-news-closed");if(v!==null)closed=v==="1"}catch(e){}
n.classList.toggle("closed",closed);
$("newsBody").innerHTML=`<h4>Playable so far in 3D</h4>`+NEWS_PROGRESS.map(([l,v,c])=>`<div class="nw-row"><span>Lvl ${l}</span><div class="nwb"><i style="width:${v}%;background:${c}"></i></div><b style="color:${c}">${v}%</b></div>`).join("")+`<div class="nw-note">Share of the 2D content that has been rebuilt in 3D.</div><h4>Latest updates</h4><ul>${NEWS_ITEMS.map(t=>`<li>${t}</li>`).join("")}</ul>`;
$("newsHead").addEventListener("click",()=>{const c=n.classList.toggle("closed");try{localStorage.setItem("ashen-news-closed",c?"1":"0")}catch(e){}});}
// ---- account line
function showAcct(){const a=$("acct");a.hidden=false;a.innerHTML=auth?`Signed in as <b>${esc(auth.user)}</b> &middot; <button class="lg-link" id="acOut">Log out</button>`:`Playing as guest &middot; <button class="lg-link" id="acIn">Log in to save online</button>`}
$("acct").addEventListener("click",e=>{if(e.target.id==="acOut"){try{localStorage.removeItem(AUTHK);localStorage.removeItem(GUESTK)}catch(x){}location.reload()}else if(e.target.id==="acIn"){try{localStorage.removeItem(GUESTK)}catch(x){}guest=false;showLogin("login")}});
// ---- login
function showLogin(mode){lgMode=mode||"login";sel.hidden=false;sel.className="sel-login";$("heroes").hidden=true;$("login").hidden=false;$("acct").hidden=true;const c=lgMode==="create";
$("lgTitle").textContent=c?"Create your account":"Enter the Gates";$("lgGo").textContent=c?"Create account":"Log in";$("lgRow2").hidden=!c;$("lgPass").autocomplete=c?"new-password":"current-password";$("lgErr").textContent="";
$("lgAlt1").innerHTML=c?`Have an account? <button class="lg-link" id="lgSwap">Log in</button>`:`New here? <button class="lg-link" id="lgSwap">Create an account</button>`;setTimeout(()=>{try{$("lgUser").focus()}catch(e){}},50)}
async function doAuth(){const u=$("lgUser").value.trim(),p=$("lgPass").value,c=lgMode==="create",err=m=>{$("lgErr").textContent=m};
if(!u||!p)return err("Enter a username and password.");if(c&&p!==$("lgPass2").value)return err("The two passwords do not match.");
$("lgGo").disabled=true;err("");
try{const r=await fetch(API+(c?"/api/register":"/api/login"),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({user:u,pass:p})});let j=null;try{j=await r.json()}catch(e){}
if(!j){err("The server is still updating. Try again in a minute, or play as a guest.")}else if(!r.ok){err(j.error||"The server did not answer. Try again in a moment.")}
else{localStorage.setItem(AUTHK,JSON.stringify({user:j.user,token:j.token}));try{localStorage.removeItem(GUESTK)}catch(e){}location.reload();return}}
catch(e){err("Cannot reach the server. Check your connection, or play as a guest.")}
$("lgGo").disabled=false}
$("lgGo").addEventListener("click",doAuth);
$("login").addEventListener("keydown",e=>{if(e.code==="Enter"){e.preventDefault();doAuth()}});
$("login").addEventListener("click",e=>{if(e.target.id==="lgSwap")showLogin(lgMode==="login"?"create":"login")});
$("lgGuest").addEventListener("click",()=>{try{localStorage.setItem(GUESTK,"1")}catch(e){}guest=true;showHeroes()});
// ---- hero select
const INFO={Paladin:["Hybrid &middot; Melee","Mace, shield and plate. Strike, Consecrate, Holy Light."],Mage:["Caster &middot; Ranged","Cloth and staff. Fire Bolt, Frost Nova, Blink."],Rogue:["Melee &middot; Burst","Leather and daggers. Stab, Shadow Step, Fan of Knives."]};
let curCls="Paladin";try{const c=localStorage.getItem("ashen3d_class");if(CLASSES.includes(c))curCls=c}catch(e){}
function showHeroes(){sel.hidden=false;sel.className="sel-roster";$("login").hidden=true;$("heroes").hidden=false;showAcct();const H=$("hcards");H.innerHTML="";
for(const c of CLASSES){let lv=1,has=false;try{const sv=JSON.parse(localStorage.getItem(keyOf(c))||"null");if(sv){lv=sv.lv||1;has=true}}catch(e){}
const b=document.createElement("button");b.className="hc"+(c===curCls?" sel":"");b.innerHTML=`<b>${c}</b><em>${INFO[c][0]} &middot; ${has?"Level "+lv:"New hero"}</em><span>${INFO[c][1]}</span>`;
b.onclick=()=>{if(c===curCls)return;try{localStorage.setItem("ashen3d_class",c)}catch(e){}$("heroEnter").disabled=true;$("heroEnter").textContent="Loading hero\u2026";location.reload()};H.appendChild(b)}}
window.__showHeroes=showHeroes;
$("heroEnter").addEventListener("click",()=>{if(window.__enter)window.__enter()});
addEventListener("ashen-ready",()=>{const b=$("heroEnter");b.disabled=false;b.textContent="Enter Emberwatch"});
if(window.__ashenReady){const b=$("heroEnter");b.disabled=false;b.textContent="Enter Emberwatch"}
if(auth||guest)showHeroes();else showLogin("login");
// ---- the live volcano scene (from the 2D game)
(function loginScene(){
const cv=document.getElementById('loginBg'),g=cv.getContext('2d');let W=0,H=0,DPR=Math.min(1.5,devicePixelRatio||1),on=false,centerV=false;
const touch=matchMedia('(pointer:coarse)').matches,ASH=touch?.4:.6,ERU=.55;
function rs(){W=cv.clientWidth;H=cv.clientHeight;cv.width=W*DPR;cv.height=H*DPR;g.setTransform(DPR,0,0,DPR,0,0);build()}
addEventListener('resize',()=>{if(on)rs()});
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
const stars=[],flakes=[],sparks=[],smoke=[],mist=[];let layers=[],volc=null,gullies=[],trees=[],fires=[],tower=null,bolt=null;
// fractal ridge line: midpoint displacement
function fractal(n,rough){const a=new Float32Array(n+1);a[0]=rnd()-.5;a[n]=rnd()-.5;let st=n,amp=1;while(st>1){const h=st>>1;for(let i=h;i<n;i+=st)a[i]=(a[i-h]+a[i+h])/2+(rnd()-.5)*amp;st=h;amp*=rough}return a}
function build(){seed=11;stars.length=0;for(let i=0;i<140;i++)stars.push({x:rnd()*W,y:rnd()*H*.45,r:rnd()*1.1+.3,p:rnd()*6});
 const hor=H*.74;
 // distant ridge behind the volcano
 const mk=(y,amp,rough,col,haze)=>{const n=256,f=fractal(n,rough),pts=[];for(let i=0;i<=n;i++){const x=-30+(W+60)*i/n;pts.push([x,y-(f[i]+.5)*amp])}return{pts,col,haze}};
 layers={far:mk(hor-H*.02,H*.12,.55,'#2b140d',.55),mid:mk(hor+H*.03,H*.10,.52,'#1b0d08',.35),near:mk(hor+H*.10,H*.12,.5,'#0f0706',.1),front:mk(H*.97,H*.10,.5,'#070404',0)};
 // the volcano: far away, so modest in size, but with a detailed jagged flank
 const wide=W>900,cx=wide&&!centerV?W*.73:W*.5,half=Math.min(wide?W*.3:W*.36,H*.8),top=H*.3,by=hor+H*.03;   // beside the login card on wide screens so it isn't hidden
 const n=320,f=fractal(n,.56),pts=[];
 for(let i=0;i<=n;i++){const t=i/n,x=cx-half+t*half*2,u=Math.abs(t-.5)*2;let y=top+Math.pow(u,.86)*(by-top);y+=f[i]*(by-top)*.07*Math.min(1,u*6);if(u<.045)y+=(.045-u)/.045*(by-top)*.035;pts.push([x,y])}
 volc={cx,top,by,half,craterW:half*.09,pts,n,cy:top+(by-top)*.032};
 // gullies running down the flanks
 gullies=[];for(let k=0;k<46;k++){const side=k%2?1:-1,u0=.08+rnd()*.5,x0=cx+side*u0*half;let x=x0,y=profY(x0);const pts=[[x,y]];const len=(by-y)*(.5+rnd()*.5),steps=14;for(let s=1;s<=steps;s++){x+=side*(half*.012+rnd()*half*.012)*(1+u0);y+=len/steps*(.85+rnd()*.3);pts.push([x,y])}
  gullies.push({pts,lava:k<9,ph:rnd()*6,w:.6+rnd()*1.2,d:rnd()})}
 // dead trees and a ruined tower on the near ridges
 trees=[];for(let i=0;i<46;i++){const x=rnd()*W,L=i%3===0?layers.near:layers.front,py=ptY(L,x);trees.push({x,y:py+2,h:(L===layers.near?10:22)+rnd()*(L===layers.near?14:40),L:L===layers.near?0:1,s:rnd()*6})}
 const tx=W*.14,ty=ptY(layers.near,tx);tower={x:tx,y:ty+2,w:Math.max(14,W*.013),h:Math.max(46,H*.075)};
 fires=[];for(let i=0;i<7;i++){const x=W*(.62+rnd()*.3);fires.push({x,y:ptY(layers.mid,x)+3,p:rnd()*6,s:.6+rnd()})}
 mist.length=0;for(let i=0;i<9;i++)mist.push({x:rnd()*W,y:hor-H*.03+rnd()*H*.12,w:W*(.4+rnd()*.5),h:H*(.03+rnd()*.04),v:4+rnd()*8,a:.07+rnd()*.07});
}
function ptY(L,x){const p=L.pts;const t=(x+30)/(W+60)*(p.length-1);const i=Math.max(0,Math.min(p.length-2,Math.floor(t)));return p[i][1]+(p[i+1][1]-p[i][1])*(t-i)}
function profY(x){const p=volc.pts,t=(x-(volc.cx-volc.half))/(volc.half*2)*(p.length-1);if(t<=0||t>=p.length-1)return volc.by;const i=Math.floor(t);return p[i][1]+(p[i+1][1]-p[i][1])*(t-i)}
function path(L,bottom){g.beginPath();g.moveTo(L.pts[0][0],bottom);for(const p of L.pts)g.lineTo(p[0],p[1]);g.lineTo(L.pts[L.pts.length-1][0],bottom);g.closePath()}
let drg=null,nextDrg=1.5,flapP=0;
function drawDragon(d,T,dt){const s=H/720*1.5,x=d.x,y=d.y;flapP+=dt*(d.glide>0?1.2:5.2);const a=Math.sin(flapP),a2=Math.sin(flapP-.5);
 g.save();g.translate(x,y);g.scale(d.dir*s,s);g.rotate(-d.tilt);
 const body='#080403',wing=(sg,al)=>{const S=[3,-3],E=[-18,1],amp=(d.glide>0?.45:1),T=[-8+Math.cos(flapP)*5*sg,-4-32*a*sg*amp-3*sg],L=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],P1=L(T,E,.36),P2=L(T,E,.7);P1[1]+=1;P2[1]+=2;
  g.beginPath();g.moveTo(S[0],S[1]);g.quadraticCurveTo(T[0]+9,(S[1]+T[1])/2-3,T[0],T[1]);
  g.quadraticCurveTo(L(T,P1,.5)[0]+1,L(T,P1,.5)[1]+7,P1[0],P1[1]);g.quadraticCurveTo(L(P1,P2,.5)[0]+1,L(P1,P2,.5)[1]+6,P2[0],P2[1]);g.quadraticCurveTo(L(P2,E,.5)[0]+1,L(P2,E,.5)[1]+5,E[0],E[1]);g.lineTo(-4,1);g.closePath();
  g.fillStyle=`rgba(12,6,4,${al})`;g.fill();
  g.strokeStyle=`rgba(255,120,45,${.4*al})`;g.lineWidth=.9;g.beginPath();g.moveTo(S[0],S[1]);g.quadraticCurveTo(T[0]+9,(S[1]+T[1])/2-3,T[0],T[1]);g.stroke();
  g.strokeStyle=`rgba(60,25,15,${al})`;g.lineWidth=.7;g.beginPath();g.moveTo(S[0],S[1]);g.lineTo(P1[0],P1[1]);g.moveTo(S[0],S[1]);g.lineTo(P2[0],P2[1]);g.stroke()};
  wing(-.7,.65);
 // tail
 g.strokeStyle=body;g.lineCap='round';for(let k=0;k<12;k++){const u=k/12,wx=-10-u*44,wy=2+Math.sin(T*3+u*4)*3*u+u*5;g.lineWidth=5*(1-u)+.6;const u2=(k+1)/12;g.beginPath();g.moveTo(wx,wy);g.lineTo(-10-u2*44,2+Math.sin(T*3+u2*4)*3*u2+u2*5);g.stroke()}
 g.fillStyle=body;g.beginPath();g.moveTo(-54,8);g.lineTo(-62,3);g.lineTo(-58,10);g.fill();
 // body, neck, head
 g.beginPath();g.ellipse(0,0,13,5.2,.05,0,7);g.fill();g.strokeStyle='rgba(255,130,50,.35)';g.lineWidth=.8;g.stroke();g.strokeStyle=body;
 g.lineWidth=4.2;g.beginPath();g.moveTo(9,-1);g.quadraticCurveTo(20,-4,24,-12+Math.sin(T*1.5)*1.2);g.stroke();
 g.beginPath();g.moveTo(22,-15);g.lineTo(35,-13);g.lineTo(23,-9);g.closePath();g.fill();g.beginPath();g.moveTo(23,-14);g.lineTo(19,-19);g.lineTo(26,-15);g.fill();
 g.fillStyle='rgba(255,170,70,.95)';g.fillRect(28.5,-13.2,1.6,1.2);
 // legs tucked
 g.strokeStyle=body;g.lineWidth=2;g.beginPath();g.moveTo(4,4);g.lineTo(0,10);g.lineTo(-4,9);g.moveTo(-6,4);g.lineTo(-9,9);g.stroke();
 wing(1,.95);
 // belly lit by the crater glow
 g.fillStyle='rgba(255,120,40,.22)';g.beginPath();g.ellipse(0,2.4,11,2,0,0,7);g.fill();
 g.restore()}
let t0=performance.now(),erupt=0,boomNow=false,flash=0,nextBolt=3;
function frame(now){if(!on)return;const dt=Math.min(.05,(now-t0)/1000);t0=now;const T=now/1000;const eru=ERU,ashD=ASH;
 const hor=H*.74;
 const sky=g.createLinearGradient(0,0,0,hor+H*.05);sky.addColorStop(0,'#080506');sky.addColorStop(.4,'#1d0c08');sky.addColorStop(.75,'#5a210f');sky.addColorStop(1,'#a8461a');g.fillStyle=sky;g.fillRect(0,0,W,H);
 for(const s of stars){g.globalAlpha=(.2+.2*Math.sin(T*1.2+s.p))*(1-s.y/(H*.45));g.fillStyle='#ffe9c8';g.fillRect(s.x,s.y,s.r,s.r)}g.globalAlpha=1;
 // eruption
 erupt=Math.max(0,erupt-dt*.3);
 if(boomNow||(eru>0&&Math.random()<dt*.1*eru)){erupt=1;boomNow=false;for(let i=0;i<70*(.4+eru);i++){const a=-Math.PI/2+(Math.random()-.5)*1.3,sp=170+Math.random()*300;sparks.push({x:volc.cx+(Math.random()-.5)*volc.craterW,y:volc.cy,vx:Math.cos(a)*sp*(.5+Math.random()*.6),vy:Math.sin(a)*sp,l:2+Math.random()*2.2})}}
 const rate=24+eru*60+erupt*110;for(let i=0;i<rate*dt;i++)smoke.push({x:volc.cx+(Math.random()-.5)*volc.craterW*.7,y:volc.cy-2,vx:(Math.random()-.5)*8,vy:-(26+Math.random()*34+erupt*60),r:9+Math.random()*9,l:0,L:11+Math.random()*7});
 // sky glow behind everything
 const gl=g.createRadialGradient(volc.cx,volc.cy,6,volc.cx,volc.cy,H*.75);gl.addColorStop(0,`rgba(255,150,60,${.4+.25*erupt})`);gl.addColorStop(.35,'rgba(210,80,25,.2)');gl.addColorStop(1,'rgba(210,80,25,0)');g.fillStyle=gl;g.fillRect(0,0,W,H);
 // dragon crossing the sky
 nextDrg-=dt;if(!drg&&nextDrg<=0){const dir=Math.random()<.5?1:-1;drg={dir,x:dir>0?-90:W+90,y:H*(.16+Math.random()*.14),v:(W+180)/(34+Math.random()*10),ph:Math.random()*6,glide:0,tilt:0,gt:3};}
 if(drg){drg.x+=drg.dir*drg.v*dt;drg.gt-=dt;if(drg.gt<0){drg.glide=drg.glide>0?0:2+Math.random()*2;drg.gt=drg.glide>0?drg.glide:4+Math.random()*4}const by=Math.sin(T*.6+drg.ph)*H*.012;drg.tilt=Math.cos(T*.6+drg.ph)*.06;drg.y+=Math.cos(T*.6+drg.ph)*H*.012*.6*dt+(drg.glide>0?H*.004*dt:0);drawDragon({x:drg.x,y:drg.y+by,dir:drg.dir,glide:drg.glide,tilt:drg.tilt},T,dt);if(drg.x<-120||drg.x>W+120){drg=null;nextDrg=25+Math.random()*25}}
 // far ridge
 g.fillStyle=layers.far.col;path(layers.far,H);g.fill();
 // smoke column (behind the cone's silhouette, lit from the crater)
 for(let i=smoke.length-1;i>=0;i--){const s=smoke[i];s.l+=dt;if(s.l>s.L){smoke.splice(i,1);continue}const h=(volc.cy-s.y)/(H*.3);s.vx+=dt*(4+h*9);s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy*=.994;s.r+=dt*(7+h*5)}
 for(const s of smoke){const u=s.l/s.L,d=Math.hypot(s.x-volc.cx,s.y-volc.cy),lit=Math.max(0,1-d/(H*.3));const a=(1-u)*Math.min(1,u*10)*.42;const r=26+lit*190|0,gg=18+lit*80|0,b=18+lit*22|0;const sg=g.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r);sg.addColorStop(0,`rgba(${r},${gg},${b},${a})`);sg.addColorStop(1,`rgba(${r},${gg},${b},0)`);g.fillStyle=sg;g.fillRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2)}
 // lightning
 nextBolt-=dt;if(nextBolt<0&&erupt>.25){nextBolt=2+Math.random()*5;flash=1;bolt={x:volc.cx+(Math.random()-.5)*volc.half*.4,y:volc.top-H*.1-Math.random()*H*.1,t:.16}}
 flash=Math.max(0,flash-dt*3);if(flash>0){g.fillStyle=`rgba(255,190,140,${flash*.09})`;g.fillRect(0,0,W,H)}
 if(bolt&&bolt.t>0){bolt.t-=dt;g.strokeStyle='rgba(255,225,190,.85)';g.lineWidth=1.2;g.beginPath();let x=bolt.x,y=bolt.y;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(Math.random()-.5)*24;y+=H*.022;g.lineTo(x,y)}g.stroke()}
 // the volcano body
 const vb=g.createLinearGradient(0,volc.top,0,volc.by);vb.addColorStop(0,'#3a1c12');vb.addColorStop(.45,'#24110b');vb.addColorStop(1,'#180a06');
 g.fillStyle=vb;g.beginPath();g.moveTo(volc.pts[0][0],volc.by+12);for(const p of volc.pts)g.lineTo(p[0],p[1]);g.lineTo(volc.pts[volc.n][0],volc.by+12);g.fill();
 // lit left flank (toward the glow) and shaded right flank
 g.save();g.beginPath();g.moveTo(volc.pts[0][0],volc.by+12);for(const p of volc.pts)g.lineTo(p[0],p[1]);g.lineTo(volc.pts[volc.n][0],volc.by+12);g.clip();
 const sh=g.createLinearGradient(volc.cx-volc.half,0,volc.cx+volc.half,0);sh.addColorStop(0,'rgba(120,45,20,.28)');sh.addColorStop(.5,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=sh;g.fillRect(volc.cx-volc.half,volc.top-4,volc.half*2,volc.by-volc.top+16);
 // gullies: dark ravines with a faint lit edge, some carrying lava
 g.lineCap='round';g.lineJoin='round';
 for(const q of gullies){g.beginPath();q.pts.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=`rgba(8,3,2,${.35+q.d*.3})`;g.lineWidth=q.w*1.8;g.stroke();g.beginPath();q.pts.forEach((p,k)=>k?g.lineTo(p[0]+1.3,p[1]):g.moveTo(p[0]+1.3,p[1]));g.strokeStyle='rgba(190,80,35,.13)';g.lineWidth=.8;g.stroke()}
 for(const q of gullies)if(q.lava){const n=q.pts.length,fl=.75+.25*Math.sin(T*2.3+q.ph);for(let k=0;k<n-1;k++){const f=1-k/n;g.strokeStyle=`rgba(255,${120+f*90|0},50,${(.15+f*.7)*fl})`;g.lineWidth=q.w*(1.2+f*1.8);g.beginPath();g.moveTo(q.pts[k][0],q.pts[k][1]);g.lineTo(q.pts[k+1][0],q.pts[k+1][1]);g.stroke()}
  const u=((T*.05*(1+eru)+q.ph/6)%1),k=Math.min(n-1,u*(n-1)|0),p=q.pts[k],rg=g.createRadialGradient(p[0],p[1],0,p[0],p[1],5);rg.addColorStop(0,'rgba(255,235,160,.85)');rg.addColorStop(1,'rgba(255,110,30,0)');g.fillStyle=rg;g.fillRect(p[0]-5,p[1]-5,10,10)}
 // glowing fissures near the summit
 for(let k=0;k<6;k++){const u=-.35+k*.14,x=volc.cx+u*volc.half*.5,y=profY(x)+6+k*3;g.strokeStyle=`rgba(255,150,60,${.35+.25*Math.sin(T*3+k)})`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+4,y+9);g.lineTo(x-1,y+16);g.stroke()}
 g.restore();
 // rim light along the skyline
 g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,120,45,.3)';g.lineWidth=1.4;g.beginPath();volc.pts.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore();
 // crater: molten pool and glow
 const cg=g.createRadialGradient(volc.cx,volc.cy,1,volc.cx,volc.cy,volc.craterW*2.8);cg.addColorStop(0,'rgba(255,235,160,.95)');cg.addColorStop(.3,'rgba(255,140,45,.75)');cg.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=cg;g.fillRect(volc.cx-volc.craterW*3,volc.cy-volc.craterW*3,volc.craterW*6,volc.craterW*6);
 // haze wrapping the base: the volcano is far away
 const hz=g.createLinearGradient(0,volc.top+(volc.by-volc.top)*.35,0,volc.by+H*.05);hz.addColorStop(0,'rgba(130,52,22,0)');hz.addColorStop(.7,'rgba(135,55,24,.5)');hz.addColorStop(1,'rgba(150,62,26,.75)');g.fillStyle=hz;g.fillRect(0,volc.top,W,volc.by-volc.top+H*.06);
 // sparks and bombs
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.l-=dt;if(s.l<=0||s.y>volc.by){sparks.splice(i,1);continue}s.vy+=260*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const a=Math.min(1,s.l);g.fillStyle=`rgba(255,${150+a*80|0},60,${a*.9})`;g.beginPath();g.arc(s.x,s.y,1+a*.7,0,7);g.fill();g.fillStyle=`rgba(255,120,40,${a*.15})`;g.beginPath();g.arc(s.x,s.y,5,0,7);g.fill()}
 if(Math.random()<dt*(5+eru*14)){const a=-Math.PI/2+(Math.random()-.5)*1.1;sparks.push({x:volc.cx+(Math.random()-.5)*volc.craterW,y:volc.cy,vx:Math.cos(a)*(70+Math.random()*130),vy:Math.sin(a)*(110+Math.random()*160),l:1.4+Math.random()*1.4})}
 // mid ridge with distant burning farms
 g.fillStyle=layers.mid.col;path(layers.mid,H);g.fill();
 for(const f of fires){const a=.6+.4*Math.sin(T*7+f.p)*Math.sin(T*3.1+f.p);const rg=g.createRadialGradient(f.x,f.y,0,f.x,f.y,10*f.s);rg.addColorStop(0,`rgba(255,170,70,${.8*a})`);rg.addColorStop(1,'rgba(255,100,30,0)');g.fillStyle=rg;g.fillRect(f.x-12*f.s,f.y-12*f.s,24*f.s,24*f.s)}
 // drifting mist
 for(const m of mist){m.x+=m.v*dt;if(m.x-m.w>W)m.x=-m.w;const rg=g.createRadialGradient(m.x,m.y,0,m.x,m.y,m.w*.5);rg.addColorStop(0,`rgba(120,52,26,${m.a})`);rg.addColorStop(1,'rgba(120,52,26,0)');g.save();g.translate(m.x,m.y);g.scale(1,m.h/(m.w*.5));g.translate(-m.x,-m.y);g.fillStyle=rg;g.fillRect(m.x-m.w*.5,m.y-m.w*.5,m.w,m.w);g.restore()}
 // near ridge, ruined tower and dead trees
 g.fillStyle=layers.near.col;path(layers.near,H);g.fill();
 {const tw=tower;g.fillStyle='#0a0504';g.fillRect(tw.x-tw.w/2,tw.y-tw.h,tw.w,tw.h);g.beginPath();g.moveTo(tw.x-tw.w/2,tw.y-tw.h);g.lineTo(tw.x-tw.w*.2,tw.y-tw.h-6);g.lineTo(tw.x,tw.y-tw.h+2);g.lineTo(tw.x+tw.w*.3,tw.y-tw.h-9);g.lineTo(tw.x+tw.w/2,tw.y-tw.h);g.fill();const fl=.6+.4*Math.sin(T*9)*Math.sin(T*4.3);g.fillStyle=`rgba(255,160,60,${.8*fl})`;g.fillRect(tw.x-1.5,tw.y-tw.h*.6,3,5);const wg=g.createRadialGradient(tw.x,tw.y-tw.h*.6+2,0,tw.x,tw.y-tw.h*.6+2,16);wg.addColorStop(0,`rgba(255,150,50,${.25*fl})`);wg.addColorStop(1,'rgba(255,150,50,0)');g.fillStyle=wg;g.fillRect(tw.x-16,tw.y-tw.h*.6-14,32,32)}
 const tree=(x,y,h,col,s)=>{g.strokeStyle=col;g.lineCap='round';g.lineWidth=Math.max(1,h*.07);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(s)*2,y-h);g.stroke();for(let k=0;k<4;k++){const by=y-h*(.35+k*.17),d=(k%2?1:-1),l=h*(.34-k*.05);g.lineWidth=Math.max(.8,h*.04);g.beginPath();g.moveTo(x,by);g.lineTo(x+d*l,by-l*.7);g.lineTo(x+d*l*1.3,by-l*.7-l*.35);g.stroke()}};
 for(const t of trees)if(t.L===0)tree(t.x,t.y,t.h,'#0c0605',t.s);
 g.fillStyle=layers.front.col;path(layers.front,H);g.fill();
 for(const t of trees)if(t.L===1)tree(t.x,t.y,t.h,'#050303',t.s);
 const fg=g.createLinearGradient(0,H*.86,0,H);fg.addColorStop(0,'rgba(5,3,3,0)');fg.addColorStop(1,'rgba(4,2,2,.9)');g.fillStyle=fg;g.fillRect(0,H*.85,W,H*.15);
 // falling ash: far flakes small and soft, near flakes large and blurred
 const want=Math.round((W*H/8000)*ashD*2.2);while(flakes.length<want)flakes.push(mkf(true));while(flakes.length>want)flakes.pop();
 const wind=Math.sin(T*.25)*12+24;
 for(const f of flakes){f.y+=f.v*dt;f.x+=(wind*f.z+Math.sin(T*f.sw+f.p)*9*f.z)*dt;f.rot+=dt*f.rs;if(f.y>H+8||f.x>W+12)Object.assign(f,mkf(false));
  const a=.2+f.z*.6;g.save();g.translate(f.x,f.y);g.rotate(f.rot);if(f.z>.8){g.filter='blur(1.2px)'}g.fillStyle=f.hot?`rgba(255,150,70,${a})`:`rgba(${150+f.z*60|0},${140+f.z*50|0},${135+f.z*45|0},${a})`;g.beginPath();g.ellipse(0,0,f.s*1.2,f.s*.7,0,0,7);g.fill();g.restore()}
 g.filter='none';
 const vg=g.createRadialGradient(W/2,H*.5,H*.35,W/2,H*.5,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H);
 requestAnimationFrame(frame)}
function mkf(init){const z=Math.pow(Math.random(),1.6);return{x:Math.random()*W-(init?0:W*.3),y:init?Math.random()*H:-8,z:.25+z*.75,s:.7+z*3.2,v:20+z*66+Math.random()*20,sw:.5+Math.random()*1.5,p:Math.random()*6,rot:Math.random()*6,rs:(Math.random()-.5)*2,hot:Math.random()<.07}}
function start(){if(on)return;on=true;rs();t0=performance.now();requestAnimationFrame(frame)}
function stop(){on=false}
const sel=document.getElementById('select');
function sync(){const cv2=sel.classList.contains('sel-roster');if(cv2!==centerV){centerV=cv2;if(on)rs()}(!sel.hidden&&(sel.classList.contains('sel-login')||cv2))?start():stop()}
new MutationObserver(sync).observe(sel,{attributes:true,attributeFilter:['class','hidden']});sync();
})();
})();
