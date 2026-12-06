// Tier and dungeon armour sets, ported from the 2D game: data, tier variants (Normal/Heroic/Mythic), bonuses.
import { makeItem } from "./rpg.js?v=179658864616962";
const CLASSMAT = { Paladin: "plate", Warrior: "plate", Mage: "cloth", Priest: "cloth", Necromancer: "cloth", Rogue: "leather", Ranger: "leather" };
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const hshade = (c, k) => { const a = hex(c), r = k >= 0 ? mix(a, [255, 255, 255], k) : mix(a, [0, 0, 0], -k); return "#" + r.map(v => Math.round(v).toString(16).padStart(2, "0")).join(""); };
export const SETSLOTS = ["head", "chest", "legs", "boots", "cloak"];
export const SETS = {
  vow: { cls: "Warrior", name: "Vowbreaker Warplate", col: "#2a3342", trim: "#9fe8ff", glow: "#6fdcff", types: { head: "horned", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: { head: "Vowbreaker Greathelm", chest: "Vowbreaker Cuirass", legs: "Vowbreaker Greaves", boots: "Vowbreaker Sabatons", cloak: "Vowbreaker Warbanner" },
    lore: "Black steel, cold-forged and cut with oath-runes that burn the colour of frost.",
    bon: [[2, { hpPct: .1, dr: .04 }, "+10% maximum health and 4% less damage taken."], [4, { dr: .08, dmg: .08, slowHit: .25 }, "Take 8% less damage and deal 8% more. Your hits have a 25% chance to chill and slow the enemy for 3 sec."], [5, { wwTwice: 1, cdr: .2 }, "Whirlwind strikes twice and recharges 20% faster."]] },
  cin: { cls: "Mage", name: "Cinderlord's Regalia", col: "#3a1218", trim: "#ffb04a", glow: "#ff8a2a", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: { head: "Cinderlord's Crown", chest: "Cinderlord's Robes", legs: "Cinderlord's Leggings", boots: "Cinderlord's Slippers", cloak: "Cinderlord's Embercloak" },
    lore: "Spun from the Forgemaster's last fire. The hem never stops smouldering.",
    bon: [[2, { dmg: .08, crit: .05 }, "+8% damage and +5% critical strike chance."], [4, { burn: .4, splash: .25, ign: .15 }, "Bolts burn for 40% of their damage and splash 25%. Your hits also ignite enemies."], [5, { multibolt: 1, critDmg: .3 }, "Each cast fires two extra bolts. Critical hits deal 30% more."]] },
  win: { cls: "Ranger", name: "Wintervein Stalker's Garb", col: "#2d4a52", trim: "#c8f6ff", glow: "#7ffff0", types: { head: "hood", chest: "leather", legs: "leather", boots: "leather", cloak: "cloak" },
    names: { head: "Wintervein Antlered Hood", chest: "Wintervein Jerkin", legs: "Wintervein Leggings", boots: "Wintervein Treads", cloak: "Wintervein Mantle" },
    lore: "Cut from the pelt of something that hunted the mountain before the mountain had a name.",
    bon: [[2, { crit: .06, speed: .05 }, "+6% critical strike chance and 5% movement speed."], [4, { dmg: .1, haste: .08, range: .15, slowHit: .3 }, "+10% damage, 8% faster attacks and arrows fly 15% further. Hits have a 30% chance to chill and slow."], [5, { arrows: 2, pierce: 1, critDmg: .25 }, "Volley fires 2 extra arrows, arrows pierce one more enemy, and critical hits deal 25% more."]] },
  vig: { cls: "Priest", name: "Vestments of the Last Vigil", col: "#efe6c8", trim: "#ffd24a", glow: "#fff0a0", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: { head: "Vigil Mitre", chest: "Vigil Vestments", legs: "Vigil Leggings", boots: "Vigil Sandals", cloak: "Vigil Wingcloak" },
    lore: "Worn by those who kept the Beacon lit after everyone else had gone home.",
    bon: [[2, { healPow: .12, hpPct: .06 }, "Healing is 12% stronger and +6% maximum health."], [4, { cdr: .12, scd: .1, leech: .04, dmg: .08, tideWard: .12 }, "Abilities recharge 12% faster. Heal for 4% of damage dealt, deal 8% more, and Holy Light leaves a ward absorbing 12% of your maximum health."], [5, { mendBlast: 2.5, mendShield: .2, haste: .08 }, "Holy Light also bursts outward for 2.5x your attack and reduces damage taken. Cast 8% faster."]] },
};
// ---- dungeon sets: dropped by Garrick Thorne in the Old Watchtower Cellars (levels 8-10)
const T5 = (a, b, c, d, e) => ({ head: a, chest: b, legs: c, boots: d, cloak: e });
Object.assign(SETS, {
  tbw: { dg: 1, rar: 3, req: 8, cls: "Warrior", name: "Thornebrand Warplate", col: "#3a2a26", hc: "#2b2220", cape: "#7d1c17", trim: "#e8702a", glow: "#e8702a", types: { head: "horned", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: T5("Thornebrand Greathelm", "Thornebrand Cuirass", "Thornebrand Greaves", "Thornebrand Sabatons", "Thornebrand Warcloak"),
    lore: "Blackened iron, quenched in the same flame that branded Garrick Thorne. The horns were never part of the design. They grew.",
    bon: [[2, { hpPct: .08 }, "+8% maximum health."], [4, { ign: .3 }, "Your hits set enemies alight, burning for 30% of the damage dealt over 4 sec."]] },
  tbm: { dg: 1, rar: 3, req: 8, cls: "Mage", name: "Kindlecaller Vestments", col: "#4a1a10", hc: "#35120c", cape: "#6a2414", trim: "#ffb04a", glow: "#ff8a2a", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Kindlecaller Cowl", "Kindlecaller Robes", "Kindlecaller Leggings", "Kindlecaller Slippers", "Kindlecaller Mantle"),
    lore: "Robes taken from the Kindled, stitched with thread that never quite stops glowing.",
    bon: [[2, { dmg: .06, crit: .04 }, "+6% damage and +4% critical strike chance."], [4, { burn: .3, cdr: .08 }, "Bolts burn for 30% of their damage. Abilities recharge 8% faster."]] },
  tbp: { dg: 1, rar: 3, req: 8, cls: "Priest", name: "Ashpenitent Raiment", col: "#d8d0c0", hc: "#8a8478", cape: "#a89a84", trim: "#e8a04a", glow: "#ffcf80", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Ashpenitent Hood", "Ashpenitent Habit", "Ashpenitent Leggings", "Ashpenitent Sandals", "Ashpenitent Shroud"),
    lore: "Pale linen, grey with soot. Worn by those who walk through the fire to reach the wounded.",
    bon: [[2, { healPow: .08, hpPct: .05 }, "Healing is 8% stronger and +5% maximum health."], [4, { mendShield: .1, cdr: .08 }, "Holy Light also reduces damage taken for 4 sec. Abilities recharge 8% faster."]] },
  tbr: { dg: 1, rar: 3, req: 8, cls: "Ranger", name: "Reaver Stalker Leathers", col: "#4a2c1a", hc: "#a32a1c", cape: "#5a2a1a", trim: "#ff7a2a", glow: "#ff7a2a", types: { head: "bandana", chest: "leather", legs: "leather", boots: "leather", cloak: "cloak" },
    names: T5("Reaver Scarf", "Reaver Jerkin", "Reaver Leggings", "Reaver Treads", "Reaver Pelt"),
    lore: "Scorched hide and a red war-scarf. Reavers never bury their scouts, so someone had to take the gear.",
    bon: [[2, { crit: .05, speed: .04 }, "+5% critical strike chance and 4% movement speed."], [4, { ign: .25 }, "Your hits set enemies alight, burning for 25% of the damage dealt over 4 sec."]] },
  tbn: { dg: 1, rar: 3, req: 8, cls: "Necromancer", name: "Cinderbone Shroud", col: "#26201f", hc: "#1c1615", cape: "#2a1f1d", trim: "#e6dcc4", glow: "#ff7a2a", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Cinderbone Cowl", "Cinderbone Shroud", "Cinderbone Leggings", "Cinderbone Wraps", "Cinderbone Pall"),
    lore: "Charcoal cloth, trimmed with bone that still glows from the inside. Something in the Cellars was already dead and already burning.",
    bon: [[2, { minionHp: .1, dmg: .05 }, "Skeletons have 10% more health. +5% damage."], [4, { minionDmg: .2, ign: .2 }, "Skeletons hit 20% harder, and your hits set enemies alight for 20% of the damage over 4 sec."]] },
});
// ---- dungeon sets 2: dropped by The Archivist in the Drowned Library (levels 18-20)
Object.assign(SETS, {
  dsw: { dg: 2, rar: 3, req: 18, cls: "Warrior", name: "Saltbound Warplate", col: "#2f5a58", hc: "#4a6a68", cape: "#12403f", trim: "#7fe0d0", glow: "#7fe0d0", types: { head: "horned", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: T5("Saltbound Greathelm", "Saltbound Cuirass", "Saltbound Greaves", "Saltbound Sabatons", "Saltbound Tidecloak"),
    lore: "Verdigris plate pulled off the Drowned Knights. It still sweats seawater and still remembers how to hold a line.",
    bon: [[2, { hpPct: .06, dr: .04 }, "+6% maximum health and 4% less damage taken."], [4, { slowHit: .3, dr: .06 }, "Your hits have a 30% chance to slow the enemy for 3 sec. Take 6% less damage."]] },
  dsm: { dg: 2, rar: 3, req: 18, cls: "Mage", name: "Inkwell Regalia", col: "#1c2e52", hc: "#14213c", cape: "#1a3a66", trim: "#9fd8ff", glow: "#6ac8ff", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Inkwell Cowl", "Inkwell Robes", "Inkwell Leggings", "Inkwell Slippers", "Inkwell Mantle"),
    lore: "Deep indigo cloth, stained to the elbows. The ink is still wet, and it still writes.",
    bon: [[2, { dmg: .07, crit: .04 }, "+7% damage and +4% critical strike chance."], [4, { inkDmg: .12 }, "Your hits ink a rune on the target. Runed enemies take 12% more damage from you for 6 sec."]] },
  dsp: { dg: 2, rar: 3, req: 18, cls: "Priest", name: "Sunken Chapel Vestments", col: "#dfe6dc", hc: "#9fb4ac", cape: "#a8c0b8", trim: "#5fd0c0", glow: "#bff8ee", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Sunken Chapel Hood", "Sunken Chapel Habit", "Sunken Chapel Leggings", "Sunken Chapel Sandals", "Sunken Chapel Shroud"),
    lore: "Pearl-white linen, salt-bleached and soft. Someone kept the services going down here long after the water came in.",
    bon: [[2, { healPow: .1, hpPct: .05 }, "Healing is 10% stronger and +5% maximum health."], [4, { tideWard: .08 }, "Holy Light leaves a tide ward on you, absorbing 8% of your maximum health for 6 sec."]] },
  dsr: { dg: 2, rar: 3, req: 18, cls: "Ranger", name: "Reedwalker Leathers", col: "#2f4f3c", hc: "#1f3a2c", cape: "#36583f", trim: "#b8d070", glow: "#a8e070", types: { head: "hood", chest: "leather", legs: "leather", boots: "leather", cloak: "cloak" },
    names: T5("Reedwalker Hood", "Reedwalker Jerkin", "Reedwalker Leggings", "Reedwalker Treads", "Reedwalker Cloak"),
    lore: "Kelp-dyed hide and drowned reeds, light enough to cross the flooded stacks without a ripple.",
    bon: [[2, { crit: .05, speed: .05 }, "+5% critical strike chance and 5% movement speed."], [4, { slowHit: .35, dmg: .06 }, "Your hits have a 35% chance to mire the enemy, slowing it for 3 sec. +6% damage."]] },
  dsn: { dg: 2, rar: 3, req: 18, cls: "Necromancer", name: "Tidegrave Shroud", col: "#15242c", hc: "#101c22", cape: "#1a2e38", trim: "#9fe0d0", glow: "#5fe0d0", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Tidegrave Cowl", "Tidegrave Shroud", "Tidegrave Leggings", "Tidegrave Wraps", "Tidegrave Pall"),
    lore: "Black cloth heavy with brine, worn by scribes who chose to stay drowned. Their records are now your army.",
    bon: [[2, { minionHp: .12, dmg: .05 }, "Skeletons have 12% more health. +5% damage."], [4, { slowHit: .25, minionBlast: .4 }, "Skeleton and spell hits have a 25% chance to slow the enemy. Fallen skeletons burst for 40% of their damage."]] },
});
SETS.nec = { cls: "Necromancer", name: "Pactbound Cerements", col: "#1e1832", trim: "#e6dcc4", glow: "#a98bff", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
  names: { head: "Pactbound Bonecrown", chest: "Pactbound Ribplate", legs: "Pactbound Leggings", boots: "Pactbound Treads", cloak: "Pactbound Pall" },
  lore: "Sworn to the Pact and unsworn by death. The oath outlived the one who made it, and now it serves whoever can hold it.",
  bon: [[2, { minionHp: .15, dmg: .08 }, "Skeletons have 15% more health. +8% damage."], [4, { minionCap: 1, minionDmg: .25, dr: .05 }, "Command one extra skeleton. Skeletons hit 25% harder. Take 5% less damage."], [5, { minionBlast: .6, minionHaste: .2, cdr: .12 }, "Fallen skeletons burst for 60% of their damage and skeletons attack 20% faster. Abilities recharge 12% faster."]] };
// ---- raid sets 3: dropped in Leviathan's Maw (level 38-40)
Object.assign(SETS, {
  mtw: { dg: 3, rar: 4, req: 38, cls: "Warrior", name: "Tidebreaker Warplate", col: "#5a4220", hc: "#7a5a2a", cape: "#2a1c0c", trim: "#e8c070", glow: "#5cffa0", types: { head: "plate", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: T5("Tidebreaker Greathelm", "Tidebreaker Cuirass", "Tidebreaker Greaves", "Tidebreaker Sabatons", "Tidebreaker Warcloak"),
    lore: "Sea-green plate cast from the anchors of the Admiral's fleet. It has never rusted, and it has never stayed dry.",
    bon: [[2, { hpPct: .12, dr: .05 }, "+12% maximum health and 5% less damage taken."], [4, { dr: .09, dmg: .1, slowHit: .3 }, "Take 9% less damage and deal 10% more. Your hits have a 30% chance to slow the enemy for 3 sec."], [5, { wwTwice: 1, cdr: .22 }, "Whirlwind strikes twice and recharges 22% faster."]] },
  mtm: { dg: 3, rar: 4, req: 38, cls: "Mage", name: "Abyssal Tidecaller Regalia", col: "#2a0e3a", hc: "#1c0a2a", cape: "#4a1260", trim: "#ffa0e8", glow: "#ff4fd0", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Abyssal Tidecaller Cowl", "Abyssal Tidecaller Robes", "Abyssal Tidecaller Leggings", "Abyssal Tidecaller Slippers", "Abyssal Tidecaller Mantle"),
    lore: "Deep-water blue, woven from the Reef Choir's last song. The hem moves with a tide that is not there.",
    bon: [[2, { dmg: .1, crit: .06 }, "+10% damage and +6% critical strike chance."], [4, { burn: .45, splash: .3, ign: .2 }, "Bolts burn for 45% of their damage and splash 30%. Your hits also ignite enemies."], [5, { multibolt: 1, critDmg: .35 }, "Each cast fires two extra bolts. Critical hits deal 35% more."]] },
  mtr: { dg: 3, rar: 4, req: 38, cls: "Ranger", name: "Reefstalker Garb", col: "#3a1616", hc: "#2a0e0e", cape: "#4a1c1c", trim: "#ff9a8a", glow: "#ff5a4a", types: { head: "hood", chest: "leather", legs: "leather", boots: "leather", cloak: "cloak" },
    names: T5("Reefstalker Hood", "Reefstalker Jerkin", "Reefstalker Leggings", "Reefstalker Treads", "Reefstalker Mantle"),
    lore: "Sharkskin and coral thread. It is very quiet, and the things in the water have learned to be quieter.",
    bon: [[2, { crit: .07, speed: .06 }, "+7% critical strike chance and 6% movement speed."], [4, { dmg: .12, haste: .1, range: .15, slowHit: .3 }, "+12% damage, 10% faster attacks and arrows fly 15% further. Hits have a 30% chance to slow."], [5, { arrows: 2, pierce: 1, critDmg: .3 }, "Volley fires 2 extra arrows, arrows pierce one more enemy, and critical hits deal 30% more."]] },
  mtp: { dg: 3, rar: 4, req: 38, cls: "Priest", name: "Pearlsaint Vestments", col: "#1c2a6a", hc: "#2a3a8a", cape: "#16205a", trim: "#f2e8ff", glow: "#9ab0ff", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Pearlsaint Diadem", "Pearlsaint Vestments", "Pearlsaint Leggings", "Pearlsaint Sandals", "Pearlsaint Clamcloak"),
    lore: "Sapphire robes strung with black pearls, worn by the saints who sang the Reef to sleep. The shell on the back still hums with the tide.",
    bon: [[2, { healPow: .14, hpPct: .07 }, "Healing is 14% stronger and +7% maximum health."], [4, { cdr: .14, scd: .1, leech: .05, dmg: .08, tideWard: .14 }, "Abilities recharge 14% faster. Heal for 5% of damage dealt, deal 8% more, and Holy Light leaves a ward absorbing 14% of your maximum health."], [5, { mendBlast: 3, mendShield: .22, haste: .1 }, "Holy Light also bursts outward for 3x your attack and reduces damage taken. Cast 10% faster."]] },
  mtn: { dg: 3, rar: 4, req: 38, cls: "Necromancer", name: "Drownedking's Shroud", col: "#0e1a24", hc: "#0a141c", cape: "#162a38", trim: "#c9a23a", glow: "#4affd8", types: { head: "hood", chest: "cloth", legs: "cloth", boots: "cloth", cloak: "cloak" },
    names: T5("Drownedking's Cowl", "Drownedking's Shroud", "Drownedking's Leggings", "Drownedking's Wraps", "Drownedking's Pall"),
    lore: "Sodden black cloth with a crown of barnacles. The dead of the Reef follow whoever wears it, and they do not tire.",
    bon: [[2, { minionHp: .18, dmg: .08 }, "Skeletons have 18% more health. +8% damage."], [4, { minionCap: 1, minionDmg: .3, dr: .06 }, "Command one extra skeleton. Skeletons hit 30% harder. Take 6% less damage."], [5, { minionBlast: .7, minionHaste: .22, cdr: .14 }, "Fallen skeletons burst for 70% of their damage and skeletons attack 22% faster. Abilities recharge 14% faster."]] },
});
Object.assign(SETS, {
  pal: { cls: "Paladin", name: "Oathkeeper's Radiance", col: "#d9d5c6", hc: "#cfc9b6", cape: "#efe9d6", trim: "#f0c850", glow: "#ffe08a", types: { head: "plate", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: { head: "Oathkeeper's Greathelm", chest: "Oathkeeper's Cuirass", legs: "Oathkeeper's Greaves", boots: "Oathkeeper's Sabatons", cloak: "Oathkeeper's Mantle" },
    lore: "White steel, gold-bound and blessed at the first fire. Whoever wears it has sworn something they cannot take back.",
    bon: [[2, { hpPct: .1, dr: .04 }, "+10% maximum health and 4% less damage taken."], [4, { dr: .06, dmg: .08, consecHeal: .25 }, "Take 6% less damage and deal 8% more. Consecrate heals 25% more."], [5, { consecUp: 2, consecLong: 2, cdr: .2 }, "Consecrate is 20% larger, lasts 2 sec longer and recharges 20% faster."]] },
  tbp: { dg: 1, rar: 3, req: 8, cls: "Paladin", name: "Emberguard Plate", col: "#7a6850", hc: "#5e4f3c", cape: "#8a2a1c", trim: "#ffb04a", glow: "#ff9a3a", types: { head: "plate", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: T5("Emberguard Greathelm", "Emberguard Cuirass", "Emberguard Greaves", "Emberguard Sabatons", "Emberguard Mantle"),
    lore: "Bronze plate scorched in the Cellars and still warm. It was blessed twice: once for the oath, once for the fire.",
    bon: [[2, { hpPct: .08 }, "+8% maximum health."], [4, { ign: .3, consecDmg: .3 }, "Your hits set enemies alight, burning for 30% of the damage dealt over 4 sec. Consecrate deals 30% more damage."]] },
  dsp: { dg: 2, rar: 3, req: 18, cls: "Paladin", name: "Lumenward Plate", col: "#c9d6e4", hc: "#aebccc", cape: "#2a4a7a", trim: "#9fd8ff", glow: "#7fc8ff", types: { head: "plate", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: T5("Lumenward Greathelm", "Lumenward Cuirass", "Lumenward Greaves", "Lumenward Sabatons", "Lumenward Mantle"),
    lore: "Silver-blue plate lit from within by a ward the Archivist never finished. It hums when you stand still.",
    bon: [[2, { hpPct: .06, dr: .04 }, "+6% maximum health and 4% less damage taken."], [4, { slowHit: .3, dr: .06, consecWard: 1 }, "Your hits have a 30% chance to slow the enemy for 3 sec. Take 6% less damage and Consecrate protects you better."]] },
  mtl: { dg: 3, rar: 4, req: 38, cls: "Paladin", name: "Tidehallow Plate", col: "#e8e0c0", hc: "#f3ecd0", cape: "#f0e6c0", trim: "#ffe08a", glow: "#ffd770", types: { head: "plate", chest: "plate", legs: "plate", boots: "plate", cloak: "cloak" },
    names: T5("Tidehallow Greathelm", "Tidehallow Cuirass", "Tidehallow Greaves", "Tidehallow Sabatons", "Tidehallow Mantle"),
    lore: "Pale gold plate that the sea could not dull. The Admiral's drowned knights knelt to it before they sank.",
    bon: [[2, { hpPct: .12, dr: .05 }, "+12% maximum health and 5% less damage taken."], [4, { dr: .09, dmg: .1, slowHit: .3 }, "Take 9% less damage and deal 10% more. Your hits have a 30% chance to slow the enemy for 3 sec."], [5, { consecUp: 3, consecLong: 3, consecDmg: .3, cdr: .22 }, "Consecrate is 30% larger, lasts 3 sec longer, deals 30% more damage and recharges 22% faster."]] },
});
export const SETIDS = Object.keys(SETS), SETFOR = {}, GSETFOR = {}, LSETFOR = {}, MSETFOR = {}; for (const id of SETIDS) (SETS[id].dg === 3 ? MSETFOR : SETS[id].dg === 2 ? LSETFOR : SETS[id].dg ? GSETFOR : SETFOR)[SETS[id].cls] = id;
export const setMapOf = d => d === 3 ? MSETFOR : d === 2 ? LSETFOR : d ? GSETFOR : SETFOR;
// ---- dungeon armour comes in Normal, Heroic and Mythic variants (the difficulty it dropped on)
export const DTIER = [{ n: "Normal", m: 1, c: "#9fd08a" }, { n: "Heroic", m: 1.15, c: "#6aa8ff" }, { n: "Mythic", m: 1.3, c: "#ff7a3a" }];
const hexTo = (a, b, t) => { const m = mix(hex(a), hex(b), t); return "#" + m.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join(""); };
const TIERSET = {};
export function tierSet(V) {
  const t = V.tier | 0, S = SETS[V.id]; if (!t) return S; const k = V.id + "|" + t; if (TIERSET[k]) return TIERSET[k];
  const o = Object.assign({}, S);
  if (t === 1) { o.col = hexTo(S.col, "#5a7aa8", .3); o.trim = hexTo(S.trim, "#d6e8ff", .55); o.glow = hexTo(S.glow, "#7ab8ff", .5); if (S.hc) o.hc = hexTo(S.hc, "#5a7aa8", .3); if (S.cape) o.cape = hexTo(S.cape, "#5a7aa8", .3); }
  else { o.col = hexTo(S.col, "#2a1208", .35); o.trim = hexTo(S.trim, "#ffd36b", .78); o.glow = hexTo(S.glow, "#ff9a2a", .7); if (S.hc) o.hc = hexTo(S.hc, "#2a1208", .35); if (S.cape) o.cape = hexTo(S.cape, "#5a1a10", .45); }
  return TIERSET[k] = o;
}
export const setTier = (r, id) => { let t = 9; for (const sl of SETSLOTS) { const it = r.equip && r.equip[sl]; if (it && it.set === id) t = Math.min(t, it.tier | 0); } return t === 9 ? 0 : t; };
export function setCounts(r) { const c = {}; for (const sl of SETSLOTS) { const it = r.equip && r.equip[sl]; if (it && it.set) c[it.set] = (c[it.set] || 0) + 1; } return c; }
export function setBonus(r) { const fx = {}, c = setCounts(r); for (const id in c) { const m = DTIER[setTier(r, id)].m; for (const [n, f] of SETS[id].bon) if (c[id] >= n) for (const k in f) fx[k] = (fx[k] || 0) + (Number.isInteger(f[k]) && f[k] >= 1 ? f[k] : f[k] * m); } return fx; }
// Where each kind of set drops in the 2D game (the 3D dungeons are not ported yet, so nothing drops these here).
export const SETSRC = ["Hall of the First Oath", "Old Watchtower Cellars", "Drowned Library", "Leviathan's Maw"];
export const srcOf = S => SETSRC[S.dg === 3 ? 3 : S.dg === 2 ? 2 : S.dg ? 1 : 0];
export function makeSetPiece(slot, ilvl, cls, dg, tier) {
  const id = setMapOf(dg)[cls]; if (!id) return null; return makeSetPieceOf(id, slot, ilvl, tier); }
export function makeSetPieceOf(id, slot, ilvl, tier) {
  const S = SETS[id]; if (!S) return null; const cls = S.cls;
  const it = makeItem(slot, S.rar || 4, ilvl, cls, { type: S.types[slot], name: S.names[slot] });
  it.set = id; it.req = S.req || Math.max(it.req, 28); it.lore = S.lore; it.mat = CLASSMAT[cls]; it.cls = null; it.vtype = S.types[slot];
  tier = tier | 0; if (tier > 0) { it.tier = tier; it.name = DTIER[tier].n + " " + it.name; }
  it.col = setPieceColor(id, tier, slot); it.glow = tierSet({ id, tier }).glow; it.sell = Math.max(it.sell, 60 + ilvl * 6);
  return it;
}
export function setPieceColor(id, tier, slot) { const Sx = tierSet({ id, tier }); return slot === "head" ? (Sx.hc || Sx.col) : slot === "cloak" ? (Sx.cape || Sx.col) : slot === "chest" && Sx.types.chest === "plate" ? hshade(Sx.col, .12) : slot === "boots" ? hshade(Sx.col, -.1) : Sx.col; }
