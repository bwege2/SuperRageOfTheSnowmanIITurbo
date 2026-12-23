// What is said on the trip north: rival dialogues before the boss fights, the win quote of the player's character after
// every victory, and an ending for every character that reaches the Easter bonfire.
import { tr, type T } from './lang.ts';
import type { Trip } from './trip.ts';
import { TALK } from './tripTalk.ts';
import { MATSCH_TALK } from './matsch.ts';

/** who can travel: the own snowman and the roster with its own systems */
export const TRAVELLERS = ['own', 'bernd', 'karen', 'harry', 'frostine', 'klaus', 'steve', 'bunny'];

export interface Line { me: boolean; text: T }
const F = (en: string, de: string): Line => ({ me: false, text: tr(en, de) });
const M = (en: string, de: string): Line => ({ me: true, text: tr(en, de) });

/** two things a roster character says to anybody, for a rival without a dialogue of its own in tripTalk.ts */
const REPLY: Record<string, [T, T]> = {
  bernd: [tr('I am here in an official capacity.', 'Ich bin dienstlich hier.'), tr('Your objection has been noted. And rejected.', 'Ihr Einspruch ist vermerkt. Und abgelehnt.')],
  karen: [tr('I want to speak to whoever is in charge of this weather.', 'Ich will den Verantwortlichen für dieses Wetter sprechen.'), tr('That is simply not acceptable.', 'Das ist einfach nicht akzeptabel.')],
  harry: [tr('Everything is an investment. Including you.', 'Alles ist ein Investment. Auch du.'), tr('Buy low, punch high.', 'Billig kaufen, hoch hauen.')],
  frostine: [tr('Say hi to the chat!', 'Sag Hallo zum Chat!'), tr('This is going viral. You are not.', 'Das hier geht viral. Du nicht.')],
  klaus: [tr('I have glued myself to this trip. I am not getting off.', 'Ich habe mich an diese Reise geklebt. Ich steige nicht aus.'), tr('For the climate!', 'Fürs Klima!')],
  steve: [tr('gg ez', 'gg ez'), tr('ur lagging, old man', 'du laggst, opa')],
  bunny: [tr('Eleven months I wait. This is my month.', 'Elf Monate warte ich. Das ist mein Monat.'), tr('Nobody stops spring. I am spring.', 'Niemand hält den Frühling auf. Ich bin der Frühling.')],
};
type Talk = (t: Trip) => Line[];
/** foe, me, foe, me, foe: the dialogues of the own snowman; the two answers of a roster character replace his only where tripTalk.ts has no pair */
const talk = (lines: Line[]): Talk => (trip) => {
  const r = REPLY[trip.who]; if (!r) return lines;
  let k = 0; return lines.map((l) => (l.me ? { me: true, text: r[k++ % 2] } : l));
};
export const RIVALS: Record<string, Talk> = {
  // the secret before the last fight (game/matsch.ts): his own dialogue with every traveller
  matsch: (trip) => (MATSCH_TALK[trip.who] ?? MATSCH_TALK.own)(trip),
  bernd: talk([
    F('Stop right there. Snowman, three balls, unregistered. In a front yard. In March.', 'Halt. Schneemann, drei Kugeln, nicht angemeldet. In einem Vorgarten. Im März.'),
    M('I am leaving. North. Today.', 'Ich gehe ja. Nach Norden. Heute.'),
    F('Leaving requires form 12-W, "Notice of Departure of Seasonal Objects". Processing time: six weeks.', 'Wegzug erfordert Formular 12-W, „Abmeldung saisonaler Gegenstände“. Bearbeitungszeit: sechs Wochen.'),
    M('In six weeks I am a puddle.', 'In sechs Wochen bin ich eine Pfütze.'),
    F('Then you will be filed under water damage.', 'Dann laufen Sie unter Wasserschaden.'),
  ]),
  guenther: talk([
    F('No snow, no problem! The bar is open all year!', 'Kein Schnee, kein Problem! Die Bar hat das ganze Jahr auf!'),
    M('I am looking for the last snow.', 'Ich suche den letzten Schnee.'),
    F('The last snow? Hah! It is in my glass. Ice cubes. Six fifty.', 'Den letzten Schnee? Hah! Der ist in meinem Glas. Eiswürfel. Sechs fuffzig.'),
    M('I will take the whole bucket.', 'Ich nehme den ganzen Eimer.'),
    F('Then fight for it! *hic*', 'Dann kämpf drum! *hicks*'),
  ]),
  harry: talk([
    F('Welcome to the only real winter left. I own twelve per cent of it. As an NFT.', 'Willkommen im letzten echten Winter. Zwölf Prozent davon gehören mir. Als NFT.'),
    M('Winter belongs to nobody.', 'Der Winter gehört niemandem.'),
    F('Not yet. Snow is the new gold. Scarcer every year. Very bullish.', 'Noch nicht. Schnee ist das neue Gold. Jedes Jahr knapper. Sehr bullish.'),
    M('You are betting on the end of winter.', 'Du wettest auf das Ende des Winters.'),
    F('I am betting on you melting. Strong buy.', 'Ich wette darauf, dass du schmilzt. Strong Buy.'),
  ]),
  santa: talk([
    F('A snowman in my cold store. Unsold stock from last season.', 'Ein Schneemann in meinem Kühllager. Restposten der letzten Saison.'),
    M('I only need to get through. North.', 'Ich muss nur durch. Nach Norden.'),
    F('Everything here goes north. Express, by air, twice a day. Christmas is a twelve-month business now.', 'Hier geht alles nach Norden. Express, per Luftfracht, zweimal am Tag. Weihnachten ist jetzt ein Ganzjahresgeschäft.'),
    M('That explains the weather.', 'Das erklärt das Wetter.'),
    F('You are fired. From the cold chain.', 'Sie sind gefeuert. Aus der Kühlkette.'),
  ]),
  sun: (trip) => talk([
    F('Oh, a visitor! Everybody comes to see the glacier one last time. So do I. Every day.', 'Oh, Besuch! Alle wollen den Gletscher noch einmal sehen. Ich auch. Jeden Tag.'),
    M('Leave it alone.', 'Lass ihn in Ruhe.'),
    trip.co2 >= 1.5 ? F(`Don't blame me. You flew ${trip.legs.filter((l) => l.by === 'plane').length} times to get here. Thanks for the support, little buddy!`, `Gib mir nicht die Schuld. Du bist ${trip.legs.filter((l) => l.by === 'plane').length}-mal hierher geflogen. Danke für die Unterstützung, Kleiner!`)
      : F('Don\'t blame me. I only shine. You lot did the insulating.', 'Gib mir nicht die Schuld. Ich scheine nur. Die Dämmung habt ihr gemacht.'),
    M(trip.co2 >= 1.5 ? 'That was… a business trip.' : 'I came by train. Mostly by replacement bus.', trip.co2 >= 1.5 ? 'Das war … eine Dienstreise.' : 'Ich bin Zug gefahren. Meistens Schienenersatzverkehr.'),
    F('Let us see how long you last at plus three degrees.', 'Mal sehen, wie lange du bei plus drei Grad durchhältst.'),
  ])(trip),
  bunny: talk([
    F('Thirty days. You made it all the way here. To MY bonfire.', 'Dreißig Tage. Bis hierher hast du es geschafft. Zu MEINEM Feuer.'),
    M('Winter is not over until I say so.', 'Der Winter ist erst vorbei, wenn ich es sage.'),
    F('It is March. It is MY season. Eleven months I wait, and you want my one weekend as well?', 'Es ist März. Das ist MEINE Saison. Elf Monate warte ich, und du willst mir auch noch das eine Wochenende nehmen?'),
    M('Just one more cold night.', 'Nur noch eine kalte Nacht.'),
    F('Onto the pile with the Christmas trees. Happy Easter.', 'Ab auf den Haufen zu den Weihnachtsbäumen. Frohe Ostern.'),
  ]),
  // Karen rides the rail replacement bus, and the trip can take it more than once: the second time she remembers you
  karen: (trip) => {
    const n = trip.legs.filter((l) => l.news.some((x) => x.id === 'sev')).length;
    return talk(n < 2 ? [
      F('Excuse me. EXCUSE ME. This is a bus. I booked a TRAIN.', 'Entschuldigung. ENTSCHULDIGUNG. Das ist ein Bus. Ich habe einen ZUG gebucht.'),
      M('I am only a passenger.', 'Ich bin nur Fahrgast.'),
      F('You are wet, you are on my seat, and you look like staff.', 'Sie sind nass, Sie sitzen auf meinem Platz, und Sie sehen aus wie Personal.'),
      M('I am made of snow.', 'Ich bin aus Schnee.'),
      F('Then the delay is your fault. MANAGER!', 'Dann sind Sie schuld an der Verspätung. CHEF!'),
    ] : [
      F('YOU again. Same bus. Same seat. Still wet.', 'SIE schon wieder. Gleicher Bus. Gleicher Platz. Immer noch nass.'),
      M('The train was cancelled again.', 'Der Zug ist wieder ausgefallen.'),
      n === 2 ? F('I have a form for this. Form two: repeat offenders.', 'Dafür gibt es ein Formular. Formular zwei: Wiederholungstäter.')
        : F(`This is replacement bus number ${n}. I am keeping a list. You are on it.`, `Das ist Ersatzbus Nummer ${n}. Ich führe eine Liste. Sie stehen drauf.`),
      M('Of course you do.', 'Natürlich.'),
      F('MANAGER! The same one as last time!', 'CHEF! Denselben wie letztes Mal!'),
    ])(trip);
  },
  steve: talk([
    F('lol a snowman at a christmas market in march. cringe.', 'lol ein schneemann auf nem weihnachtsmarkt im märz. cringe.'),
    M('The train was diverted.', 'Der Zug wurde umgeleitet.'),
    F('so is my ping. 1v1 me, loser stays in the diversion.', 'mein ping auch. 1v1, der verlierer bleibt in der umleitung.'),
    M('Fine.', 'Meinetwegen.'),
    F('gl hf. jk. no hf.', 'gl hf. war ein witz. kein hf.'),
  ]),
  klaus: talk([
    F('Stop! This road is closed. For the climate. And because I am stuck.', 'Halt! Die Straße ist gesperrt. Fürs Klima. Und weil ich festklebe.'),
    M('I am walking. On foot. For the climate.', 'Ich gehe zu Fuß. Fürs Klima.'),
    F('…oh. Respect. I still cannot let you through. Principles.', '… oh. Respekt. Durchlassen kann ich dich trotzdem nicht. Aus Prinzip.'),
    M('Then I go through you.', 'Dann gehe ich durch dich durch.'),
    F('Nobody gets through. Except the solvent.', 'Hier kommt keiner durch. Außer dem Lösungsmittel.'),
  ]),
};
/** a roster character meets the rival who is himself */
export const MIRROR: Line[] = [
  F('Hey. That is my face.', 'He. Das ist mein Gesicht.'), M('I had it first.', 'Ich hatte es zuerst.'),
  F('Every fighting game needs a mirror match.', 'Jedes Prügelspiel braucht ein Spiegelmatch.'), M('Then let us get it over with.', 'Dann bringen wir es hinter uns.'),
];
/** what is said before a rival fight: the own snowman's lines, a dialogue of the two of them for a roster traveller, the mirror match */
export const dialogue = (foe: string, trip: Trip): Line[] => (foe === trip.who ? MIRROR : TALK[foe]?.[trip.who]?.(trip) ?? RIVALS[foe]?.(trip) ?? []);

/** what the player's character says after a win, like the arcade cabinets of 1991 */
export const WIN_QUOTES: Record<string, T[]> = {
  own: [tr('Cold hands, cold heart, cold victory.', 'Kalte Hände, kaltes Herz, kalter Sieg.'), tr('I am not melting. I am shrinking with dignity.', 'Ich schmelze nicht. Ich schrumpfe mit Würde.'), tr('Thirty days are enough for a lot of violence.', 'Dreißig Tage reichen für eine Menge Gewalt.'), tr('The carrot stays where it is.', 'Die Möhre bleibt, wo sie ist.'), tr('You must defeat the sun to stand a chance.', 'Du musst die Sonne besiegen, um eine Chance zu haben.'), tr('Go home. Wear a scarf.', 'Geh nach Hause. Zieh einen Schal an.')],
  bernd: [tr('Your application to win has been rejected.', 'Ihr Antrag auf Sieg wurde abgelehnt.'), tr('Filed. Stamped. Done.', 'Abgeheftet. Gestempelt. Erledigt.'), tr('Come back on Monday. Between nine and a quarter past.', 'Kommen Sie Montag wieder. Zwischen neun und Viertel nach.'), tr('And my lunch break is not even over.', 'Und meine Mittagspause ist noch nicht mal um.')],
  karen: [tr('And I keep the voucher.', 'Und den Gutschein behalte ich.'), tr('I asked for your manager. You were the manager.', 'Ich wollte Ihren Chef sprechen. Sie waren der Chef.'), tr('Zero stars. I would give less if I could.', 'Null Sterne. Weniger geht leider nicht.'), tr('I will see myself out. With your snow.', 'Ich finde selbst raus. Mit Ihrem Schnee.')],
  harry: [tr('Told you. To the moon.', 'Hab ich doch gesagt. Bis zum Mond.'), tr('Never sell. Never melt.', 'Nie verkaufen. Nie schmelzen.'), tr('That was not luck. That was diamond hands.', 'Das war kein Glück. Das waren Diamanthände.'), tr('Your portfolio is looking a bit flat.', 'Dein Portfolio sieht etwas flach aus.')],
  frostine: [tr('Link to his remains is in my bio!', 'Den Link zu den Überresten findet ihr in der Bio!'), tr('Thanks for the content!', 'Danke für den Content!'), tr('Like, subscribe, and stay down.', 'Liken, abonnieren und liegen bleiben.'), tr('This fight was sponsored by your defeat.', 'Dieser Kampf wurde gesponsert von deiner Niederlage.')],
  klaus: [tr('Traffic has been blocked. And so were you.', 'Der Verkehr steht still. Und du liegst.'), tr('I did not move a centimetre. You did. Backwards.', 'Ich habe mich keinen Zentimeter bewegt. Du schon. Rückwärts.'), tr('This was a peaceful protest. Mostly.', 'Das war ein friedlicher Protest. Größtenteils.'), tr('Somebody pass me the solvent?', 'Reicht mir mal jemand das Lösungsmittel?')],
  steve: [tr('Uninstall, noob.', 'Deinstallier dich, Noob.'), tr('gg ez. no re.', 'gg ez. kein re.'), tr('I was not even trying. Clip it.', 'Ich hab nicht mal richtig gespielt. Clip das.'), tr('Reported for being bad.', 'Gemeldet wegen schlecht.')],
  bunny: [tr('Happy Easter.', 'Frohe Ostern.'), tr('Hide and seek. You lost.', 'Verstecken gespielt. Du hast verloren.'), tr('Spring is coming. I am spring.', 'Der Frühling kommt. Ich bin der Frühling.'), tr('Hollow, but not empty-handed.', 'Hohl, aber nicht mit leeren Händen.')],
};

/** the arcade ending of each character: a still and a few sentences */
export const ENDINGS: Record<string, { title: T; text: T }> = {
  own: { title: tr('The Last Snowman', 'Der letzte Schneemann'), text: tr('On the night before Easter a snowman sits on a pile of old Christmas trees and watches the bonfire go out. The bunny has gone to bed, the village goes home. At three in the morning it starts to snow. Not much. A little. Enough for one more day. He stays. Somebody has to.', 'In der Nacht vor Ostern sitzt ein Schneemann auf einem Haufen alter Weihnachtsbäume und sieht zu, wie das Feuer ausgeht. Der Hase ist ins Bett gegangen, das Dorf geht nach Hause. Um drei Uhr morgens fängt es an zu schneien. Nicht viel. Ein bisschen. Genug für einen weiteren Tag. Er bleibt. Einer muss ja.') },
  bernd: { title: tr('Application Rejected', 'Antrag abgelehnt'), text: tr('Bernd stamps the Easter bonfire "rejected" and has it put out for reasons of fire safety. Winter is officially extended until the paperwork is through. The paperwork will never be through. Bernd moves into a chest freezer in the town hall, where he still processes applications. Tuesdays only.', 'Bernd stempelt das Osterfeuer mit „abgelehnt“ und lässt es aus Brandschutzgründen löschen. Der Winter ist offiziell verlängert, bis der Vorgang abgeschlossen ist. Der Vorgang wird nie abgeschlossen. Bernd zieht in eine Tiefkühltruhe im Rathaus, wo er bis heute Anträge bearbeitet. Nur dienstags.') },
  karen: { title: tr('Complaint Upheld', 'Beschwerde stattgegeben'), text: tr('Karen files a complaint with spring. Spring does not answer. Karen escalates. On the first of April a letter arrives: as a gesture of goodwill, winter has been extended, plus a voucher for ten per cent off the next ice age. She leaves one star anyway.', 'Karen reicht beim Frühling Beschwerde ein. Der Frühling antwortet nicht. Karen eskaliert. Am ersten April kommt ein Brief: Aus Kulanz wird der Winter verlängert, dazu ein Gutschein über zehn Prozent auf die nächste Eiszeit. Sie vergibt trotzdem nur einen Stern.') },
  harry: { title: tr('Soft Landing', 'Sanfte Landung'), text: tr('Harry buys the last glacier for coal and sells shares in it at the Easter bonfire. The price goes up for as long as the ice goes down. On Easter Monday he is the richest snowman in the world and three centimetres tall. He calls it a soft landing.', 'Harry kauft den letzten Gletscher für Kohle und verkauft am Osterfeuer Anteile daran. Der Kurs steigt, solange das Eis sinkt. Am Ostermontag ist er der reichste Schneemann der Welt und drei Zentimeter groß. Er nennt es eine sanfte Landung.') },
  frostine: { title: tr('Limited Edition', 'Limitierte Auflage'), text: tr('The livestream from the Easter bonfire gets 2.1 million views (bought). frostine launches her own winter collection: snow in a jar, limited, 49.99. It sells out in four minutes. The jars melt in five. The followers stay. Nobody knows why.', 'Der Livestream vom Osterfeuer hat 2,1 Millionen Aufrufe (gekauft). frostine bringt ihre eigene Winterkollektion heraus: Schnee im Glas, limitiert, 49,99. Nach vier Minuten ausverkauft. Nach fünf geschmolzen. Die Follower bleiben. Keiner weiß, warum.') },
  klaus: { title: tr('We Shall Not Be Moved', 'Wir weichen nicht'), text: tr('Klaus glues himself to the Easter bonfire. Nobody can light it. The village celebrates Easter around a snowman who refuses to leave, and for once he is not in anybody\'s way. In May the glue gives up. Klaus does not.', 'Klaus klebt sich am Osterfeuer fest. Keiner kann es anzünden. Das Dorf feiert Ostern um einen Schneemann herum, der nicht gehen will, und ausnahmsweise steht er niemandem im Weg. Im Mai gibt der Kleber auf. Klaus nicht.') },
  steve: { title: tr('Greatest Comeback', 'Das größte Comeback'), text: tr('Steve claims the Easter bonfire for his clan and streams the night to eleven viewers, nine of them bots. He calls it the greatest comeback of all time and reports the sun for cheating. The report is still pending. So is spring.', 'Steve beansprucht das Osterfeuer für seinen Clan und streamt die Nacht vor elf Zuschauern, neun davon Bots. Er nennt es das größte Comeback aller Zeiten und meldet die Sonne wegen Cheatens. Die Meldung wird noch bearbeitet. Der Frühling auch.') },
  bunny: { title: tr('The Only Easter Bunny', 'Der einzige Osterhase'), text: tr('Harald beats Harald, which is confusing for everybody, Harald included. He lights the bonfire himself and declares himself the one and only Easter Bunny. Then he takes the rest of the year off. Again. This time he earned it.', 'Harald besiegt Harald, was alle verwirrt, Harald eingeschlossen. Er zündet das Feuer selbst an und erklärt sich zum einzig wahren Osterhasen. Dann nimmt er sich den Rest des Jahres frei. Schon wieder. Diesmal hat er es sich verdient.') },
};

/** when the calendar reaches April */
export const SPRING: { title: T; text: T }[] = [
  { title: tr('SPRING HAS WON', 'DER FRÜHLING HAT GEWONNEN'), text: tr('Thirty days were not enough. You are groundwater now. Somewhere a daffodil grows a little faster because of you.', 'Dreißig Tage haben nicht gereicht. Du bist jetzt Grundwasser. Irgendwo wächst eine Osterglocke deinetwegen ein bisschen schneller.') },
  { title: tr('APRIL FOOL', 'APRIL, APRIL'), text: tr('It is the first of April. The joke is you. The neighbours have already planted tulips where you stood.', 'Es ist der erste April. Der Scherz bist du. Wo du gestanden hast, pflanzen die Nachbarn schon Tulpen.') },
];
