import type { TextSegment } from "@/features/policy/types";
import { normalizeText } from "@/features/policy/normalize-text";

// Split only after sentence punctuation. Splitting after Korean endings such
// as "다" or "요" cut words like "바다" or "필요" mid-phrase and hid policy
// terms that crossed the cut.
const sentenceBreak = /(?<=[.!?。！？…])\s+/g;

/**
 * Splits text into sentence segments. Each segment records its real line
 * number and where it starts in `text` (`textOffset`), so a match inside a
 * segment can be mapped back to the original text, e.g. to apply a
 * replacement suggestion.
 */
export function splitTextIntoSegments({
  reviewJobId,
  source,
  text,
}: {
  reviewJobId: string;
  source: "pasted_text" | "image_ocr";
  text: string;
}) {
  const segments: TextSegment[] = [];
  let sentenceIndex = 0;
  let lineStart = 0;

  text.split("\n").forEach((rawLine, lineIndex) => {
    const lineOffset = lineStart;
    lineStart += rawLine.length + 1;

    getSentenceRanges(rawLine).forEach(({ end, start }) => {
      sentenceIndex += 1;
      const sentence = rawLine.slice(start, end);

      segments.push({
        id: `${reviewJobId}-${source}-${lineIndex + 1}-${sentenceIndex}`,
        lineNumber: lineIndex + 1,
        normalizedText: normalizeText(sentence),
        reviewJobId,
        sentenceIndex,
        source,
        text: sentence,
        textOffset: lineOffset + start,
      });
    });
  });

  return segments;
}

function getSentenceRanges(line: string) {
  const ranges: Array<{ end: number; start: number }> = [];
  let cursor = 0;

  const pushTrimmed = (start: number, end: number) => {
    const slice = line.slice(start, end);
    const leading = slice.length - slice.trimStart().length;
    const trimmed = slice.trim();

    if (trimmed) {
      ranges.push({
        end: start + leading + trimmed.length,
        start: start + leading,
      });
    }
  };

  for (const match of line.matchAll(sentenceBreak)) {
    pushTrimmed(cursor, match.index);
    cursor = match.index + match[0].length;
  }

  pushTrimmed(cursor, line.length);
  return ranges;
}
