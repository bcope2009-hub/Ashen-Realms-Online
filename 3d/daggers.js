// Ashen Realms 3D daggers (Rogue): 25 new daggers (5 rarities x 5 shapes) in the same style as the 2D swords.
// Built with the sword builder from a shorter blade table. makeDagger(rarity, look) -> { g, update(t), name }.
import { makeSword, drawSword, SV, RS } from "./swords.js?v=179659609611560";
export { RS };
const SHAPES = [["straight", 5, "cross", "Straight double edge."], ["wave", 5, "bar", "Wavy kris blade."], ["curve", 6, "disc", "Forward-curved kukri."], ["rapier", 2.8, "cross", "Thin piercing spike."], ["leaf", 5.5, "horn", "Leaf blade, prong guard."]];
export const DNAMES = [["Rusty Dirk", "Wavy Kris", "Kukri", "Stiletto", "Parrying Dagger"], ["Verdant Dirk", "Teal Kris", "Moss Kukri", "Briar Stiletto", "Jade Parry"], ["Nightglass Dirk", "Frostbite Kris", "Stormcaller Kukri", "Tidebreaker Stiletto", "Indigo Parry"], ["Voidwhisper", "Plague Kris", "Crypt Kukri", "Wraith Stiletto", "Bone Choir Parry"], ["Dawnbreaker", "Emberwake", "Moonreaver", "Gravemother", "Soulsaw"]];
// [name, desc, shape, w, guard, pommel, blade, edge, guardCol, gripCol, fuller, flames]: colours and trim follow the sword of the same rarity and slot
export const DV = DNAMES.map((row, r) => row.map((n, v) => { const s = SV[r][v], [sh, w, gd, desc] = SHAPES[v]; return [n, desc, sh, w, gd, s[5], s[6], s[7], s[8], s[9], v === 3 ? 0 : s[10], s[11]]; }));
const tipOf = v => v === 3 ? 76 : 70;
export function makeDagger(r, v) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); return makeSword(r, v, DV[r][v], tipOf(v)); }
const iconCache = {};
export function daggerIcon(r, v, sq) { r = Math.max(0, Math.min(4, r | 0)); v = Math.max(0, Math.min(4, v | 0)); const k = r * 5 + v + (sq ? "s" : ""); if (iconCache[k]) return iconCache[k];
  const defs = '<defs><filter id="bl" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>', body = drawSword(r, DV[r][v], tipOf(v));
  const svg = sq ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90" width="128" height="128">${defs}<g transform="translate(45 45) rotate(-45) scale(.95) translate(-40 -40)">${body}</g></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 18 94 44" width="282" height="132">${defs}${body}</svg>`;
  return (iconCache[k] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)); }
export const daggerLook = it => it && it.vis && it.vis.v != null ? Math.max(0, Math.min(4, it.vis.v | 0)) : (([...String(it && it.id || "")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 23) >>> 0) % 5);
