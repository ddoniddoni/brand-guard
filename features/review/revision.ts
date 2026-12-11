import { runPolicyFilter } from "@/features/policy/filter-engine";
import { splitTextIntoSegments } from "@/features/policy/split-text";
import type {
  PolicyFinding,
  PolicyTerm,
  TextSegment,
} from "@/features/policy/types";
import {
  getFindingSegmentId,
  getHighlightRange,
} from "@/features/review/result-view";
import type { ReviewRevision, ReviewWorkspace } from "@/features/review/types";

export type RevisionChunk =
  | { kind: "same"; text: string }
  | {
      findingId: string;
      kind: "replaced";
      original: string;
      replacement: string;
    };

export type RevisionLine = {
  chunks: RevisionChunk[];
  lineNumber: number;
};

/** Range of a pasted-text finding inside the full original text. */
export function getAbsoluteRange(
  finding: PolicyFinding,
  segments: TextSegment[],
  originalText: string,
) {
  const range = getHighlightRange(finding);
  const segmentId = getFindingSegmentId(finding, segments);
  const segment = segments.find((item) => item.id === segmentId);

  if (!range || !segment) {
    return null;
  }

  // Reviews saved before offsets were recorded: locate the sentence instead.
  const segmentOffset =
    segment.textOffset ?? originalText.indexOf(segment.text);

  if (segmentOffset < 0) {
    return null;
  }

  return {
    end: segmentOffset + range.end,
    start: segmentOffset + range.start,
  };
}

export function canApplyReplacement(
  finding: PolicyFinding,
  workspace: ReviewWorkspace,
) {
  return (
    finding.source === "pasted_text" &&
    Boolean(workspace.reviewJob.originalText) &&
    getAbsoluteRange(
      finding,
      workspace.segments,
      workspace.reviewJob.originalText ?? "",
    ) !== null
  );
}

/**
 * Builds the revised copy by applying every accepted replacement to the
 * original text. Because the revision is derived from the original plus a set
 * of replacements, the before/after diff is exact and any single replacement
 * can be undone without disturbing the others.
 */
export function buildRevision(workspace: ReviewWorkspace) {
  const originalText = workspace.reviewJob.originalText ?? "";
  const replacements = workspace.revision?.replacements ?? {};
  const edits = workspace.findings
    .flatMap((finding) => {
      const replacement = replacements[finding.id];
      const range = replacement
        ? getAbsoluteRange(finding, workspace.segments, originalText)
        : null;

      return replacement && range
        ? [{ ...range, findingId: finding.id, text: replacement.text }]
        : [];
    })
    .sort((a, b) => a.start - b.start);

  const chunks: RevisionChunk[] = [];
  let cursor = 0;
  let appliedCount = 0;

  edits.forEach((edit) => {
    if (edit.start < cursor) {
      return;
    }

    if (edit.start > cursor) {
      chunks.push({ kind: "same", text: originalText.slice(cursor, edit.start) });
    }

    chunks.push({
      findingId: edit.findingId,
      kind: "replaced",
      original: originalText.slice(edit.start, edit.end),
      replacement: edit.text,
    });
    cursor = edit.end;
    appliedCount += 1;
  });

  if (cursor < originalText.length) {
    chunks.push({ kind: "same", text: originalText.slice(cursor) });
  }

  const text = chunks
    .map((chunk) => (chunk.kind === "same" ? chunk.text : chunk.replacement))
    .join("");

  return { appliedCount, lines: splitChunksIntoLines(chunks), text };
}

export function applyReplacement(
  workspace: ReviewWorkspace,
  findingId: string,
  text: string | null,
): ReviewWorkspace {
  const replacements = { ...workspace.revision?.replacements };

  if (text === null) {
    delete replacements[findingId];
  } else {
    replacements[findingId] = {
      appliedAt: new Date().toISOString(),
      text,
    };
  }

  const revision: ReviewRevision = {
    ...workspace.revision,
    replacements,
  };

  return { ...workspace, revision };
}

export function recheckRevision(
  workspace: ReviewWorkspace,
  policyTerms: PolicyTerm[],
): ReviewWorkspace {
  const { text } = buildRevision(workspace);
  const reviewJobId = `${workspace.reviewJob.id}-revision`;
  const findings = runPolicyFilter({
    policyTerms,
    reviewJobId,
    source: "pasted_text",
    textSegments: splitTextIntoSegments({
      reviewJobId,
      source: "pasted_text",
      text,
    }),
  }).findings;

  return {
    ...workspace,
    revision: {
      replacements: workspace.revision?.replacements ?? {},
      recheck: {
        checkedAt: new Date().toISOString(),
        findings,
        text,
      },
    },
  };
}

function splitChunksIntoLines(chunks: RevisionChunk[]): RevisionLine[] {
  const lines: RevisionLine[] = [{ chunks: [], lineNumber: 1 }];

  chunks.forEach((chunk) => {
    if (chunk.kind === "replaced") {
      lines[lines.length - 1].chunks.push(chunk);
      return;
    }

    chunk.text.split("\n").forEach((part, index) => {
      if (index > 0) {
        lines.push({ chunks: [], lineNumber: lines.length + 1 });
      }

      if (part) {
        lines[lines.length - 1].chunks.push({ kind: "same", text: part });
      }
    });
  });

  return lines;
}
