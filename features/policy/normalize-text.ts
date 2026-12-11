export function normalizeText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("ko-KR");
}

export function normalizeForLooseMatch(value: string) {
  return normalizeText(value).replace(/\s+/g, "");
}

export type NormalizedIndex = {
  /** Original-text end offset (exclusive) for each UTF-16 unit of `value`. */
  ends: number[];
  /** Original-text start offset for each UTF-16 unit of `value`. */
  starts: number[];
  value: string;
};

/**
 * Normalizes text the same way as `normalizeText` (or `normalizeForLooseMatch`
 * when `removeSpaces` is set) while remembering where every normalized
 * character came from, so a match found in normalized text can be mapped back
 * to an exact range of the original text for highlighting.
 */
export function buildNormalizedIndex(
  text: string,
  { removeSpaces = false }: { removeSpaces?: boolean } = {},
): NormalizedIndex {
  let value = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let pendingSpaceAt = -1;
  let offset = 0;

  for (const char of text) {
    const charStart = offset;
    offset += char.length;

    if (/\s/u.test(char)) {
      if (value.length > 0 && pendingSpaceAt < 0) {
        pendingSpaceAt = charStart;
      }
      continue;
    }

    if (pendingSpaceAt >= 0 && !removeSpaces) {
      value += " ";
      starts.push(pendingSpaceAt);
      ends.push(charStart);
    }
    pendingSpaceAt = -1;

    const normalized = char.normalize("NFKC").toLocaleLowerCase("ko-KR");

    for (let unit = 0; unit < normalized.length; unit += 1) {
      value += normalized[unit];
      starts.push(charStart);
      ends.push(offset);
    }
  }

  return { ends, starts, value };
}
