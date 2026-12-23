/**
 * Normalize Persian, Arabic and Latin text before local catalog matching.
 * Keep word boundaries readable while treating Arabic-script variants,
 * presentation marks and both Arabic numeral systems consistently.
 */
export function normalizeSearchText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (digit) => {
      const codePoint = digit.codePointAt(0) ?? 0;
      const zero = codePoint >= 0x06f0 && codePoint <= 0x06f9 ? 0x06f0 : 0x0660;
      return String(codePoint - zero);
    })
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\u200C\u200D]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fa-IR");
}
