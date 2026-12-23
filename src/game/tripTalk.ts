// The rival dialogues of the trip north for the seven roster travellers: every rival talks to whoever stands there,
// and the traveller answers with their own system and their own running jokes. The own snowman keeps the dialogues
// of tripTexts.ts (RIVALS); a traveller who meets himself gets MIRROR there.
// Shape: foe, traveller, foe, traveller, foe. Lines stay short enough for the dialogue box (tools/talktest.ts checks).
import { tr, type T } from './lang.ts';
import type { Trip } from './trip.ts';
import type { Line } from './tripTexts.ts';

const F = (en: string, de: string): Line => ({ me: false, text: tr(en, de) });
const M = (en: string, de: string): Line => ({ me: true, text: tr(en, de) });
type Talk = (t: Trip) => Line[];
const say = (...lines: Line[]): Talk => () => lines;

export const planes = (t: Trip): number => t.legs.filter((l) => l.by === 'plane').length;
/** how often the trip flew so far, as a word: "twice", "dreimal" */
export const flights = (t: Trip): T => {
  const n = Math.max(1, planes(t));
  return tr(n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`, ['einmal', 'zweimal', 'dreimal', 'viermal', 'fünfmal'][n - 1] ?? `${n}-mal`);
};
/** the sun knows how you came: from the second flight on, the third and fourth line are about the flights (a wrecked jet lowers the CO₂, not the number of flights) */
const sun = (a: Line, b: Line, flew: (n: T) => [Line, Line], kept: [Line, Line], c: Line): Talk => (t) => [a, b, ...(planes(t) >= 2 ? flew(flights(t)) : kept), c];
/** how many rail replacement buses the trip took so far, this one included */
const buses = (t: Trip): number => t.legs.filter((l) => l.news.some((x) => x.id === 'sev')).length;
/** Karen on the first bus, and from the second bus on, when she remembers you */
const bus = (first: Line[], again: (n: number) => Line[]): Talk => (t) => { const n = buses(t); return n < 2 ? first : again(n); };

/** rival → traveller → dialogue; pairs that can never happen are left out */
export const TALK: Record<string, Record<string, Talk>> = {
  // ---------------------------------------------------------------------------------------- Bernd, the first boss, in the suburb
  bernd: {
    karen: say(
      F('Ticket 117. State your business.', 'Nummer 117. Ihr Anliegen?'),
      M('I want to speak to whoever is in charge of March.', 'Ich will den Verantwortlichen für den März sprechen.'),
      F('March is handled by the Ministry of Seasons. Tuesdays, nine to a quarter past. Today is Wednesday.', 'Für den März ist das Ministerium für Jahreszeiten zuständig. Dienstags, neun bis Viertel nach. Heute ist Mittwoch.'),
      M('Then this office gets one star. ONE.', 'Dann kriegt dieses Amt einen Stern. EINEN.'),
      F('Public offices cannot be rated. Your review is received, stamped, rejected. In a single motion.', 'Ämter kann man nicht bewerten. Ihre Bewertung ist eingegangen, gestempelt, abgelehnt. In einem Arbeitsgang.'),
    ),
    harry: say(
      F('Snowman, no fixed address. Whoever is not registered cannot move away.', 'Schneemann, ohne festen Wohnsitz. Wer nicht gemeldet ist, kann auch nicht wegziehen.'),
      M('My address is a wallet. Twelve secret words. I remember three.', 'Meine Adresse ist eine Wallet. Zwölf geheime Wörter. Drei weiß ich noch.'),
      F('Assets, then. Did you declare your coal for tax?', 'Also Vermögen. Haben Sie Ihre Kohle versteuert?'),
      M('Unrealised losses are not income.', 'Unrealisierte Verluste sind kein Einkommen.'),
      F('The tax office sees that differently. And today the tax office is me.', 'Das Finanzamt sieht das anders. Und heute bin ich das Finanzamt.'),
    ),
    frostine: say(
      F('Stop. Filming in a public front yard requires form 9-F. Do you have form 9-F?', 'Halt. Filmen im öffentlichen Vorgarten erfordert Formular 9-F. Haben Sie Formular 9-F?'),
      M('Chat, look, a real civil servant! Say hi to my two million followers, Bernd!', 'Chat, guckt mal, ein echter Beamter! Sag Hallo zu meinen zwei Millionen Followern, Bernd!'),
      F('Two million people watching a civil servant work. That has never happened before.', 'Zwei Millionen Menschen sehen einem Beamten beim Arbeiten zu. Das gab es noch nie.'),
      M('Two point one. Most of them bought, but still.', 'Zwei Komma eins. Die meisten gekauft, aber trotzdem.'),
      F('Bought followers are a benefit in kind. Undeclared. I am opening a file.', 'Gekaufte Follower sind ein geldwerter Vorteil. Nicht angegeben. Ich lege eine Akte an.'),
    ),
    klaus: say(
      F('An assembly of one snowman. Has this assembly been registered?', 'Eine Versammlung aus einem Schneemann. Ist die angemeldet?'),
      M('Three times. You rejected it three times.', 'Dreimal. Sie haben dreimal abgelehnt.'),
      F('Because you glued the application to my counter. Both are still there.', 'Weil Sie den Antrag an meinen Schalter geklebt haben. Beide sind noch da.'),
      M('Then it is still pending.', 'Dann ist er ja noch in Bearbeitung.'),
      F('Rejected. Please hold still for the stamp. Ah. You already are.', 'Abgelehnt. Bitte zum Stempeln stillhalten. Ach so. Tun Sie ja schon.'),
    ),
    steve: say(
      F('A salt shaker. Private road salt is prohibited in this town. Gritting bylaw, section four.', 'Ein Salzstreuer. Streusalz ist für Privatleute in dieser Gemeinde verboten. Streusatzung, Paragraf vier.'),
      M('lol who even are you. reported.', 'lol wer bist du überhaupt. gemeldet.'),
      F('Reports go through this office. Yours has no signature, no date and no reason.', 'Meldungen laufen über dieses Amt. Ihrer fehlen Unterschrift, Datum und Begründung.'),
      M('reason: ur slow. date: now. signature: gg ez', 'begründung: du bist langsam. datum: jetzt. unterschrift: gg ez'),
      F('Rejected. Illegible. And the salt is confiscated.', 'Abgelehnt. Unleserlich. Und das Salz wird beschlagnahmt.'),
    ),
    bunny: say(
      F('Harald, Easter Bunny, registered unemployed. Have you made your three applications this month?', 'Harald, Osterhase, arbeitslos gemeldet. Haben Sie diesen Monat Ihre drei Bewerbungen geschrieben?'),
      M('Christmas: taken. New Year: taken. Halloween: a pumpkin got it.', 'Weihnachten: vergeben. Silvester: vergeben. Halloween: hat ein Kürbis gekriegt.'),
      F('And now you leave the district without notice. To work. Without telling the office.', 'Und jetzt verlassen Sie ohne Abmeldung den Bezirk. Zum Arbeiten. Ohne dem Amt Bescheid zu sagen.'),
      M('It is one weekend. It is MY weekend.', 'Es ist ein Wochenende. MEIN Wochenende.'),
      F('Undeclared side income. Your benefits are cancelled. With immediate effect.', 'Nicht gemeldeter Nebenverdienst. Ihre Leistungen werden gestrichen. Mit sofortiger Wirkung.'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Günther, at the ski resort without snow
  guenther: {
    bernd: say(
      F('A civil servant at my bar! What will it be? Mulled wine? Mulled wine with a shot?', 'Ein Beamter an meiner Bar! Was darf\'s sein? Glühwein? Glühwein mit Schuss?'),
      M('I am on duty. I am inspecting the snow of this resort.', 'Ich bin im Dienst. Ich prüfe den Schnee dieses Skigebiets.'),
      F('Hah! The snow is in my glass. Ice cubes, six fifty, no receipt. Never been a receipt. Since 1987.', 'Hah! Der Schnee ist in meinem Glas. Eiswürfel, sechs fuffzig, ohne Quittung. Gab nie \'ne Quittung. Seit 1987.'),
      M('Thirty-nine years without receipts. I will need a bigger stamp.', 'Neununddreißig Jahre ohne Beleg. Dafür brauche ich einen größeren Stempel.'),
      F('You need a DRINK. On the house. The house is me! *hic*', 'Du brauchst \'nen SCHNAPS. Geht aufs Haus. Das Haus bin ich! *hicks*'),
    ),
    karen: say(
      F('Oh, a lady! What can I get you? Mulled wine? We only have mulled wine.', 'Oh, \'ne Dame! Was darf\'s sein? Glühwein? Wir haben nur Glühwein.'),
      M('I paid eighty-nine euros for a day pass. There is no snow. Are you the manager?', 'Ich habe 89 Euro für die Tageskarte bezahlt. Es liegt kein Schnee. Sind Sie der Geschäftsführer?'),
      F('Me? I\'m the regular. The manager went skiing in 1994 and never came back.', 'Ich? Ich bin Stammgast. Der Chef ist 1994 Ski fahren gegangen und nie wiedergekommen.'),
      M('Then I want to speak to the manager of the regulars.', 'Dann will ich den Chef der Stammgäste sprechen.'),
      F('Speaking! Complaints are settled at the bar. Standing up! *hic*', 'Am Apparat! Beschwerden klären wir am Tresen. Im Stehen! *hicks*'),
    ),
    harry: say(
      F('Mulled wine, six fifty, plus three euros deposit on the mug. Cash.', 'Glühwein sechs fuffzig, plus drei Euro Pfand auf die Tasse. Bar.'),
      M('I pay in $COAL. It was up four hundred per cent this morning.', 'Ich zahle in $KOHLE. Heute früh vierhundert Prozent im Plus.'),
      F('And now?', 'Und jetzt?'),
      M('Now it is a long-term investment.', 'Jetzt ist es eine Langfristanlage.'),
      F('Then you can wash mugs long-term too. Starting now! *hic*', 'Dann spülst du auch langfristig Tassen. Ab sofort! *hicks*'),
    ),
    frostine: say(
      F('Ooh, a camera! Am I on the telly? Hello, Mum!', 'Oh, \'ne Kamera! Bin ich im Fernsehen? Hallo, Mama!'),
      M('It\'s a livestream, babe. And you\'re standing in my ring light.', 'Das ist ein Livestream, Schatz. Und du stehst mir im Ringlicht.'),
      F('A livestream! Then a toast! To the snow! Wherever it has gone!', 'Livestream! Dann \'n Toast! Auf den Schnee! Wo auch immer der hin ist!'),
      M('Chat says you\'re cringe. Chat also says you\'re trending. Ugh.', 'Der Chat sagt, du bist cringe. Der Chat sagt auch, du trendest. Ugh.'),
      F('I\'m trending! Then the next round is on the chat! *hic*', 'Ich trende! Dann geht die nächste Runde auf den Chat! *hicks*'),
    ),
    klaus: say(
      F('Glued to my bar? Hah! Respect. I\'ve been stuck to it since 1987.', 'Du klebst an meinem Tresen? Hah! Respekt. Ich häng hier seit 1987 fest.'),
      M('This is a protest. Against a ski resort with no snow and a heated terrace.', 'Das ist ein Protest. Gegen ein Skigebiet ohne Schnee, aber mit beheizter Terrasse.'),
      F('Have a mulled wine while you\'re there. Warms you up.', 'Trink \'nen Glühwein, wenn du schon da bist. Wärmt.'),
      M('I am a snowman. Also, my hand is glued to your tap.', 'Ich bin ein Schneemann. Außerdem klebt meine Hand an deinem Zapfhahn.'),
      F('My TAP? Nobody blocks my tap. NOBODY! *hic*', 'An meinem ZAPFHAHN? Keiner blockiert meinen Zapfhahn. KEINER! *hicks*'),
    ),
    steve: say(
      F('A salt shaker! Lovely. The pretzels at this bar have been bald since February.', 'Ein Salzstreuer! Herrlich. Die Brezeln hier sind seit Februar kahl.'),
      M('dont touch me. im here for the 1v1 not ur pretzels', 'fass mich nicht an. ich bin wegen dem 1v1 hier, nicht wegen deinen brezeln'),
      F('In MY day lads your age went outside and fought in the snow!', 'ZU MEINER ZEIT sind Jungs in deinem Alter raus und haben sich im Schnee geprügelt!'),
      M('there is no snow. there is no outside. there is only ranked.', 'es gibt keinen schnee. es gibt kein draußen. es gibt nur ranked.'),
      F('Then I\'ll rank you. Face first into the pretzels! *hic*', 'Dann rank ich dich. Mit dem Gesicht in die Brezeln! *hicks*'),
    ),
    bunny: say(
      F('Harald! Have a mulled wine! In here it is still Christmas.', 'Harald! Trink \'nen Glühwein! Hier drin ist noch Weihnachten.'),
      M('It is March. Christmas was three months ago. Pack up your stall.', 'Es ist März. Weihnachten ist drei Monate her. Bau deinen Stand ab.'),
      F('Never! At my bar Christmas ends when the barrel is empty. *slosh* Still half full!', 'Niemals! Bei mir ist Weihnachten vorbei, wenn das Fass leer ist. *schwapp* Noch halb voll!'),
      M('Your lot sell gingerbread in August. In AUGUST. And I get one Sunday.', 'Ihr verkauft Lebkuchen im August. Im AUGUST. Und ich krieg einen Sonntag.'),
      F('Chocolate bunny in mulled wine. Now THAT is a winter special! *hic*', 'Schokohase in Glühwein. DAS wär mal \'n Wintergetränk! *hicks*'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Harry, in the desert ski hall
  harry: {
    bernd: say(
      F('A civil servant. Pension, job for life, zero volatility. Disgusting.', 'Ein Beamter. Pension, unkündbar, null Volatilität. Widerlich.'),
      M('Your fund has no business licence.', 'Ihr Fonds hat keine Gewerbeanmeldung.'),
      F('It\'s decentralised, Bernd. No office, no stamp, no lunch break.', 'Der ist dezentral, Bernd. Kein Amt, kein Stempel, keine Mittagspause.'),
      M('No lunch break. That is not a fund. That is a crime.', 'Keine Mittagspause. Das ist kein Fonds, das ist eine Straftat.'),
      F('Then let\'s settle it. I\'m shorting your pension.', 'Dann klären wir das. Ich wette gegen deine Pension.'),
    ),
    karen: say(
      F('Karen! My favourite investor! How is your winter NFT doing?', 'Karen! Meine Lieblingsanlegerin! Was macht dein Winter-NFT?'),
      M('It is a picture of a snowflake, it cost me four thousand euros, and it is MELTING.', 'Es ist das Bild einer Schneeflocke, es hat mich viertausend Euro gekostet, und es SCHMILZT.'),
      F('Melting is a feature. Scarcity. You\'re welcome.', 'Schmelzen ist ein Feature. Knappheit. Gern geschehen.'),
      M('I want my money back. And I want to speak to the manager of the blockchain.', 'Ich will mein Geld zurück. Und ich will den Chef der Blockchain sprechen.'),
      F('There is no manager, Karen. That\'s the whole point. That\'s what makes it beautiful.', 'Es gibt keinen Chef, Karen. Darum geht\'s ja. Darum ist es so schön.'),
    ),
    frostine: say(
      F('frostine! You still owe me that sponsored post. "Winter is the new gold."', 'frostine! Du schuldest mir noch den Werbepost. „Winter ist das neue Gold.“'),
      M('You paid me in $COAL, Harry. By the time I posted, it bought one ring light battery.', 'Du hast in $KOHLE bezahlt, Harry. Bis ich gepostet hab, war das noch einen Akku fürs Ringlicht wert.'),
      F('That\'s exposure, babe. Your followers are my exit liquidity.', 'Das ist Reichweite, Schatz. Deine Follower sind meine Exit-Liquidität.'),
      M('My followers are bots, Harry. Your coin went to the moon on bots.', 'Meine Follower sind Bots, Harry. Dein Coin ist mit Bots zum Mond geflogen.'),
      F('Bots buying from bots. Still a market. Let\'s see who gets rugged.', 'Bots kaufen von Bots. Ist trotzdem ein Markt. Mal sehen, wem der Teppich gezogen wird.'),
    ),
    klaus: say(
      F('Klaus! A real activist in my ski hall! People will pay to see that.', 'Klaus! Ein echter Aktivist in meiner Skihalle! Dafür zahlen die Leute.'),
      M('I am glued to your air conditioning. It is not going back on.', 'Ich klebe an deiner Klimaanlage. Die geht nicht wieder an.'),
      F('Without it this hall is a puddle in the desert. And so are you, buddy.', 'Ohne die ist die Halle eine Pfütze in der Wüste. Und du auch, Kumpel.'),
      M('I know. I am staying anyway.', 'Ich weiß. Ich bleibe trotzdem.'),
      F('Diamond hands. Respect. Shame I have to liquidate you.', 'Diamanthände. Respekt. Schade, dass ich dich liquidieren muss.'),
    ),
    steve: say(
      F('Steve! Play-to-earn, buddy. Every punch you land pays out a token.', 'Steve! Play-to-Earn, Kumpel. Jeder Treffer zahlt dir einen Token aus.'),
      M('nfts in a fighting game. reported. reported twice.', 'nfts in nem prügelspiel. gemeldet. doppelt gemeldet.'),
      F('Your skins could be worth something! Your rank could be an asset!', 'Deine Skins könnten was wert sein! Dein Rang könnte ein Asset sein!'),
      M('my rank is 48,112. whats that worth', 'mein rang ist 48.112. was ist der wert'),
      F('Right now? Less than the salt you\'re made of. Let\'s pump it.', 'Gerade? Weniger als das Salz, aus dem du bist. Pumpen wir ihn.'),
    ),
    bunny: say(
      F('Harald! One working day a year. Scarcest asset I have ever seen.', 'Harald! Ein Arbeitstag im Jahr. Das knappste Asset, das ich je gesehen habe.'),
      M('I am not an asset. I am chocolate. Hollow, but chocolate.', 'Ich bin kein Asset. Ich bin Schokolade. Hohl, aber Schokolade.'),
      F('Gold on the outside, nothing on the inside. Buddy, you ARE crypto.', 'Außen Gold, innen nichts. Kumpel, du BIST Krypto.'),
      M('Say that again and I\'ll take your nose.', 'Sag das noch mal, und ich nehm dir die Nase.'),
      F('Go on. Carrots are up twelve per cent. I\'ll sell you mine.', 'Nur zu. Karotten sind zwölf Prozent im Plus. Ich verkauf dir meine.'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Santa, in the deep-freeze logistics centre
  santa: {
    bernd: say(
      F('A civil servant in my warehouse. You\'re lost, friend. The town hall is south.', 'Ein Beamter in meinem Lager. Sie haben sich verlaufen. Das Rathaus ist im Süden.'),
      M('Routine inspection. Working hours. When do your elves take their lunch break?', 'Routinekontrolle. Arbeitszeitgesetz. Wann machen Ihre Elfen Mittagspause?'),
      F('Lunch break? We are a family here. Families do not take breaks.', 'Mittagspause? Wir sind hier eine Familie. Familien machen keine Pause.'),
      M('Thirty minutes after six hours. Section four. I am taking mine now.', 'Dreißig Minuten nach sechs Stunden. Paragraf vier. Ich mache meine jetzt.'),
      F('You\'re not on my payroll, so I can\'t fire you. I\'ll have to do it by hand.', 'Sie stehen nicht auf meiner Gehaltsliste, ich kann Sie nicht feuern. Dann eben von Hand.'),
    ),
    karen: say(
      F('Customer service is on the ground floor. This is the executive floor.', 'Der Kundenservice ist im Erdgeschoss. Hier ist die Vorstandsetage.'),
      M('I ordered a sledge in November. It is March. Where is my sledge?', 'Ich habe im November einen Schlitten bestellt. Es ist März. Wo ist mein Schlitten?'),
      F('Delivery window: November to November. And I am the manager\'s manager\'s manager.', 'Lieferfenster: November bis November. Und ich bin der Chef vom Chef vom Chef.'),
      M('…finally. I have waited my whole life for this.', '… endlich. Auf diesen Moment habe ich mein Leben lang gewartet.'),
      F('Your compensation: a voucher for next Christmas. And this. Ho, ho, ho.', 'Ihre Entschädigung: ein Gutschein für nächstes Weihnachten. Und das hier. Ho, ho, ho.'),
    ),
    harry: say(
      F('HODL Harry. Last winter you sold my elves a coin instead of a pension.', 'HODL-Harry. Letzten Winter hast du meinen Elfen einen Coin statt einer Rente verkauft.'),
      M('ElfCoin. Still a great long-term hold.', 'ElfCoin. Immer noch ein super Langfrist-Investment.'),
      F('It is at zero. The elves are on strike. They want their pension in candy canes.', 'Der steht bei null. Die Elfen streiken. Sie wollen ihre Rente in Zuckerstangen.'),
      M('Buy the dip, Santa. I\'m shorting Christmas.', 'Kauf den Dip, Santa. Ich wette gegen Weihnachten.'),
      F('Nobody shorts Christmas, son. Christmas is twelve months a year now.', 'Gegen Weihnachten wettet keiner, Junge. Weihnachten ist jetzt zwölf Monate im Jahr.'),
    ),
    frostine: say(
      F('frostine_official. Two point one million followers. My marketing people love you.', 'frostine_official. 2,1 Millionen Follower. Mein Marketing liebt Sie.'),
      M('OMG. Is this a collab? Chat, Santa wants a collab!', 'OMG. Ist das \'ne Collab? Chat, Santa will \'ne Collab!'),
      F('Exclusive. Your face on every Advent calendar, all rights, for ever. Fee: exposure.', 'Exklusiv. Ihr Gesicht auf jedem Adventskalender, alle Rechte, für immer. Honorar: Reichweite.'),
      M('Exposure? I AM the exposure. I want money and a ring light the size of the moon.', 'Reichweite? ICH bin die Reichweite. Ich will Geld und ein Ringlicht so groß wie der Mond.'),
      F('Negotiations have failed. Security will see you into the freezer.', 'Die Verhandlungen sind gescheitert. Der Wachdienst begleitet Sie ins Tiefkühlfach.'),
    ),
    klaus: say(
      F('There is a snowman glued to conveyor belt three. Who signed for this?', 'Auf Förderband drei klebt ein Schneemann. Wer hat den quittiert?'),
      M('Two cargo planes north a day, with presents, in March. Nothing leaves this hall.', 'Zwei Frachtflieger am Tag nach Norden, mit Geschenken, im März. Hier geht nichts mehr raus.'),
      F('Belt three. Forty parcels an hour. You\'re on it.', 'Band drei. Vierzig Pakete die Stunde. Sie liegen drauf.'),
      M('…I may have glued myself to the wrong part.', '… ich habe mich vielleicht ans falsche Teil geklebt.'),
      F('Put a label on him. Express. To the desert.', 'Etikett drauf. Express. Ab in die Wüste.'),
    ),
    steve: say(
      F('Steve. Naughty list, twelve years running. A company record.', 'Steve. Unartig-Liste, zwölf Jahre am Stück. Firmenrekord.'),
      M('ur list is rigged. i want to see the replay', 'deine liste ist manipuliert. ich will das replay sehen'),
      F('I know when you are sleeping. It\'s in the app. You never are.', 'Ich weiß, wann du schläfst. Steht in der App. Nie.'),
      M('sleep is for casuals', 'schlafen ist was für casuals'),
      F('Then you get the casual treatment. Coal. Right in the face.', 'Dann gibt\'s die Casual-Behandlung. Kohle. Direkt ins Gesicht.'),
    ),
    bunny: say(
      F('Harald. I\'ll be honest with you. Easter is underperforming.', 'Harald. Ich bin ehrlich zu Ihnen: Ostern performt nicht.'),
      M('Easter is MINE. One weekend. That is all I have.', 'Ostern gehört MIR. Ein Wochenende. Mehr hab ich nicht.'),
      F('Where do you think chocolate bunnies come from? Unsold Santas. Melted down.', 'Was glauben Sie, woraus Osterhasen gemacht werden? Aus unverkauften Weihnachtsmännern. Eingeschmolzen.'),
      M('…I was a Santa?', '… ich war ein Weihnachtsmann?'),
      F('Every one of you. Welcome back to the family. You\'re fired.', 'Jeder von euch. Willkommen zurück in der Familie. Sie sind gefeuert.'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Sunny, at the last glacier
  sun: {
    bernd: sun(
      F('A civil servant at the glacier! Come to measure it one last time?', 'Ein Beamter am Gletscher! Noch ein letztes Mal vermessen?'),
      M('I am placing it under protection. Form 8-G, listed glacier.', 'Ich stelle ihn unter Schutz. Formular 8-G, Gletscher, denkmalgeschützt.'),
      (n) => [F(`You flew ${n.en} to get here. Business trip, I suppose? Thanks, little buddy!`, `Du bist ${n.de} hergeflogen. Dienstreise, nehme ich an? Danke, Kleiner!`),
        M('Travel expenses act. The cheapest fare is mandatory. It was the plane.', 'Reisekostengesetz. Die billigste Verbindung ist Pflicht. Das war der Flieger.')],
      [F('Barely flew at all, did you? How long did the travel expenses form take?', 'Kaum geflogen, was? Wie lange hat die Reisekostenabrechnung gedauert?'),
        M('Longer than the journey. It is still being processed.', 'Länger als die Reise. Sie ist noch in Bearbeitung.')],
      F('Protection. Cute. I don\'t read forms, Bernd. I read thermometers.', 'Unter Schutz. Süß. Ich lese keine Formulare, Bernd. Ich lese Thermometer.'),
    ),
    karen: sun(
      F('Welcome to the last glacier! Lovely day, isn\'t it? I made it myself.', 'Willkommen am letzten Gletscher! Schöner Tag, oder? Hab ich selbst gemacht.'),
      M('It is FAR too warm. I want to speak to whoever is in charge of the weather.', 'Es ist VIEL zu warm. Ich will den Verantwortlichen für das Wetter sprechen.'),
      (n) => [F(`In charge? That would be you, Karen. You flew ${n.en}. I just say thank you.`, `Verantwortlich? Das wärst du, Karen. Du bist ${n.de} geflogen. Ich sag nur danke.`),
        M('The flights were cheap. That is the airline\'s fault. They get one star.', 'Die Flüge waren billig. Da ist die Airline schuld. Die kriegt einen Stern.')],
      [F('Speaking! Complaints go in the box over there. Oh. It melted.', 'Am Apparat! Beschwerden in den Kasten da drüben. Oh. Der ist geschmolzen.'),
        M('Then you get a review. One star.', 'Dann kriegen Sie eine Bewertung. Einen Stern.')],
      F('One star? Karen, I AM one. Let\'s see how you like plus three degrees.', 'Einen Stern? Karen, ich BIN einer. Mal sehen, wie dir plus drei Grad gefallen.'),
    ),
    harry: sun(
      F('Harry! My favourite investor. Every degree I add, your snow goes up.', 'Harry! Mein Lieblingsinvestor. Jedes Grad mehr, und dein Schnee steigt im Kurs.'),
      M('Partner! Keep it scarce. Just not ZERO scarce.', 'Partner! Halt ihn schön knapp. Nur nicht NULL knapp.'),
      (n) => [F(`And you flew ${n.en}! You're not just long on snow. You're long on me.`, `Und du bist ${n.de} geflogen! Du bist nicht nur long auf Schnee. Du bist long auf mich.`),
        M('Hedging. Standard practice.', 'Absicherung. Ganz normales Vorgehen.')],
      [F('Barely flew at all? Bearish on me, Harry? That hurts.', 'Kaum geflogen? Du bist bearish auf mich, Harry? Das tut weh.'),
        M('The train was cheaper. Nothing personal. Portfolio management.', 'Der Zug war billiger. Nichts Persönliches. Portfoliomanagement.')],
      F('Bad news, partner. The last glacier goes today. Your snow goes to zero. So do you.', 'Schlechte Nachricht, Partner. Heute schmilzt der letzte Gletscher. Dein Schnee geht auf null. Du auch.'),
    ),
    frostine: sun(
      F('frostine! Here for the last selfie with the glacier? Everybody is.', 'frostine! Das letzte Selfie mit dem Gletscher? Machen alle.'),
      M('Sunny, babe, you are the best ring light I ever had. Can you go a bit warmer?', 'Sunny, Schatz, du bist das beste Ringlicht, das ich je hatte. Geht\'s ein bisschen wärmer?'),
      (n) => [F(`Warmer? You flew ${n.en} to get here. You're doing that yourself.`, `Wärmer? Du bist ${n.de} hergeflogen. Das machst du schon selbst.`),
        M('The flights were sponsored. Sponsored CO₂ does not count.', 'Die Flüge waren gesponsert. Gesponsertes CO₂ zählt nicht.')],
      [F('Barely flew at all? Your followers will never believe it. Bad for engagement.', 'Kaum geflogen? Das glauben dir deine Follower nie. Schlecht fürs Engagement.'),
        M('I\'ll just say I flew private. They love that.', 'Ich sag einfach, ich bin privat geflogen. Das lieben sie.')],
      F('Golden hour, then. It lasts until you\'re a puddle.', 'Dann eben Golden Hour. Die dauert, bis du eine Pfütze bist.'),
    ),
    klaus: sun(
      F('Klaus! Gluing yourself to a glacier. Bold. It\'s moving, you know. Downhill.', 'Klaus! Am Gletscher festkleben. Mutig. Der bewegt sich, weißt du. Talwärts.'),
      M('Then I go with it. Wherever it goes, I go.', 'Dann gehe ich mit. Wo er hingeht, gehe ich hin.'),
      (n) => [F(`Even though you flew ${n.en} to get here?`, `Obwohl du ${n.de} hergeflogen bist?`),
        M('I glued myself to the seat in protest. The plane took off anyway.', 'Ich hatte mich aus Protest am Sitz festgeklebt. Der Flieger ist trotzdem gestartet.')],
      [F('And you barely flew. Of course. You glue yourself to a train and wait.', 'Und kaum geflogen. Klar. Du klebst dich an einen Zug und wartest.'),
        M('The train was cancelled. I stayed in it anyway.', 'Der Zug fiel aus. Ich bin trotzdem drin sitzen geblieben.')],
      F('The thing about glue, Klaus: at plus three degrees it gives up. I don\'t.', 'Das Problem mit Kleber, Klaus: Bei plus drei Grad gibt er auf. Ich nicht.'),
    ),
    steve: sun(
      F('Steve! Salt and sun. We both melt snowmen. Duo queue?', 'Steve! Salz und Sonne. Wir schmelzen beide Schneemänner. Duo-Queue?'),
      M('i solo queue. teammates are trash', 'ich spiel solo. teammates sind müll'),
      (n) => [F(`You flew ${n.en}! Low latency, high emissions. My kind of player!`, `Du bist ${n.de} geflogen! Niedrige Latenz, hohe Emissionen. Mein Spielertyp!`),
        M('trains have no wifi. not an option', 'im zug gibts kein wlan. keine option')],
      [F('Barely flew? On trains with no wifi? How did you survive?', 'Kaum geflogen? Im Zug ohne WLAN? Wie hast du das überlebt?'),
        M('i didnt. 3 days of lag. still mad', 'gar nicht. 3 tage lag. bin immer noch sauer')],
      F('Then 1v1 me. I have been number one for four and a half billion years.', 'Dann 1v1. Ich bin seit viereinhalb Milliarden Jahren auf Platz eins.'),
    ),
    bunny: sun(
      F('Harald! Almost Easter! Sunshine, spring, warmth. We\'re on the same side!', 'Harald! Bald Ostern! Sonne, Frühling, Wärme. Wir sind auf derselben Seite!'),
      M('I am made of chocolate. Stay five metres away.', 'Ich bin aus Schokolade. Bleib fünf Meter weg.'),
      (n) => [F(`You flew ${n.en}! In that foil! I could smell you melting at the gate.`, `Du bist ${n.de} geflogen! In der Folie! Ich hab dich am Gate schmelzen gerochen.`),
        M('Business class. With a cool box.', 'Business Class. Mit Kühlbox.')],
      [F('Barely flew at all? Smart bunny. Chocolate and runways do not mix.', 'Kaum geflogen? Kluger Hase. Schokolade und Startbahn vertragen sich nicht.'),
        M('I came by train. In the refrigerated car.', 'Ich bin Zug gefahren. Im Kühlwagen.')],
      F('Then let me warm you up. Hollow bunnies melt so beautifully.', 'Dann wärm ich dich mal auf. Hohle Hasen schmelzen so schön.'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Harald, at the Easter bonfire
  bunny: {
    bernd: say(
      F('Thirty days. And who is standing at my bonfire? Someone from the council.', 'Dreißig Tage. Und wer steht an meinem Feuer? Einer vom Amt.'),
      M('Traditional bonfire, one. Do you have a permit under the fire safety regulations?', 'Brauchtumsfeuer, eins. Haben Sie eine Genehmigung nach der Brandschutzverordnung?'),
      F('I have waited eleven months. I do not need a permit. I need a match.', 'Ich warte seit elf Monaten. Ich brauche keine Genehmigung. Ich brauche ein Streichholz.'),
      M('Then apply for one. Processing time: six weeks. Easter is on Sunday.', 'Dann beantragen Sie eine. Bearbeitungszeit: sechs Wochen. Ostern ist am Sonntag.'),
      F('Then I will process YOU. Onto the pile, Bernd. With the Christmas trees.', 'Dann bearbeite ICH dich. Ab auf den Haufen, Bernd. Zu den Weihnachtsbäumen.'),
    ),
    karen: say(
      F('Thirty days, Karen. All that way to complain to me in person?', 'Dreißig Tage, Karen. Den ganzen Weg, um dich persönlich bei mir zu beschweren?'),
      M('Last Easter I bought one of you. It was HOLLOW. I want my money back.', 'Letztes Ostern habe ich einen von Ihnen gekauft. Er war HOHL. Ich will mein Geld zurück.'),
      F('We are all hollow, Karen. That is the product.', 'Wir sind alle hohl, Karen. Das ist das Produkt.'),
      M('Then I want to speak to the Easter Bunny\'s manager.', 'Dann will ich den Chef vom Osterhasen sprechen.'),
      F('There is no manager. Eleven months a year there is nobody. Today there is me. Happy Easter.', 'Es gibt keinen Chef. Elf Monate im Jahr gibt es niemanden. Heute gibt es mich. Frohe Ostern.'),
    ),
    harry: say(
      F('Thirty days, Harry. Here to buy the bonfire?', 'Dreißig Tage, Harry. Willst du das Feuer kaufen?'),
      M('Easter eggs on the blockchain. Hidden for ever. Nobody can find them. Revolutionary.', 'Ostereier auf der Blockchain. Für immer versteckt. Keiner findet sie. Revolutionär.'),
      F('That is just Easter. Half my eggs from 1997 are still out there.', 'Das ist einfach Ostern. Die Hälfte meiner Eier von 1997 liegt immer noch irgendwo.'),
      M('Lost for ever? That is scarcity, Harald. You are sitting on a fortune.', 'Für immer weg? Das ist Knappheit, Harald. Du sitzt auf einem Vermögen.'),
      F('I am sitting on a bonfire. Up you go. Not to the moon. Onto the pile.', 'Ich sitze auf einem Osterfeuer. Hoch mit dir. Nicht zum Mond. Auf den Haufen.'),
    ),
    frostine: say(
      F('Thirty days. And she is filming. Of course she is filming.', 'Dreißig Tage. Und sie filmt. Natürlich filmt sie.'),
      M('Hi, my little snowflakes! Easter special: I am livestreaming the egg hunt!', 'Hallo, meine Flöckchen! Oster-Special: Ich streame die Eiersuche live!'),
      F('Live. With two million people watching. Where I hide the eggs.', 'Live. Mit zwei Millionen Zuschauern. Wo ich die Eier verstecke.'),
      M('Two point one. Bought. Don\'t worry, babe, nobody is really watching.', 'Zwei Komma eins. Gekauft. Keine Sorge, Schatz, da guckt keiner wirklich hin.'),
      F('Then nobody will see this either. Ring light off. Happy Easter.', 'Dann sieht das hier auch keiner. Ringlicht aus. Frohe Ostern.'),
    ),
    klaus: say(
      F('You have glued yourself to my bonfire. Thirty days, and then THIS.', 'Du hast dich an mein Osterfeuer geklebt. Dreißig Tage, und dann DAS.'),
      M('A bonfire is CO₂. And I am a snowman. Two good reasons.', 'Ein Osterfeuer ist CO₂. Und ich bin ein Schneemann. Zwei gute Gründe.'),
      F('I have waited eleven months for this one night. ELEVEN.', 'Elf Monate warte ich auf diese eine Nacht. ELF.'),
      M('I can wait twelve. I am glued.', 'Ich kann zwölf warten. Ich klebe.'),
      F('Your solvent is flammable, Klaus. It says so on the label. Happy Easter.', 'Dein Lösungsmittel ist brennbar, Klaus. Steht auf dem Etikett. Frohe Ostern.'),
    ),
    steve: say(
      F('Thirty days. And the salt shaker is here. Stay away from my chocolate.', 'Dreißig Tage. Und der Salzstreuer ist da. Weg von meiner Schokolade.'),
      M('salted chocolate is meta now. ur outdated', 'salzschokolade ist jetzt meta. du bist outdated'),
      F('Outdated? I am in every game. Ever heard of Easter eggs?', 'Outdated? Ich bin in jedem Spiel. Schon mal was von Easter Eggs gehört?'),
      M('found all of them. speedrun. 4 minutes. ur hiding is mid', 'alle gefunden. speedrun. 4 minuten. dein verstecken ist mid'),
      F('Then find this one. Behind you. Happy Easter.', 'Dann such mal das hier. Hinter dir. Frohe Ostern.'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Karen, on the rail replacement bus
  karen: {
    bernd: bus([
      F('You. Tie, short sleeves, clipboard face. You work for the railway.', 'Sie. Krawatte, kurze Ärmel, Klemmbrettgesicht. Sie sind von der Bahn.'),
      M('I am a civil servant. Not the railway. That is not my department.', 'Ich bin Beamter. Nicht von der Bahn. Dafür bin ich nicht zuständig.'),
      F('A civil servant! Even better! Who IS responsible for this bus?', 'Ein Beamter! Noch besser! Wer IST für diesen Bus zuständig?'),
      M('The Rail Replacement Coordination Office. Room 2.08. Closed since 2019.', 'Die Koordinierungsstelle Schienenersatzverkehr. Zimmer 2.08. Seit 2019 geschlossen.'),
      F('Then YOU are the manager now. Congratulations. Here is my complaint.', 'Dann sind SIE jetzt der Chef. Herzlichen Glückwunsch. Hier ist meine Beschwerde.'),
    ], (n) => [
      F('YOU again. The civil servant. Have you processed my complaint?', 'SIE schon wieder. Der Beamte. Haben Sie meine Beschwerde bearbeitet?'),
      M('It is on resubmission. Eight to twelve weeks.', 'Sie liegt auf Wiedervorlage. Acht bis zwölf Wochen.'),
      n === 2 ? F('I have filed a second one. About the first one.', 'Ich habe eine zweite eingereicht. Über die erste.')
        : F(`This is bus number ${n}. I have filed ${n} complaints. One per bus.`, `Das ist Bus Nummer ${n}. Ich habe ${n} Beschwerden eingereicht. Eine pro Bus.`),
      M('Then they will be processed together. That takes longer.', 'Dann werden sie zusammen bearbeitet. Das dauert länger.'),
      F('MANAGER! No. YOUR manager! The one on his lunch break!', 'CHEF! Nein. IHREN Chef! Den in der Mittagspause!'),
    ]),
    harry: bus([
      F('You. Hoodie, gold chain, no ticket. Are you even allowed on this bus?', 'Sie. Kapuzenpulli, Goldkette, kein Ticket. Dürfen Sie überhaupt in diesem Bus sein?'),
      M('My ticket is an NFT. It is on the blockchain. Somewhere.', 'Mein Ticket ist ein NFT. Das ist auf der Blockchain. Irgendwo.'),
      F('That is not a ticket. That is a picture of a ticket.', 'Das ist kein Ticket. Das ist ein Bild von einem Ticket.'),
      M('It cost eleven thousand euros. It is worth more than this bus.', 'Das hat elftausend Euro gekostet. Es ist mehr wert als dieser Bus.'),
      F('EVERYTHING is worth more than this bus. DRIVER! This man has no ticket!', 'ALLES ist mehr wert als dieser Bus. FAHRER! Der Mann hat keinen Fahrschein!'),
    ], (n) => [
      F('YOU again. The man with the picture of a ticket.', 'SIE schon wieder. Der Mann mit dem Bild von einem Ticket.'),
      M('Up thirty per cent since the last bus. You should have bought one.', 'Seit dem letzten Bus dreißig Prozent im Plus. Hättest du mal eins gekauft.'),
      n === 2 ? F('I do not buy pictures. I report them. Twice now.', 'Ich kaufe keine Bilder. Ich melde sie. Jetzt zum zweiten Mal.')
        : F(`Bus number ${n}, and you have not paid once. I have been counting.`, `Bus Nummer ${n}, und Sie haben kein einziges Mal bezahlt. Ich habe mitgezählt.`),
      M('I never pay. I HODL.', 'Ich zahle nie. Ich HODLe.'),
      F('DRIVER! The same man without a ticket as last time!', 'FAHRER! Derselbe Mann ohne Fahrschein wie letztes Mal!'),
    ]),
    frostine: bus([
      F('Are you FILMING me? On a bus? Without my consent?', 'Filmen Sie mich etwa? Im Bus? Ohne meine Zustimmung?'),
      M('Chat, we have a situation on the rail replacement bus! This is content gold!', 'Chat, wir haben eine Situation im Schienenersatzverkehr! Das ist Content-Gold!'),
      F('Turn that off. I want to speak to the manager of your phone.', 'Machen Sie das aus. Ich will den Chef von Ihrem Handy sprechen.'),
      M('Say that again for the clip! Louder! Chat is going crazy!', 'Sag das noch mal für den Clip! Lauter! Der Chat dreht durch!'),
      F('MANAGER!! …is that loud enough for you?', 'CHEF!! … ist das laut genug?'),
    ], (n) => [
      F('YOU again. The clip from last time has four million views. I am in it.', 'SIE schon wieder. Der Clip vom letzten Mal hat vier Millionen Aufrufe. Ich bin da drin.'),
      M('You\'re welcome! You are famous now. Everybody wants a sequel.', 'Gern geschehen! Du bist jetzt berühmt. Alle wollen eine Fortsetzung.'),
      n === 2 ? F('I did not consent to a sequel.', 'Einer Fortsetzung habe ich nicht zugestimmt.')
        : F(`This is bus number ${n}. That is not a sequel any more. That is a series.`, `Das ist Bus Nummer ${n}. Das ist keine Fortsetzung mehr. Das ist eine Serie.`),
      M('Smile! We\'re live!', 'Lächeln! Wir sind live!'),
      F('MANAGER! And a lawyer! And a better seat!', 'CHEF! Und einen Anwalt! Und einen besseren Platz!'),
    ]),
    klaus: bus([
      F('Excuse me. That is MY seat. I reserved it. On a TRAIN.', 'Entschuldigung. Das ist MEIN Platz. Reserviert. In einem ZUG.'),
      M('I am glued to it. In protest against the cancelled train.', 'Ich habe mich festgeklebt. Aus Protest gegen den ausgefallenen Zug.'),
      F('We are on the SAME side. I am protesting against the cancelled train too.', 'Wir sind auf DERSELBEN Seite. Ich protestiere auch gegen den ausgefallenen Zug.'),
      M('Then sit with me. There is glue for two.', 'Dann setzen Sie sich dazu. Der Kleber reicht für zwei.'),
      F('I do not SIT with people. I have them REMOVED. MANAGER!', 'Ich setze mich nicht DAZU. Ich lasse Leute ENTFERNEN. CHEF!'),
    ], (n) => [
      F('YOU again. Still glued to my seat. Different bus. SAME seat.', 'SIE schon wieder. Immer noch auf meinem Platz festgeklebt. Anderer Bus. GLEICHER Platz.'),
      M('They moved the seat over from the last bus. With me on it.', 'Die haben den Sitz aus dem letzten Bus hier eingebaut. Mit mir drauf.'),
      n === 2 ? F('You are not a passenger. You are FURNITURE.', 'Sie sind kein Fahrgast. Sie sind INVENTAR.')
        : F(`Bus number ${n}. You have been on every one. You are part of the FLEET now.`, `Bus Nummer ${n}. Sie waren in jedem. Sie gehören jetzt zum FUHRPARK.`),
      M('We shall not be moved.', 'Wir weichen nicht.'),
      F('Then I will move you. Personally. MANAGER, hold my bag!', 'Dann bewege ich Sie. Persönlich. CHEF, halten Sie meine Tasche!'),
    ]),
    steve: bus([
      F('Young man. Are you aware that you are SALTING this bus?', 'Junger Mann. Ist Ihnen klar, dass Sie diesen Bus VERSALZEN?'),
      M('bus has no wifi. this is a hostage situation', 'der bus hat kein wlan. das ist eine geiselnahme'),
      F('I have been without a train for three hours. Do you hear ME complaining?', 'Ich bin seit drei Stunden ohne Zug. Hören Sie MICH jammern?'),
      M('yes. the whole bus hears u. reported for noise', 'ja. der ganze bus hört dich. gemeldet wegen lärm'),
      F('YOU are reporting ME? I want to speak to your MOTHER.', 'Sie melden MICH? Ich will Ihre MUTTER sprechen.'),
    ], (n) => [
      F('YOU again. The salt shaker. I have written to your mother.', 'SIE schon wieder. Der Salzstreuer. Ich habe Ihrer Mutter geschrieben.'),
      M('she says im going pro. she says ur cringe', 'sie sagt ich werd profi. sie sagt du bist cringe'),
      n === 2 ? F('She did NOT. She says you have not been outside since Christmas.', 'Hat sie NICHT. Sie sagt, Sie waren seit Weihnachten nicht mehr draußen.')
        : F(`Bus number ${n}. Your mother and I have a group chat now.`, `Bus Nummer ${n}. Ihre Mutter und ich haben jetzt einen Gruppenchat.`),
      M('worst lobby ive ever been in', 'schlimmste lobby, in der ich je war'),
      F('MANAGER! Or his mother! Whoever gets here first!', 'CHEF! Oder seine Mutter! Wer zuerst da ist!'),
    ]),
    bunny: bus([
      F('Excuse me. Is that a CHOCOLATE BUNNY on a seat? Where are the staff?', 'Entschuldigung. Sitzt da ein SCHOKOHASE auf einem Platz? Wo ist das Personal?'),
      M('I am a passenger. I am going north. To my bonfire.', 'Ich bin Fahrgast. Ich fahre nach Norden. Zu meinem Feuer.'),
      F('You are melting into the upholstery. Food is not permitted on this bus.', 'Sie schmelzen ins Polster. Essen ist in diesem Bus nicht gestattet.'),
      M('I am not food. I am a seasonal figure.', 'Ich bin kein Essen. Ich bin eine Saisonfigur.'),
      F('Seasonal? Then you are last year\'s stock. MANAGER! There is a leftover on my seat!', 'Saisonal? Dann sind Sie Restposten vom letzten Jahr. CHEF! Auf meinem Platz liegt ein Restposten!'),
    ], (n) => [
      F('YOU again. The chocolate. Still on my seat. Softer than last time.', 'SIE schon wieder. Die Schokolade. Immer noch auf meinem Platz. Weicher als letztes Mal.'),
      M('The heating is on full. On these buses it is always on full.', 'Die Heizung läuft auf voll. In diesen Bussen läuft sie immer auf voll.'),
      n === 2 ? F('I asked them to turn it up. For you.', 'Ich habe sie hochdrehen lassen. Für Sie.')
        : F(`Bus number ${n}. I have had the heating turned up on every one.`, `Bus Nummer ${n}. Ich habe in jedem die Heizung hochdrehen lassen.`),
      M('Eleven months I wait, and then I spend my season on a bus with YOU.', 'Elf Monate warte ich, und dann verbringe ich meine Saison im Bus mit DIR.'),
      F('MANAGER! The same leftover as last time! And now it is RUNNING!', 'CHEF! Derselbe Restposten wie letztes Mal! Und jetzt LÄUFT er aus!'),
    ]),
  },

  // ---------------------------------------------------------------------------------------- Steve, on the diversion over the Christmas market
  steve: {
    bernd: say(
      F('lol a civil servant at a christmas market. bet u cant even jump', 'lol ein beamter auf nem weihnachtsmarkt. wetten du kannst nicht mal springen'),
      M('Jumping is not part of my job description.', 'Springen gehört nicht zu meinem Aufgabenbereich.'),
      F('ur input delay is like 6 weeks. ur lagging, old man', 'dein input delay ist so 6 wochen. du laggst, opa'),
      M('I am not lagging. I am processing.', 'Ich lagge nicht. Das ist Bearbeitungszeit.'),
      F('1v1. loser writes the report. gl hf. jk.', '1v1. der verlierer schreibt den bericht. gl hf. war ein witz.'),
    ),
    karen: say(
      F('oh no. the lady from the front yard. u asked for my manager mid-combo', 'oh nein. die frau aus dem vorgarten. du wolltest mitten in der combo meinen chef sprechen'),
      M('And I still want to. This market should be closed. It is MARCH.', 'Und das will ich immer noch. Dieser Markt müsste zu sein. Es ist MÄRZ.'),
      F('market never closes. its a live service. like me', 'der markt macht nie zu. live service. wie ich'),
      M('Then I want to speak to whoever runs the live service.', 'Dann will ich den Betreiber von diesem Live-Service sprechen.'),
      F('devs dont talk to players. 1v1. loser writes the 1 star review', 'die devs reden nicht mit spielern. 1v1. der verlierer schreibt die 1-stern-bewertung'),
    ),
    harry: say(
      F('the nft guy. last season u sold my clan a skin that doesnt exist', 'der nft-typ. letzte saison hast du meinem clan nen skin verkauft, den es nicht gibt'),
      M('It exists. On the blockchain. Just not in the game.', 'Den gibt es. Auf der Blockchain. Nur nicht im Spiel.'),
      F('rank 48,112 and u scammed me. now its personal', 'rang 48.112 und du hast mich abgezockt. jetzt ist es persönlich'),
      M('Your rank is in a downtrend, Steve. Buy the dip. Of yourself.', 'Dein Rang ist im Abwärtstrend, Steve. Kauf den Dip. Von dir selbst.'),
      F('1v1. if i win u refund the clan. if u win im reporting u anyway', '1v1. wenn ich gewinne, zahlst du dem clan alles zurück. wenn du gewinnst, melde ich dich trotzdem'),
    ),
    frostine: say(
      F('frostine. 2.1 million followers. all bought. cringe', 'frostine. 2,1 millionen follower. alle gekauft. cringe'),
      M('And how many watch YOUR stream, Steve?', 'Und wie viele gucken DEINEN Stream, Steve?'),
      F('eleven. nine are bots but i made them myself', 'elf. neun sind bots aber die hab ich selbst gemacht'),
      M('Handmade bots. Babe, that is actually so authentic. Collab?', 'Handgemachte Bots. Schatz, das ist echt so authentisch. Collab?'),
      F('no collab. 1v1. loser gets clipped', 'keine collab. 1v1. der verlierer wird geclippt'),
    ),
    klaus: say(
      F('yo is that guy afk or just glued', 'yo ist der afk oder nur festgeklebt'),
      M('Glued. To a mulled wine stall that has had its heaters on since November.', 'Festgeklebt. An einem Glühweinstand, der seit November durchheizt.'),
      F('camping one spot for 4 months. most toxic play ive ever seen. respect', '4 monate einen spot campen. das toxischste play, das ich je gesehen hab. respekt'),
      M('I do not quit. Not like some people.', 'Ich gebe nicht auf. Nicht wie manche Leute.'),
      F('i never quit. my router does. 1v1, glue guy', 'ich geb nie auf. mein router gibt auf. 1v1, klebe-klaus'),
    ),
    bunny: say(
      F('lol an easter bunny at the christmas event. wrong lobby', 'lol ein osterhase beim weihnachtsevent. falsche lobby'),
      M('It is March. Your Christmas event should have ended three months ago.', 'Es ist März. Euer Weihnachtsevent hätte vor drei Monaten enden müssen.'),
      F('extended. limited time event. limited to forever', 'verlängert. zeitlich begrenztes event. begrenzt auf für immer'),
      M('I get one weekend a year. ONE.', 'Ich krieg ein Wochenende im Jahr. EINS.'),
      F('skill issue. 1v1, bunny. loser hides the eggs', 'skill issue. 1v1, hase. der verlierer versteckt die eier'),
    ),
  },

  // ---------------------------------------------------------------------------------------- Klaus, glued to the road you walk on
  klaus: {
    bernd: say(
      F('Stop! This road is closed. For the climate. And I am glued, so it stays closed.', 'Halt! Die Straße ist gesperrt. Fürs Klima. Und ich klebe, also bleibt sie gesperrt.'),
      M('Blocking a road is a special use. Do you have a permit?', 'Eine Straßenblockade ist eine Sondernutzung. Haben Sie eine Erlaubnis?'),
      F('I applied. You lost the form.', 'Beantragt. Sie haben das Formular verloren.'),
      M('Then I will wait until you come loose. I have time. I have a pension.', 'Dann warte ich, bis Sie sich lösen. Ich habe Zeit. Ich habe eine Pension.'),
      F('I have glue. Let us see who gives up first.', 'Ich habe Kleber. Mal sehen, wer zuerst aufgibt.'),
    ),
    karen: say(
      F('Stop! This road is closed. For the climate. Sorry for the inconvenience.', 'Halt! Die Straße ist gesperrt. Fürs Klima. Entschuldigen Sie die Unannehmlichkeiten.'),
      M('I am WALKING. On FOOT. Through MUD. I want to speak to your manager.', 'Ich gehe ZU FUSS. Durch MATSCH. Ich will Ihren Vorgesetzten sprechen.'),
      F('We do not have managers. We are a movement.', 'Wir haben keine Vorgesetzten. Wir sind eine Bewegung.'),
      M('A movement? You have not moved in three hours.', 'Eine Bewegung? Sie haben sich seit drei Stunden nicht bewegt.'),
      F('…okay, that one hurt. I am still not letting you through.', '… okay, das saß. Durchlassen tu ich Sie trotzdem nicht.'),
    ),
    harry: say(
      F('Stop! Road closed. For the climate. Oh no. The crypto guy.', 'Halt! Straße gesperrt. Fürs Klima. Ach nee. Der Krypto-Typ.'),
      M('I\'ll buy your spot. Name your price in $COAL.', 'Ich kauf dir den Platz ab. Nenn deinen Preis in $KOHLE.'),
      F('Coal? You want to pay a climate activist in COAL?', 'Kohle? Du willst einen Klimaaktivisten in KOHLE bezahlen?'),
      M('Digital coal. Nothing burns. Well. The servers a bit.', 'Digitale Kohle. Da brennt nichts. Na ja. Die Server ein bisschen.'),
      F('Some people have diamond hands, Harry. Mine are glued.', 'Manche haben Diamanthände, Harry. Meine kleben.'),
    ),
    frostine: say(
      F('Stop! This road is closed. For the climate. And please do not film me.', 'Halt! Die Straße ist gesperrt. Fürs Klima. Und bitte nicht filmen.'),
      M('OMG, a blockade! Chat, activism content! Can you look a bit more desperate?', 'OMG, eine Blockade! Chat, Aktivismus-Content! Kannst du ein bisschen verzweifelter gucken?'),
      F('I have been glued here since six in the morning. This IS my face.', 'Ich klebe hier seit sechs Uhr früh. Das IST mein Gesicht.'),
      M('Perfect. Hold that. And maybe hold this product too?', 'Perfekt. So bleiben. Und vielleicht noch dieses Produkt halten?'),
      F('My hands are glued, the answer is no, and your ring light is warming the road.', 'Meine Hände kleben, die Antwort ist nein, und dein Ringlicht heizt die Straße auf.'),
    ),
    steve: say(
      F('Stop! This road is closed. For the climate. And for salt shakers in particular.', 'Halt! Die Straße ist gesperrt. Fürs Klima. Und für Salzstreuer ganz besonders.'),
      M('first time outside in 2 years and theres a blockade. outside is trash', 'zum ersten mal seit 2 jahren draußen und dann ne blockade. draußen ist müll'),
      F('And you are dripping salt on the road. Road salt kills the trees along it.', 'Und du streust Salz auf die Straße. Streusalz macht die Straßenbäume kaputt.'),
      M('lag switch. im already past u', 'lag switch. ich bin schon an dir vorbei'),
      F('You are not. Trust me. I know what standing still looks like.', 'Bist du nicht. Glaub mir. Ich weiß, wie Stillstand aussieht.'),
    ),
    bunny: say(
      F('Stop! This road is closed. For the climate. Even for the Easter Bunny.', 'Halt! Die Straße ist gesperrt. Fürs Klima. Auch für den Osterhasen.'),
      M('Out of my way. It is March. It is MY season.', 'Aus dem Weg. Es ist März. Das ist MEINE Saison.'),
      F('Spring comes earlier every year. You know that is not good news, right?', 'Der Frühling kommt jedes Jahr früher. Du weißt, dass das keine gute Nachricht ist?'),
      M('Warmer spring, longer season. Sounds great to me.', 'Wärmerer Frühling, längere Saison. Klingt doch super.'),
      F('You are made of chocolate, Harald. Think about it. I will wait here. I am glued.', 'Du bist aus Schokolade, Harald. Denk mal drüber nach. Ich warte hier. Ich klebe.'),
    ),
  },
};
