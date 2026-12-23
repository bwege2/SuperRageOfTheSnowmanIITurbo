// Loose texts: loading tips, news ticker, obituaries. Jokes carry real information wherever possible.
import { pickOne, t, tr, type T } from '../game/lang.ts';
import { TIPS2 } from './tips.ts';

const TIPS: T[] = [
  tr('Your mass is your life. Every hit knocks snow off you. Dash through it to put it back on.', 'Deine Masse ist dein Leben. Jeder Treffer schlägt Schnee ab. Dash durch den Haufen, dann klebt er wieder.'),
  tr('You can also steal other people\'s snow. It is called growth.', 'Du kannst auch fremden Schnee klauen. Das nennt man Wachstum.'),
  tr('Throws go through a guard. Politicians hate this trick.', 'Würfe gehen durch die Deckung. Politiker hassen diesen Trick.'),
  tr('A parry just before the hit stops time. A parry just after the hit stops you.', 'Parade kurz vor dem Treffer hält die Zeit an. Parade kurz nach dem Treffer hält dich an.'),
  tr('If the frost gauge is empty, you melt down. Like the CEO in April.', 'Ist der Frostbalken leer, gibt es eine Kernschmelze. Wie beim Chef kurz vor Quartalsende.'),
  tr('Down + right arm hits people who jump. It is their fault for jumping.', 'Runter + rechter Arm trifft Springer. Selber schuld, wer springt.'),
  tr('Snow Impact eats two hits and then hits back. So does my uncle.', 'Schneewucht schluckt zwei Treffer und schlägt dann zurück. Wie mein Onkel.'),
  tr('Nobody blocks low. Nobody.', 'Unten blockt keiner. Wirklich keiner.'),
  tr('A rubber chicken deals almost no damage. That is not why people buy it.', 'Ein Gummihuhn macht fast keinen Schaden. Deswegen kauft es auch keiner.'),
  tr('Blocking is holding back. In life as well.', 'Blocken heißt: zurückhalten. Im Leben auch.'),
  tr('No snowmen were harmed in the making of this game. 14,208 were melted.', 'Für dieses Spiel wurde kein Schneemann verletzt. 14.208 sind geschmolzen.'),
  tr('Taunting gives you Rage. And friends. No, just Rage.', 'Spotten bringt Wut. Und Freunde. Nein, nur Wut.'),
  tr('Interrupt Günther while he drinks. His doctor tries the same.', 'Unterbrich Günther beim Trinken. Sein Arzt versucht das auch.'),
  tr('The right arm decides your finisher. Choose an arm you want to be remembered for.', 'Der rechte Arm bestimmt deinen Finisher. Nimm einen, für den man sich an dich erinnert.'),
  tr('Hold parry and press special for an Overdrive. It costs two bars and all of your dignity.', 'Parade halten und Spezial drücken: Overdrive. Kostet zwei Balken und die Würde.'),
  tr('Loading snow. Please do not eat the yellow progress bar.', 'Lade Schnee. Bitte nicht den gelben Ladebalken essen.'),
  tr('Forward + Rage with two levels: Critical Mass. A snowball that grows with every hit, like a rumour in the staff room.', 'Vor + Wut mit zwei Stufen: Kritische Masse. Ein Schneeball, der mit jedem Treffer wächst, wie ein Gerücht im Lehrerzimmer.'),
  tr('Yellow snow is never free snow. It only looks like a discount.', 'Gelber Schnee ist nie geschenkter Schnee. Er sieht nur aus wie ein Sonderangebot.'),
  tr('Powder is picked up just by walking through it. Packing snow makes your next snowball hurt more. Artificial snow is gone before the invoice.', 'Pulverschnee sammelt man schon im Gehen auf. Pappschnee macht den nächsten Schneeball härter. Kunstschnee ist weg, bevor die Rechnung kommt.'),
  tr('Every round starts in winter and ends in March. Where the grass comes out, no snow will lie.', 'Jede Runde beginnt im Winter und endet im März. Wo der Rasen rauskommt, bleibt kein Schnee liegen.'),
  tr('Press dash after a normal hit: expensive, fast, worth it. Like a taxi.', 'Dash nach einem normalen Treffer: teuer, schnell, lohnt sich. Wie ein Taxi.'),
  tr('Ruprecht does not give refunds. He does not give anything.', 'Ruprecht nimmt nichts zurück. Er gibt auch nichts.'),
  tr('Salt on the floor is bad for snowmen. And for dogs. And for hearts.', 'Salz am Boden ist schlecht für Schneemänner. Und für Hunde. Und fürs Herz.'),
  tr('After a knockdown the attacker moves first. Block, or be very brave.', 'Nach einem Niederschlag ist der Angreifer zuerst dran. Blocken oder sehr mutig sein.'),
  tr('Below 25 % mass you get angry. Use it. That is the name of the game.', 'Unter 25 % Masse wirst du wütend. Nutze das. Steht ja auch im Titel.'),
  tr('Santa comes from above. Watch his shadow. He is not light.', 'Der Weihnachtsmann kommt von oben. Achte auf den Schatten. Er ist nicht leicht.'),
];
/** part 2 first: three times in five a tip about what is new (tips.ts) */
export const tip = (): string => t(pickOne(Math.random() < 0.6 ? TIPS2 : TIPS));

export const NEWS: T[] = [
  // part 2: it is March now
  tr('March: winter declared "over", winter has not been informed', 'März: Winter für „beendet“ erklärt, Winter wurde nicht informiert'),
  tr('Easter decoration up since January, Christmas lights still up, neighbours call it a strategy', 'Osterdeko hängt seit Januar, Lichterkette auch noch, Nachbarn nennen es Strategie'),
  tr('Ski resort promises snow guarantee, guarantees are now made of plastic', 'Skigebiet verspricht Schneegarantie, Garantie ist jetzt aus Kunststoff'),
  tr('Glacier retreats another 40 metres, files complaint', 'Gletscher zieht sich weitere 40 Meter zurück und legt Beschwerde ein'),
  tr('Easter Bunny demands four-day week, has a one-day week', 'Osterhase fordert Vier-Tage-Woche, hat eine Ein-Tage-Woche'),
  tr('Sequel announced: same snowman, more hats, new number', 'Fortsetzung angekündigt: gleicher Schneemann, mehr Hüte, neue Zahl'),
  tr('Train to the north cancelled, replacement bus is a snowman with wheels', 'Zug in den Norden fällt aus, Ersatzbus ist ein Schneemann mit Rädern'),
  tr('Study: sequels are 4 % faster, mostly because of the word TURBO', 'Studie: Fortsetzungen sind 4 % schneller, hauptsächlich wegen des Wortes TURBO'),
  tr('Climate summit moved to the glacier "while it still exists"', 'Klimagipfel auf den Gletscher verlegt, „solange es ihn noch gibt“'),
  tr('BREAKING: Snowman arrested for possession of ice', 'EILMELDUNG: Schneemann wegen Besitzes von Eis verhaftet'),
  tr('Carrot prices at record high, noses downsized', 'Möhrenpreise auf Rekordhoch, Nasen werden kleiner'),
  tr('Santa relocates workshop to a country without Christmas', 'Weihnachtsmann verlegt Werkstatt in ein Land ohne Weihnachten'),
  tr('Weather: yes', 'Wetter: ja'),
  tr('Study: 9 out of 10 snowmen do not survive the survey', 'Studie: 9 von 10 Schneemännern überleben die Umfrage nicht'),
  tr('Railway company surprised by winter for the 41st year in a row', 'Bahn zum 41. Mal in Folge vom Winter überrascht'),
  tr('Expert warns of experts', 'Experte warnt vor Experten'),
  tr('Hardware store now also sells chainsaws to snowmen', 'Werkzeughandel verkauft Kettensägen jetzt auch an Schneemänner'),
  tr('Climate summit a full success: next summit agreed', 'Klimagipfel ein voller Erfolg: nächster Gipfel vereinbart'),
  tr('Man still has Christmas lights up from 2019, neighbours call it "art" now', 'Mann hat Lichterkette von 2019 noch hängen, Nachbarn nennen es jetzt Kunst'),
  tr('Easter Bunny applies for a second job, rejected as "too seasonal"', 'Osterhase bewirbt sich auf Nebenjob, Absage: »zu saisonal«'),
  tr('Elves on strike, management asks where the door is', 'Wichtel streiken, Geschäftsführung fragt, wo hier die Tür ist'),
  tr('Mulled wine now officially a vegetable', 'Glühwein offiziell als Obst anerkannt'),
  tr('Snowball fight settled out of court', 'Schneeballschlacht endet mit außergerichtlicher Einigung'),
  tr('Private jet "100 % offset" found in pieces at airfield, insurer: snowballs not covered', 'Privatjet „100 % kompensiert“ in Einzelteilen am Flugplatz gefunden, Versicherung: Schneebälle nicht abgedeckt'),
  tr('Puddle at the roadside reported missing, then reported back', 'Pfütze am Straßenrand als vermisst gemeldet, dann wieder zurückgemeldet'),
];

/** what is written on your tombstone, %s = name of the opponent */
export const OBITS: T[] = [
  tr('Melted peacefully, surrounded by %s.', 'Friedlich geschmolzen, im Kreise von %s.'),
  tr('%s sends condolences. And an invoice.', '%s spricht sein Beileid aus. Und schickt eine Rechnung.'),
  tr('He died as he lived: in three parts.', 'Er starb, wie er lebte: in drei Teilen.'),
  tr('Cause of death: %s. And arrogance.', 'Todesursache: %s. Und Übermut.'),
  tr('Survived by one carrot and two buttons.', 'Er hinterlässt eine Möhre und zwei Knöpfe.'),
  tr('In lieu of flowers, please send ice cubes.', 'Von Blumen bitten wir abzusehen. Eiswürfel gern.'),
  tr('He is not gone. He is a puddle. Mind your step.', 'Er ist nicht weg. Er ist eine Pfütze. Bitte nicht ausrutschen.'),
  tr('%s was just doing their job. Badly paid, too.', '%s hat nur seinen Job gemacht. Schlecht bezahlt, übrigens.'),
  tr('The doctors did everything they could. They are dentists.', 'Die Ärzte taten, was sie konnten. Es waren Zahnärzte.'),
];
/** written on the press photo of the knock-out: you won / you lost */
export const PHOTOS: [T[], T[]] = [[
  tr('Exhibit A', 'Beweisstück A'),
  tr('For the family album', 'Fürs Familienalbum'),
  tr('Suitable as a Christmas card', 'Taugt als Weihnachtskarte'),
  tr('Nobody was hurt. (That is a lie.)', 'Niemand wurde verletzt. (Gelogen.)'),
  tr('For the insurance', 'Für die Versicherung'),
  tr('Shortly before the lawyers came', 'Kurz bevor die Anwälte kamen'),
  tr('Art. Please do not touch.', 'Kunst. Bitte nicht berühren.'),
  tr('Employee of the month', 'Mitarbeiter des Monats'),
  tr('Team building day, 2 p.m.', 'Betriebsausflug, 14 Uhr'),
  tr('Both agreed to this. One of them in writing.', 'Beide waren einverstanden. Einer schriftlich.'),
], [
  tr('Your best side', 'Deine Schokoladenseite'),
  tr('Flying lesson, part one', 'Flugstunde, Teil eins'),
  tr('This is the flattering one', 'Das hier ist noch das vorteilhafte'),
  tr('New profile picture', 'Neues Profilbild'),
  tr('Three days before retirement', 'Drei Tage vor der Rente'),
  tr('Passport photo: rejected', 'Passfoto: abgelehnt'),
  tr('The moment the carrot let go', 'Der Moment, in dem die Möhre losließ'),
  tr('Group photo with gravity', 'Gruppenfoto mit Schwerkraft'),
]];
export const obit = (name: string): string => t(pickOne(OBITS)).replace('%s', name);
