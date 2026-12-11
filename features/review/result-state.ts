import type { PolicyFinding, Severity } from "@/features/policy/types";
import { applyFindingDecision } from "@/features/review/decisions";
import { sortFindingsByPosition } from "@/features/review/result-view";
import type {
  FindingDecisionValue,
  ReviewWorkspace,
} from "@/features/review/types";

export type EvidencePane = "pasted_text" | "image_ocr";
export type SourceFilter = "all" | EvidencePane;
export type SeverityFilter = "all" | Severity;

export type ReviewResultState = {
  activePane: EvidencePane;
  isRetrying: boolean;
  isSaving: boolean;
  loadState: "loading" | "ready" | "missing";
  memo: string;
  retryProgressLabel: string;
  savedNotice: boolean;
  selectedFindingId: string;
  selectedImageId: string;
  selectedRegionId: string;
  severityFilter: SeverityFilter;
  showUndecidedOnly: boolean;
  sourceFilter: SourceFilter;
  storageError: string;
  workspace: ReviewWorkspace | null;
};

export type ReviewResultAction =
  | { type: "hydrate"; workspace: ReviewWorkspace | null }
  | { type: "selectFinding"; finding: PolicyFinding }
  | {
      type: "selectRegion";
      findingId: string;
      imageId: string;
      regionId: string;
    }
  | { type: "setPane"; pane: EvidencePane }
  | { type: "setMemo"; memo: string }
  | { type: "setSeverityFilter"; value: SeverityFilter }
  | { type: "setSourceFilter"; value: SourceFilter }
  | { type: "toggleUndecidedOnly" }
  | {
      type: "decide";
      decision: FindingDecisionValue | null;
      findingId: string;
    }
  | { type: "retryProgress"; label: string }
  | { type: "retryStarted" }
  | { type: "saveStarted" }
  | { type: "storageFailed"; message: string }
  | { type: "workspaceSaved"; workspace: ReviewWorkspace };

export const initialReviewResultState: ReviewResultState = {
  activePane: "pasted_text",
  isRetrying: false,
  isSaving: false,
  loadState: "loading",
  memo: "",
  retryProgressLabel: "",
  savedNotice: false,
  selectedFindingId: "",
  selectedImageId: "",
  selectedRegionId: "",
  severityFilter: "all",
  showUndecidedOnly: false,
  sourceFilter: "all",
  storageError: "",
  workspace: null,
};

export function reviewResultReducer(
  state: ReviewResultState,
  action: ReviewResultAction,
): ReviewResultState {
  switch (action.type) {
    case "hydrate":
      return hydrate(action.workspace);

    case "selectFinding": {
      const { finding } = action;

      if (finding.source === "image_ocr") {
        return {
          ...state,
          activePane: "image_ocr",
          selectedFindingId: finding.id,
          selectedImageId: finding.imageId ?? state.selectedImageId,
          selectedRegionId: finding.regionId ?? "",
        };
      }

      return {
        ...state,
        activePane: "pasted_text",
        selectedFindingId: finding.id,
      };
    }

    case "selectRegion":
      return {
        ...state,
        activePane: "image_ocr",
        selectedFindingId: action.findingId,
        selectedImageId: action.imageId,
        selectedRegionId: action.regionId,
      };

    case "setPane":
      return { ...state, activePane: action.pane };

    case "setMemo":
      return { ...state, memo: action.memo, savedNotice: false };

    case "setSeverityFilter":
      return { ...state, severityFilter: action.value };

    case "setSourceFilter":
      return { ...state, sourceFilter: action.value };

    case "toggleUndecidedOnly":
      return { ...state, showUndecidedOnly: !state.showUndecidedOnly };

    case "decide":
      if (!state.workspace) {
        return state;
      }

      return {
        ...state,
        savedNotice: false,
        workspace: {
          ...state.workspace,
          decisions: applyFindingDecision(
            state.workspace.decisions,
            action.findingId,
            action.decision,
          ),
        },
      };

    case "retryStarted":
      return {
        ...state,
        isRetrying: true,
        retryProgressLabel: "이미지 OCR 재시도를 준비하고 있습니다.",
        storageError: "",
      };

    case "retryProgress":
      return { ...state, retryProgressLabel: action.label };

    case "saveStarted":
      return { ...state, isSaving: true, savedNotice: false, storageError: "" };

    case "storageFailed":
      return {
        ...state,
        isRetrying: false,
        isSaving: false,
        storageError: action.message,
      };

    case "workspaceSaved":
      return {
        ...state,
        isRetrying: false,
        isSaving: false,
        retryProgressLabel: "",
        savedNotice: true,
        storageError: "",
        workspace: action.workspace,
      };
  }
}

function hydrate(workspace: ReviewWorkspace | null): ReviewResultState {
  if (!workspace) {
    return { ...initialReviewResultState, loadState: "missing" };
  }

  const hasPastedText = workspace.segments.some(
    (segment) => segment.source === "pasted_text",
  );
  const sortedFindings = sortFindingsByPosition(
    workspace.findings,
    workspace.ocrResults,
  );
  const firstFinding = sortedFindings[0];
  const firstOcrResult = workspace.ocrResults[0];
  const activePane: EvidencePane =
    firstFinding?.source === "image_ocr" ||
    (!hasPastedText && workspace.ocrResults.length > 0)
      ? "image_ocr"
      : "pasted_text";
  const firstOcrFinding = sortedFindings.find(
    (finding) => finding.source === "image_ocr",
  );

  return {
    ...initialReviewResultState,
    activePane,
    loadState: "ready",
    memo: workspace.report?.reviewerMemo ?? "",
    selectedFindingId: firstFinding?.id ?? "",
    selectedImageId: firstOcrFinding?.imageId ?? firstOcrResult?.imageId ?? "",
    selectedRegionId:
      firstOcrFinding?.regionId ?? firstOcrResult?.regions[0]?.id ?? "",
    workspace,
  };
}
