// Tips of part 2 for the waiting screens: the snow of a screen change (with the tips of part 1, see texts.ts) and the win
// quote of the trip. Half of them say something true about frame data, snow and Rage, the other half are sequel jokes.
// The numbers are the ones of the simulation (sim/consts.ts, sim/thaw.ts, sim/moves/critmass.ts, game/trip.ts).
import { pickOne, t, tr, type T } from '../game/lang.ts';

export const USEFUL: T[] = [
  tr('A perfect parry has a window of three frames. That is 0.05 seconds, or one blink at a government office.', 'Eine perfekte Parade hat ein Fenster von drei Frames. Das sind 0,05 Sekunden oder ein Wimpernschlag im Bürgeramt.'),
  tr('The third hit of a combo does 80 %, the sixth 50 %, the thirteenth 10 %. Long combos are mostly for the photo.', 'Der dritte Treffer einer Combo macht 80 %, der sechste 50 %, der dreizehnte 10 %. Lange Combos sind vor allem fürs Foto.'),
  tr('Press throw within nine frames of being grabbed and nobody gets hugged.', 'Drück Werfen innerhalb von neun Frames nach dem Griff, und niemand wird umarmt.'),
  tr('Critical Mass: forward + Rage with 2000 Rage. Six hits, each one bigger than the last, then the avalanche.', 'Kritische Masse: vor + Wut mit 2000 Wut. Sechs Treffer, jeder größer als der davor, dann die Lawine.'),
  tr('A taunt gives 260 Rage. Eight taunts make a Critical Mass. And a restraining order.', 'Spotten bringt 260 Wut. Acht Mal spotten ergibt eine Kritische Masse. Und eine einstweilige Verfügung.'),
  tr('On slush, pushes and dashes slide about ten percent further. Mind the corner.', 'Auf Matsch rutschen Rückstoß und Dashes etwa zehn Prozent weiter. Achte auf die Ecke.'),
  tr('Snow on the floor lasts twelve seconds at most, less the warmer it gets. Pick it up while it is fresh.', 'Schnee am Boden hält höchstens zwölf Sekunden, je wärmer, desto kürzer. Heb ihn auf, solange er frisch ist.'),
  tr('Föhn thaws the floor 30 % faster, sleet 25 % slower. Read the weather before you read the move list.', 'Föhn taut den Boden 30 % schneller, Graupel 25 % langsamer. Erst den Wetterbericht lesen, dann die Moveliste.'),
  tr('Packing snow makes your next special 30 % harder. Yellow snow makes you 260 lighter.', 'Pappschnee macht dein nächstes Spezial 30 % härter. Gelber Schnee macht dich 260 leichter.'),
  tr('On the trip a plane takes one day, the train three, walking five. A continue costs three. Spring does not negotiate.', 'Auf der Reise dauert der Flug einen Tag, der Zug drei, zu Fuß fünf. Ein Continue kostet drei. Der Frühling verhandelt nicht.'),
  tr('Every flight of the trip warms all later fights: the floor starts thawed and thaws faster, and above 1.5 tonnes of CO₂ the air melts you too.', 'Jeder Flug der Reise wärmt alle späteren Kämpfe: Der Boden ist angetaut und taut schneller, ab 1,5 Tonnen CO₂ schmilzt dich auch die Luft.'),
  tr('Taunt on the select screen switches the controls: Classic, Modern, or Snowman with one button.', 'Verspotten auf der Auswahl wechselt die Steuerung: Klassisch, Modern oder Schneemann mit einer Taste.'),
  tr('Bonus stage: the jet does not hit back, so go all in. Every part that comes off pays coal, a wreck before the bell takes 0.6 t of CO₂ off the trip.', 'Bonusrunde: Der Jet schlägt nicht zurück, also alles rein. Jedes Teil, das abfällt, bringt Kohle, ein Wrack vor dem Gong nimmt der Reise 0,6 t CO₂ ab.'),
];
export const SEQUEL: T[] = [
  tr('New in part 2: the number 2. And everything else.', 'Neu in Teil 2: die Zahl 2. Und alles andere.'),
  tr('The Turbo in the title was approved by marketing. Nobody asked the engine.', 'Das Turbo im Titel hat das Marketing genehmigt. Den Motor hat keiner gefragt.'),
  tr('Previously: the winter was saved. It did not stay saved.', 'Was bisher geschah: Der Winter wurde gerettet. Gerettet blieb er nicht.'),
  tr('Same snowman, more hats, a bigger number. The critics call it brave.', 'Gleicher Schneemann, mehr Hüte, größere Zahl. Die Kritik nennt es mutig.'),
  tr('Every boss of part 1 is playable now. Their lawyers negotiated it.', 'Alle Bosse aus Teil 1 sind jetzt spielbar. Das haben ihre Anwälte ausgehandelt.'),
  tr('Part 3 has been announced. It is set in July. There will be a puddle.', 'Teil 3 ist angekündigt. Er spielt im Juli. Es wird eine Pfütze geben.'),
  tr('Loading the sequel. Part 1 loaded faster, but it had less to carry.', 'Lade die Fortsetzung. Teil 1 lud schneller, hatte aber auch weniger zu tragen.'),
  tr('Season pass holders got this tip a day earlier.', 'Besitzer des Season Pass haben diesen Tipp einen Tag früher bekommen.'),
  tr('The Remastered option still changes nothing. It has been remastered, too.', 'Die Option Remastered ändert immer noch nichts. Sie wurde auch remastered.'),
  tr('In part 2 the snow runs out. The studio calls it stakes. The snowman calls it March.', 'In Teil 2 geht der Schnee aus. Das Studio nennt es Spannung. Der Schneemann nennt es März.'),
  tr('The Easter Bunny is the final boss now. The Christmas lobby has filed a complaint.', 'Der Osterhase ist jetzt Endboss. Die Weihnachtslobby hat Beschwerde eingelegt.'),
  tr('The private jet on the airfield is carbon neutral. On paper. The paper does not survive the bonus stage either.', 'Der Privatjet auf dem Flugplatz ist klimaneutral. Auf dem Papier. Das Papier übersteht die Bonusrunde auch nicht.'),
];
export const TIPS2: T[] = [...USEFUL, ...SEQUEL];
/** a tip of part 2; useful = only the ones that teach something */
export const tip2 = (useful = false): string => t(pickOne(useful ? USEFUL : TIPS2));
