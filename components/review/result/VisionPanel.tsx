"use client";

import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import type { VisionConnectionState } from "@/features/review/types";
import {
  getVisionProviderLabel,
  getVisionStatusLabel,
} from "@/features/vision-ai/labels";
import {
  canRunVisionAnalysis,
  type VisionAiFinding,
  type VisionAnalysisRecord,
} from "@/features/vision-ai/types";
import { formatShortDateTime } from "@/lib/format";
import { cx } from "@/lib/utils";

/**
 * Reference-only visual review candidates. They are deliberately kept apart
 * from policy findings: no decisions, no replacement, no auto-fix.
 */
export function VisionPanel({
  connectionState,
  error,
  imageId,
  isRunning,
  onRun,
  onSelectFinding,
  record,
  selectedFindingId,
}: {
  connectionState: VisionConnectionState;
  error: string;
  imageId: string;
  isRunning: boolean;
  onRun: () => void;
  onSelectFinding: (findingId: string) => void;
  record?: VisionAnalysisRecord;
  selectedFindingId: string;
}) {
  const canRun = canRunVisionAnalysis(connectionState);

  if (!record) {
    return (
      <section
        aria-label="AI 이미지 분석"
        className="grid gap-3 rounded-xl border border-dashed border-[var(--color-hairline)] px-4 py-4"
      >
        <PanelHeading
          meta={getVisionStatusLabel(connectionState)}
          title="AI 이미지 분석"
        />
        {canRun ? (
          <>
            <p className="text-sm leading-6 text-[var(--color-muted)]">
              OCR 문구 외에 문구 배치, 혜택·조건 표기 크기 같은 시각 요소를 참고용
              검토 후보로 추가합니다. 결과는 판정 진행에 포함되지 않습니다.
            </p>
            <div>
              <Button disabled={isRunning} onClick={onRun} size="sm" variant="secondary">
                {isRunning ? (
                  <Loader2 aria-hidden="true" className="animate-spin" size={14} />
                ) : (
                  <Sparkles aria-hidden="true" size={14} strokeWidth={1.8} />
                )}
                {isRunning ? "AI 이미지 분석 중" : "AI 이미지 분석 실행"}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm leading-6 text-[var(--color-muted)]">
            {connectionState === "connection_failed"
              ? "AI 이미지 분석 서버 설정을 확인해야 합니다. 대본/문구와 OCR 문구 검사는 그대로 사용할 수 있습니다."
              : "AI 이미지 분석이 아직 연결되지 않았습니다. 현재는 대본/문구 검사와 OCR 기반 이미지 문구 검사가 가능합니다."}{" "}
            <Link
              className="underline underline-offset-4 hover:text-[var(--color-ink)]"
              href="/settings/ai"
            >
              연결 설정
            </Link>
          </p>
        )}
        <ErrorLine message={error} />
      </section>
    );
  }

  const imageFindings = record.findings.filter(
    (finding) => !finding.imageId || finding.imageId === imageId,
  );
  const isMock = record.provider === "mockVisionProvider";

  return (
    <section
      aria-label="AI 이미지 분석"
      className="grid gap-3"
      data-testid="vision-panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PanelHeading
          badge={isMock ? "Mock" : getVisionProviderLabel(record.provider)}
          meta={`참고용 시각 검토 후보 ${imageFindings.length}개 · ${formatShortDateTime(record.analyzedAt)} 분석`}
          title="AI 이미지 분석"
        />
        {canRun ? (
          <Button
            aria-label="AI 이미지 분석 다시 실행"
            disabled={isRunning}
            onClick={onRun}
            size="sm"
            variant="ghost"
          >
            {isRunning ? (
              <Loader2 aria-hidden="true" className="animate-spin" size={14} />
            ) : (
              <RefreshCw aria-hidden="true" size={14} strokeWidth={1.8} />
            )}
            다시 실행
          </Button>
        ) : null}
      </div>

      <p className="text-xs leading-5 text-[var(--color-muted)]">{record.summary}</p>
      <ErrorLine message={error} />

      {imageFindings.length > 0 ? (
        <ol className="grid gap-2">
          {imageFindings.map((finding) => (
            <li key={finding.id}>
              <VisionFindingItem
                finding={finding}
                isSelected={finding.id === selectedFindingId}
                onSelect={() =>
                  onSelectFinding(finding.id === selectedFindingId ? "" : finding.id)
                }
              />
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-lg border border-dashed border-[var(--color-hairline)] p-4 text-sm text-[var(--color-muted)]">
          이 이미지에서 만든 시각 검토 후보가 없습니다.
        </p>
      )}
    </section>
  );
}

function PanelHeading({
  badge,
  meta,
  title,
}: {
  badge?: string;
  meta: string;
  title: string;
}) {
  return (
    <div className="min-w-0">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-[var(--color-vision)]"
        />
        {title}
        {badge ? (
          <span className="rounded-full border border-[var(--color-hairline)] px-1.5 text-2xs font-medium text-[var(--color-muted)]">
            {badge}
          </span>
        ) : null}
      </h3>
      <p className="mt-0.5 text-xs text-[var(--color-muted)]">{meta}</p>
    </div>
  );
}

function VisionFindingItem({
  finding,
  isSelected,
  onSelect,
}: {
  finding: VisionAiFinding;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const hasRegions = Boolean(finding.regions?.length);

  return (
    <article
      className={cx(
        "rounded-lg border transition-colors",
        isSelected
          ? "border-[var(--color-vision)] bg-[var(--color-selected-row)]"
          : "border-[var(--color-hairline)]",
      )}
      data-vision-finding={finding.id}
    >
      <button
        aria-expanded={isSelected}
        className="flex w-full items-start gap-3 px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-info-border)]"
        onClick={onSelect}
        type="button"
      >
        <SeverityBadge className="min-h-6 px-2 py-0.5" severity={finding.severity} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-6">{finding.title}</span>
          <span className="block text-xs leading-5 text-[var(--color-muted)]">
            참고 신뢰도 {Math.round(finding.confidence * 100)}%
            {hasRegions ? " · 이미지에 점선으로 표시" : ""}
          </span>
        </span>
      </button>
      {isSelected ? (
        <div className="grid gap-2 border-t border-[var(--color-hairline)] px-3.5 py-3 text-sm leading-6">
          <p>{finding.description}</p>
          {finding.evidence.length > 0 ? (
            <ul className="grid gap-0.5 text-xs leading-5 text-[var(--color-muted)]">
              {finding.evidence.map((item) => (
                <li className="flex gap-1.5" key={item}>
                  <span aria-hidden="true">·</span>
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs leading-5 text-[var(--color-muted)]">
            {finding.falsePositiveNote}
          </p>
        </div>
      ) : null}
    </article>
  );
}

function ErrorLine({ message }: { message: string }) {
  return message ? (
    <p className="text-xs text-[var(--color-risk-high-text)]" role="alert">
      {message}
    </p>
  ) : null;
}
