// What every sequel has in its menu: patch notes and a season pass. Both are honest, which is the joke.
import { audio } from '../../audio/engine.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span } from '../dom.ts';
import { award } from '../medals.ts';

const NOTES: [string, T, T[]][] = [
  ['2.0.0', tr('SUPER', 'SUPER'), [
    tr('Added 18 fighters. After quality control, 9 of them are no longer hats.', '18 Kämpfer hinzugefügt. Nach der Qualitätskontrolle sind 9 davon keine Hüte mehr.'),
    tr('Bernd now takes his lunch break voluntarily. This took a works agreement and four years.', 'Bernd macht seine Mittagspause jetzt freiwillig. Das hat eine Betriebsvereinbarung und vier Jahre gedauert.'),
    tr('Karen can now call the manager on purpose. The manager has asked for a transfer.', 'Karen kann den Geschäftsführer jetzt absichtlich rufen. Der Geschäftsführer hat um Versetzung gebeten.'),
    tr('HODL Harry\'s damage now follows the market. The market follows nothing.', 'Der Schaden von HODL-Harry folgt jetzt dem Markt. Der Markt folgt nichts.'),
    tr('frostine gains followers during the fight. 80 % of them are bots. So are the other 20 %.', 'frostine gewinnt im Kampf Follower. 80 % davon sind Bots. Die anderen 20 % auch.'),
    tr('Gluey Klaus can now unglue himself. He has chosen not to.', 'Klebe-Klaus kann sich jetzt selbst ablösen. Er hat sich dagegen entschieden.'),
    tr('New: thaw. The stage melts during the round. Working as intended, unfortunately.', 'Neu: Tauwetter. Die Arena schmilzt während der Runde. Funktioniert wie vorgesehen, leider.'),
  ]],
  ['2.0.1', tr('II', 'II'), [
    tr('The snowman melted by 3 %. Not intended. Will not be fixed. Cause: physics.', 'Der Schneemann ist um 3 % geschmolzen. Nicht beabsichtigt. Wird nicht behoben. Ursache: Physik.'),
    tr('Fixed a bug where Salty Steve\'s lag switch did not cause lag. It now causes lag.', 'Fehler behoben: Der Lag-Schalter von Salziger Steve hat keinen Lag verursacht. Jetzt schon.'),
    tr('The Easter Bunny was strengthened for seasonal reasons. He will be weakened again in May.', 'Der Osterhase wurde aus saisonalen Gründen verstärkt. Im Mai wird er wieder abgeschwächt.'),
    tr('The price of the season pass went down from 0 coal to 0 coal.', 'Der Preis des Season Pass wurde von 0 Kohle auf 0 Kohle gesenkt.'),
  ]],
  ['2.0.2', tr('TURBO', 'TURBO'), [
    tr('Everything is 4 % faster now. Except the trains.', 'Alles ist jetzt 4 % schneller. Außer die Züge.'),
    tr('Added the switch "Remastered". It changes nothing. It was tested very thoroughly.', 'Den Schalter „Remastered“ hinzugefügt. Er ändert nichts. Das wurde sehr gründlich getestet.'),
    tr('Removed one frame from every move and added it to the end of winter.', 'Jeder Angriff ist einen Frame kürzer. Die Frames hängen wir hinten an den Winter an.'),
  ]],
  ['2.0.3', tr('GOLD', 'GOLD'), [
    tr('Added a bonus stage with a private jet. The jet was 100 % offset. The offset does not cover snowballs.', 'Bonusrunde mit Privatjet hinzugefügt. Der Jet war zu 100 % kompensiert. Schneebälle deckt die Kompensation nicht ab.'),
    tr('The Easter Bunny was weakened, as announced. It is not May yet. He has complained to Karen.', 'Der Osterhase wurde wie angekündigt abgeschwächt. Es ist noch nicht Mai. Er hat sich bei Karen beschwert.'),
    tr('Karen now only hands out vouchers once you are already down. Customer service.', 'Karen verteilt Gutscheine jetzt nur noch, wenn du schon am Boden liegst. Kundenservice eben.'),
    tr('Salty Steve loses 500 life points. He says it was lag.', 'Salziger Steve verliert 500 Lebenspunkte. Er sagt, das war Lag.'),
    tr('In mirror matches the second Sunny now burns blue. Experts are concerned. Experts are always concerned.', 'Im Spiegelduell brennt der zweite Sunny jetzt blau. Fachleute sind besorgt. Fachleute sind immer besorgt.'),
    tr('Fixed: headlines lost the dots of their umlauts. The dots were found in the snow.', 'Fehler behoben: Überschriften haben die Pünktchen ihrer Umlaute verloren. Die Pünktchen lagen im Schnee.'),
    tr('Removed a puddle at the roadside. It came back.', 'Eine Pfütze am Straßenrand entfernt. Sie ist wiedergekommen.'),
  ]],
];
const KNOWN: T[] = [
  tr('Winter ends in March.', 'Der Winter endet im März.'),
  tr('In some regions the glacier is shorter than shown. In all regions, actually.', 'In manchen Regionen ist der Gletscher kürzer als abgebildet. Eigentlich in allen.'),
  tr('Rollback netcode rolls back the game, not the climate.', 'Der Rollback-Netcode setzt das Spiel zurück, nicht das Klima.'),
];

/** a panel that scrolls with up / down and closes with OK */
function scroller(cls: string, title: string, ...body: HTMLElement[]): Screen {
  const list = div('xt-list', ...body);
  // there is more below (the known issues, for example): an arrow says so until the end is in sight
  const more = div('xt-more', t(tr('▼ more below ▼', '▼ weiter unten ▼'))), check = () => more.classList.toggle('on', list.scrollTop + list.clientHeight < list.scrollHeight - 8);
  more.addEventListener('click', () => list.scrollBy({ top: list.clientHeight * 0.6, behavior: 'smooth' })); list.addEventListener('scroll', check);
  const s: Screen = {
    el: div(`scr xt ${cls}`, div('panel big', h('h2', null, title), list, more)),
    shown: () => { requestAnimationFrame(check); setTimeout(check, 400); },
    back: () => app.close(s),
    nav: (k) => { if (k === 'up' || k === 'down') { list.scrollBy({ top: (k === 'down' ? 1 : -1) * list.clientHeight * 0.4, behavior: 'smooth' }); return true; } if (k === 'ok') { app.close(s); return true; } return false; },
  };
  return s;
}

export function patchNotesScreen(): Screen {
  return scroller('notes', t(tr('PATCH NOTES', 'PATCH NOTES')),
    ...NOTES.slice().reverse().map(([v, name, l]) => div('xt-ver', h('h3', null, span('xt-v', `v${v}`), ` ${t(tr('“', '„'))}${t(name)}${t(tr('”', '“'))}`), h('ul', null, ...l.map((x) => h('li', null, t(x)))))),
    div('xt-ver known', h('h3', null, t(tr('Known issues', 'Bekannte Probleme'))), h('ul', null, ...KNOWN.map((x) => h('li', null, t(x))))));
}

const TIERS: [number, T][] = [
  [1, tr('Slightly wetter snow', 'Etwas nasserer Schnee')], [10, tr('A puddle (rare)', 'Eine Pfütze (selten)')], [25, tr('Crocus emote', 'Krokus-Emote')],
  [50, tr('Daylight saving time', 'Zeitumstellung')], [75, tr('Pollen', 'Pollen')], [100, tr('SPRING (legendary)', 'FRÜHLING (legendär)')],
];
export function seasonPassScreen(): Screen {
  // how far the real calendar is from the winter solstice to the spring equinox
  const now = new Date(), y = now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear();
  const from = Date.UTC(y, 11, 21), to = Date.UTC(y + 1, 2, 20), p = Math.min(1, Math.max(0, (now.getTime() - from) / (to - from)));
  const days = Math.round((to - from) / 864e5), done = Math.round(p * days), tier = Math.max(1, Math.round(p * 100));
  /** tiers stand at equal distances, so the bar is drawn in pieces */
  const at = (v: number) => { for (let i = 1; i < TIERS.length; i++) if (v <= TIERS[i][0]) return (i - 1 + (v - TIERS[i - 1][0]) / (TIERS[i][0] - TIERS[i - 1][0])) / (TIERS.length - 1); return 1; };
  const buy = h('button', { class: 'btn big is-first', click: () => { audio.sfx('cash_register'); award({ event: 'pass' }); app.ask(t(tr('Purchase successful', 'Kauf erfolgreich')), t(tr('Spring arrives on 20 March. It always did.', 'Der Frühling kommt am 20. März. Wie jedes Jahr.')), [[t(tr('Great', 'Super')), () => {}]]); } }, t(tr('Buy anyway', 'Trotzdem kaufen')));
  const s: Screen = {
    el: div('scr xt pass', div('panel big',
      h('h2', null, t(tr('SEASON PASS', 'SEASON PASS')), ' ', h('small', null, t(tr('Season 2: Spring', 'Saison 2: Frühling')))),
      div('xt-claim', h('b', null, t(tr('Contains: spring.', 'Enthält: Frühling.'))), span('', t(tr('Not contained: preventing spring.', 'Nicht enthalten: Frühling verhindern.')))),
      div('xt-track', div('xt-fill', h('i', { style: `width:${(at(tier) * 100).toFixed(1)}%` })), ...TIERS.map(([n, x], i) => h('div', { class: `xt-tier${tier >= n ? ' got' : ''}`, style: `left:${(i / (TIERS.length - 1)) * 100}%` }, span('xt-n', h('b', null, String(n))), span('xt-r', t(x))))),
      div('xt-prog', t(tr(`Your tier: ${tier}. Day ${done} of ${days}. Progress is made by waiting.`, `Deine Stufe: ${tier}. Tag ${done} von ${days}. Fortschritt gibt es durchs Warten.`))),
      div('xt-price', span('', t(tr('Price', 'Preis'))), h('b', null, t(tr('0 coal', '0 Kohle'))), h('small', null, t(tr('You already own it. Everybody does.', 'Du besitzt ihn schon. Alle besitzen ihn.')))),
      div('row', buy))),
    back: () => app.close(s),
  };
  return s;
}
