export type Severity = "low" | "medium" | "high" | "critical";

export type PolicyTermType = "forbidden" | "caution";

export type MatchType = "exact" | "contains" | "regex" | "normalized";

export type FindingSource = "pasted_text" | "image_ocr" | "vision_ai";

export type PolicyCategory =
  | "guarantee_claim"
  | "exaggerated_claim"
  | "comparative_rank"
  | "sensitive_industry"
  | "brand_tone_mismatch"
  | "legal_review_required"
  | "event_condition_missing"
  | "community_slang"
  | "custom_forbidden_term";

export type PolicyTerm = {
  brandId: string;
  category: PolicyCategory;
  createdAt: string;
  enabled: boolean;
  id: string;
  matchType: MatchType;
  reason: string;
  replacementSuggestion?: string;
  severity: Severity;
  term: string;
  type: PolicyTermType;
  updatedAt: string;
};

export type TextSegment = {
  /** OCR recognition confidence (0-1) of the region this segment came from. */
  confidence?: number;
  id: string;
  imageId?: string;
  lineNumber?: number;
  normalizedText: string;
  regionId?: string;
  reviewJobId: string;
  sentenceIndex?: number;
  source: "pasted_text" | "image_ocr";
  text: string;
  /** Where `text` starts in the full source text it was split from. */
  textOffset?: number;
};

export type PolicyFinding = {
  category: PolicyCategory;
  confidence?: number;
  createdAt: string;
  highlightedText: string;
  id: string;
  imageId?: string;
  lineNumber?: number;
  /** End offset (exclusive) of the match inside `originalText`. */
  matchEnd?: number;
  /** Start offset of the match inside `originalText`. */
  matchStart?: number;
  matchedTerm: string;
  originalText: string;
  policyTermId?: string;
  reason: string;
  regionId?: string;
  /** Every OCR region the match touches, when it spans more than one line. */
  regionIds?: string[];
  replacementSuggestion?: string;
  reviewJobId: string;
  segmentId?: string;
  sentenceIndex?: number;
  severity: Severity;
  source: FindingSource;
};

export type PolicyFilterInput = {
  policyTerms: PolicyTerm[];
  reviewJobId: string;
  source: "pasted_text" | "image_ocr";
  textSegments: TextSegment[];
};

export type PolicyFilterResult = {
  findings: PolicyFinding[];
};
