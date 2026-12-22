// The opponents met on the trip north (part 2). Not playable: a costume on the snowman body, parts of part 1, and one
// special each that is pure move data (no new rules in the simulation). The heater's patio heaters are set by the trip.
import type { HitDef, Move, ProjDef, Slot } from '../sim/types.ts';
import { move } from '../sim/moves/build.ts';
import { STYLES, type Style } from './ai.ts';
import { tr, type T } from './lang.ts';
import type { Opponent } from './opponents.ts';

const st = (base: keyof typeof STYLES, o: Partial<Style> = {}): Style => ({ ...STYLES[base], ...o });
const SP = { super: 'contact' } as const;
const shot = (id: string, o: Partial<ProjDef>, hit: Partial<HitDef> & { dmg: number }): ProjDef => ({ id, model: 'none', kind: 'linear', x: 0.6, y: 1.2, vx: 0.1, w: 0.15, h: 0.15, life: 120, hit: { level: 'mid', str: 2, stun: [20, 15], push: [0.4, 0.4], jug: [1, 1, 2], ...hit }, ...o });
type Set = Partial<Record<Slot, Move>>;

/** the caretaker: road salt in three arcs. Where it lands it stays and melts snowmen (the same salt as Steve's) */
const salt = (vx: number): ProjDef => shot('salt', { model: 'salt', kind: 'arc', x: 0.3, y: 1.5, vx, vy: 0.1, g: 0.0068, w: 0.14, h: 0.14, life: 130 }, { dmg: 280, stun: [19, 14], push: [0.3, 0.3], fx: 'salt', sfx: 'salt_spray' });
const janitorMoves = (): Set => ({
  spN: move('spN', 'h.salt', 'Gritting Duty', { f: [22, 16, 24], part: 'armL', clip: 'u.snowball', cancel: SP, proj: [[22, salt(0.035)], [27, salt(0.06)], [32, salt(0.085)]], cues: [{ f: 15, sfx: 'salt_spray' }], info: 'Road salt in three arcs. It stays on the floor and melts snowmen' }),
});
/** the après-ski entertainer: a party hit, three notes in a wave */
const note = (vy: number, delay: number): ProjDef => shot('note', { model: 'note', kind: 'linear', x: 0.6, y: 1.35, vx: 0.07 + delay * 0.004, vy, w: 0.15, h: 0.17, life: 110 }, { dmg: 230, stun: [18, 13], word: ['LA!', 'LA LA!', 'OLÉ!'][Math.round(delay / 4) % 3], sfx: 'hit_squeak' });
const apresMoves = (): Set => ({
  spN: move('spN', 'h.party', 'Party Hit', { f: [18, 14, 24], part: 'head', clip: 'u.snowball', cancel: SP, proj: [[18, note(0.006, 0)], [22, note(-0.004, 4)], [26, note(0.01, 8)]], cues: [{ f: 10, sfx: 'airhorn' }], info: 'Sings. Three notes that hurt' }),
});
/** the ice-cream man: two scoops lobbed high. A scoop that misses is snow you can eat */
const scoop = (vx: number): ProjDef => shot('scoop', { model: 'scoop', kind: 'arc', x: 0.4, y: 1.6, vx, vy: 0.13, g: 0.0075, w: 0.16, h: 0.16, life: 140, snow: 260, onEnd: 'pile' }, { dmg: 380, stun: [22, 16], push: [0.45, 0.45], launch: [0.03, 0.1], fx: 'snowball_hit', sfx: 'snowball_hit', word: 'SCOOP!' });
const icecreamMoves = (): Set => ({
  spN: move('spN', 'h.scoop', 'Two Scoops', { f: [20, 10, 22], part: 'armL', clip: 'u.snowball', cancel: SP, proj: [[20, scoop(0.05)], [26, scoop(0.075)]], cues: [{ f: 14, sfx: 'snowball_throw' }], info: 'Two scoops in an arc. Missed scoops lie on the floor as snow' }),
});
/** the glacier tourist: a selfie with flash straight into your face */
const flash: ProjDef = shot('selfie', { model: 'none', kind: 'static', x: 1.0, y: 1.3, vx: 0, w: 0.55, h: 0.5, life: 8, hits: 1 }, { dmg: 160, stun: [34, 18], push: [0.2, 0.2], fx: 'flash_photo', sfx: 'camera_shutter', word: 'CHEESE!' });
const touristMoves = (): Set => ({
  spN: move('spN', 'h.selfie', 'Selfie With Flash', { f: [16, 8, 26], part: 'armR', clip: 'u.snowball', cancel: SP, proj: [[16, flash]], cues: [{ f: 12, sfx: 'phone_ding' }], info: 'Blinds you up close for a moment' }),
});

export type TripFoeId = 'janitor' | 'apres' | 'icecream' | 'tourist' | 'heater';
export const TRIP_FOES: Record<TripFoeId, Opponent> = {
  janitor: {
    id: 'janitor', boss: false, name: tr('Gerd', 'Gerd'), title: tr('Caretaker, Salts on Principle', 'Hausmeister, streut aus Prinzip'), voice: 'huge', style: st('turtle', { zoning: 0.6, special: 0.55, aggression: 0.35 }),
    loadout: { armR: 'bat', armL: 'pan', base: 'tracks' }, traits: [], hp: 1.02, moves: janitorMoves,
    hint: tr('Throws road salt. Where it lands, you melt.', 'Wirft Streusalz. Wo es liegt, schmilzt du.'),
    intro: [tr('The pavement is cleared by seven. You are snow. Do the maths.', 'Der Gehweg wird um sieben geräumt. Du bist Schnee. Rechne selbst.'), tr('Quiet hours from one to three. I will be quick.', 'Mittagsruhe von eins bis drei. Ich mach schnell.')],
    win: [tr('And now the grit.', 'Und jetzt wird gestreut.')],
    lose: [tr('I am reporting this to the management company.', 'Das melde ich der Hausverwaltung.'), tr('The salt was for the stairs…', 'Das Salz war für die Treppe …')],
  },
  apres: {
    id: 'apres', boss: false, name: tr('Après Andi', 'Après-Andi'), title: tr('Entertainer, Umbrella Bar at the Valley Station', 'Animateur, Schirmbar Talstation'), voice: 'tiny', style: st('wild', { taunt: 0.3, zoning: 0.4, special: 0.55 }),
    loadout: { armR: 'glove', armL: 'chicken', base: 'spring', back: 'fireworks' }, traits: [], hp: 0.92, moves: apresMoves,
    hint: tr('Sings. The notes hurt, the lyrics more.', 'Singt. Die Noten tun weh, der Text noch mehr.'),
    intro: [tr('Everybody hands up! You too! Especially you!', 'Alle Hände hoch! Du auch! Vor allem du!'), tr('There is no snow, but there is a DJ.', 'Schnee gibt es keinen, aber einen DJ.')],
    win: [tr('And once more, everybody, the chorus!', 'Und jetzt alle noch mal den Refrain!')],
    lose: [tr('The party… is over… after one more…', 'Die Party … ist vorbei … nach noch einem …'), tr('Who turned off the music?', 'Wer hat die Musik ausgemacht?')],
  },
  icecream: {
    id: 'icecream', boss: false, name: tr('Kalle', 'Kalle'), title: tr('Ice-Cream Man, Open Since February', 'Eismann, hat seit Februar auf'), voice: 'snowman', style: st('balanced', { zoning: 0.45, special: 0.5 }),
    loadout: { armR: 'pan', armL: 'cane', base: 'wheels' }, traits: [], hp: 1.0, moves: icecreamMoves,
    hint: tr('Lobs scoops. A scoop that misses is snow: eat it.', 'Wirft Kugeln. Eine Kugel, die danebengeht, ist Schnee: aufessen.'),
    intro: [tr('One scoop or two? You do not get to choose.', 'Eine Kugel oder zwei? Du darfst nicht wählen.'), tr('Every year I open earlier. This year: February.', 'Jedes Jahr mach ich früher auf. Dieses Jahr: Februar.')],
    win: [tr('Cone or cup? Cup. There is not much left of you.', 'Waffel oder Becher? Becher. Viel ist nicht mehr übrig.')],
    lose: [tr('Brain freeze…', 'Hirnfrost …'), tr('No sprinkles for you. Ever.', 'Für dich gibt es nie wieder Streusel.')],
  },
  tourist: {
    id: 'tourist', boss: false, name: tr('Gabi', 'Gabi'), title: tr('Last-Chance Tourist', 'Last-Chance-Touristin'), voice: 'karen', style: st('zoner', { aggression: 0.4, special: 0.5, taunt: 0.12 }),
    loadout: { armR: 'cane', armL: 'glove', base: 'ball', back: 'sack' }, traits: [], hp: 0.94, moves: touristMoves,
    hint: tr('Takes selfies with flash. Up close it blinds you.', 'Macht Selfies mit Blitz. Aus der Nähe blendet das.'),
    intro: [tr('Quick, a photo before it melts! No, not you. The glacier.', 'Schnell ein Foto, bevor er schmilzt! Nein, nicht du. Der Gletscher.'), tr('I flew eleven hours to see this. It had better still be here.', 'Ich bin elf Stunden geflogen. Der soll gefälligst noch da sein.')],
    win: [tr('Tagged you. #lastglacier #nofilter', 'Markiert. #letztergletscher #nofilter')],
    lose: [tr('Mind the blanket, it is keeping the glacier cold!', 'Vorsicht, die Decke hält den Gletscher kalt!'), tr('Two stars. The glacier was smaller than in the brochure.', 'Zwei Sterne. Der Gletscher war kleiner als im Prospekt.')],
  },
  heater: {
    id: 'heater', boss: false, name: tr('Heinz', 'Heizpilz-Heinz'), title: tr('Patio Heaters, Beer Garden Open Since February', 'Wirt, Biergarten offen seit Februar'), voice: 'huge', style: st('grappler', { aggression: 0.6, special: 0.45 }),
    loadout: { armR: 'pan', armL: 'fish', head: 'chili', base: 'chair' }, traits: [], hp: 1.05,
    hint: tr('His patio heaters melt both of you. You still have further to go.', 'Seine Heizpilze schmelzen euch beide. Du hast nur noch weiter zu gehen.'),
    intro: [tr('The terrace is open! Heaters on full, it is only March.', 'Die Terrasse ist offen! Heizpilze auf voll, ist ja erst März.'), tr('In my beer garden it is always summer. I pay for it in gas.', 'In meinem Biergarten ist immer Sommer. Ich zahle in Gas.')],
    win: [tr('Another round! Of heat.', 'Noch eine Runde! Wärme.')],
    lose: [tr('Last orders… turn the heaters off…', 'Letzte Runde … Heizpilze aus …'), tr('That was a whole bottle of gas!', 'Das war eine ganze Gasflasche!')],
  },
};
export const TRIP_TAUNTS: Record<TripFoeId, T[]> = {
  janitor: [tr('Keep off the grass! There is grass now!', 'Rasen betreten verboten! Da ist jetzt Rasen!'), tr('Not on my pavement.', 'Nicht auf meinem Gehweg.')],
  apres: [tr('Hands up for the snowman! Now hands down. Now he is down.', 'Hände hoch für den Schneemann! Jetzt Hände runter. Jetzt liegt er.'), tr('This one goes out to the glaciers!', 'Der hier geht raus an die Gletscher!')],
  icecream: [tr('Free sample!', 'Kostprobe!'), tr('Sprinkles cost extra.', 'Streusel kosten extra.')],
  tourist: [tr('Can you move a bit? You are in my picture.', 'Kannst du mal kurz zur Seite? Du bist im Bild.'), tr('This is for my followers. All four.', 'Das ist für meine Follower. Alle vier.')],
  heater: [tr('Table for one? Outside, of course.', 'Ein Tisch für eine Person? Draußen, natürlich.'), tr('It is not hot, it is cosy.', 'Das ist nicht heiß, das ist gemütlich.')],
};
