// Matsch ("Slush"), the secret fighter: the snowman's evil twin, grey road-salt slush from the roadside. Every fighting
// game hides one. He has the moves of the snowman of part 1 (the starter parts) with one small dirty twist: there is
// road salt in every snowball, so a snowball that hits stings for four seconds (the poisonSnow modifier of the Yellow
// Snow present, nothing new in the simulation), and slush weighs less than packed snow (3 % less mass, which pays for
// the salt: tools/roster.ts and .work balance runs put him level with the own snowman).
// He is met once on the trip north by a traveller without a continue (game/trip.ts), is unlocked when beaten
// (save.beaten, like the bosses) and then waits under the ? of the select screen. Pure data, no DOM.
import { movesFor, STARTER } from '../sim/loadout.ts';
import type { Move, ProjDef, Slot } from '../sim/types.ts';
import { STYLES } from './ai.ts';
import { tr, type T } from './lang.ts';
import type { Opponent } from './opponents.ts';
import type { Trip } from './trip.ts';
import type { Line } from './tripTexts.ts';

export const MATSCH = 'matsch';

/** the snowman's own moves; what was a snowball flies as a ball of grey slush (only the look: the salt is a modifier) */
const slushy = (p: ProjDef): ProjDef => (p.model === 'snowball' ? { ...p, model: 'slush', alt: p.alt?.map(slushy) } : p);
function moves(): Partial<Record<Slot, Move>> {
  const m = movesFor(STARTER);
  for (const k of Object.keys(m) as Slot[]) { const x = m[k]; if (x?.proj?.length) m[k] = { ...x, proj: x.proj.map(([f, p]): [number, ProjDef | 'random'] => [f, p === 'random' ? p : slushy(p)]) }; }
  return m;
}

export const MATSCH_FOE: Opponent = {
  id: 'matsch', boss: false, name: tr('Slush', 'Matsch'), title: tr('Roadside, Since February', 'Straßenrand, seit Februar'), voice: 'snowman', style: { ...STYLES.balanced },
  loadout: {}, traits: [], hp: 0.97, mods: { poisonSnow: 1 }, moves,
  hint: tr('Your moves, his road salt: every snowball that hits stings for four seconds.', 'Deine Angriffe, sein Streusalz: Jeder Schneeball, der trifft, brennt vier Sekunden nach.'),
  intro: [
    tr('I was a snowman too. Then the snowplough came.', 'Ich war auch mal ein Schneemann. Dann kam der Schneepflug.'),
    tr('You get the postcards. I get the gutter.', 'Du kommst auf die Postkarten. Ich in den Rinnstein.'),
    tr('Grit, salt, a parking ticket. This is what winter really looks like.', 'Splitt, Salz, ein Strafzettel. So sieht der Winter wirklich aus.'),
  ],
  win: [
    tr('Now you know how the roadside feels.', 'Jetzt weißt du, wie sich der Straßenrand anfühlt.'),
    tr('Grey wins. In March grey always wins.', 'Grau gewinnt. Im März gewinnt immer Grau.'),
    tr('Do not worry. The gritting lorry comes by at six.', 'Keine Sorge. Um sechs kommt der Streuwagen vorbei.'),
  ],
  lose: [
    tr('I will be back. Every winter. Right by the kerb.', 'Ich komme wieder. Jeden Winter. Direkt am Bordstein.'),
    tr('Fine. Back to the drain. It misses me.', 'Schon gut. Zurück in den Gully. Der vermisst mich.'),
  ],
};
/** what he says when he taunts */
export const MATSCH_TAUNTS: T[] = [
  tr('I have a parking ticket. You have nothing.', 'Ich hab einen Strafzettel. Du hast gar nichts.'),
  tr('Salt? I AM the salt.', 'Salz? Ich BIN das Salz.'),
];
/** the kind of fighter, and what the select screen says about him */
export const MATSCH_KIND = tr('Evil twin', 'Böser Zwilling');
export const MATSCH_PLAYS = tr('Everything you can do, only greyer. Road salt in every snowball: a hit stings for four seconds. Lighter than you, slush is.', 'Alles, was du kannst, nur grauer. Streusalz in jedem Schneeball: Ein Treffer brennt vier Sekunden nach. Leichter als du, ist halt Matsch.');
/** Matsch against Matsch in a duel: the one on the right says it as the round is called */
export const MATSCH_MIRROR = tr('Same slush, other scarf. A palette swap. Classic.', 'Gleicher Matsch, anderer Schal. Ein Farbtausch. Klassiker.');

// ------------------------------------------------------------------------------------------------ on the trip

const F = (en: string, de: string): Line => ({ me: false, text: tr(en, de) });
const M = (en: string, de: string): Line => ({ me: true, text: tr(en, de) });
const say = (...lines: Line[]) => (_t: Trip): Line[] => lines;
/** before the secret fight he talks to every traveller: foe, traveller, foe, traveller, foe (tools/talktest.ts shape) */
export const MATSCH_TALK: Record<string, (t: Trip) => Line[]> = {
  own: say(
    F('Look at you. White. Round. A carrot. I used to look like that.', 'Sieh dich an. Weiß. Rund. Eine Möhre. So sah ich auch mal aus.'),
    M('Who are you? And why are you grey?', 'Wer bist du? Und warum bist du so grau?'),
    F('I am you, after three weeks by the road. The gritting lorry did this.', 'Ich bin du, nach drei Wochen am Straßenrand. Das war der Streuwagen.'),
    M('I am going north. I will never end up like you.', 'Ich gehe nach Norden. So wie du ende ich nie.'),
    F('They all say that. Then comes March.', 'Das sagen alle. Dann kommt der März.'),
  ),
  bernd: say(
    F('Bernd. This parking ticket is from you. The twelfth of February.', 'Bernd. Dieser Strafzettel ist von dir. Zwölfter Februar.'),
    M('Six weeks on the pavement. The fine stands.', 'Sechs Wochen auf dem Gehweg. Das Bußgeld bleibt.'),
    F('I did not park there. The snowplough pushed me there.', 'Ich habe da nicht geparkt. Der Schneepflug hat mich da hingeschoben.'),
    M('Then you may object. Form 31-S. In writing.', 'Dann legen Sie Widerspruch ein. Formular 31-S. Schriftlich.'),
    F('My hands are slush, Bernd. Everything I write runs.', 'Meine Hände sind Matsch, Bernd. Alles, was ich schreibe, verläuft.'),
  ),
  karen: say(
    F('Excuse me. You are standing in my puddle.', 'Entschuldigung. Sie stehen in meiner Pfütze.'),
    M('YOUR puddle? You splashed my new boots! Who is in charge of this road?', 'IHRE Pfütze? Sie haben meine neuen Stiefel vollgespritzt! Wer ist für diese Straße zuständig?'),
    F('The council. They come in April. Maybe.', 'Die Stadt. Die kommt im April. Vielleicht.'),
    M('Then this road gets one star. ONE.', 'Dann kriegt diese Straße einen Stern. EINEN.'),
    F('It has had one star since 1974. Look at me.', 'Die hat seit 1974 einen Stern. Sieh mich an.'),
  ),
  harry: say(
    F('Harry. Remember me? I bought your coin in January.', 'Harry. Kennst du mich noch? Ich habe im Januar deine Münze gekauft.'),
    M('Then you are rich! Paper gains are gains!', 'Dann bist du reich! Buchgewinne sind Gewinne!'),
    F('I sold in February. Now I live by the road.', 'Ich habe im Februar verkauft. Jetzt wohne ich am Straßenrand.'),
    M('Classic. Paper hands.', 'Klassiker. Nicht gehalten.'),
    F('I held. Then I melted. Same chart, Harry.', 'Ich habe gehalten. Dann bin ich geschmolzen. Gleicher Kurs, Harry.'),
  ),
  frostine: say(
    F('Do not film me. I have no good side.', 'Nicht filmen. Ich habe keine gute Seite.'),
    M('Chat, look! A REAL dirty snowman! Raw, authentic, no filter!', 'Chat, guckt mal! Ein ECHT dreckiger Schneemann! Roh, authentisch, kein Filter!'),
    F('There is a filter. It is called road salt.', 'Es gibt einen Filter. Er heißt Streusalz.'),
    M('Can you look a bit sadder? Sad does numbers.', 'Kannst du noch trauriger gucken? Traurig bringt Klicks.'),
    F('I am what is left when the content melts.', 'Ich bin das, was übrig bleibt, wenn der Content schmilzt.'),
  ),
  klaus: say(
    F('You are glued to the road? I am the road. Well, the edge of it.', 'Du klebst an der Straße? Ich bin die Straße. Also, der Rand davon.'),
    M('Then you know what the cars do to us.', 'Dann weißt du ja, was die Autos mit uns machen.'),
    F('They splash me. Every morning at seven. And they gritted me.', 'Die spritzen mich voll. Jeden Morgen um sieben. Und gestreut haben sie mich auch.'),
    M('Join us! Glue yourself down next to me!', 'Mach mit! Kleb dich neben mich!'),
    F('Glue does not hold on slush. Believe me, I have tried to stay somewhere.', 'Auf Matsch hält kein Kleber. Glaub mir, ich wollte schon oft irgendwo bleiben.'),
  ),
  steve: say(
    F('You. The salt shaker. Do you know what your salt does to snowmen?', 'Du. Der Salzstreuer. Weißt du, was dein Salz mit Schneemännern macht?'),
    M('lol no. what', 'lol nein. was'),
    F('This. It does this. Look at me.', 'Das hier. Es macht das hier. Sieh mich an.'),
    M('ok thats actually sick. where do i get that skin', 'ok das ist echt krass. wo krieg ich den skin'),
    F('It is not a skin, Steve. It is February.', 'Das ist kein Skin, Steve. Das ist Februar.'),
  ),
  bunny: say(
    F('Harald. Last year you hid an egg in me. It is still in there.', 'Harald. Letztes Jahr hast du ein Ei in mir versteckt. Es ist immer noch da drin.'),
    M('Then keep it. Happy Easter.', 'Dann behalt es. Frohe Ostern.'),
    F('It is chocolate, Harald. It went grey too.', 'Es ist Schokolade, Harald. Die ist auch grau geworden.'),
    M('That is not grey. That is bloom. It is still good.', 'Das ist nicht grau. Das ist Fettreif. Die ist noch gut.'),
    F('That is what they say about me, too.', 'Das sagen sie über mich auch.'),
  ),
};
