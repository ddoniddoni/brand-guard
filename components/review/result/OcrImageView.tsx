"use client";

import { Minus, PencilLine, Plus } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { memo, useMemo, useState } from "react";
import { getSeverityLabel } from "@/features/policy/labels";
import type { PolicyFinding } from "@/features/policy/types";
import {
  getFindingRegionIds,
  getHighestSeverity,
  getSeverityColor,
} from "@/features/review/result-view";
import type { OcrResult, OcrTextRegion } from "@/features/review/types";
import type { VisionAiFinding } from "@/features/vision-ai/types";
import { cx } from "@/lib/utils";

const zoomLevels = [1, 1.5, 2, 3];

export const OcrImageView = memo(function OcrImageView({
  findings,
  ocrResults,
  onCorrectRegion,
  onSelectImage,
  onSelectRegion,
  selectedImageId,
  selectedRegionId,
  selectedVisionFindingId = "",
  visionFindings = [],
  visionSlot,
}: {
  findings: PolicyFinding[];
  ocrResults: OcrResult[];
  onCorrectRegion: (imageId: string, regionId: string, text: string) => void;
  onSelectImage: (imageId: string) => void;
  onSelectRegion: (imageId: string, regionId: string) => void;
  selectedImageId: string;
  selectedRegionId: string;
  selectedVisionFindingId?: string;
  visionFindings?: VisionAiFinding[];
  visionSlot?: ReactNode;
}) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const ocrResult =
    ocrResults.find((result) => result.imageId === selectedImageId) ??
    ocrResults[0];
  const findingsByRegion = useMemo(() => {
    const grouped = new Map<string, PolicyFinding[]>();

    findings.forEach((finding) => {
      getFindingRegionIds(finding).forEach((regionId) => {
        grouped.set(regionId, [...(grouped.get(regionId) ?? []), finding]);
      });
    });

    return grouped;
  }, [findings]);

  if (!ocrResult) {
    return (
      <div className="px-6 py-16 text-center lg:px-12">
        <p className="text-sm font-medium">업로드된 이미지가 없습니다</p>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          이미지를 함께 검수하면 OCR 문구와 위치가 이곳에 표시됩니다.
        </p>
      </div>
    );
  }

  const zoom = zoomLevels[zoomIndex];

  return (
    <div className="grid gap-5 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      {ocrResults.length > 1 ? (
        <div
          aria-label="검수 이미지 선택"
          className="flex gap-2 overflow-x-auto pb-1"
          role="group"
        >
          {ocrResults.map((result, index) => {
            const isActive = result.imageId === ocrResult.imageId;
            const count = findings.filter(
              (finding) => finding.imageId === result.imageId,
            ).length;

            return (
              <button
                aria-pressed={isActive}
                className={cx(
                  "flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
                  isActive
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "border-[var(--color-hairline)] hover:bg-[var(--color-surface-soft)]",
                )}
                key={result.imageId}
                onClick={() => onSelectImage(result.imageId)}
                type="button"
              >
                <span>이미지 {index + 1}</span>
                <span className="max-w-40 truncate opacity-75">
                  {result.fileName ?? "파일명 없음"}
                </span>
                {count > 0 ? (
                  <span
                    aria-hidden="true"
                    className="tabular-nums opacity-75"
                  >
                    · {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {ocrResult.fileName ?? "파일명 없음"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            {getOcrStatusLabel(ocrResult.status)}
            {ocrResult.status === "succeeded"
              ? ` · 평균 인식 신뢰도 ${Math.round(ocrResult.confidence * 100)}%`
              : null}
          </p>
        </div>
        <div
          aria-label="이미지 확대"
          className="flex items-center rounded-full border border-[var(--color-hairline)]"
          role="group"
        >
          <button
            aria-label="축소"
            className="flex size-9 items-center justify-center rounded-full hover:bg-[var(--color-surface-soft)] disabled:opacity-35"
            disabled={zoomIndex === 0}
            onClick={() => setZoomIndex((index) => Math.max(0, index - 1))}
            type="button"
          >
            <Minus aria-hidden="true" size={15} strokeWidth={1.8} />
          </button>
          <span className="w-12 text-center text-xs tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            aria-label="확대"
            className="flex size-9 items-center justify-center rounded-full hover:bg-[var(--color-surface-soft)] disabled:opacity-35"
            disabled={zoomIndex === zoomLevels.length - 1}
            onClick={() =>
              setZoomIndex((index) => Math.min(zoomLevels.length - 1, index + 1))
            }
            type="button"
          >
            <Plus aria-hidden="true" size={15} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {ocrResult.status === "failed" ? (
        <p className="rounded-lg border border-[var(--color-risk-high-text)] bg-[var(--color-risk-high-bg)] px-3 py-2 text-sm leading-6 text-[var(--color-risk-high-text)]">
          {ocrResult.errorMessage ?? "OCR을 완료하지 못했습니다."}
        </p>
      ) : null}

      {ocrResult.status === "succeeded" && ocrResult.confidence < 0.75 ? (
        <p className="rounded-lg border border-[var(--color-risk-medium-text)] bg-[var(--color-risk-medium-bg)] px-3 py-2 text-xs leading-5 text-[var(--color-risk-medium-text)]">
          인식 신뢰도가 낮습니다. 작은 글자, 장식 폰트, 낮은 대비 영역은 원본
          이미지와 함께 다시 확인하세요.
        </p>
      ) : null}

      {ocrResult.imageUrl ? (
        <div className="overflow-auto rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]">
          <div
            className="ocr-image-canvas relative"
            data-testid="ocr-image-stage"
            style={{ width: `${zoom * 100}%` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local data URL from IndexedDB */}
            <img
              alt={`${ocrResult.fileName ?? "업로드 이미지"} OCR 검수 이미지`}
              className="block h-auto w-full"
              src={ocrResult.imageUrl}
            />
            {visionFindings
              .filter((finding) => finding.imageId === ocrResult.imageId)
              .flatMap((finding) =>
                (finding.regions ?? []).map((region) => (
                  <span
                    aria-hidden="true"
                    className={cx(
                      "vision-region pointer-events-none absolute rounded-[4px]",
                      finding.id === selectedVisionFindingId
                        ? "vision-region-selected"
                        : null,
                    )}
                    data-vision-region={finding.id}
                    key={`${finding.id}-${region.id}`}
                    style={{
                      height: `${region.height * 100}%`,
                      left: `${region.x * 100}%`,
                      top: `${region.y * 100}%`,
                      width: `${region.width * 100}%`,
                    }}
                  >
                    <span className="vision-region-tag">AI</span>
                  </span>
                )),
              )}
            {ocrResult.regions.map((region, index) => (
              <RegionBox
                findings={findingsByRegion.get(region.id) ?? []}
                index={index}
                isSelected={region.id === selectedRegionId}
                key={region.id}
                onSelect={() => onSelectRegion(ocrResult.imageId, region.id)}
                region={region}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-[var(--color-hairline)] px-6 text-center text-sm leading-6 text-[var(--color-muted)]">
          저장된 이미지 원본을 불러오지 못했습니다.
        </div>
      )}

      {visionSlot}

      <RegionList
        findingsByRegion={findingsByRegion}
        fullText={ocrResult.fullText}
        onCorrectRegion={(regionId, text) =>
          onCorrectRegion(ocrResult.imageId, regionId, text)
        }
        onSelectRegion={(regionId) =>
          onSelectRegion(ocrResult.imageId, regionId)
        }
        regions={ocrResult.regions}
        selectedRegionId={selectedRegionId}
        status={ocrResult.status}
      />
    </div>
  );
});

function RegionBox({
  findings,
  index,
  isSelected,
  onSelect,
  region,
}: {
  findings: PolicyFinding[];
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  region: OcrTextRegion;
}) {
  const severity = getHighestSeverity(findings);

  return (
    <button
      aria-label={`${index + 1}번째 OCR 영역: ${region.text}`}
      aria-pressed={isSelected}
      className={cx(
        "ocr-region group absolute rounded-[3px] focus-visible:outline-none",
        severity ? "ocr-region-flagged" : "ocr-region-plain",
        isSelected ? "ocr-region-selected" : null,
      )}
      data-region-id={region.id}
      onClick={onSelect}
      style={
        {
          "--sev": severity
            ? getSeverityColor(severity)
            : "var(--color-muted-soft)",
          height: `${region.height * 100}%`,
          left: `${region.x * 100}%`,
          top: `${region.y * 100}%`,
          width: `${region.width * 100}%`,
        } as CSSProperties
      }
      type="button"
    >
      <span
        className={cx(
          "pointer-events-none absolute left-0 z-10 hidden w-max max-w-64 rounded-md bg-[var(--color-inverse-canvas)] px-2.5 py-1.5 text-left text-xs leading-5 text-[var(--color-inverse-ink)] shadow-lg group-hover:block group-focus-visible:block",
          region.y < 0.2 ? "top-full mt-1.5" : "bottom-full mb-1.5",
        )}
        role="tooltip"
      >
        <span className="block font-medium">{region.text}</span>
        <span className="block opacity-70">
          인식 신뢰도 {Math.round(region.confidence * 100)}%
          {severity ? ` · ${getSeverityLabel(severity)} 후보` : ""}
        </span>
      </span>
    </button>
  );
}

function RegionList({
  findingsByRegion,
  fullText,
  onCorrectRegion,
  onSelectRegion,
  regions,
  selectedRegionId,
  status,
}: {
  findingsByRegion: Map<string, PolicyFinding[]>;
  fullText: string;
  onCorrectRegion: (regionId: string, text: string) => void;
  onSelectRegion: (regionId: string) => void;
  regions: OcrTextRegion[];
  selectedRegionId: string;
  status: OcrResult["status"];
}) {
  const [editingRegionId, setEditingRegionId] = useState("");

  if (regions.length === 0) {
    return (
      <section className="grid gap-2">
        <h3 className="text-xs font-medium text-[var(--color-muted)]">
          추출 문구
        </h3>
        {fullText ? (
          <p className="whitespace-pre-wrap rounded-lg border border-[var(--color-hairline)] p-4 text-sm leading-7">
            {fullText}
          </p>
        ) : status !== "failed" ? (
          <p className="rounded-lg border border-dashed border-[var(--color-hairline)] p-4 text-sm text-[var(--color-muted)]">
            이미지에서 텍스트를 찾지 못했습니다.
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-medium text-[var(--color-muted)]">
          추출 문구
        </h3>
        <span className="text-xs text-[var(--color-muted)]">
          잘못 인식된 문구는 교정하면 즉시 다시 검사합니다
        </span>
      </div>
      <ol className="divide-y divide-[var(--color-hairline)] overflow-hidden rounded-lg border border-[var(--color-hairline)]">
        {regions.map((region, index) => {
          const severity = getHighestSeverity(
            findingsByRegion.get(region.id) ?? [],
          );

          return (
            <li key={region.id}>
              {editingRegionId === region.id ? (
                <RegionCorrectionForm
                  index={index}
                  onCancel={() => setEditingRegionId("")}
                  onSubmit={(text) => {
                    onCorrectRegion(region.id, text);
                    setEditingRegionId("");
                  }}
                  region={region}
                />
              ) : (
                <RegionRow
                  index={index}
                  isSelected={region.id === selectedRegionId}
                  onEdit={() => setEditingRegionId(region.id)}
                  onSelect={() => onSelectRegion(region.id)}
                  region={region}
                  severity={severity}
                />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function RegionRow({
  index,
  isSelected,
  onEdit,
  onSelect,
  region,
  severity,
}: {
  index: number;
  isSelected: boolean;
  onEdit: () => void;
  onSelect: () => void;
  region: OcrTextRegion;
  severity: ReturnType<typeof getHighestSeverity>;
}) {
  return (
    <div
      className={cx(
        "group grid grid-cols-[minmax(0,1fr)_auto] items-center transition-colors",
        isSelected
          ? "bg-[var(--color-selected-row)]"
          : "hover:bg-[var(--color-surface-soft)]",
      )}
    >
      <button
        aria-pressed={isSelected}
        className="grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 py-2.5 pl-3 text-left text-sm leading-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-info-border)]"
        onClick={onSelect}
        type="button"
      >
        <span className="font-mono text-xs tabular-nums text-[var(--color-muted)]">
          {index + 1}
        </span>
        <span className="flex min-w-0 items-center gap-2">
          {severity ? (
            <span
              aria-label={`${getSeverityLabel(severity)} 후보 포함`}
              className="size-2 shrink-0 rounded-full"
              role="img"
              style={{ background: getSeverityColor(severity) }}
            />
          ) : null}
          <span className="truncate">{region.text}</span>
          {region.correctedFrom !== undefined ? (
            <span
              className="shrink-0 rounded-full bg-[var(--color-surface-strong)] px-1.5 text-[11px] text-[var(--color-muted)]"
              title={`OCR 인식 문구: ${region.correctedFrom}`}
            >
              교정됨
            </span>
          ) : null}
        </span>
        <span
          className={cx(
            "text-xs tabular-nums",
            region.confidence < 0.7
              ? "text-[var(--color-risk-medium-text)]"
              : "text-[var(--color-muted)]",
          )}
        >
          {Math.round(region.confidence * 100)}%
        </span>
      </button>
      <button
        aria-label={`${index + 1}번째 영역 문구 교정`}
        className="mx-1.5 flex size-8 items-center justify-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-surface-strong)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
        onClick={onEdit}
        title="문구 교정"
        type="button"
      >
        <PencilLine aria-hidden="true" size={14} strokeWidth={1.8} />
      </button>
    </div>
  );
}

function RegionCorrectionForm({
  index,
  onCancel,
  onSubmit,
  region,
}: {
  index: number;
  onCancel: () => void;
  onSubmit: (text: string) => void;
  region: OcrTextRegion;
}) {
  const [draft, setDraft] = useState(region.text);

  return (
    <form
      className="grid gap-2 bg-[var(--color-surface-soft)] px-3 py-3"
      onSubmit={(event) => {
        event.preventDefault();

        if (draft.trim()) {
          onSubmit(draft);
        }
      }}
    >
      <label className="grid gap-1.5">
        <span className="text-xs text-[var(--color-muted)]">
          {index + 1}번째 영역 · OCR 인식 문구:{" "}
          {region.correctedFrom ?? region.text}
        </span>
        <input
          aria-label="OCR 문구 교정"
          autoFocus
          className="app-input min-h-9 px-2.5 text-sm"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              onCancel();
            }
          }}
          value={draft}
        />
      </label>
      <div className="flex gap-1.5">
        <button
          className="inline-flex min-h-8 items-center rounded-full bg-[var(--color-primary)] px-3 text-xs font-medium text-[var(--color-on-primary)] disabled:opacity-50"
          disabled={!draft.trim()}
          type="submit"
        >
          교정 후 다시 검사
        </button>
        <button
          className="inline-flex min-h-8 items-center rounded-full px-3 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
          onClick={onCancel}
          type="button"
        >
          취소
        </button>
      </div>
    </form>
  );
}

function getOcrStatusLabel(status: OcrResult["status"]) {
  if (status === "succeeded") {
    return "OCR 추출 완료";
  }

  if (status === "failed") {
    return "OCR 추출 실패";
  }

  if (status === "empty") {
    return "추출된 문구 없음";
  }

  return "OCR 미실행";
}
