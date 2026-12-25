import type { Language } from "./types";

export const BUILTIN_LANGUAGES: Language[] = [
  { code: "sv", name: "Swedish", nativeName: "Svenska", emoji: "🇸🇪", ttsLang: "sv-SE", builtin: true },
  { code: "en", name: "English", nativeName: "English", emoji: "🇬🇧", ttsLang: "en-GB", builtin: true },
  { code: "de", name: "German", nativeName: "Deutsch", emoji: "🇩🇪", ttsLang: "de-DE", builtin: true },
  { code: "nl", name: "Dutch", nativeName: "Nederlands", emoji: "🇳🇱", ttsLang: "nl-NL", builtin: true },
  { code: "es", name: "Spanish", nativeName: "Español", emoji: "🇪🇸", ttsLang: "es-ES", builtin: true },
  {
    code: "cmn",
    name: "Mandarin",
    nativeName: "普通话",
    emoji: "🇨🇳",
    ttsLang: "zh-CN",
    romanization: "Pinyin",
    builtin: true,
  },
  {
    code: "yue",
    name: "Cantonese",
    nativeName: "廣東話",
    emoji: "🇭🇰",
    ttsLang: "zh-HK",
    romanization: "Jyutping",
    builtin: true,
  },
  {
    code: "hnm",
    name: "Hainanese",
    nativeName: "海南话",
    emoji: "🌴",
    romanization: "Romanization",
    builtin: true,
  },
];

export const DEFAULT_SOURCE_LANG = "sv";
export const DEFAULT_TARGET_LANG = "hnm";

const UNKNOWN: Language = { code: "?", name: "Unknown", emoji: "🏳️" };

export function allLanguages(custom: Language[]): Language[] {
  return [...BUILTIN_LANGUAGES, ...custom];
}

export function findLanguage(custom: Language[], code: string): Language {
  return allLanguages(custom).find((l) => l.code === code) ?? { ...UNKNOWN, code };
}
