// Minimal "Edge Rail" HUD — mirrors the 2D game's desktop layout.
const $ = id => document.getElementById(id);
const st = document.createElement("style");
st.textContent = `
body{font-family:"Alegreya Sans",system-ui,sans-serif}
#hud,#cross,#snd{display:none!important}
#ui .uf{background:none;border:0;box-shadow:none}
#pf{left:20px!important;top:20px!important;width:290px;border-radius:0;padding:0;gap:12px}
#pf .port,#pf canvas.pc{width:64px;height:64px}
#pf canvas.pc{border:2px solid #9fc4ff;box-shadow:0 2px 10px rgba(0,0,0,.5)}
#pf .lvlb{right:-6px;bottom:-4px;min-width:22px;height:22px;font-size:11px;background:rgba(14,10,8,.85);border:1px solid rgba(236,226,208,.4);color:#f3d9b0}
#pf .nm{font-size:21px;color:#f3d9b0;text-shadow:0 1px 4px #000,0 0 8px #000}
#pf .sub{color:#cbbfae;text-shadow:0 1px 3px #000}
#tf{top:78px!important;left:50%!important;transform:translateX(-50%);width:360px!important;padding:9px 14px!important;background:rgba(14,10,8,.62)!important;border:1px solid rgba(224,85,74,.45)!important;border-radius:12px!important;backdrop-filter:blur(6px);box-shadow:none!important}
#tf .body{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:baseline}
#tf .bar{grid-column:1/-1;height:12px;border-radius:6px}
#tf .nm{font-size:17px;text-align:left!important} #tf .sub{text-align:right!important}
#tf.boss{border-color:#e0b84c!important;box-shadow:0 0 14px rgba(224,184,76,.35)!important}
#mini{right:20px!important;top:20px!important;width:204px!important;box-sizing:border-box;padding:6px;display:flex;flex-direction:column;background:rgba(14,10,8,.62);border:1px solid rgba(236,226,208,.16);border-radius:14px;backdrop-filter:blur(6px)}
#mini canvas{width:190px!important;height:190px!important;border:0!important;border-radius:9px!important;box-shadow:none!important}
#miniZ{order:-1;margin:0 0 5px!important;padding:0 4px;text-align:left!important;font:500 14px "Alegreya Sans",sans-serif!important;color:#f3d9b0!important}
#mini>div:last-child{text-align:left!important;padding:4px 4px 0;font:12px "Alegreya Sans",sans-serif!important;color:#cbbfae!important}
#qt{top:284px!important;right:20px!important;width:204px!important;background:none!important;border:0!important;box-shadow:none!important;text-align:right;padding:0 2px!important;text-shadow:0 1px 4px #000,0 0 8px #000}
#qt:before{content:"QUEST";display:block;font-size:11px;letter-spacing:.14em;color:#e8702a;margin-bottom:3px}
#qt b{font:500 15px "Alegreya Sans",sans-serif!important;color:#f3d9b0!important;margin-top:6px}
#zn{top:14px!important;font:28px "IM Fell English SC",Georgia,serif!important;color:#f3d9b0;letter-spacing:.02em}
#zn small{font:12px "Alegreya Sans",sans-serif!important;color:#e8702a;letter-spacing:.2em;text-transform:uppercase;margin-top:2px}
#dock{bottom:20px!important;flex-direction:column-reverse!important;align-items:center!important;gap:8px!important}
#xpw{width:536px;max-width:90vw}
.ab{width:54px;height:54px;border-radius:10px}
#gold{left:auto!important;top:auto!important;right:20px;bottom:20px;text-align:right;font-size:15px!important;color:#f3d9b0!important;text-shadow:0 1px 3px #000,0 0 6px #000;line-height:1.35}
#gold b{color:#ffd65a;font-weight:500}
#loot{left:20px!important;bottom:20px!important;width:320px!important;-webkit-mask-image:linear-gradient(transparent,#000 45%);mask-image:linear-gradient(transparent,#000 45%);text-shadow:0 1px 3px #000,0 0 6px #000}
#rail{position:absolute;right:20px;top:max(350px,calc(50% - 40px));display:flex;flex-direction:column;gap:6px;pointer-events:auto}
#rail button{position:relative;width:36px;height:36px;padding:0;border:1px solid rgba(236,226,208,.18);border-radius:10px;background:rgba(14,10,8,.7);backdrop-filter:blur(6px);color:#cbbfae;font-size:18px;cursor:pointer;display:grid;place-items:center;font-family:inherit}
#rail button:hover{border-color:#e8702a;color:#f3d9b0}
#rail .hscd{position:absolute;left:-2px;right:-2px;bottom:-14px;font-size:10px;text-align:center;color:#cbbfae;text-shadow:0 1px 2px #000}
#help{display:none;left:auto!important;right:66px;top:max(350px,calc(50% - 40px));bottom:auto!important;transform:none!important;width:290px;max-width:290px;text-align:left!important;font:14px/1.9 "Alegreya Sans",sans-serif!important;background:rgba(14,10,8,.82)!important;border:1px solid rgba(236,226,208,.16);border-radius:12px!important;padding:12px 14px!important;color:#cbbfae;pointer-events:auto}
#help.on{display:block}
#help kbd{display:inline-block;min-width:18px;text-align:center;padding:0 6px;margin-right:6px;border:1px solid rgba(236,226,208,.3);border-radius:5px;background:rgba(0,0,0,.4);font:12px "Alegreya Sans",sans-serif;color:#f3d9b0}
#help h4{margin:0 0 4px;font:500 16px "IM Fell English SC",serif;color:#f3d9b0}
#help a{color:#e8702a}
#msg{font-family:"IM Fell English SC",Georgia,serif!important}
`;
document.head.appendChild(st);

// right-edge rail
const rail = document.createElement("div"); rail.id = "rail";
const B = [["🎒", "Bags (I)", "KeyI"], ["✦", "Talents (N)", "KeyN"], ["🛡", "Armory (O)", "KeyO"], ["⚑", "Guild (G)", "KeyG"], ["📜", "Quests (L)", "KeyL"], ["🗺", "Map (M)", "KeyM"], ["♪", "Sound (J)", "KeyJ"], ["⌂", "Hearth (H)", "KeyH"], ["?", "Help", "help"]];
for (const [g, t, c] of B) {
  const b = document.createElement("button"); b.title = t; b.textContent = g;
  if (c === "KeyH") { const cd = document.createElement("i"); cd.className = "hscd"; cd.style.fontStyle = "normal"; b.appendChild(cd); b._cd = cd; }
  b.onclick = () => { if (c === "help") toggleHelp(); else { dispatchEvent(new KeyboardEvent("keydown", { code: c, key: c.slice(3).toLowerCase(), bubbles: true })); dispatchEvent(new KeyboardEvent("keyup", { code: c, bubbles: true })); } b.blur(); };
  rail.appendChild(b);
}
$("ui").appendChild(rail);
const hb = rail.querySelector("button[title^=Hearth]");
setInterval(() => { const g = $("gold"); if (!g || !hb) return; /* hearth cd shown from original text if present */ const m = (g.dataset.hs || ""); hb._cd.textContent = m; }, 1000);

// help panel
const help = $("help");
help.innerHTML = `<h4>Controls</h4>
<div><kbd>W S</kbd>move <kbd>A D</kbd>turn <kbd>Q E</kbd>strafe</div>
<div><kbd>Shift</kbd>run <kbd>Space</kbd>jump <kbd>R</kbd>auto-run</div>
<div><kbd>1-4</kbd>abilities <kbd>5</kbd>potion <kbd>X</kbd>block (hold)</div>
<div><kbd>Tab</kbd>target <kbd>F</kbd>talk <kbd>Click</kbd>select</div>
<div><kbd>Left-drag</kbd>orbit <kbd>Right-drag</kbd>steer <kbd>Wheel</kbd>zoom</div>
<div><kbd>I</kbd>bags <kbd>N</kbd>talents <kbd>O</kbd>armory <kbd>G</kbd>guild</div>
<div><kbd>L</kbd>quests <kbd>M</kbd>map <kbd>H</kbd>hearth <kbd>J</kbd>sound</div>
<div style="margin-top:6px"><a href="../">2D game</a> · <a href="editor.html">Map editor</a></div>`;
function toggleHelp(v) { const on = v != null ? v : !help.classList.contains("on"); help.classList.toggle("on", on); try { localStorage.setItem("ashen3d_help", on ? "1" : "0"); } catch (e) {} }
let init = "0"; try { init = localStorage.getItem("ashen3d_help") ?? "0"; } catch (e) {}
toggleHelp(init === "1");
addEventListener("keydown", e => { if (e.key === "?" && !(e.target && e.target.tagName === "INPUT")) toggleHelp(); });
