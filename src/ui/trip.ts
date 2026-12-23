// The trip north as a sequence of screens: map -> fight -> win quote -> presents -> event -> boss dialogue -> boss -> map ...
// The trip lives in the save game, so it can be left at any screen and continued from the menu.
import { audio } from '../audio/engine.ts';
import { Cpu } from '../game/ai.ts';
import { t, tr } from '../game/lang.ts';
import { opponent } from '../game/opponents.ts';
import type { Perk } from '../game/perks.ts';
import type { Run } from '../game/run.ts';
import { CELLS, unlocked } from '../game/roster.ts';
import { persist, save } from '../game/save.ts';
import { airfieldReward, canContinue, fightPlan, lost, newTrip, offers, options, placeNow, playerDef, rewards, settle, slushDue, slushIn, slushLost, startRage, stopNow, takePerk, travel, won, type FightPlan, type Leg, type Option, type StopTag, type Trip } from '../game/trip.ts';
import { MATSCH } from '../game/matsch.ts';
import { slushBanner, slushBeaten, slushWon } from './matsch.ts';
import type { World } from '../sim/types.ts';
import { perkIcons } from './arena.ts';
import { app } from './app.ts';
import { FightMode } from './fightMode.ts';
import { award, awardHeld } from './medals.ts';
import { Human } from './players.ts';
import { ownPortrait } from './ownPortrait.ts';
import { challengerBanner, challengerDuel, challengerPressed } from './challenger.ts';
import { mapScreen, dateOf, type MapMode } from './screens/map.ts';
import { menuScreen } from './screens/menu.ts';
import { pauseScreen } from './screens/pause.ts';
import { perkScreen } from './screens/perk.ts';
import { continueScreen, dialogueScreen, endingScreen, eventScreen, quoteScreen, springScreen, tonnes, travellerScreen } from './screens/tripScreens.ts';

const TAGS: Record<StopTag, ReturnType<typeof tr>> = {
  road: tr('ON THE ROAD', 'UNTERWEGS'), blockade: tr('ROAD BLOCKED', 'STRASSENBLOCKADE'), sev: tr('RAIL REPLACEMENT BUS', 'SCHIENENERSATZVERKEHR'), diversion: tr('DIVERSION', 'UMLEITUNG'), icecream: tr('ICE-CREAM PARLOUR', 'EISDIELE'),
  slush: tr('A CHALLENGER DRIPS IN', 'EIN HERAUSFORDERER TROPFT HEREIN'),
};

export class Journey {
  readonly trip: Trip;
  constructor(trip: Trip) { this.trip = trip; }
  /** the select screen of the trip, then the map */
  static start(): void {
    const s = travellerScreen((who) => { app.close(s); const j = new Journey(newTrip(save, who)); j.keep(); void j.previously(true); }, () => { audio.sfx('ui_back'); app.close(s); });
    app.push(s);
  }
  /** the cold open "Previously, on Rage of the Snowman", then the map; `first`: only if it has never been seen */
  async previously(first = false): Promise<void> {
    const pv = await import('./previously.ts');
    if (first && pv.previouslySeen()) { await app.go(() => this.map('intro')); return; }
    await app.go(() => pv.previously(() => void app.go(() => this.map('intro'))));
  }
  /** back into the trip that is under way */
  static resume(): void { if (save.trip) void new Journey(save.trip).next(); }
  private keep(): void { save.trip = this.trip; persist(); }
  /** the rival or boss whose whole dialogue has been heard and who has not been beaten yet */
  private met: string | null = null;
  /** the grey banner of the secret fight has been shown (a second player who cuts in does not see it again) */
  private dripped = false;

  /** whatever comes next: the next stop of this place, the map, or the end */
  async next(): Promise<void> {
    const t0 = this.trip;
    if (t0.done === 'won') return this.finish();
    if (t0.done) return this.over();
    let s = stopNow(t0);
    if (!s) return app.go(() => this.map('choose'));
    const ev = s.event;
    if (s.kind === 'event') return app.go(() => { app.setMode(null); void audio.music(ev === 'shop' ? 'ruprecht' : 'shop', 0.4); return eventScreen(t0, ev!, (o) => { this.keep(); void (o?.bonus ? this.bonus() : this.next()); }, () => this.pause()); });
    // the secret: no continue so far and the last fight before the bonfire is next. Matsch drips in first
    if (slushDue(t0)) { slushIn(t0); this.keep(); s = stopNow(t0)!; }
    if (s.tag === 'slush' && !this.dripped) { this.dripped = true; return app.go(() => { app.setMode(null); return slushBanner(() => void this.next()); }); }
    const plan = fightPlan(t0);
    // a foe met just before (a continue, a challenger in between) only says the last word again; so does Steve on the
    // second and every later diversion of a trip (Karen on the bus has lines for meeting again, he has one talk)
    const again = this.met === plan.foe || (s.tag === 'diversion' && t0.legs.filter((l) => l.news.some((n) => n.id === 'diversion')).length > 1);
    if (plan.boss || plan.rival) return app.go(() => { app.setMode(null); void audio.music(plan.boss ? 'boss' : 'market', 0.3); return dialogueScreen(t0, plan.foe, plan.boss, s.tag ? t(TAGS[s.tag]) : null, () => { this.met = plan.foe; void this.fight(plan); }, again); });
    return this.fight(plan);
  }

  map(mode: MapMode) {
    app.setMode(null); void audio.music('title', 0.6);
    const opts: Option[] = mode === 'choose' ? options(this.trip) : [];
    return mapScreen(this.trip, mode, { choose: (o) => this.go(o), go: () => void this.next(), back: () => this.pause(), previously: () => void this.previously() }, opts);
  }
  private go(o: Option): Leg { const leg = travel(this.trip, o); this.keep(); return leg; }

  /** the menu of a screen between the fights: leave (saved) or give up */
  private pause(): void {
    app.ask(t(tr('Pause', 'Pause')), t(tr(`The trip is saved. ${dateOf(this.trip.day)}, ${t(placeNow(this.trip).name)}.`, `Die Reise ist gespeichert. ${dateOf(this.trip.day)}, ${t(placeNow(this.trip).name)}.`)), [
      [t(tr('Go on', 'Weiter')), () => {}],
      [t(tr('Save and quit', 'Speichern und beenden')), () => { this.keep(); void app.go(() => menuScreen()); }],
      [t(tr('Give up the trip', 'Reise abbrechen')), () => { this.trip.done = 'quit'; award({ event: 'giveup' }); void this.over(); }],
    ]);
  }

  private async fight(plan: FightPlan): Promise<void> {
    const tr0 = this.trip, s = stopNow(tr0)!, place = placeNow(tr0);
    await app.go(async () => {
      const a = playerDef(save, tr0), lv = plan.level;
      const m = await FightMode.create({
        defs: [a, plan.def], info: [{ name: tr0.who === 'own' ? tr('YOU', 'DU') : opponent(tr0.who).name, title: tr0.who === 'own' ? tr('On the way north', 'Auf dem Weg nach Norden') : opponent(tr0.who).title, perks: perkIcons(tr0.perks) }, { name: plan.o.name, title: plan.o.title }],
        stage: plan.stage, music: plan.music, foe: plan.o, boss: plan.boss, voices: [tr0.who === 'own' ? 'snowman' : opponent(tr0.who).voice, plan.o.voice],
        heat: plan.foe === 'sun' ? 1 : Math.min(0.8, tr0.co2 / 4), opts: plan.opts, start: [{ hp: a.maxHp * tr0.mass, rage: startRage(tr0) }, {}], intro: plan.boss || plan.rival ? 'short' : 'story',
        // a function, so that a change of language in the pause menu reaches the place and the date as well
        tag: ((day) => () => `${s.tag ? t(TAGS[s.tag]) : t(place.name)} · ${dateOf(day)}`)(tr0.day),
        sources: () => [new Human(), new Cpu(1, lv, plan.style, tr0.seed + tr0.place * 101 + tr0.at * 17 + tr0.continues * 7)],
        onEnd: (w, fm) => this.end(plan, w, fm),
        onTick: (w, fm) => { if (!this.duel && fm.started && !fm.paused && w.phase !== 'over' && app.top === fm.screen && challengerPressed()) this.challenge(plan, fm); },
        onPause: (fm) => app.push(pauseScreen(fm, { quit: tr('Save and quit', 'Speichern und beenden'), onQuit: () => { this.keep(); void app.go(() => menuScreen()); }, defs: fm.o.defs })),
      });
      return m.screen;
    });
  }
  /** the airfield: the bonus stage with the traveller, his presents and his Rage (the jet does not hit back, so the mass
   *  is full: a time-up is never lost on points). It pays coal and takes CO₂ off the trip; the event is already over,
   *  so whoever leaves in the middle simply walks on */
  private async bonus(): Promise<void> {
    const tr0 = this.trip, place = placeNow(tr0), a = playerDef(save, tr0);
    const { bonusStage } = await import('./bonus.ts');
    await bonusStage({
      def: a, voice: tr0.who === 'own' ? 'snowman' : opponent(tr0.who).voice, start: { rage: startRage(tr0) }, seed: tr0.seed + tr0.place * 31,
      info: { name: tr0.who === 'own' ? tr('YOU', 'DU') : opponent(tr0.who).name, title: tr0.who === 'own' ? tr('On the way north', 'Auf dem Weg nach Norden') : opponent(tr0.who).title, perks: perkIcons(tr0.perks) },
      tag: ((day) => () => `${t(tr('AIRFIELD', 'FLUGPLATZ'))} · ${t(place.name)} · ${dateOf(day)}`)(tr0.day),
      reward: (r) => {
        const got = airfieldReward(tr0, r); this.keep();
        return { lines: [[tr('Coal', 'Kohle'), `+${got.coal}`], [tr('CO₂ of the trip', 'CO₂ der Reise'), got.co2 > 0 ? `−${tonnes(got.co2, 2)} t` : t(tr('was zero already', 'war schon null'))]] };
      },
      done: () => { this.keep(); void this.next(); },
      quit: tr('Walk on', 'Weitergehen'),
    });
  }
  /** a second player wants in: the banner, the challenger picks somebody, one round, then this fight from the start */
  private duel = false;
  private challenge(plan: FightPlan, m: FightMode): void {
    this.duel = true; m.pause(true);
    const banner = challengerBanner(() => {
      app.close(banner);
      const pick = travellerScreen((p2) => void challengerDuel(this.trip.who, p2, plan.stage, plan.opts, () => { this.duel = false; void this.next(); }),
        () => { app.close(pick); m.pause(false); this.duel = false; }, [tr('CHALLENGER, CHOOSE!', 'HERAUSFORDERER, WÄHLE!'), tr('One round. The trip waits. Player 2 picks with the arrows of their own controller.', 'Eine Runde. Die Reise wartet. Spieler 2 wählt mit den Pfeilen seines Controllers.')]);
      app.push(pick);
    });
    app.push(banner);
  }
  private end(plan: FightPlan, w: World, m: FightMode): void {
    const tr0 = this.trip, win = w.winner === 0;
    award({ w, me: 0, foe: plan.foe, boss: plan.boss, won: win, mode: 'arena', trip: tr0 });
    if (!win) { this.lose(plan, w, m.photo); return; }
    this.met = null;
    const list = rewards(tr0, w), got = list.reduce((a, x) => a + x.coal, 0), fresh = plan.foe === MATSCH && !save.beaten.includes(MATSCH);
    if (!save.beaten.includes(plan.foe)) {
      const before = unlocked(plan.foe, save.beaten); save.beaten.push(plan.foe);
      if (!before && (CELLS as readonly string[]).includes(plan.foe) && unlocked(plan.foe, save.beaten)) app.toast('versus', t(tr('New fighter', 'Neuer Kämpfer')), t(tr(`${t(plan.o.name)} can now be played.`, `${t(plan.o.name)} ist jetzt spielbar.`)));
    }
    won(tr0, w, got); this.keep(); void audio.music('victory', 0.2);
    const photo = m.photo;
    const quote = () => void app.go(() => quoteScreen(tr0.who, photo, () => {
      if (tr0.done) { void this.next(); return; }
      // presents, over the stage the fight was on
      const r = { perks: tr0.perks, mass: tr0.mass, at: 0, nodes: [{ boss: stopNow(tr0)?.kind === 'boss' }] } as unknown as Run;
      void app.go(() => perkScreen(list, got, offers(tr0), r, (p: Perk) => { takePerk(tr0, p, save); this.keep(); void this.next(); }, photo));
    }));
    // the secret fight: the unlock (or, beaten again, a shrug) before the usual win quote and presents
    if (plan.tag === 'slush') { void app.go(() => { app.setMode(null); return slushBeaten(fresh, quote); }); return; }
    quote();
  }
  private lose(plan: FightPlan, w: World, photo: HTMLCanvasElement | null): void {
    const tr0 = this.trip;
    // Matsch won: a secret never punishes. No continue, no day; the trip goes on with the fight that was next
    if (plan.tag === 'slush') { slushLost(tr0, w); this.keep(); void audio.music('gameover', 0.2); void app.go(() => { app.setMode(null); return slushWon(photo, () => void this.next()); }); return; }
    if (!canContinue(tr0)) { lost(tr0, w); tr0.done = 'spring'; this.keep(); void this.over(); return; }
    void audio.music('gameover', 0.2);
    void app.go(() => continueScreen(tr0, plan.foe, photo, () => { lost(tr0, w); this.keep(); void this.next(); }, () => { lost(tr0, w); tr0.done = 'quit'; this.keep(); void this.over(); }));
  }

  /** at the Easter bonfire: the ending of the character */
  private async finish(): Promise<void> {
    // the trophies of the arrival wait for the ending's stats and sit under them, off the drawn scene
    const tr0 = this.trip, coal = settle(save, tr0); persist(); const medals = awardHeld({ trip: tr0 });
    void audio.music('victory', 0.3);
    await app.go(async () => {
      // every traveller gets a drawn scene of his own ending (tripScreens), no 3D stage behind it; the own snowman is
      // photographed with the parts he really wears, behind the wipe
      app.setMode(null);
      const pic = tr0.who === 'own' ? await ownPortrait(save.loadout) : null;
      return endingScreen(tr0, coal, () => void app.go(() => menuScreen()), pic, medals);
    });
  }
  /** spring came first, or the player gave up */
  private async over(): Promise<void> {
    const tr0 = this.trip, coal = settle(save, tr0); persist();
    void audio.music('gameover', 0.3);
    await app.go(() => { app.setMode(null); return springScreen(tr0, coal, () => { void app.go(() => menuScreen()).then(() => Journey.start()); }, () => void app.go(() => menuScreen())); });
  }
}
