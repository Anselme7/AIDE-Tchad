import fr from './fr.json';
import en from './en.json';
import ar from './ar.json';
import type { Locale } from './config';

export type Dict = typeof fr;
const dicts: Record<Locale, Dict> = { fr, en: en as unknown as Dict, ar: ar as unknown as Dict };
export const getDict = (l: Locale): Dict => dicts[l];
