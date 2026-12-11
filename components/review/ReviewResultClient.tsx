"use client";

import { FilePenLine, FileText, Image as ImageIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { FindingRail } from "@/components/review/result/FindingRail";
import { OcrImageView } from "@/components/review/result/OcrImageView";
import { ReportPanel } from "@/components/review/result/ReportPanel";
import { ReviewEventTimeline } from "@/components/review/result/ReviewEventTimeline";
import { ReviewResultHeader } from "@/components/review/result/ReviewResultHeader";
import { RevisionView } from "@/components/review/result/RevisionView";
import {
  MissingReviewState,
  ReviewResultLoading,
  ReviewStatusPanel,
} from "@/components/review/result/ReviewResultStates";
import { TextDocument } from "@/components/review/result/TextDocument";
import { VisionPanel } from "@/components/review/result/VisionPanel";
import { getStoredPolicyTerms } from "@/features/policy/local-policy-store";
import type { PolicyFinding, Severity } from "@/features/policy/types";
import { correctOcrRegion } from "@/features/review/analysis";
import {
  applyFindingDecision,
  countDecisions,
  findingDecisionOptions,
} from "@/features/review/decisions";
import {
  getStoredReviewWorkspace,
  retryReviewWorkspace,
  saveReviewReport,
  updateStoredWorkspace,
} from "@/features/review/local-review-store";
import { downloadReviewReport } from "@/features/review/report-export";
import {
  type EvidencePane,
  initialReviewResultState,
  reviewResultReducer,
} from "@/features/review/result-state";
import { sortFindingsByPosition } from "@/features/review/result-view";
import {
  applyReplacement,
  buildRevision,
  canApplyReplacement,
  recheckRevision,
} from "@/features/review/revision";
import { getLatestReviewFailure } from "@/features/review/state-machine";
import type {
  FindingDecisionValue,
  ReviewWorkspace,
} from "@/features/review/types";
import { applyVisionAnalysis, requestVisionAnalysis } from "@/features/vision-ai/client";
import type { VisionConnection } from "@/features/vision-ai/types";
import { cx } from "@/lib/utils";

const workspaceStyle = {
  "--review-header-h": "var(--app-header-h)",
} as CSSProperties;

export function ReviewResultClient({
  reviewId,
  visionConnection,
}: {
  reviewId: string;
  visionConnection: Pick<VisionConnection, "needsImageData" | "state">;
}) {
  const [state, dispatch] = useReducer(
    reviewResultReducer,
    initialReviewResultState,
  );
  const {
    activePane,
    isRetrying,
    isSaving,
    loadState,
    memo,
    retryProgressLabel,
    savedNotice,
    selectedFindingId,
    selectedImageId,
    selectedRegionId,
    severityFilter,
    showUndecidedOnly,
    sourceFilter,
    storageError,
    workspace,
  } = state;

  useEffect(() => {
    let cancelled = false;

    void getStoredReviewWorkspace(reviewId)
      .then((nextWorkspace) => {
        if (!cancelled) {
          dispatch({ type: "hydrate", workspace: nextWorkspace ?? null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          dispatch({ type: "hydrate", workspace: null });
          dispatch({
            message:
              error instanceof Error
                ? error.message
                : "저장된 검수 결과를 불러오지 못했습니다.",
            type: "storageFailed",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reviewId]);

  const findings = workspace?.findings;
  const ocrResults = workspace?.ocrResults;
  const decisions = workspace?.decisions;

  const sortedFindings = useMemo(
    () => sortFindingsByPosition(findings ?? [], ocrResults ?? []),
    [findings, ocrResults],
  );
  const visibleFindings = useMemo(
    () =>
      sortedFindings.filter(
        (finding) =>
          (sourceFilter === "all" || finding.source === sourceFilter) &&
          (severityFilter === "all" || finding.severity === severityFilter) &&
          (!showUndecidedOnly || !decisions?.[finding.id]),
      ),
    [decisions, severityFilter, showUndecidedOnly, sortedFindings, sourceFilter],
  );
  const pastedSegments = useMemo(
    () =>
      (workspace?.segments ?? []).filter(
        (segment) => segment.source === "pasted_text",
      ),
    [workspace?.segments],
  );
  const pastedFindings = useMemo(
    () => sortedFindings.filter((finding) => finding.source === "pasted_text"),
    [sortedFindings],
  );
  const ocrFindings = useMemo(
    () => sortedFindings.filter((finding) => finding.source === "image_ocr"),
    [sortedFindings],
  );
  const decisionCounts = useMemo(
    () => countDecisions(sortedFindings, decisions),
    [decisions, sortedFindings],
  );
  const severityCounts = useMemo(
    () =>
      sortedFindings.reduce<Record<Severity, number>>(
        (counts, finding) => {
          counts[finding.severity] += 1;
          return counts;
        },
        { critical: 0, high: 0, low: 0, medium: 0 },
      ),
    [sortedFindings],
  );

  const selectFinding = useCallback((finding: PolicyFinding) => {
    dispatch({ finding, type: "selectFinding" });
  }, []);

  const selectFindingById = useCallback(
    (findingId: string) => {
      const finding = findings?.find((item) => item.id === findingId);

      if (finding) {
        dispatch({ finding, type: "selectFinding" });
      }
    },
    [findings],
  );

  const selectRegion = useCallback(
    (imageId: string, regionId: string) => {
      const finding = sortedFindings.find(
        (item) =>
          item.source === "image_ocr" &&
          item.imageId === imageId &&
          item.regionId === regionId,
      );

      dispatch({
        findingId: finding?.id ?? "",
        imageId,
        regionId,
        type: "selectRegion",
      });
    },
    [sortedFindings],
  );

  const selectImage = useCallback(
    (imageId: string) => {
      const firstFinding = sortedFindings.find(
        (item) => item.source === "image_ocr" && item.imageId === imageId,
      );
      const firstRegionId =
        firstFinding?.regionId ??
        ocrResults?.find((result) => result.imageId === imageId)?.regions[0]
          ?.id ??
        "";

      dispatch({
        findingId: firstFinding?.id ?? "",
        imageId,
        regionId: firstRegionId,
        type: "selectRegion",
      });
    },
    [ocrResults, sortedFindings],
  );

  const reviewJobId = workspace?.reviewJob.id;

  /** Applies a pure update in memory and persists the same update. */
  const updateWorkspace = useCallback(
    (update: (current: ReviewWorkspace) => ReviewWorkspace) => {
      if (!reviewJobId) {
        return false;
      }

      dispatch({ type: "updateWorkspace", update });

      try {
        updateStoredWorkspace(reviewJobId, update);
        return true;
      } catch (error) {
        dispatch({
          message:
            error instanceof Error
              ? error.message
              : "변경 내용을 저장하지 못했습니다.",
          type: "storageFailed",
        });
        return false;
      }
    },
    [reviewJobId],
  );

  const decide = useCallback(
    (finding: PolicyFinding, decision: FindingDecisionValue | null) => {
      const wasUndecided = !decisions?.[finding.id];
      const saved = updateWorkspace((current) => ({
        ...current,
        decisions: applyFindingDecision(current.decisions, finding.id, decision),
      }));

      // Move on to the next undecided candidate, like working through a queue.
      if (saved && decision && wasUndecided) {
        const currentIndex = visibleFindings.findIndex(
          (item) => item.id === finding.id,
        );
        const next = [
          ...visibleFindings.slice(currentIndex + 1),
          ...visibleFindings.slice(0, currentIndex),
        ].find((item) => item.id !== finding.id && !decisions?.[item.id]);

        if (next) {
          dispatch({ finding: next, type: "selectFinding" });
        }
      }
    },
    [decisions, updateWorkspace, visibleFindings],
  );

  const applyFindingReplacement = useCallback(
    (finding: PolicyFinding, text: string | null) => {
      updateWorkspace((current) => {
        const revised = applyReplacement(current, finding.id, text);

        // Applying a fix implies the candidate needed revision.
        return text !== null && !current.decisions?.[finding.id]
          ? {
              ...revised,
              decisions: applyFindingDecision(
                current.decisions,
                finding.id,
                "needs_revision",
              ),
            }
          : revised;
      });
    },
    [updateWorkspace],
  );

  const recheck = useCallback(() => {
    const policyTerms = getStoredPolicyTerms();
    updateWorkspace((current) => recheckRevision(current, policyTerms));
  }, [updateWorkspace]);

  const correctRegion = useCallback(
    (imageId: string, regionId: string, text: string) => {
      const policyTerms = getStoredPolicyTerms();
      updateWorkspace((current) =>
        correctOcrRegion({
          imageId,
          policyTerms,
          regionId,
          text,
          workspace: current,
        }),
      );
    },
    [updateWorkspace],
  );

  const [visionRun, setVisionRun] = useState({ error: "", isRunning: false });
  const [selectedVisionFindingId, setSelectedVisionFindingId] = useState("");

  const runVisionAnalysis = useCallback(async () => {
    if (!workspace) {
      return;
    }

    setVisionRun({ error: "", isRunning: true });

    try {
      const record = await requestVisionAnalysis(
        workspace,
        getStoredPolicyTerms(),
        visionConnection,
      );
      updateWorkspace((current) => applyVisionAnalysis(current, record));
      setSelectedVisionFindingId("");
      setVisionRun({ error: "", isRunning: false });
    } catch (error) {
      setVisionRun({
        error:
          error instanceof Error
            ? error.message
            : "AI 이미지 분석 중 오류가 발생했습니다.",
        isRunning: false,
      });
    }
  }, [updateWorkspace, visionConnection, workspace]);

  const revision = useMemo(
    () => (workspace ? buildRevision(workspace) : null),
    [workspace],
  );
  const applicableFindingIds = useMemo(
    () =>
      new Set(
        workspace
          ? workspace.findings
              .filter((finding) => canApplyReplacement(finding, workspace))
              .map((finding) => finding.id)
          : [],
      ),
    // Applicability depends only on findings, segments and the original text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workspace?.findings, workspace?.segments, workspace?.reviewJob.originalText],
  );

  useReviewKeyboard({
    onApplySuggestion: () => {
      const finding = visibleFindings.find(
        (item) => item.id === selectedFindingId,
      );

      if (
        finding?.replacementSuggestion &&
        applicableFindingIds.has(finding.id) &&
        !workspace?.revision?.replacements[finding.id]
      ) {
        applyFindingReplacement(finding, finding.replacementSuggestion);
      }
    },
    onDecide: (decision) => {
      const finding = visibleFindings.find(
        (item) => item.id === selectedFindingId,
      );

      if (finding) {
        decide(
          finding,
          decisions?.[finding.id]?.decision === decision ? null : decision,
        );
      }
    },
    onMove: (direction) => {
      if (visibleFindings.length === 0) {
        return;
      }

      const currentIndex = visibleFindings.findIndex(
        (item) => item.id === selectedFindingId,
      );
      const nextIndex =
        currentIndex < 0
          ? 0
          : Math.min(
              visibleFindings.length - 1,
              Math.max(0, currentIndex + direction),
            );

      selectFinding(visibleFindings[nextIndex]);
    },
  });

  useScrollSelectionIntoView(selectedFindingId, activePane);

  if (loadState === "loading") {
    return <ReviewResultLoading />;
  }

  if (!workspace) {
    return <MissingReviewState storageError={storageError} />;
  }

  const retryReview = async () => {
    dispatch({ type: "retryStarted" });

    try {
      const nextWorkspace = await retryReviewWorkspace(workspace.reviewJob.id, {
        onProgress: ({ label, progress }) =>
          dispatch({
            label: `${label} · ${Math.round(progress * 100)}%`,
            type: "retryProgress",
          }),
      });
      dispatch({ type: "hydrate", workspace: nextWorkspace });
    } catch (error) {
      dispatch({
        message:
          error instanceof Error
            ? error.message
            : "이미지 OCR 재시도를 완료하지 못했습니다.",
        type: "storageFailed",
      });
    }
  };

  const saveReport = async () => {
    dispatch({ type: "saveStarted" });

    try {
      const nextWorkspace = await saveReviewReport(workspace.reviewJob.id, memo);

      if (nextWorkspace) {
        dispatch({ type: "workspaceSaved", workspace: nextWorkspace });
      }
    } catch (error) {
      dispatch({
        message:
          error instanceof Error
            ? error.message
            : "검수 리포트를 저장하지 못했습니다.",
        type: "storageFailed",
      });
    }
  };

  const exportReport = () => {
    try {
      downloadReviewReport(workspace);
    } catch (error) {
      dispatch({
        message:
          error instanceof Error
            ? error.message
            : "검수 리포트를 내보내지 못했습니다.",
        type: "storageFailed",
      });
    }
  };

  const isAnalysisBlocked =
    workspace.reviewJob.status === "ANALYZING" ||
    workspace.reviewJob.status === "FAILED";

  return (
    <div className="flex min-h-full flex-col" style={workspaceStyle}>
      <ReviewResultHeader
        decisionCounts={decisionCounts}
        reviewJob={workspace.reviewJob}
        totalCount={sortedFindings.length}
        visionState={visionConnection.state}
      />

      {isAnalysisBlocked ? (
        <>
          <ReviewStatusPanel
            failureMessage={getLatestReviewFailure(workspace)?.message}
            isRetrying={isRetrying}
            onRetry={retryReview}
            progressLabel={retryProgressLabel}
            status={workspace.reviewJob.status}
            storageError={storageError}
          />
          <ReviewEventTimeline events={workspace.events ?? []} />
        </>
      ) : (
        <div
          className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_400px]"
          data-testid="review-workspace"
        >
          <div className="order-2 min-w-0 lg:order-1">
            <EvidenceTabs
              activePane={activePane}
              hasOriginalText={Boolean(workspace.reviewJob.originalText)}
              imageCount={workspace.ocrResults.length}
              ocrFindingCount={ocrFindings.length}
              onChange={(pane) => dispatch({ pane, type: "setPane" })}
              revisionCount={revision?.appliedCount ?? 0}
              textFindingCount={pastedFindings.length}
            />
            <div
              aria-labelledby={`evidence-tab-${activePane}`}
              id="evidence-panel"
              role="tabpanel"
            >
              {activePane === "pasted_text" ? (
                <TextDocument
                  decisions={decisions}
                  findings={pastedFindings}
                  onSelectFinding={selectFindingById}
                  segments={pastedSegments}
                  selectedFindingId={selectedFindingId}
                />
              ) : activePane === "revision" && revision ? (
                <RevisionView
                  appliedCount={revision.appliedCount}
                  lines={revision.lines}
                  onRecheck={recheck}
                  onSelectFinding={selectFindingById}
                  recheck={workspace.revision?.recheck}
                  revisedText={revision.text}
                  selectedFindingId={selectedFindingId}
                />
              ) : (
                <OcrImageView
                  findings={ocrFindings}
                  ocrResults={workspace.ocrResults}
                  onCorrectRegion={correctRegion}
                  onSelectImage={selectImage}
                  onSelectRegion={selectRegion}
                  selectedImageId={selectedImageId}
                  selectedRegionId={selectedRegionId}
                  selectedVisionFindingId={selectedVisionFindingId}
                  visionFindings={workspace.visionAnalysis?.findings}
                  visionSlot={
                    <VisionPanel
                      connectionState={visionConnection.state}
                      error={visionRun.error}
                      imageId={selectedImageId || workspace.ocrResults[0]?.imageId || ""}
                      isRunning={visionRun.isRunning}
                      onRun={runVisionAnalysis}
                      onSelectFinding={setSelectedVisionFindingId}
                      record={workspace.visionAnalysis}
                      selectedFindingId={selectedVisionFindingId}
                    />
                  }
                />
              )}
            </div>
            <ReviewEventTimeline events={workspace.events ?? []} />
          </div>

          <aside
            aria-label="검토 후보와 리포트"
            className="order-1 flex min-w-0 flex-col border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] lg:sticky lg:top-[var(--review-header-h)] lg:order-2 lg:h-[calc(100dvh-var(--review-header-h))] lg:border-b-0 lg:border-l"
          >
            <FindingRail
              applicableFindingIds={applicableFindingIds}
              decisionCounts={decisionCounts}
              decisions={decisions}
              findings={visibleFindings}
              ocrResults={workspace.ocrResults}
              onApplyReplacement={applyFindingReplacement}
              onDecide={decide}
              onSelect={selectFinding}
              onSeverityFilterChange={(value) =>
                dispatch({ type: "setSeverityFilter", value })
              }
              onSourceFilterChange={(value) =>
                dispatch({ type: "setSourceFilter", value })
              }
              onToggleUndecidedOnly={() =>
                dispatch({ type: "toggleUndecidedOnly" })
              }
              replacements={workspace.revision?.replacements}
              selectedFindingId={selectedFindingId}
              severityCounts={severityCounts}
              severityFilter={severityFilter}
              showUndecidedOnly={showUndecidedOnly}
              sourceCounts={{
                image_ocr: ocrFindings.length,
                pasted_text: pastedFindings.length,
              }}
              sourceFilter={sourceFilter}
              totalCount={sortedFindings.length}
            />
            <ReportPanel
              decisionCounts={decisionCounts}
              isSaving={isSaving}
              memo={memo}
              onExport={exportReport}
              onMemoChange={(value) => dispatch({ memo: value, type: "setMemo" })}
              onSave={saveReport}
              reviewId={workspace.reviewJob.id}
              savedAt={workspace.report?.createdAt}
              savedNotice={savedNotice}
              storageError={storageError}
              visionState={visionConnection.state}
            />
          </aside>
        </div>
      )}
    </div>
  );
}

function EvidenceTabs({
  activePane,
  hasOriginalText,
  imageCount,
  ocrFindingCount,
  onChange,
  revisionCount,
  textFindingCount,
}: {
  activePane: EvidencePane;
  hasOriginalText: boolean;
  imageCount: number;
  ocrFindingCount: number;
  onChange: (pane: EvidencePane) => void;
  revisionCount: number;
  textFindingCount: number;
}) {
  const tabs = [
    {
      count: textFindingCount,
      icon: FileText,
      id: "pasted_text" as const,
      label: "원문 텍스트",
    },
    {
      count: ocrFindingCount,
      icon: ImageIcon,
      id: "image_ocr" as const,
      label: imageCount > 0 ? `이미지 OCR ${imageCount}장` : "이미지 OCR",
    },
    ...(hasOriginalText
      ? [
          {
            count: revisionCount,
            icon: FilePenLine,
            id: "revision" as const,
            label: "수정본",
          },
        ]
      : []),
  ];

  return (
    <div
      aria-label="검수 근거"
      className="z-10 flex gap-1 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] px-4 sm:px-6 lg:sticky lg:top-[var(--review-header-h)] lg:px-10"
      role="tablist"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activePane === tab.id;

        return (
          <button
            aria-controls="evidence-panel"
            aria-selected={isActive}
            className={cx(
              "relative flex min-h-12 items-center gap-2 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-info-border)]",
              isActive
                ? "text-[var(--color-ink)] after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:bg-[var(--color-ink)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
            )}
            id={`evidence-tab-${tab.id}`}
            key={tab.id}
            onClick={() => onChange(tab.id)}
            role="tab"
            type="button"
          >
            <Icon aria-hidden="true" size={16} strokeWidth={1.8} />
            {tab.label}
            <span
              className={cx(
                "rounded-full px-1.5 text-xs tabular-nums",
                tab.count > 0
                  ? "bg-[var(--color-surface-strong)] text-[var(--color-ink)]"
                  : "text-[var(--color-muted-soft)]",
              )}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function useReviewKeyboard({
  onApplySuggestion,
  onDecide,
  onMove,
}: {
  onApplySuggestion: () => void;
  onDecide: (decision: FindingDecisionValue) => void;
  onMove: (direction: 1 | -1) => void;
}) {
  const handlers = useRef({ onApplySuggestion, onDecide, onMove });

  useEffect(() => {
    handlers.current = { onApplySuggestion, onDecide, onMove };
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableTarget(event.target)
      ) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        handlers.current.onMove(event.key === "ArrowDown" ? 1 : -1);
        return;
      }

      if (event.key === "a" || event.key === "A") {
        event.preventDefault();
        handlers.current.onApplySuggestion();
        return;
      }

      const decisionIndex = ["1", "2", "3"].indexOf(event.key);

      if (decisionIndex >= 0) {
        event.preventDefault();
        handlers.current.onDecide(findingDecisionOptions[decisionIndex]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        "input, textarea, select, [contenteditable='true'], [role='tablist']",
      ),
    )
  );
}

function useScrollSelectionIntoView(
  selectedFindingId: string,
  activePane: EvidencePane,
) {
  useEffect(() => {
    if (!selectedFindingId) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const behavior: ScrollBehavior = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
        ? "auto"
        : "smooth";
      const id = CSS.escape(selectedFindingId);

      document
        .querySelector(`[data-finding-card="${id}"]`)
        ?.scrollIntoView({ behavior, block: "nearest" });

      // On narrow screens the rail sits above the document, so following the
      // highlight would yank the reader away from the card they just opened.
      if (window.matchMedia("(min-width: 1024px)").matches) {
        document
          .querySelector(`[data-finding-mark="${id}"]`)
          ?.scrollIntoView({ behavior, block: "nearest" });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activePane, selectedFindingId]);
}
