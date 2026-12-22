// Two languages. Texts are written as { en, de } next to the things they belong to; t() picks one.
import { save } from './save.ts';

export interface T { en: string; de: string }
export const t = (x: T | string): string => (typeof x === 'string' ? x : x[save.settings.lang] || x.en);
export const tr = (en: string, de: string): T => ({ en, de });
export const pickOne = <X>(a: readonly X[]): X => a[Math.floor(Math.random() * a.length)];
/** a text that can be shown again in the other language after a switch: fixed, in both languages, or made fresh each time */
export type Txt = string | T | (() => string);
export const txt = (x: Txt): string => (typeof x === 'function' ? x() : t(x));
