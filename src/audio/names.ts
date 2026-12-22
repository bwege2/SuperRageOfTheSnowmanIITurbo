// Names of all sounds. The sound designer delivers them, the game plays them by name.
// Files are listed in public/audio/sfx.json and public/audio/music.json.

export const SFX = [
  // swings (airy, short, no impact)
  'whoosh_light', 'whoosh_heavy', 'whoosh_blade', 'whoosh_huge',
  // impacts: every hit plays one of these plus `snow_chunk`
  'hit_light', 'hit_medium', 'hit_heavy', 'hit_slice', 'hit_saw', 'hit_bonk', 'hit_slap', 'hit_bat', 'hit_squeak',
  'hit_tree', 'hit_boing', 'hit_electric', 'hit_fire', 'hit_stab', 'counter', 'punish',
  'block_light', 'block_heavy', 'parry', 'perfect_parry', 'armor', 'guard_break',
  'throw_grab', 'throw_tech', 'throw_slam',
  // movement
  'jump', 'double_jump', 'land', 'dash', 'backdash', 'roll_loop', 'knockdown', 'wall_splat', 'ground_bounce', 'getup',
  'wheels_rev', 'spring_boing', 'chair_spin', 'vacuum_loop', 'tracks_loop',
  // snow
  'snow_chunk', 'snow_pickup', 'snowball_throw', 'snowball_charge', 'snowball_hit', 'snowball_big_roll',
  // parts
  'saw_start', 'saw_idle', 'saw_rev', 'laser_charge', 'laser_beam', 'gatling', 'fire_breath', 'rocket_ignite',
  'rocket_fly', 'tesla_charge', 'tesla_zap', 'firework_launch', 'firework_burst', 'explosion', 'gift_throw', 'gift_open',
  'elf_launch', 'elf_run', 'scarf_copter', 'pan_stance', 'pan_counter', 'cane_hook', 'bell',
  // system
  'impact_charge', 'impact_hit', 'rush', 'ex', 'super_flash', 'super_hit', 'super_ready', 'burnout', 'burnout_end',
  'rage_on', 'low_health', 'ko', 'ko_boom', 'slowmo_in', 'slowmo_out', 'time_warning', 'round_start',
  // crowd
  'crowd_cheer', 'crowd_gasp', 'crowd_boo', 'crowd_laugh', 'crowd_loop',
  // comedy and bosses
  'rimshot', 'sad_trombone', 'record_scratch', 'airhorn', 'burp', 'gulp', 'melt', 'salt_spray', 'modem', 'glitch',
  'whistle', 'stamp', 'camera_shutter', 'phone_ding', 'sleigh_bells', 'chimney_drop', 'egg_throw', 'egg_splat',
  'bunny_hop', 'nose_pop', 'sun_flare', 'sun_hum', 'jet_flyby', 'whip', 'cash_register', 'printer', 'scream',
  'glue_stretch', 'money_up', 'money_down', 'snore', 'bite',
  // menu
  'ui_move', 'ui_select', 'ui_back', 'ui_deny', 'ui_buy', 'ui_equip', 'ui_coal', 'ui_tick', 'ui_perk', 'ui_unlock',
  'ui_start', 'ui_page',
  // part 2: spring birds and the VHS tape of the cold open, the coin of the 1991 cabinet in the Easter market
  'bird', 'tape_rewind', 'tape_play', 'coin_drop',
] as const;
export type SfxName = (typeof SFX)[number];

/** Voices without words (grunts, shouts, gibberish). */
export const VOICE_SETS = ['snowman', 'tiny', 'huge', 'karen', 'robot', 'steve', 'guenther', 'bunny', 'santa', 'sun', 'ruprecht'] as const;
export type VoiceSet = (typeof VOICE_SETS)[number];
export const VOICE_LINES = ['effort_light', 'effort_heavy', 'hurt_light', 'hurt_heavy', 'ko', 'laugh', 'taunt', 'super', 'talk'] as const;
export type VoiceLine = (typeof VOICE_LINES)[number];

/** Announcer with words. */
export const ANNOUNCER = {
  round_1: 'Round one!', round_2: 'Round two!', round_final: 'Final round!', fight: 'Fight!', ready: 'Ready?',
  ko: 'K. O.!', double_ko: 'Double K. O.!', perfect: 'Perfect!', time_up: 'Time up!', you_win: 'You win!',
  you_lose: 'You have melted.', draw: 'Draw!', punish: 'Punish!', counter: 'Counter!', rage: 'RAGE!',
  meltdown: 'Meltdown!', boss: 'Boss fight!', challenger: 'A new challenger appears!', new_record: 'New record!',
  combo_good: 'Cool!', combo_great: 'Ice cold!', combo_insane: 'Absolute zero!', title: 'Rage of the Snowman!',
  shop: 'Everything must go!', player_1: 'Player one wins!', player_2: 'Player two wins!', bonk: 'Bonk!', toasty: 'Frosty!',
} as const;
export type AnnouncerLine = keyof typeof ANNOUNCER;

export const MUSIC = ['title', 'shop', 'yard', 'market', 'factory', 'summit', 'boss', 'sun', 'ruprecht', 'training', 'victory', 'gameover', 'pylon'] as const;
export type MusicName = (typeof MUSIC)[number];

export interface SfxManifest {
  /** name -> variants; `gain` 1 = normal, `pitch` = random pitch range (0.06 = +-6 %) */
  sfx: Record<string, { files: string[]; gain?: number; pitch?: number; loop?: boolean; loopStart?: number; loopEnd?: number }>;
  voices: Record<string, Record<string, { files: string[]; gain?: number; pitch?: number }>>;
  announcer: Record<string, { files: string[]; gain?: number }>;
}
export interface MusicManifest {
  [name: string]: { file: string; /** seconds in the file */ loopStart?: number; loopEnd?: number; bpm: number; gain?: number };
}
