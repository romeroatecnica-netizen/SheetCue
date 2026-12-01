import type {LangCode} from '../config/seo';
import type {TranslationBundle} from './types';
import {LOCALES_PART_1} from './localesPart1';
import {LOCALES_PART_2} from './localesPart2';

export const TRANSLATIONS: Record<LangCode, TranslationBundle> = {
  ...LOCALES_PART_1,
  ...LOCALES_PART_2,
};

export type {TranslationBundle};
