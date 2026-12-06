// RPG rules shared by the 3D game: items, loot, bag, equipment, stats (ported from the 2D game).
export const RAR = [
  { n: "Common", c: "#b9b2a6", m: 1, aff: 0, v: 1, w: 60 }, { n: "Uncommon", c: "#5fd15f", m: 1.2, aff: 1, v: 2.2, w: 28 },
  { n: "Rare", c: "#4aa3ff", m: 1.45, aff: 2, v: 5, w: 9 }, { n: "Epic", c: "#b66bff", m: 1.75, aff: 3, v: 12, w: 2.5 },
  { n: "Legendary", c: "#ff9a2e", m: 2.2, aff: 3, v: 40, w: .25 }];
const RCOL = ["#8b8378", "#4f9a4a", "#3f7fd0", "#9a4fd0", "#e8892a"], RMETAL = ["#8a8f96", "#a9b8a2", "#9fb8dc", "#c3aee0", "#ecc878"];
export const EQSLOTS = [["head", "Head"], ["cloak", "Cloak"], ["chest", "Chest"], ["legs", "Legs"], ["boots", "Boots"], ["weapon", "Weapon"], ["offhand", "Off hand"], ["ring1", "Ring"], ["ring2", "Ring"]];
export const BAG_MAX = 20;
const SLOTHP = { head: .9, cloak: .6, chest: 1.5, legs: 1.1, boots: .8 };
const CLASSMAT = { Paladin: "plate", Warrior: "plate", Mage: "cloth", Priest: "cloth", Necromancer: "cloth", Rogue: "leather", Ranger: "leather" }, MATHP = { cloth: .85, leather: 1, plate: 1.2 };
const ARMOR = {
  cloth: { head: ["Cap", "Hood"], chest: ["Robe", "Vestment"], legs: ["Leggings", "Trousers"], boots: ["Sandals", "Slippers"] },
  leather: { head: ["Hood", "Bandana", "Cap"], chest: ["Jerkin", "Vest"], legs: ["Trousers", "Breeches"], boots: ["Boots", "Treads"] },
  plate: { head: ["Helm", "Horned Helm"], chest: ["Hauberk", "Breastplate"], legs: ["Greaves", "Cuisses"], boots: ["Sabatons", "Plated Boots"] } };
const WEAPONS = { Paladin: [["Mace", "mace"], ["Warhammer", "hammer"]], Warrior: [["Sword", "sword"], ["Axe", "axe"]], Priest: [["Scepter", "scepter"], ["Rod", "scepter"]], Ranger: [["Bow", "bow"], ["Longbow", "bow"]], Necromancer: [["Scythe", "scythe"], ["Reaper", "scythe"]], Mage: [["Staff", "staff"]], Rogue: [["Dagger", "dagger"], ["Stiletto", "dagger"]] };
const MISC = { cloak: ["Cloak", "Mantle"], ring: ["Ring", "Band", "Signet"], offhand: ["Shield"] };
const ADJ = [["Worn", "Rusted", "Plain", "Frayed"], ["Sturdy", "Tempered", "Hardened", "Fine"], ["Gleaming", "Runed", "Blessed", "Emberforged"], ["Ashen", "Dread", "Soulbound", "Warlord's"]];
const LEGEND = { head: "Crown of Cinders", offhand: "Bulwark of Embers", cloak: "Mantle of the Last Flame", chest: "Aegis of Emberwatch", legs: "Greaves of the Long March", boots: "Ashwalker Treads", ring: "Heart of the Beacon", weapon: { Paladin: "Dawnbreaker", Warrior: "Edge of the Last Stand", Mage: "Pyre of the Sundered", Priest: "Beacon of Mercy", Rogue: "Whisper of Ash", Ranger: "Windpiercer", Necromancer: "Grave-Reaper" } };
const SWNAMES = [["Recruit's Blade", "Dockside Falchion", "Old Gladius", "Iron Longsword", "Rusty Cutlass"], ["Verdant Edge", "Teal Scimitar", "Ranger's Blade", "Briar Saber", "Mossrapier"], ["Nightglass", "Frostbite", "Stormcaller", "Tidebreaker", "Indigo Fang"], ["Voidwhisper", "Plague Fang", "Crypt Reaver", "Wraith Edge", "Bone Choir"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
const SHNAMES = [["Round Shield", "Kite Shield", "Heater Shield", "Tower Shield", "Spiked Buckler"], ["Verdant Round", "Teal Kite", "Moss Heater", "Briar Tower", "Jade Buckler"], ["Nightglass Round", "Frostbite Kite", "Stormcaller Heater", "Tidebreaker Tower", "Indigo Buckler"], ["Voidwhisper Round", "Plague Kite", "Crypt Heater", "Wraith Tower", "Bone Choir Buckler"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
const STNAMES = {"mage":[["Apprentice Staff","Crooked Branch","Wanderer's Staff","Iron Cage Staff","Shard Staff"],["Verdant Staff","Teal Crescent","Briar Staff","Moss Cage","Jade Spire"],["Nightglass Staff","Frostbite","Stormcaller","Tidebreaker","Indigo Spire"],["Voidwhisper","Plague Branch","Crypt Cage","Wraith Crescent","Bone Choir"],["Dawnbreaker","Emberwake","Moonreaver","Gravemother","Soulsaw"]],"priest":[["Pilgrim's Rod","Chapel Scepter","Altar Mace","Votive Staff","Humble Halo"],["Verdant Scepter","Teal Mace","Briar Rod","Moss Halo","Jade Cross"],["Dawnlight","Frostgrace","Stormward","Tidewarden","Indigo Vigil"],["Voidward","Plague Saint","Crypt Warden","Wraith Choir","Bone Hymn"],["Sunbreaker","Emberhalo","Moonhalo","Gravewarden","Soulwarden"]]};
const SCNAMES = [["Farm Hand", "Old Reaper", "Crescent Hoe", "Twin Tines", "Saw Edge"], ["Moss Steel", "Verdigris", "Hedge Cutter", "Mantis", "Bramble"], ["Nightglass", "Frostbite", "Hooked Gale", "Tidecaller", "Stormsaw"], ["Voidwhisper", "Plague Moon", "Crypt Hook", "Wraith Twin", "Bone Choir"], ["Reaper King", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
const BWNAMES = [["Hunter's Longbow", "Short Bow", "Yew Recurve", "Horn Bow", "Twin Limb"], ["Verdant Longbow", "Teal Recurve", "Briar Short", "Ashen Horn", "Mossy Twin"], ["Nightglass Bow", "Frostbite", "Stormcaller", "Tidebreaker", "Indigo Twin"], ["Voidwhisper", "Plague Recurve", "Crypt Horn", "Wraith Short", "Bone Choir"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
const AXNAMES = [["Woodcutter's Axe", "Bearded Axe", "Butcher's Cleaver", "Twin Bit Axe", "Pike Axe"], ["Verdant Hewer", "Teal Splitter", "Ranger's Beard", "Briar Cleaver", "Moss Pike"], ["Nightglass", "Frostbite", "Stormcaller", "Tidebreaker", "Indigo Fang"], ["Voidwhisper", "Plague Fang", "Crypt Reaver", "Wraith Edge", "Bone Choir"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
const MCNAMES = [["Flanged Mace", "Morningstar", "War Hammer", "Maul", "Crowned Mace"], ["Verdant Flange", "Teal Morningstar", "Moss Hammer", "Briar Maul", "Jade Crown"], ["Nightglass Flange", "Frostbite Star", "Stormcaller Hammer", "Tidebreaker Maul", "Indigo Crown"], ["Voidwhisper", "Plague Star", "Crypt Hammer", "Wraith Maul", "Bone Choir Crown"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]], DGNAMES = [["Rusty Dirk", "Wavy Kris", "Kukri", "Stiletto", "Parrying Dagger"], ["Verdant Dirk", "Teal Kris", "Moss Kukri", "Briar Stiletto", "Jade Parry"], ["Nightglass Dirk", "Frostbite Kris", "Stormcaller Kukri", "Tidebreaker Stiletto", "Indigo Parry"], ["Voidwhisper", "Plague Kris", "Crypt Kukri", "Wraith Stiletto", "Bone Choir Parry"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
const LORE = ["Forged in the first fire, and it has not cooled.", "The ash remembers whoever carried this.", "Said to have been lost with the old garrison."];
const AFF = { crit: { n: "Critical chance", b: .012 }, haste: { n: "Attack speed", b: .018 }, speed: { n: "Movement speed", b: .02 }, dr: { n: "Damage reduction", b: .012 }, leech: { n: "Life leech", b: .006 }, dmg: { n: "Damage", b: .015 } };
const SUFFIX = { crit: "of Ruin", haste: "of Haste", speed: "of the Wolf", dr: "of the Bulwark", leech: "of Thirst", dmg: "of Might", hp: "of Vigor", attack: "of Striking" };
export const STATN = { attack: ["Attack", 0], hp: ["Health", 0], crit: ["Critical chance", 1], haste: ["Attack speed", 1], speed: ["Movement speed", 1], dr: ["Damage reduction", 1], leech: ["Life leech", 1], dmg: ["Damage", 1] };
export const STATORDER = ["attack", "hp", "dmg", "crit", "haste", "speed", "dr", "leech"];
export const statStr = (k, v) => { const [n, pc] = STATN[k]; return pc ? `+${(v * 100).toFixed(1).replace(/\.0$/, "")}% ${n}` : `+${v} ${n}`; };
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], rr = (a, b) => a + rnd() * (b - a);
export function makeItem(slot, rar, ilvl, cls, opt) {
  const R = RAR[rar], b = (4 + ilvl * 1.6) * R.m, mat = CLASSMAT[cls], isArm = slot in SLOTHP;
  const type = slot === "weapon" ? pick(WEAPONS[cls]) : null;
  const noun = slot === "weapon" ? type[0] : slot === "ring" ? pick(MISC.ring) : slot === "cloak" || slot === "offhand" ? pick(MISC[slot]) : pick(ARMOR[mat][slot]);
  const it = { id: Math.random().toString(36).slice(2, 9), slot, rar, ilvl, req: Math.max(1, ilvl - 2), st: {}, mat: isArm ? mat : null, cls: slot === "weapon" || slot === "offhand" ? cls : null, wtype: type ? type[1] : null };
  if (slot === "weapon") it.st.attack = Math.max(1, Math.round(b * .45));
  else if (slot === "offhand") { it.st.hp = Math.max(2, Math.round(b * .8 / 2)); it.st.dr = Math.round((.01 + ilvl * .002) * R.m * 500) / 1000; }
  else if (slot === "ring") { it.st.attack = Math.max(1, Math.round(b * .12)); it.st.hp = Math.max(1, Math.round(b * .35)); }
  else it.st.hp = Math.max(1, Math.round(b * SLOTHP[slot] * (isArm ? MATHP[mat] : 1) / (slot === "cloak" ? 1 : 2)));
  const keys = Object.keys(AFF).sort(() => rnd() - .5).slice(0, R.aff); if (rar === 4 && !keys.includes("dmg")) keys.push("dmg");
  for (const k of keys) it.st[k] = Math.round(AFF[k].b * (1 + ilvl * .12) * R.m * rr(.8, 1.2) * ((isArm && slot !== "cloak") ? .5 : 1) * 1000) / 1000;
  it.col = slot === "weapon" ? RMETAL[rar] : slot === "offhand" ? RCOL[rar] : slot === "ring" ? RMETAL[rar] : RCOL[rar];
  const best = keys[0] || (slot === "weapon" ? "attack" : "hp");
  if (type && type[1] === "sword") { const v = Math.floor(rnd() * 5); it.vis = { v }; it.name = SWNAMES[rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (type && (type[1] === "mace" || type[1] === "hammer" || type[1] === "dagger")) { const v = type[1] === "dagger" ? Math.floor(rnd() * 5) : type[1] === "hammer" ? [2, 3][Math.floor(rnd() * 2)] : [0, 1, 4][Math.floor(rnd() * 3)]; it.vis = { v }; it.name = (type[1] === "dagger" ? DGNAMES : MCNAMES)[rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (type && type[1] === "axe") { const v = Math.floor(rnd() * 5); it.vis = { v }; it.name = AXNAMES[rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (type && type[1] === "bow") { const v = Math.floor(rnd() * 5); it.vis = { v }; it.name = BWNAMES[rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (type && type[1] === "scythe") { const v = Math.floor(rnd() * 5); it.vis = { v }; it.name = SCNAMES[rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (type && (type[1] === "staff" || type[1] === "scepter")) { const v = Math.floor(rnd() * 5); it.vis = { v }; it.name = STNAMES[type[1] === "scepter" ? "priest" : "mage"][rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (slot === "offhand") { const v = Math.floor(rnd() * 5); it.vis = { v }; it.name = SHNAMES[rar][v] + (rar >= 1 && rar < 4 ? ` ${SUFFIX[best]}` : ""); if (rar === 4) it.lore = pick(LORE); }
  else if (rar === 4) { const L = LEGEND[slot === "ring" ? "ring" : slot]; it.name = slot === "weapon" ? L[cls] : L; it.lore = pick(LORE); }
  else it.name = `${pick(ADJ[rar])} ${noun}` + (rar >= 1 ? ` ${SUFFIX[best]}` : "");
  if (opt && opt.name) it.name = opt.name; if (opt && opt.name) delete it.lore;
  it.sell = Math.max(1, Math.round(b * R.v * .6));
  return it;
}
export function rollRarity(boss) { const w = boss ? [0, 0, 40, 45, 7.5] : RAR.map(r => r.w); let t = w.reduce((a, c) => a + c, 0) * rnd(); for (let i = 0; i < 5; i++) { t -= w[i]; if (t <= 0) return i; } return 0; }
export function rollDrop(level, boss, cls) {
  const slots = ["weapon", "weapon", "head", "cloak", "chest", "legs", "boots", "ring"].concat((cls === "Paladin" || cls === "Warrior") ? ["offhand", "offhand"] : []);
  return makeItem(pick(slots), rollRarity(boss), level + (boss ? 1 : 0), cls);
}
export const kindText = it => it.slot === "weapon" ? it.wtype[0].toUpperCase() + it.wtype.slice(1) : it.mat ? it.mat[0].toUpperCase() + it.mat.slice(1) + " " + EQSLOTS.find(x => x[0] === it.slot)[1] : it.slot === "ring" ? "Ring" : it.slot === "offhand" ? "Shield" : "Cloak";
export const goldAmt = n => Math.max(1, Math.round(n));
// ---- the character's RPG state
export function newRpg() { return { gold: 0, bag: [], equip: {}, potions: 1, talents: {}, hearthT: 0 }; }
export function canWear(it, cls) { return (!it.mat || it.mat === CLASSMAT[cls]) && (!it.cls || it.cls === cls); }
export function autoSlot(r, it, lv, cls) { if (lv < it.req || !canWear(it, cls)) return null; if (it.slot === "ring") return !r.equip.ring1 ? "ring1" : !r.equip.ring2 ? "ring2" : null; return r.equip[it.slot] ? null : it.slot; }
export function giveItem(r, it, lv, cls) { const s = autoSlot(r, it, lv, cls); if (s) { r.equip[s] = it; return "equipped"; } if (r.bag.length < BAG_MAX) { r.bag.push(it); return "bag"; } return null; }
export function equipFromBag(r, idx, lv, cls) { const it = r.bag[idx]; if (!it) return "No item."; if (lv < it.req) return `${it.name} needs level ${it.req}.`; if (!canWear(it, cls)) return `${cls}s cannot use that.`; let s = it.slot; if (s === "ring") s = !r.equip.ring1 ? "ring1" : !r.equip.ring2 ? "ring2" : "ring1"; const old = r.equip[s]; r.equip[s] = it; if (old) r.bag.splice(idx, 1, old); else r.bag.splice(idx, 1); return ""; }
export function unequip(r, slot) { const it = r.equip[slot]; if (!it) return ""; if (r.bag.length >= BAG_MAX) return "Your bags are full."; r.bag.push(it); delete r.equip[slot]; return ""; }
// totals of every equipped item
export function gearStats(r) { const G = {}; for (const it of Object.values(r.equip)) if (it) for (const [k, v] of Object.entries(it.st)) G[k] = (G[k] || 0) + v; return G; }
export function avgIlvl(r) { const l = Object.values(r.equip).filter(Boolean); return l.length ? Math.round(l.reduce((a, i) => a + i.ilvl, 0) / l.length) : 0; }
// ---- vendor
export const potionPrice = lv => Math.round(4 + lv * 2.2);
export const enchantCost = it => Math.round((15 + Math.pow(it.ilvl || 1, 1.5)) * (1 + (it.rar || 0) * .6) * (1 + .5 * (it.up | 0)));
export const ENCH_MAX = 5, ENCH_STEP = .08;
export function enchantNext(it) { const n = (it.up | 0) + 1, b = it.b0 || it.st, o = {}; for (const k of Object.keys(b)) { const v = b[k] * (1 + ENCH_STEP * n); o[k] = (k === "attack" || k === "hp") ? Math.max(Math.round(b[k]) + n, Math.round(v)) : Math.round(v * 1000) / 1000; } return o; }
export function enchant(it) { if (!it.b0) it.b0 = Object.assign({}, it.st); const nx = enchantNext(it); for (const k of Object.keys(nx)) it.st[k] = nx[k]; it.up = (it.up | 0) + 1; it.name = it.name.replace(/ \+\d$/, "") + " +" + it.up; }
let VS = null;
export function vendorStock() {
  if (!VS) { const F = (slot, cls, wtype, name, st, price) => { const it = makeItem(slot, 0, 1, cls); it.name = name; it.st = st; if (wtype) it.wtype = wtype; it.req = 1; it.sell = Math.max(1, Math.floor(price / 4)); return { it, price }; };
    VS = [F("weapon", "Paladin", "mace", "Basic Mace", { attack: 3 }, 20), F("offhand", "Paladin", null, "Basic Shield", { hp: 7, dr: .005 }, 25), F("weapon", "Mage", "staff", "Basic Staff", { attack: 3 }, 20), F("weapon", "Rogue", "dagger", "Basic Daggers", { attack: 3 }, 20), F("weapon", "Warrior", "sword", "Basic Sword", { attack: 3 }, 20), F("offhand", "Warrior", null, "Basic Shield", { hp: 7, dr: .005 }, 25), F("weapon", "Priest", "scepter", "Basic Scepter", { attack: 3 }, 20), F("weapon", "Ranger", "bow", "Basic Bow", { attack: 3 }, 20), F("weapon", "Necromancer", "scythe", "Basic Scythe", { attack: 3 }, 20)]; }
  return VS;
}
export const cloneItem = it => { const c = JSON.parse(JSON.stringify(it)); c.id = Math.random().toString(36).slice(2, 9); return c; };
