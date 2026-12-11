import { z } from "zod";

export const policyCategoryValues = [
  "guarantee_claim",
  "exaggerated_claim",
  "comparative_rank",
  "sensitive_industry",
  "brand_tone_mismatch",
  "legal_review_required",
  "event_condition_missing",
  "community_slang",
  "custom_forbidden_term",
] as const;

export const severityValues = ["critical", "high", "medium", "low"] as const;
export const matchTypeValues = [
  "contains",
  "exact",
  "normalized",
  "regex",
] as const;

const MAX_TERM_LENGTH = 200;

export const policyTermDraftSchema = z
  .object({
    category: z.enum(policyCategoryValues),
    matchType: z.enum(matchTypeValues),
    reason: z.string().trim().min(1, "검출 사유를 입력하세요."),
    replacementSuggestion: z
      .string()
      .trim()
      .max(MAX_TERM_LENGTH, "대체 표현은 200자 이하로 입력하세요."),
    severity: z.enum(severityValues),
    term: z
      .string()
      .trim()
      .min(1, "표현을 입력하세요.")
      .max(MAX_TERM_LENGTH, "표현은 200자 이하로 입력하세요."),
    type: z.enum(["forbidden", "caution"]),
  })
  .superRefine((draft, context) => {
    if (draft.matchType !== "regex") {
      return;
    }

    try {
      new RegExp(draft.term, "u");
    } catch {
      context.addIssue({
        code: "custom",
        message: "유효한 정규식을 입력하세요.",
        path: ["term"],
      });
    }
  });

export type PolicyTermDraft = z.infer<typeof policyTermDraftSchema>;

export const emptyPolicyTermDraft: PolicyTermDraft = {
  category: "custom_forbidden_term",
  matchType: "contains",
  reason: "",
  replacementSuggestion: "",
  severity: "medium",
  term: "",
  type: "forbidden",
};
