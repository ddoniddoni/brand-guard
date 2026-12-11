"use client";

import { ArrowLeft, Download, Printer } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { ContextQuote } from "@/components/review/result/FindingCard";
import { Button, buttonClassName } from "@/components/ui/Button";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import { SeverityBar } from "@/components/ui/SeverityBar";
import {
  getContentTypeLabel,
  getPolicyCategoryLabel,
  getReviewChannelLabel,
} from "@/features/policy/labels";
import { countDecisions, getDecisionLabel } from "@/features/review/decisions";
import { getReviewStatusLabel } from "@/features/review/labels";
import { getStoredReviewWorkspace } from "@/features/review/local-review-store";
import { downloadReviewReport } from "@/features/review/report-export";
import {
  getFindingLocationLabel,
  getFindingRegionIds,
  getSeverityColor,
  sortFindingsByPosition,
} from "@/features/review/result-view";
import { buildRevision } from "@/features/review/revision";
import type { OcrResult, ReviewWorkspace } from "@/features/review/types";
import type { VisionAiFinding } from "@/features/vision-ai/types";
import { getVisionProviderLabel } from "@/features/vision-ai/labels";
import { formatDate, formatShortDateTime } from "@/lib/format";
import { cx } from "@/lib/utils";

type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; workspace: ReviewWorkspace };

/** Print-ready review report (A4). Always rendered on a light "paper". */
export function ReviewReportDocument({ reviewId }: { reviewId: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let isActive = true;

    getStoredReviewWorkspace(reviewId).then((workspace) => {
      if (isActive) {
        setState(workspace ? { status: "ready", workspace } : { status: "missing" });
      }
    });

    return () => {
      isActive = false;
    };
  }, [reviewId]);

  useEffect(() => {
    if (state.status === "ready") {
      document.title = `${state.workspace.reviewJob.title} - 검수 리포트`;
    }
  }, [state]);

  return (
    <div className="report-page min-h-screen bg-[var(--color-surface-soft)]">
      <div className="report-toolbar sticky top-0 z-10 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)]">
        <div className="mx-auto flex max-w-[860px] items-center justify-between gap-3 px-4 py-3">
          <Link
            className={buttonClassName({ size: "sm", variant: "ghost" })}
            href={`/reviews/${reviewId}`}
          >
            <ArrowLeft aria-hidden="true" size={14} strokeWidth={1.8} />
            검수 화면으로
          </Link>
          {state.status === "ready" ? (
            <div className="flex items-center gap-2">
              {state.workspace.report ? (
                <Button
                  onClick={() => downloadReviewReport(state.workspace)}
                  size="sm"
                  variant="secondary"
                >
                  <Download aria-hidden="true" size={14} strokeWidth={1.8} />
                  Markdown
                </Button>
              ) : null}
              <Button onClick={() => window.print()} size="sm" variant="primary">
                <Printer aria-hidden="true" size={14} strokeWidth={1.8} />
                인쇄 / PDF 저장
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="px-3 py-6 sm:px-6 sm:py-10">
        {state.status === "loading" ? (
          <p className="text-center text-sm text-[var(--color-muted)]" role="status">
            리포트를 준비하고 있습니다.
          </p>
        ) : state.status === "missing" ? (
          <div className="text-center">
            <p className="text-sm font-medium">검수 기록을 찾을 수 없습니다.</p>
            <Link className="mt-2 inline-block text-sm underline" href="/history">
              검수 기록으로 이동
            </Link>
          </div>
        ) : (
          <ReportPaper workspace={state.workspace} />
        )}
      </div>
    </div>
  );
}

function ReportPaper({ workspace }: { workspace: ReviewWorkspace }) {
  const { report, reviewJob } = workspace;
  const findings = useMemo(
    () => sortFindingsByPosition(workspace.findings, workspace.ocrResults),
    [workspace.findings, workspace.ocrResults],
  );
  const decisions = countDecisions(workspace.findings, workspace.decisions);
  const revision = useMemo(() => buildRevision(workspace), [workspace]);
  const recheck = workspace.revision?.recheck;
  const isRecheckCurrent = Boolean(recheck && recheck.text === revision.text);
  const pastedCount = workspace.sourceCounts.pasted_text;
  const ocrCount = workspace.sourceCounts.image_ocr;

  return (
    <article
      aria-label="검수 리포트"
      className="report-paper theme-light mx-auto max-w-[860px] rounded-[var(--radius-panel)] border border-[var(--color-hairline)] bg-[var(--color-canvas)] px-6 py-8 text-[var(--color-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:px-12 sm:py-12"
    >
      <header className="border-b-2 border-[var(--color-ink)] pb-6">
        <div className="flex items-center justify-between gap-4 text-xs text-[var(--color-muted)]">
          <span className="font-semibold tracking-[-0.01em] text-[var(--color-ink)]">
            BrandGuard · 콘텐츠 검수 리포트
          </span>
          <span>{report ? `저장 ${formatShortDateTime(report.createdAt)}` : "초안 · 리포트 미저장"}</span>
        </div>
        <h1 className="mt-5 text-2xl font-semibold leading-tight tracking-[-0.02em]">
          {reviewJob.title}
        </h1>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
          <Meta label="브랜드" value={reviewJob.brandName} />
          <Meta label="콘텐츠 유형" value={getContentTypeLabel(reviewJob.contentType)} />
          <Meta label="채널" value={getReviewChannelLabel(reviewJob.channel)} />
          <Meta label="담당자" value={reviewJob.reviewerName} />
          <Meta label="검수일" value={formatDate(reviewJob.createdAt)} />
          <Meta label="상태" value={getReviewStatusLabel(reviewJob.status)} />
          <Meta label="이미지" value={`${workspace.ocrResults.length}장`} />
          <Meta label="정책 사전" value="기본 브랜드 정책 세트" />
        </dl>
      </header>

      <ReportSection title="요약">
        <div className="grid gap-px overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-[var(--color-hairline)] sm:grid-cols-3">
          <Figure
            detail={`대본 ${pastedCount} · 이미지 OCR ${ocrCount}`}
            label="검토 후보"
            value={`${findings.length}개`}
          />
          <Figure
            detail={`수정 필요 ${decisions.needs_revision} · 오탐 ${decisions.false_positive} · 허용 ${decisions.accepted}`}
            label="담당자 판정"
            value={`${findings.length - decisions.undecided}/${findings.length}`}
          />
          <Figure
            detail={
              revision.appliedCount === 0
                ? "적용된 수정 없음"
                : isRecheckCurrent
                  ? recheck!.findings.length === 0
                    ? "재검사 결과 남은 후보 없음"
                    : `재검사 결과 후보 ${recheck!.findings.length}개 남음`
                  : "수정본 재검사 전"
            }
            label="수정본"
            value={`${revision.appliedCount}건 적용`}
          />
        </div>
        {findings.length > 0 ? (
          <SeverityBar className="mt-4" counts={workspace.severityCounts} />
        ) : null}
        {report?.summary ? (
          <p className="mt-4 text-sm leading-6 text-[var(--color-body)]">{report.summary}</p>
        ) : null}
      </ReportSection>

      <ReportSection title={`검토 후보 ${findings.length}개`}>
        {findings.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            정책 사전과 일치한 검토 후보가 없습니다.
          </p>
        ) : (
          <ol className="grid gap-0 border-t border-[var(--color-hairline)]">
            {findings.map((finding, index) => {
              const decision = workspace.decisions?.[finding.id]?.decision;
              const applied = workspace.revision?.replacements[finding.id];

              return (
                <li
                  className="report-avoid-break grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 border-b border-[var(--color-hairline)] py-4"
                  key={finding.id}
                  style={{ "--sev": getSeverityColor(finding.severity) } as CSSProperties}
                >
                  <span className="pt-0.5 text-xs tabular-nums text-[var(--color-muted)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <SeverityBadge severity={finding.severity} />
                      <span className="text-sm font-semibold">{finding.matchedTerm}</span>
                      <span className="text-xs text-[var(--color-muted)]">
                        {getFindingLocationLabel(finding, workspace.ocrResults)} ·{" "}
                        {getPolicyCategoryLabel(finding.category)}
                      </span>
                      <span
                        className={cx(
                          "ml-auto rounded-full border px-2 py-0.5 text-2xs font-medium",
                          decision
                            ? "border-[var(--color-ink)]"
                            : "border-dashed border-[var(--color-muted-soft)] text-[var(--color-muted)]",
                        )}
                      >
                        {decision ? getDecisionLabel(decision) : "미판정"}
                      </span>
                    </div>
                    <p className="mt-2 border-l-2 border-[var(--color-hairline)] pl-3 text-sm leading-6">
                      <ContextQuote finding={finding} />
                    </p>
                    <p className="mt-2 text-xs leading-5 text-[var(--color-body)]">
                      {finding.reason}
                    </p>
                    {applied || finding.replacementSuggestion ? (
                      <p className="mt-1.5 text-xs leading-5">
                        <span className="text-[var(--color-muted)]">
                          {applied ? "적용한 수정 " : "수정 제안 "}
                        </span>
                        <span className="font-medium">
                          {applied ? applied.text : finding.replacementSuggestion}
                        </span>
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </ReportSection>

      {workspace.ocrResults.length > 0 ? (
        <ReportSection title="이미지 OCR">
          <div className="grid gap-6 sm:grid-cols-2">
            {workspace.ocrResults.map((result, index) => (
              <OcrFigure
                findings={findings}
                index={index}
                key={result.imageId}
                ocrResults={workspace.ocrResults}
                result={result}
                visionFindings={workspace.visionAnalysis?.findings ?? []}
              />
            ))}
          </div>
        </ReportSection>
      ) : null}

      {workspace.visionAnalysis ? (
        <ReportSection
          title={`AI 이미지 분석 (${getVisionProviderLabel(workspace.visionAnalysis.provider)}) · 참고용 후보 ${workspace.visionAnalysis.findings.length}개`}
        >
          <p className="mb-3 text-xs leading-5 text-[var(--color-muted)]">
            {workspace.visionAnalysis.summary} 판정 진행에는 포함하지 않았습니다.
          </p>
          {workspace.visionAnalysis.findings.length > 0 ? (
            <ol className="divide-y divide-[var(--color-hairline)] border-y border-[var(--color-hairline)]">
              {workspace.visionAnalysis.findings.map((finding) => {
                const imageIndex = workspace.ocrResults.findIndex(
                  (result) => result.imageId === finding.imageId,
                );

                return (
                  <li className="report-avoid-break grid gap-1.5 py-3" key={finding.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={finding.severity} />
                      <span className="text-sm font-semibold">{finding.title}</span>
                      <span className="text-xs text-[var(--color-muted)]">
                        {imageIndex >= 0 ? `이미지 ${imageIndex + 1} · ` : ""}참고 신뢰도{" "}
                        {Math.round(finding.confidence * 100)}%
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-[var(--color-body)]">
                      {finding.description}
                    </p>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-[var(--color-muted)]">시각 검토 후보가 없습니다.</p>
          )}
        </ReportSection>
      ) : null}

      {revision.appliedCount > 0 ? (
        <ReportSection title="수정본">
          <div className="whitespace-pre-wrap break-keep rounded-lg bg-[var(--color-surface-soft)] px-4 py-3 text-sm leading-7">
            {revision.lines.map((line) => (
              <p key={line.lineNumber}>
                {line.chunks.length === 0
                  ? " "
                  : line.chunks.map((chunk, chunkIndex) =>
                      chunk.kind === "same" ? (
                        <span key={chunkIndex}>{chunk.text}</span>
                      ) : (
                        <span key={chunkIndex}>
                          <del className="revision-del">{chunk.original}</del>
                          <ins className="revision-ins">{chunk.replacement}</ins>
                        </span>
                      ),
                    )}
              </p>
            ))}
          </div>
        </ReportSection>
      ) : null}

      <ReportSection title="검수 메모">
        <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--color-body)]">
          {report?.reviewerMemo?.trim() || "작성된 메모가 없습니다."}
        </p>
      </ReportSection>

      <footer className="mt-10 border-t border-[var(--color-hairline)] pt-4 text-2xs leading-5 text-[var(--color-muted)]">
        이 리포트는 브랜드 정책 사전과 일치한 표현을 정리한 검토 자료이며 자동 확정
        판정이 아닙니다. 오탐이 있을 수 있으며, 최종 게시 여부는 담당자가 실제 캠페인
        맥락을 보고 결정합니다.{" "}
        {workspace.visionAnalysis
          ? workspace.visionAnalysis.provider === "mockVisionProvider"
            ? "AI 이미지 분석 항목은 Mock provider가 OCR 배치로 만든 예시이며 실제 이미지 분석 결과가 아닙니다."
            : "AI 이미지 분석 항목은 참고용 시각 검토 후보이며 담당자 확인이 필요합니다."
          : workspace.visionConnectionState === "not_configured"
            ? "AI 이미지 분석은 연결되지 않았으며 대본과 이미지 OCR 문구만 검사했습니다."
            : "AI 이미지 분석 결과는 이 리포트에 포함되지 않았습니다."}
      </footer>
    </article>
  );
}

function OcrFigure({
  findings,
  index,
  ocrResults,
  result,
  visionFindings,
}: {
  findings: ReviewWorkspace["findings"];
  index: number;
  ocrResults: OcrResult[];
  result: OcrResult;
  visionFindings: VisionAiFinding[];
}) {
  const imageFindings = findings.filter((finding) => finding.imageId === result.imageId);
  const flagged = new Map<string, string>();

  imageFindings.forEach((finding) => {
    getFindingRegionIds(finding).forEach((regionId) => {
      if (!flagged.has(regionId)) {
        flagged.set(regionId, getSeverityColor(finding.severity));
      }
    });
  });

  return (
    <figure className="report-avoid-break min-w-0">
      {result.imageUrl ? (
        <div className="relative overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL from IndexedDB */}
          <img alt={`이미지 ${index + 1} 원본`} className="block w-full" src={result.imageUrl} />
          {result.regions
            .filter((region) => flagged.has(region.id))
            .map((region) => (
              <span
                aria-hidden="true"
                className="absolute rounded-[2px] border-2"
                key={region.id}
                style={{
                  borderColor: flagged.get(region.id),
                  height: `${region.height * 100}%`,
                  left: `${region.x * 100}%`,
                  top: `${region.y * 100}%`,
                  width: `${region.width * 100}%`,
                }}
              />
            ))}
          {visionFindings
            .filter((finding) => finding.imageId === result.imageId)
            .flatMap((finding) => finding.regions ?? [])
            .map((region) => (
              <span
                aria-hidden="true"
                className="absolute rounded-[3px] border-[1.5px] border-dashed border-[var(--color-vision-overlay)]"
                key={region.id}
                style={{
                  height: `${region.height * 100}%`,
                  left: `${region.x * 100}%`,
                  top: `${region.y * 100}%`,
                  width: `${region.width * 100}%`,
                }}
              />
            ))}
        </div>
      ) : (
        <div className="grid aspect-video place-items-center rounded-lg border border-dashed border-[var(--color-hairline)] text-xs text-[var(--color-muted)]">
          이미지를 이 브라우저에서 불러올 수 없습니다
        </div>
      )}
      <figcaption className="mt-2 text-xs leading-5">
        <span className="font-medium">이미지 {index + 1}</span>
        <span className="text-[var(--color-muted)]">
          {" "}
          · {result.status === "failed"
            ? "OCR 실패"
            : `인식 신뢰도 ${Math.round(result.confidence * 100)}% · 영역 ${result.regions.length}개`}{" "}
          · 후보 {imageFindings.length}개
        </span>
        {imageFindings.length > 0 ? (
          <span className="mt-1 block text-[var(--color-body)]">
            {imageFindings
              .map((finding) => `${finding.matchedTerm} (${getFindingLocationLabel(finding, ocrResults).replace(/^이미지 \d+ · /, "")})`)
              .join(", ")}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}

function ReportSection({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="mt-9">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[var(--color-muted)]">{label}</dt>
      <dd className="mt-0.5 truncate font-medium">{value}</dd>
    </div>
  );
}

function Figure({ detail, label, value }: { detail: string; label: string; value: string }) {
  return (
    <div className="bg-[var(--color-canvas)] px-4 py-3">
      <p className="text-xs text-[var(--color-muted)]">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
      <p className="mt-0.5 text-2xs text-[var(--color-muted)]">{detail}</p>
    </div>
  );
}
