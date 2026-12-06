// Party, healing allies and guilds for the 3D client. Server does the bookkeeping; this is the UI + commands.
const COL = { Warrior: "#c9885a", Paladin: "#f5d27a", Rogue: "#ffe566", Mage: "#6ec6ff", Priest: "#f4f4f4", Ranger: "#8fd16a", Warlock: "#a98bff", Druid: "#ff9a4a", Necromancer: "#9cffc0", Shaman: "#4aa3ff" };
const RANKS = ["Guild Master", "Officer", "Member", "Initiate"];
const esc = s => String(s == null ? "" : s).replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
export function createSocial(E) {
  const { MPS, PT, mpSend, log, $, ui, myName } = E;
  const css = document.createElement("style");
  css.textContent = `#pty{position:absolute;left:16px;top:176px;display:grid;gap:6px;width:210px;pointer-events:auto}
#pty .pm{background:linear-gradient(#2a211b,#17120f);border:1px solid #5a4630;border-radius:6px;padding:4px 8px 6px;font:13px Georgia,serif;color:#ffe2a0;box-shadow:0 3px 10px rgba(0,0,0,.4)}
#pty .pm b{font-weight:600;display:inline-block;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}
#pty .pm small{float:right;color:#a89a88;font-size:11px;margin-top:2px}
#pty .pm i{display:block;height:7px;border-radius:4px;background:rgba(0,0,0,.6);margin-top:3px;overflow:hidden} #pty .pm i u{display:block;height:100%;background:linear-gradient(#7ad67a,#3f9a3f 55%,#2a6a2a)}
#toasts{position:absolute;right:16px;top:190px;display:grid;gap:8px;width:250px;pointer-events:auto}
#toasts .ts{background:linear-gradient(#2a211b,#17120f);border:2px solid #8a6a3a;border-radius:8px;padding:8px 10px;font:14px Georgia,serif;color:#ffe9b0;box-shadow:0 6px 18px rgba(0,0,0,.5)}
#toasts .ts button,#gp button{font:13px Georgia,serif;margin:6px 6px 0 0;padding:3px 10px;border-radius:5px;border:1px solid #8a6a3a;background:#3a2c20;color:#ffe2a0;cursor:pointer} #toasts .ts button:hover,#gp button:hover{background:#5a4430}
#gp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:420px;max-width:92vw;max-height:78vh;overflow:auto;display:none;pointer-events:auto;background:linear-gradient(#2a211b,#17120f);border:2px solid #8a6a3a;border-radius:10px;padding:14px 16px;color:#ffe9b0;font:14px Georgia,serif;box-shadow:0 10px 40px rgba(0,0,0,.65)}
#gp h2{margin:0 0 4px;font:22px "IM Fell English SC",Georgia,serif;color:#ffd88a} #gp .mo{color:#c9b890;font-style:italic;margin:2px 0 8px} #gp .r{display:flex;gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid #3a2c20} #gp .r span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} #gp .on{width:8px;height:8px;border-radius:50%;background:#555;flex:none} #gp .on.y{background:#6aff7a} #gp .r button{margin:0;padding:1px 6px;font-size:12px}
#gp input{background:rgba(14,8,5,.9);color:#ffe9b0;border:1px solid #8a6a3a;border-radius:5px;padding:4px 8px;font:14px Georgia,serif;width:60%}`;
  document.head.appendChild(css);
  const pty = document.createElement("div"); pty.id = "pty"; ui.appendChild(pty);
  const toasts = document.createElement("div"); toasts.id = "toasts"; ui.appendChild(toasts);
  const gp = document.createElement("div"); gp.id = "gp"; ui.appendChild(gp);
  // ---- guild identity kept with the character in this browser
  const SK = "ashen3d_guild_" + myName.toLowerCase(); let GS = {}; try { GS = JSON.parse(localStorage.getItem(SK) || "{}") || {}; } catch (e) {}
  if (!GS.pk) { GS.pk = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, "").slice(0, 32); }
  const saveGS = () => { try { localStorage.setItem(SK, JSON.stringify(GS)); } catch (e) {} };
  saveGS();
  let G = null, gOpen = false;
  const byName = n => { n = String(n || "").toLowerCase(); for (const [id, q] of MPS.peers) if ((q.name || "").toLowerCase() === n) return id; for (const [id, q] of MPS.peers) if ((q.name || "").toLowerCase().startsWith(n) && n) return id; return null; };
  const toast = (html, btns) => { const d = document.createElement("div"); d.className = "ts"; d.innerHTML = html; for (const [t, fn] of btns) { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { fn(); d.remove(); }; d.appendChild(b); } toasts.appendChild(d); setTimeout(() => d.remove(), 60000); while (toasts.children.length > 3) toasts.firstChild.remove(); };
  let lastInv = null, lastGInv = null;
  function renderParty() {
    const rows = PT.list.filter(m => m.id !== MPS.id); const key = rows.map(m => m.id).join();
    if (pty.dataset.k !== key) { pty.dataset.k = key; pty.innerHTML = ""; for (const m of rows) { const d = document.createElement("div"); d.className = "pm"; d.dataset.id = m.id; d.innerHTML = '<small></small><b></b><i><u></u></i>'; pty.appendChild(d); } }
    for (const d of pty.children) { const m = rows.find(x => x.id === d.dataset.id), q = MPS.peers.get(d.dataset.id); if (!m) continue; const b = d.querySelector("b"); const nm = (m.id === PT.leader ? "★ " : "") + m.n; if (b.textContent !== nm) { b.textContent = nm; b.style.color = COL[m.c] || "#ffe2a0"; } const h = q && q.h != null ? q.h : null; d.querySelector("small").textContent = "Lv " + (q ? q.lv : m.l) + (q && q.a !== "world" ? " · inn" : ""); d.querySelector("u").style.width = (h == null ? 100 : h) + "%"; }
  }
  function gRender() {
    if (!gOpen) { gp.style.display = "none"; return; } gp.style.display = "block";
    if (!G) { gp.innerHTML = '<h2>Guild</h2><div class="mo">You are not in a guild. Found one, or ask an officer to invite you.</div><input id="gnm" maxlength="20" placeholder="Guild name"> <button id="gmk">Found guild</button> <button id="gx">Close</button>'; gp.querySelector("#gmk").onclick = () => { const v = gp.querySelector("#gnm").value.trim(); if (v) mpSend({ t: "guild", op: "create", name: v }); }; gp.querySelector("#gx").onclick = () => { gOpen = false; gRender(); }; return; }
    const mine = G.roster.find(r => r.m === G.me), officer = G.rank <= 1; let h = `<h2>&lt;${esc(G.name)}&gt;</h2><div class="mo">${esc(G.motd) || "No message of the day."}</div>`;
    for (const r of G.roster.slice().sort((a, b) => a.r - b.r || b.on - a.on || a.n.localeCompare(b.n))) { h += `<div class="r"><i class="on ${r.on ? "y" : ""}"></i><span style="color:${COL[r.c] || "#ffe9b0"}">${esc(r.n)}</span><span style="flex:none;color:#a89a88">Lv ${r.l | 0} · ${RANKS[r.r]}</span>`; if (officer && r.r > G.rank && r.m !== G.me) h += `<button data-o="promote" data-m="${r.m}">▲</button><button data-o="demote" data-m="${r.m}">▼</button><button data-o="kick" data-m="${r.m}">✕</button>`; h += "</div>"; }
    h += `<div style="margin-top:10px">${officer ? '<input id="gmo" maxlength="120" placeholder="Message of the day"> <button id="gmos">Set</button><br>' : ""}<button id="gl">Leave guild</button>${G.rank === 0 ? '<button id="gdis">Disband</button>' : ""}<button id="gx">Close</button></div><div class="mo" style="margin-top:8px;font-size:12px">Invite: /ginvite name · Guild chat: /g message</div>`;
    gp.innerHTML = h; gp.querySelectorAll("button[data-o]").forEach(b => b.onclick = () => mpSend({ t: "guild", op: b.dataset.o, mid: +b.dataset.m }));
    const q = s => gp.querySelector(s); q("#gx").onclick = () => { gOpen = false; gRender(); }; q("#gl").onclick = () => mpSend({ t: "guild", op: "leave" }); if (q("#gdis")) q("#gdis").onclick = () => mpSend({ t: "guild", op: "disband" });
    if (q("#gmos")) q("#gmos").onclick = () => mpSend({ t: "guild", op: "motd", text: q("#gmo").value });
  }
  return {
    onOpen() { mpSend({ t: "guild", op: "hello", pk: GS.pk, gn: GS.gn || "", rk: GS.rk | 0 }); },
    renderParty,
    toggleGuild() { gOpen = !gOpen; gRender(); if (gOpen && G) mpSend({ t: "guild", op: "sync" }); },
    guildOpen: () => gOpen,
    tag: q => q.gd ? " <" + q.gd + ">" : "",
    onMsg(m) {
      if (m.t === "party") { const list = Array.isArray(m.members) ? m.members.map(x => ({ id: x.id, n: x.n, c: x.c, l: x.l })) : []; const was = PT.list.length; PT.list = list; PT.leader = m.leader || null; PT.ids = new Set(list.map(x => x.id).filter(id => id !== MPS.id)); if (!list.length && was) log("You left the party."); else if (list.length && !was) log("You joined a party."); return true; }
      if (m.t === "pinv") { lastInv = m.from; toast(`<b>${esc(m.n)}</b> invites you to a party.`, [["Accept", () => mpSend({ t: "party", op: "accept", to: m.from })], ["Decline", () => mpSend({ t: "party", op: "decline", to: m.from })]]); return true; }
      if (m.t === "ginv") { lastGInv = m.from; toast(`<b>${esc(m.n)}</b> invites you to join &lt;${esc(m.gn)}&gt;.`, [["Join", () => mpSend({ t: "guild", op: "accept", to: m.from })], ["Decline", () => mpSend({ t: "guild", op: "decline", to: m.from })]]); return true; }
      if (m.t === "note") { log('<span style="color:#ffd88a">' + esc(m.m) + "</span>"); return true; }
      if (m.t === "gcreated") return true;
      if (m.t === "guild") { G = m.g || null; if (G) { GS.gn = G.name; GS.rk = G.rank; } else { GS.gn = ""; GS.rk = 0; if (m.kicked) log("You are no longer in a guild."); } saveGS(); MPS.guild = G ? G.name : ""; if (gOpen) gRender(); if (G && !G._seen) { G._seen = 1; if (G.motd && !MPS.gm) { MPS.gm = 1; log('<span style="color:#7be07b">&lt;' + esc(G.name) + "&gt; " + esc(G.motd) + "</span>"); } } return true; }
      if (m.t === "ev" && m.topic === "pchat" && m.d) { log('<span style="color:#8ec8ff">[Party] ' + esc(m.d.n) + ":</span> " + esc(m.d.t)); return true; }
      if (m.t === "ev" && m.topic === "gchat" && m.d) { log('<span style="color:#7be07b">[Guild] ' + esc(m.d.n) + ":</span> " + esc(m.d.t)); return true; }
      return false;
    },
    // returns true when the text was a command
    cmd(text) {
      if (text[0] !== "/") return false; const sp = text.indexOf(" "), c = (sp < 0 ? text : text.slice(0, sp)).toLowerCase(), a = sp < 0 ? "" : text.slice(sp + 1).trim();
      const who = () => { const id = byName(a); if (!id) log("No nearby player called “" + esc(a) + "”."); return id; };
      switch (c) {
        case "/invite": case "/inv": { const id = who(); if (id) mpSend({ t: "party", op: "invite", to: id }); break; }
        case "/accept": if (lastInv) mpSend({ t: "party", op: "accept", to: lastInv }); break;
        case "/decline": if (lastInv) mpSend({ t: "party", op: "decline", to: lastInv }); break;
        case "/leave": mpSend({ t: "party", op: "leave" }); break;
        case "/kick": { const m = PT.list.find(x => x.n.toLowerCase() === a.toLowerCase()); if (m) mpSend({ t: "party", op: "kick", to: m.id }); else log("Nobody in your party is called that."); break; }
        case "/p": case "/party": if (a) { if (!PT.list.length) log("You are not in a party."); else mpSend({ t: "ev", topic: "pchat", d: { n: myName, t: a } }); } break;
        case "/g": case "/guild": if (a) { if (!G) log("You are not in a guild."); else mpSend({ t: "ev", topic: "gchat", d: { n: myName, t: a } }); } else this.toggleGuild(); break;
        case "/gcreate": mpSend({ t: "guild", op: "create", name: a }); break;
        case "/ginvite": { const id = who(); if (id) mpSend({ t: "guild", op: "invite", to: id }); break; }
        case "/gaccept": if (lastGInv) mpSend({ t: "guild", op: "accept", to: lastGInv }); break;
        case "/gleave": mpSend({ t: "guild", op: "leave" }); break;
        case "/gmotd": mpSend({ t: "guild", op: "motd", text: a }); break;
        default: log("Commands: /invite name · /leave · /kick name · /p msg · /g msg (guild chat) · /gcreate name · /ginvite name · /gleave · /gmotd text · G opens the guild window");
      }
      return true;
    }
  };
}
