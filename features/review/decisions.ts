import type { PolicyFinding } from "@/features/policy/types";
import type {
  DecisionCounts,
  FindingDecision,
  FindingDecisionValue,
} from "@/features/review/types";

type DecisionMap = Record<string, FindingDecision> | undefined;

export const findingDecisionOptions: FindingDecisionValue[] = [
  "needs_revision",
  "false_positive",
  "accepted",
];

const decisionLabels: Record<FindingDecisionValue, string> = {
  accepted: "허용",
  false_positive: "오탐",
  needs_revision: "수정 필요",
};

const decisionDescriptions: Record<FindingDecisionValue, string> = {
  accepted: "맥락상 사용 가능하다고 판단했습니다.",
  false_positive: "정책 의도와 다른 자동 매칭입니다.",
  needs_revision: "공개 전에 표현을 수정합니다.",
};

export function getDecisionLabel(decision: FindingDecisionValue) {
  return decisionLabels[decision];
}

export function getDecisionDescription(decision: FindingDecisionValue) {
  return decisionDescriptions[decision];
}

export function countDecisions(
  findings: PolicyFinding[],
  decisions: Record<string, FindingDecision> | undefined,
): DecisionCounts {
  const counts: DecisionCounts = {
    accepted: 0,
    false_positive: 0,
    needs_revision: 0,
    undecided: 0,
  };

  findings.forEach((finding) => {
    const decision = decisions?.[finding.id]?.decision;
    counts[decision ?? "undecided"] += 1;
  });

  return counts;
}

export function applyFindingDecision(
  decisions: DecisionMap,
  findingId: string,
  decision: FindingDecisionValue | null,
) {
  const nextDecisions = { ...decisions };

  if (decision) {
    nextDecisions[findingId] = {
      decidedAt: new Date().toISOString(),
      decision,
    };
  } else {
    delete nextDecisions[findingId];
  }

  return nextDecisions;
}
