import {
  buildNormalizedIndex,
  normalizeForLooseMatch,
  normalizeText,
} from "@/features/policy/normalize-text";
import type {
  PolicyFilterInput,
  PolicyFilterResult,
  PolicyFinding,
  PolicyTerm,
  Severity,
} from "@/features/policy/types";

const MAX_MATCHES_PER_TERM = 20;
const MAX_REGEX_PATTERN_LENGTH = 200;

const severityRank: Record<Severity, number> = {
  critical: 3,
  high: 2,
  low: 0,
  medium: 1,
};

type MatchRange = {
  end: number;
  start: number;
};

type MatchCandidate = {
  range: MatchRange;
  term: PolicyTerm;
};

export function runPolicyFilter(input: PolicyFilterInput): PolicyFilterResult {
  const activeTerms = input.policyTerms.filter(
    (term) => term.enabled && term.term.trim(),
  );
  const findings: PolicyFinding[] = [];
  const createdAt = new Date().toISOString();

  input.textSegments.forEach((segment) => {
    const candidates = activeTerms.flatMap((term) =>
      findTermMatches(segment.text, term).map((range) => ({ range, term })),
    );

    removeContainedMatches(candidates).forEach(({ range, term }) => {
      const matchedText = segment.text.slice(range.start, range.end);

      findings.push({
        category: term.category,
        confidence:
          input.source === "image_ocr" ? segment.confidence : undefined,
        createdAt,
        highlightedText: `${segment.text.slice(0, range.start)}<mark>${matchedText}</mark>${segment.text.slice(range.end)}`,
        id: `${segment.id}-${term.id}-${range.start}`,
        imageId: segment.imageId,
        lineNumber: segment.lineNumber,
        matchEnd: range.end,
        matchStart: range.start,
        matchedTerm: term.matchType === "regex" ? matchedText : term.term,
        originalText: segment.text,
        policyTermId: term.id,
        reason: term.reason,
        regionId: segment.regionId,
        replacementSuggestion: term.replacementSuggestion,
        reviewJobId: input.reviewJobId,
        segmentId: segment.id,
        sentenceIndex: segment.sentenceIndex,
        severity: term.severity,
        source: input.source,
      });
    });
  });

  return { findings };
}

export function findTermMatches(
  text: string,
  term: Pick<PolicyTerm, "matchType" | "term">,
): MatchRange[] {
  if (term.matchType === "regex") {
    return findRegexMatches(text, term.term);
  }

  const removeSpaces = term.matchType === "normalized";
  const index = buildNormalizedIndex(text, { removeSpaces });
  const needle = removeSpaces
    ? normalizeForLooseMatch(term.term)
    : normalizeText(term.term);

  if (!needle) {
    return [];
  }

  const ranges: MatchRange[] = [];
  let from = 0;

  while (ranges.length < MAX_MATCHES_PER_TERM) {
    const at = index.value.indexOf(needle, from);

    if (at < 0) {
      break;
    }

    const endAt = at + needle.length;

    if (term.matchType !== "exact" || isStandalone(index.value, at, endAt)) {
      ranges.push({ end: index.ends[endAt - 1], start: index.starts[at] });
    }

    from = endAt;
  }

  return ranges;
}

function findRegexMatches(text: string, pattern: string): MatchRange[] {
  if (pattern.length > MAX_REGEX_PATTERN_LENGTH) {
    return [];
  }

  let regex: RegExp;

  try {
    regex = new RegExp(pattern, "giu");
  } catch {
    return [];
  }

  const ranges: MatchRange[] = [];

  for (const match of text.matchAll(regex)) {
    if (!match[0] || match.index === undefined) {
      continue;
    }

    ranges.push({ end: match.index + match[0].length, start: match.index });

    if (ranges.length >= MAX_MATCHES_PER_TERM) {
      break;
    }
  }

  return ranges;
}

/** `exact` matches only when the term is not glued to other letters or digits. */
function isStandalone(value: string, start: number, end: number) {
  const wordCharacter = /[\p{L}\p{N}]/u;

  return (
    !wordCharacter.test(value.slice(start - 1, start)) &&
    !wordCharacter.test(value.slice(end, end + 1))
  );
}

/**
 * Drops a match that sits entirely inside a longer match of an equal or more
 * severe policy, e.g. "무료" inside "무료 보장", so one expression does not
 * produce stacked duplicate candidates.
 */
function removeContainedMatches(candidates: MatchCandidate[]) {
  return candidates.filter((candidate) => {
    return !candidates.some((other) => {
      if (other === candidate) {
        return false;
      }

      const otherLength = other.range.end - other.range.start;
      const candidateLength = candidate.range.end - candidate.range.start;

      return (
        other.range.start <= candidate.range.start &&
        candidate.range.end <= other.range.end &&
        otherLength > candidateLength &&
        severityRank[other.term.severity] >= severityRank[candidate.term.severity]
      );
    });
  });
}
