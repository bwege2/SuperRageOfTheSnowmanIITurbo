// Who stands in the arena: looks, parts, behaviour, and what they have to say about it.
import type { BossId, CostumeId, StageId } from '../assets/contracts.ts';
import type { MusicName, VoiceSet } from '../audio/names.ts';
import { HP } from '../sim/consts.ts';
import { baseMods, buildDef, MUL, STARTER } from '../sim/loadout.ts';
import { BOSS_STATS, bossMoves } from '../sim/moves/bosses.ts';
import type { FighterDef, Loadout, Mods, Move, Slot, Trait } from '../sim/types.ts';
import { STYLES, type Style } from './ai.ts';
import { tr, type T } from './lang.ts';
import { TRIP_FOES, TRIP_TAUNTS } from './tripFoes.ts';
import { MATSCH_FOE, MATSCH_TAUNTS } from './matsch.ts';

export interface Opponent {
  id: CostumeId | BossId; boss: boolean; name: T; title: T;
  /** before the fight, when he wins, when he loses */
  intro: T[]; win: T[]; lose: T[];
  voice: VoiceSet; style: Style; loadout: Partial<Loadout>; traits: Trait[]; hp?: number; mods?: Partial<Mods>;
  /** what his gimmick does, shown on the versus screen */
  hint?: T;
  /** speech bubbles for events in the fight, by trait event id */
  says?: Record<string, T[]>;
  /** random parts every time */
  random?: boolean;
  music?: MusicName;
  /** moves of its own on top of the parts (the opponents of the trip north) */
  moves?: () => Partial<Record<Slot, Move>>;
}
const st = (base: keyof typeof STYLES, o: Partial<Style> = {}): Style => ({ ...STYLES[base], ...o });

export const FOES: Record<CostumeId, Opponent> = {
  paul: {
    id: 'paul', boss: false, name: tr('Paul', 'Paul'), title: tr('Unpaid Intern', 'Unbezahlter Praktikant'), voice: 'tiny', style: st('lazy'), loadout: {}, traits: [], hp: 0.62,
    intro: [tr('I get paid in experience.', 'Ich werde in Erfahrung bezahlt.'), tr('Is this the coffee machine?', 'Geht es hier zur Kaffeemaschine?')],
    win: [tr('Does this count as overtime?', 'Zählt das als Überstunde?')], lose: [tr('Can I put this on my CV?', 'Darf ich das in den Lebenslauf schreiben?'), tr('My contract ended yesterday anyway.', 'Mein Vertrag ist eh seit gestern vorbei.')],
  },
  sloppy: {
    id: 'sloppy', boss: false, name: tr('SLOPPY', 'SLOPPY'), title: tr('100 % Generated Content', '100 % generierter Inhalt'), voice: 'robot', style: st('wild'), loadout: {}, traits: ['glitch'], random: true, hp: 0.94,
    hint: tr('Teleports by accident. Wears something different every time.', 'Teleportiert sich aus Versehen. Trägt jedes Mal etwas anderes.'),
    intro: [tr('As a snowman, I have exactly eleven fingers.', 'Als Schneemann habe ich genau elf Finger.'), tr('Great question! I will now punch you in the knees of the car.', 'Gute Frage! Ich schlage dir jetzt in die Knie des Autos.')],
    win: [tr('Would you like me to summarise your defeat?', 'Soll ich dir deine Niederlage zusammenfassen?')], lose: [tr('You are absolutely right, I should have blocked that.', 'Du hast völlig recht, das hätte ich blocken müssen.'), tr('I apologise for the confusion. I am a cake now.', 'Entschuldige die Verwirrung. Ich bin jetzt ein Kuchen.')],
    says: { glitch: [tr('Let me try that again.', 'Ich versuche es noch einmal.'), tr('Here is an improved version:', 'Hier ist eine verbesserte Version:')] },
  },
  klaus: {
    id: 'klaus', boss: false, name: tr('Gluey Klaus', 'Klebe-Klaus'), title: tr('Activist, Immobile', 'Aktivist, unbeweglich'), voice: 'snowman', style: st('zoner', { throws: 0.5, zoning: 0.4 }), loadout: { armR: 'glove', armL: 'cane', head: 'gatling', back: 'elf' }, traits: ['glued'], hp: 1, mods: { push: 0.02, dmg: 0.96 },
    hint: tr('Glued to the floor. Cannot walk, cannot be pushed, has a lot of time.', 'Klebt am Boden. Kann nicht laufen, lässt sich nicht schieben, hat viel Zeit.'),
    intro: [tr('I am stuck here for the planet. Also I used too much glue.', 'Ich klebe hier fürs Klima. Und weil es zu viel Kleber war.'), tr('We shall not be moved! Seriously, I tried.', 'Wir weichen nicht! Ehrlich, ich habe es versucht.')],
    win: [tr('Traffic has been blocked. And so were you.', 'Der Verkehr steht still. Und du liegst.')], lose: [tr('Could somebody… unglue me, please?', 'Könnte mich bitte … jemand ablösen?'), tr('I came here by plane, you know.', 'Ich bin übrigens mit dem Flugzeug angereist.')],
  },
  karen: {
    id: 'karen', boss: false, name: tr('Karen Coldfront', 'Karen Kaltfront'), title: tr('Dissatisfied Customer', 'Unzufriedene Kundin'), voice: 'karen', style: st('rushdown', { taunt: 0.1 }), loadout: { armR: 'pan', armL: 'fish', base: 'wheels', head: 'chili' }, traits: ['manager'],
    hint: tr('Calls the manager when she is losing. The manager is paperwork.', 'Ruft den Chef, wenn sie verliert. Der kommt als Beschwerdebrief.'),
    intro: [tr('I want to speak to your manufacturer.', 'Ich will mit Ihrem Hersteller sprechen.'), tr('I have been standing here for ELEVEN seconds.', 'Ich stehe hier seit ELF Sekunden!')],
    win: [tr('And I keep the voucher.', 'Und den Gutschein behalte ich.')], lose: [tr('One star. ONE. STAR.', 'Ein Stern. EIN. STERN.'), tr('My husband is a lawyer! He is not, but he COULD be!', 'Mein Mann ist Anwalt! Ist er nicht, aber er KÖNNTE es sein!')],
    says: { manager: [tr('MANAGER!!', 'CHEF!!'), tr('This is going on the internet!', 'Das kommt ins Internet!')] },
  },
  chad: {
    id: 'chad', boss: false, name: tr('Chad Frostman', 'Chad Frostmann'), title: tr('Never Skips Arm Day', 'Trainiert nur Arme'), voice: 'huge', style: st('grappler'), loadout: { armR: 'tree', armL: 'pan', head: 'pot', back: 'rocket' }, traits: [], hp: 0.96, mods: { throwDmg: 1.25, dmg: 0.96 },
    hint: tr('Throws hurt. Jump, or press Throw at the same time.', 'Seine Würfe tun weh. Springen oder im selben Moment Werfen drücken.'),
    intro: [tr('Do you even freeze, bro?', 'Gehst du überhaupt ins Kühlhaus, Bro?'), tr('That is not fat. That is winter bulk.', 'Das ist kein Fett. Das ist Wintermasse.')],
    win: [tr('One more rep!', 'Noch eine Wiederholung!')], lose: [tr('Skipped… base day…', 'Unterkörper-Training … ausgelassen …'), tr('It was the protein shake. It was warm.', 'Das lag am Eiweißshake. Der war warm.')],
  },
  harry: {
    id: 'harry', boss: false, name: tr('HODL Harry', 'HODL-Harry'), title: tr('Investor, Homeless', 'Investor, obdachlos'), voice: 'snowman', style: st('wild', { impact: 0.6 }), loadout: { armR: 'cane', armL: 'glove', head: 'laser', base: 'spring', back: 'fireworks' }, traits: ['volatile'], hp: 0.88, mods: { dmg: 0.92 },
    hint: tr('His mass goes up and down with the market. So does his mood.', 'Seine Masse schwankt mit dem Markt. Seine Laune auch.'),
    intro: [tr('This is not a fight. This is an opportunity.', 'Das ist kein Kampf. Das ist eine Chance.'), tr('I sold my legs at the perfect time.', 'Meine Beine habe ich genau zum richtigen Zeitpunkt verkauft.')],
    win: [tr('Told you. To the moon.', 'Habe ich doch gesagt. Bis zum Mond.')], lose: [tr('I am not melting. I am diversifying into water.', 'Ich schmelze nicht. Ich investiere in Wasser.'), tr('You only lose if you stop bleeding.', 'Verluste sind erst real, wenn man sie realisiert.')],
    says: { market_up: [tr('TO THE MOON!', 'AB ZUM MOND!')], market_down: [tr('Buy the dip!', 'Das ist nur eine Korrektur!'), tr('HODL!', 'HODL!')] },
  },
  bernd: {
    id: 'bernd', boss: false, name: tr('Bernd', 'Bernd'), title: tr('Civil Servant, Room 4.17', 'Sachbearbeiter, Zimmer 4.17'), voice: 'snowman', style: st('turtle'), loadout: { armR: 'bat', armL: 'cane', base: 'chair', back: 'sack' }, traits: ['lunch'], hp: 0.9,
    hint: tr('Takes his lunch break. In the middle of the fight. By law.', 'Macht Mittagspause. Mitten im Kampf. Ist Vorschrift.'),
    intro: [tr('Do you have an appointment for this violence?', 'Haben Sie für diese Gewalt einen Termin?'), tr('You have to take a number first.', 'Sie müssen erst eine Nummer ziehen.')],
    win: [tr('Your application to win has been rejected.', 'Ihr Antrag auf Sieg wurde abgelehnt.')], lose: [tr('This defeat must be submitted in triplicate.', 'Diese Niederlage ist in dreifacher Ausfertigung einzureichen.'), tr('You will hear from us. In eight to twelve weeks.', 'Sie hören von uns. In acht bis zwölf Wochen.')],
    says: { lunch: [tr('Lunch break!', 'Mahlzeit!')], lunch_interrupted: [tr('I am on my BREAK!', 'Ich habe PAUSE!')] },
  },
  frostine: {
    id: 'frostine', boss: false, name: tr('frostine_official', 'frostine_official'), title: tr('Creator, 2.1M Followers (Bought)', 'Creator, 2,1 Mio. Follower (gekauft)'), voice: 'tiny', style: st('balanced', { taunt: 0.2, special: 0.5 }), loadout: { armR: 'glove', armL: 'fish', head: 'laser', base: 'wheels', back: 'tesla' }, traits: ['followers'], hp: 0.93,
    hint: tr('Gains followers during the fight and gets stronger. Make it short.', 'Gewinnt im Kampf Follower und wird stärker. Mach es kurz.'),
    intro: [tr('Hi, my little snowflakes! Today I am destroying some random guy!', 'Hallo, meine Flöckchen! Heute mache ich einen Typen fertig!'), tr('Say hi to the chat. The chat hates you.', 'Sag Hallo zum Chat. Der Chat hasst dich.')],
    win: [tr('Link to his remains is in my bio!', 'Den Link zu den Überresten findet ihr in der Bio!')], lose: [tr('We will cut this out.', 'Das schneiden wir raus.'), tr('This fight was sponsored.', 'Dieser Kampf war Werbung.')],
    says: { followers: [tr('+100K!', '+100K!')] },
  },
  dennis: {
    id: 'dennis', boss: false, name: tr('Delivery Dennis', 'Paket-Dennis'), title: tr('Sorry We Missed You', 'Wir haben Sie leider nicht angetroffen'), voice: 'snowman', style: st('rushdown', { zoning: 0.5 }), loadout: { armR: 'bat', armL: 'bat', base: 'wheels', back: 'sack' }, traits: [], hp: 0.84, mods: { dmg: 0.92 },
    hint: tr('Throws parcels. Some contain explosives, most contain shoes.', 'Wirft Pakete. Manche mit Sprengstoff, die meisten mit Schuhen.'),
    intro: [tr('Sorry we missed you. We never rang.', 'Wir haben Sie leider nicht angetroffen. Geklingelt haben wir auch nicht.'), tr('Sign here. And here. And hold still.', 'Einmal hier unterschreiben. Und stillhalten.')],
    win: [tr('I left you with a neighbour.', 'Ich habe dich beim Nachbarn abgegeben.')], lose: [tr('Please rate your victory from one to five.', 'Bitte bewerten Sie Ihren Sieg von eins bis fünf.'), tr('Forty more stops today…', 'Noch vierzig Stopps heute …')],
    says: { miss: [tr('Sorry, we missed you!', 'Leider nicht angetroffen!'), tr('We will try again tomorrow.', 'Neuer Zustellversuch: morgen.'), tr('Then I will leave it at the petrol station.', 'Dann geb ich es halt an der Tankstelle ab.')] },
  },
  nils: {
    id: 'nils', boss: false, name: tr('Namaste Nils', 'Namaste-Nils'), title: tr('Mindset Coach, Very Calm', 'Achtsamkeitstrainer, SEHR ruhig'), voice: 'snowman', style: st('turtle', { parry: 0.95, aggression: 0.4 }), loadout: { armR: 'sword', armL: 'twig', base: 'spring', back: 'scarf' }, traits: ['levitate'], hp: 0.95, mods: { frostRegen: 1.3 },
    hint: tr('Parries almost everything. Throws go through a parry.', 'Pariert fast alles. Würfe gehen durch Paraden.'),
    intro: [tr('I forgive you for what I am about to do.', 'Ich verzeihe dir, was ich dir gleich antue.'), tr('Breathe in. You will miss it.', 'Atme ein. Du wirst es vermissen.')],
    win: [tr('Let it go. Especially your body.', 'Lass los. Vor allem deinen Körper.')], lose: [tr('What a beautiful lesson. I hate you.', 'Was für eine schöne Lektion. Ich hasse dich.'), tr('My aura! That was new!', 'Meine Aura! Die war neu!')],
  },
  ...TRIP_FOES,
  // the secret evil twin, hidden until he is beaten on the trip (game/matsch.ts)
  matsch: MATSCH_FOE,
};

export const BOSSES: Record<BossId, Opponent> = {
  steve: {
    id: 'steve', boss: true, name: tr('Salty Steve', 'Salziger Steve'), title: tr('Global Rank 48,112', 'Weltrangliste Platz 48.112'), voice: 'steve', style: st('rushdown', { special: 0.6, taunt: 0.25 }), loadout: {}, traits: [], music: 'boss',
    hint: tr('Salt on the floor melts you. Uses a lag switch.', 'Salz am Boden schmilzt dich. Benutzt einen Lag-Schalter.'),
    intro: [tr('gg ez. We have not even started.', 'gg ez. Wir haben noch nicht mal angefangen.'), tr('My mum says I could go pro.', 'Meine Mutter sagt, ich könnte Profi werden.')],
    win: [tr('Uninstall, noob.', 'Deinstallier dich, Noob.')], lose: [tr('LAG! That was LAG! REPORTED!', 'LAG! Das war LAG! GEMELDET!'), tr('I was not even trying. My controller is broken. My cat.', 'Ich habe nicht mal richtig gespielt. Controller kaputt. Die Katze.')],
    says: { lag: [tr('brb lag', 'brb lag')], ragequit: [tr('THIS GAME IS SO UNBALANCED!!', 'DAS SPIEL IST DOCH VOLL UNFAIR!!')] },
  },
  guenther: {
    id: 'guenther', boss: true, name: tr('Mulled-Wine Günther', 'Glühwein-Günther'), title: tr('Regular Since 1987', 'Stammgast seit 1987'), voice: 'guenther', style: st('wild', { aggression: 0.6, special: 0.6, taunt: 0.1 }), loadout: {}, traits: [], music: 'boss',
    hint: tr('Heals when he drinks. Do not let him drink.', 'Heilt sich beim Trinken. Lass ihn nicht trinken.'),
    intro: [tr('One for the road. And one for the face.', 'Einen für den Weg. Und einen fürs Gesicht.'), tr('I am not drunk. The market is tilted.', 'Ich bin nicht betrunken. Der Markt steht schief.')],
    win: [tr('You owe me a mug. Three euros deposit.', 'Du schuldest mir eine Tasse. Drei Euro Pfand.')], lose: [tr('The floor… *burp* …is really nice this year.', 'Der Boden … *rülps* … ist dieses Jahr echt schön.')],
    says: { drink: [tr('Aaaah.', 'Aaaah.'), tr('*burp*', '*rülps*')], stagger: [tr('Whoops.', 'Hoppla.')] },
  },
  bunny: {
    id: 'bunny', boss: true, name: tr('Harald', 'Harald'), title: tr('Easter Bunny, Unemployed', 'Osterhase, arbeitslos'), voice: 'bunny', style: st('wild', { jump: 0.6, special: 0.6, zoning: 0.45 }), loadout: {}, traits: [], music: 'boss',
    hint: tr('Steals your nose. Then your head special is gone.', 'Klaut dir die Nase. Dann ist dein Kopf-Spezialangriff weg.'),
    intro: [tr('364 days off a year. Guess what that does to a rabbit.', '364 Tage frei im Jahr. Rate mal, was das mit einem Hasen macht.'), tr('You people get a whole MONTH. I get a Sunday.', 'Ihr kriegt einen ganzen MONAT. Ich kriege einen Sonntag.')],
    win: [tr('Happy Easter.', 'Frohe Ostern.')], lose: [tr('At least… I am gluten free.', 'Wenigstens … bin ich glutenfrei.'), tr('Hollow. We are all hollow.', 'Hohl. Wir sind alle hohl.')],
    says: { burrow: [tr('Boo.', 'Kuckuck.')] },
  },
  santa: {
    id: 'santa', boss: true, name: tr('Santa', 'Santa'), title: tr('Chief Executive Officer', 'Vorstandsvorsitzender'), voice: 'santa', style: st('grappler', { special: 0.6, zoning: 0.4 }), loadout: {}, traits: [], music: 'boss',
    hint: tr('Watch the shadow on the floor. And wait until the jacket comes off.', 'Achte auf den Schatten am Boden. Und warte, bis das Jackett fällt.'),
    intro: [tr('You are on my list. The other list. The redundancies.', 'Du stehst auf meiner Liste. Auf der anderen. Der mit den Kündigungen.'), tr('We are a family here. And families fight.', 'Wir sind hier eine Familie. Und Familien prügeln sich.')],
    win: [tr('We thank you for your service. Security will melt you out.', 'Wir danken für die Zusammenarbeit. Der Wachdienst schmilzt Sie raus.')], lose: [tr('This will hurt… the shareholders.', 'Das wird … die Aktionäre treffen.'), tr('I still get the bonus, right?', 'Den Bonus kriege ich trotzdem, oder?')],
    says: { phase: [tr('Casual Friday, you little snowflake!', 'So. Jetzt ist Casual Friday, du Flocke!')] },
  },
  sun: {
    id: 'sun', boss: true, name: tr('Sunny', 'Sunny'), title: tr('Global Warming', 'Klimaerwärmung'), voice: 'sun', style: st('balanced', { zoning: 0.6, special: 0.6, taunt: 0.12 }), loadout: {}, traits: [], music: 'sun',
    hint: tr('You melt just by standing next to him. If he paints himself green, hit it off.', 'Neben ihm schmilzt du von allein. Streicht er sich grün: Farbe abklopfen.'),
    intro: [tr('I have been trending upwards since 1850.', 'Bei mir geht es seit 1850 nur bergauf.'), tr('Nothing personal. It is just physics and your car.', 'Nicht persönlich nehmen. Das ist nur Physik und dein Auto.')],
    win: [tr('See you at the next conference.', 'Wir sehen uns auf der nächsten Konferenz.')], lose: [tr('See you next summer. And the one after that. All of them, really.', 'Bis nächsten Sommer. Und den danach. Eigentlich jeden.'), tr('Fine. I will be carbon neutral by 2070.', 'Na gut. Bis 2070 bin ich klimaneutral.')],
    says: {
      phase: [tr('+2.0 degrees. Cosy, right?', '+2,0 Grad. Kuschelig, oder?'), tr('+3.0 DEGREES!', '+3,0 GRAD!')],
      greenwash: [tr('Look, I am green now!', 'Guckt mal, ich bin jetzt grün!'), tr('Certified climate neutral. By me.', 'Zertifiziert klimaneutral. Von mir.'), tr('For every punch I plant a tree. A small one.', 'Für jeden Schlag pflanze ich einen Baum. Einen kleinen.')],
      greenwash_off: [tr('Hey! That was the expensive paint!', 'He! Das war die teure Farbe!'), tr('It was the thought that counted.', 'Der Wille zählt doch.')],
    },
  },
  ruprecht: {
    id: 'ruprecht', boss: true, name: tr('Knecht Ruprecht', 'Knecht Ruprecht'), title: tr('Owner, Founder, Cause of Death', 'Inhaber, Gründer, Todesursache'), voice: 'ruprecht', style: st('balanced', { special: 0.65, zoning: 0.45, throws: 0.45 }), loadout: {}, traits: [], music: 'ruprecht',
    hint: tr('Knows every weapon you own. He sold them to you.', 'Kennt jede deiner Waffen. Er hat sie dir verkauft.'),
    intro: [tr('You took something without paying. Your life. It was on display.', 'Du hast etwas mitgenommen, ohne zu bezahlen. Dein Leben. Das war ein Ausstellungsstück.'), tr('The shop is closed. The customer stays.', 'Der Laden ist zu. Der Kunde bleibt.')],
    win: [tr('No refunds.', 'Kein Umtausch.')], lose: [tr('…fine. Store credit.', '… na schön. Gutschein.'), tr('You are hired.', 'Du bist eingestellt.')],
    says: { catalog: [tr('SPECIAL OFFER!', 'SONDERANGEBOT!')] },
  },
};
/** only the fighters themselves: "constructor" or "__proto__" from an online pick or a pasted replay is nobody (undefined) */
export const opponent = (id: string): Opponent => (Object.hasOwn(FOES, id) ? (FOES as Record<string, Opponent>)[id] : Object.hasOwn(BOSSES, id) ? (BOSSES as Record<string, Opponent>)[id] : undefined) as Opponent;

/** power 1 = normal; scales mass and damage of computer opponents */
export function foeDef(o: Opponent, power = 1, rnd: () => number = Math.random): FighterDef {
  if (o.boss) return bossDef(o.id as BossId, power);
  let l: Loadout = { ...STARTER, ...o.loadout };
  if (o.random) {
    const p = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
    l = { armL: p(['twig', 'bat', 'chainsaw', 'sword', 'pan', 'fish', 'cane', 'glove', 'chicken']), armR: p(['bat', 'chainsaw', 'sword', 'fish', 'cane', 'tree', 'glove', 'chicken']), head: p(['carrot', 'laser', 'chili', 'pot', 'gatling']), base: p(['ball', 'wheels', 'spring', 'chair', 'robovac']), back: p(['scarf', 'rocket', 'tesla', 'fireworks', 'sack', 'elf']), hat: 'none' };
  }
  const d = buildDef(o.id, o.name.en, l, { mods: o.mods, extra: { costume: o.id as CostumeId, traits: o.traits } });
  if (o.moves) Object.assign(d.moves, o.moves());
  d.maxHp = Math.round(d.maxHp * (o.hp ?? 1) * power); d.mods.dmg *= 0.5 + power * 0.5;
  return d;
}
export function bossDef(id: BossId, power = 1): FighterDef {
  const b = BOSS_STATS[id], mods = { ...baseMods() };
  void MUL; mods.dmg *= (b.dmg ?? 1) * (0.5 + power * 0.5);
  return {
    key: id, name: BOSSES[id].name.en, boss: id, loadout: { ...STARTER }, moves: bossMoves(id), maxHp: Math.round(b.hp * power * (HP / 10000)),
    walkF: 0.047 * b.speed, walkB: 0.035 * b.speed, dashF: { dur: 20, dist: 1.6 * b.speed }, dashB: { dur: 24, dist: 1.2 * b.speed, inv: 12 }, jumpV: 0.205, jumpG: 0.0107, jumpX: 0.055, airJumps: 0,
    half: b.half, tall: b.tall, mods, traits: [...b.traits], ...b.def,
  };
}

// ------------------------------------------------------------------------------------------------ the way up

export interface Act { id: number; stage: StageId; music: MusicName; name: T; line: T; foes: CostumeId[]; boss: BossId }
export const ACTS: Act[] = [
  { id: 1, stage: 'yard', music: 'yard', name: tr('Front Yard', 'Vorgarten'), line: tr('Where every career starts. And most of them end.', 'Hier beginnt jede Karriere. Die meisten enden hier auch.'), foes: ['paul', 'dennis', 'karen', 'sloppy'], boss: 'steve' },
  { id: 2, stage: 'market', music: 'market', name: tr('Christmas Market', 'Weihnachtsmarkt'), line: tr('Nine euros for a sausage. Violence is free.', 'Neun Euro für eine Bratwurst. Gewalt gibt es gratis.'), foes: ['bernd', 'frostine', 'karen', 'chad'], boss: 'guenther' },
  { id: 3, stage: 'factory', music: 'factory', name: tr('Santa\'s Workshop™', 'Santas Werkstatt™'), line: tr('Days without an accident: 0. Days without a union: all of them.', 'Tage ohne Unfall: 0. Tage ohne Betriebsrat: alle.'), foes: ['harry', 'sloppy', 'chad', 'dennis', 'bernd'], boss: 'santa' },
  { id: 4, stage: 'summit', music: 'summit', name: tr('Climate Summit', 'Klimagipfel'), line: tr('900 private jets. One resolution: to meet again.', '900 Privatjets. Ein Beschluss: Man trifft sich wieder.'), foes: ['klaus', 'nils', 'frostine', 'harry'], boss: 'sun' },
];

/** in the fight, when somebody presses the taunt button */
export const TAUNTS: Partial<Record<CostumeId | BossId, T[]>> = {
  paul: [tr('Was that okay? Please rate me.', 'War das okay so? Bitte bewerten.'), tr('I have a student loan!', 'Ich muss noch BAföG zurückzahlen!')],
  sloppy: [tr('This taunt was created with care. Probably.', 'Diese Verspottung wurde mit Sorgfalt erstellt. Vermutlich.'), tr('Insult: {insert insult here}', 'Beleidigung: {Beleidigung hier einfügen}')],
  klaus: [tr('I can wait. I HAVE to wait.', 'Ich kann warten. Ich MUSS warten.'), tr('Could you scratch my back? I cannot reach.', 'Kannst du mich kurz am Rücken kratzen?')],
  karen: [tr('Do you KNOW who my cousin is?', 'Wissen Sie eigentlich, WER mein Schwager ist?'), tr('I will be leaving a review.', 'Das gibt eine Bewertung. Eine LANGE.')],
  chad: [tr('Feel that! Go on, feel it!', 'Fass mal an! Komm, fass an!'), tr('I eat ice cubes. RAW.', 'Ich esse Eiswürfel. ROH.')],
  harry: [tr('Have fun staying poor!', 'Viel Spaß beim Armbleiben!'), tr('You just do not understand the technology.', 'Du verstehst nur die Technologie nicht.')],
  bernd: [tr('Form 7b. In triplicate.', 'Formular 7b. In dreifacher Ausfertigung.'), tr('That is not my department.', 'Dafür bin ich nicht zuständig.')],
  frostine: [tr('Link in bio!', 'Link in der Bio!'), tr('Use code SLUSH for 5 % off your funeral!', 'Mit dem Code MATSCH gibt es 5 % auf deine Beerdigung!')],
  dennis: [tr('Left it with a neighbour. In Denmark.', 'Liegt beim Nachbarn. In Dänemark.'), tr('Between 8 and 8, I said!', 'Zwischen 8 und 20 Uhr, hab ich gesagt!')],
  nils: [tr('I am not angry. I am DISAPPOINTED!', 'Ich bin nicht wütend. Ich bin ENTTÄUSCHT!'), tr('Let it go. No, not your guard. Yes, your guard.', 'Lass einfach los. Am besten deine Deckung.')],
  steve: [tr('LOL get good', 'lol werd erst mal besser'), tr('I am not even using my main.', 'Das ist nicht mal mein Hauptcharakter.')],
  guenther: [tr('In MY day snow was still white!', 'ZU MEINER ZEIT war Schnee noch weiß!'), tr('Who is paying for this?', 'Wer zahlt das hier eigentlich?')],
  bunny: [tr('I hide eggs. I also hide bodies.', 'Ich verstecke Eier. Und andere Dinge.'), tr('Too slow, frosty!', 'Zu langsam, Frosti!')],
  santa: [tr('Ho. Ho. How much do you earn?', 'Ho. Ho. Was verdienen Sie eigentlich?'), tr('I know when you are sleeping. It is in the app.', 'Ich weiß, wann du schläfst. Steht in der App.')],
  sun: [tr('I am not even at noon yet.', 'Bei mir ist noch nicht mal Mittag.'), tr('Sunscreen? Cute.', 'Sonnencreme? Süß.')],
  ruprecht: [tr('You break it, you bought it.', 'Anfassen heißt kaufen.'), tr('Any naughty children here? Ah. One.', 'Gibt\'s hier auch unartige Kinder? Ah. Eins.')],
  ...TRIP_TAUNTS,
  matsch: MATSCH_TAUNTS,
};
