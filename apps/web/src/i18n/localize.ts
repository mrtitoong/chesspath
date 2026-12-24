// data/schemas/common.schema.json#/$defs/LocalizedText: vi required, en optional.
export interface LocalizedText {
  vi: string;
  en?: string;
}

// TDD §10: changing language must not need a code change (lang = i18n.language).
export function localize(
  text: LocalizedText | undefined,
  lang: string,
): string | undefined {
  return text && (text[lang as keyof LocalizedText] ?? text.vi);
}
