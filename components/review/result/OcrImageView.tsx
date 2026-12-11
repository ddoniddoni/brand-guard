"use client";

import { Minus, Plus } from "lucide-react";
import type { CSSProperties } from "react";
import { memo, useMemo, useState } from "react";
import { getSeverityLabel } from "@/features/policy/labels";
import type { PolicyFinding } from "@/features/policy/types";
import {
  getHighestSeverity,
  getSeverityColor,
} from "@/features/review/result-view";
import type { OcrResult, OcrTextRegion } from "@/features/review/types";
import { cx } from "@/lib/utils";

const zoomLevels = [1, 1.5, 2, 3];

export const OcrImageView = memo(function OcrImageView({
  findings,
  ocrResults,
  onSelectImage,
  onSelectRegion,
  selectedImageId,
  selectedRegionId,
}: {
  findings: PolicyFinding[];
  ocrResults: OcrResult[];
  onSelectImage: (imageId: string) => void;
  onSelectRegion: (imageId: string, regionId: string) => void;
  selectedImageId: string;
  selectedRegionId: string;
}) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const ocrResult =
    ocrResults.find((result) => result.imageId === selectedImageId) ??
    ocrResults[0];
  const findingsByRegion = useMemo(() => {
    const grouped = new Map<string, PolicyFinding[]>();

    findings.forEach((finding) => {
      if (finding.regionId) {
        grouped.set(finding.regionId, [
          ...(grouped.get(finding.regionId) ?? []),
          finding,
        ]);
      }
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

      <RegionList
        findingsByRegion={findingsByRegion}
        fullText={ocrResult.fullText}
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
  onSelectRegion,
  regions,
  selectedRegionId,
  status,
}: {
  findingsByRegion: Map<string, PolicyFinding[]>;
  fullText: string;
  onSelectRegion: (regionId: string) => void;
  regions: OcrTextRegion[];
  selectedRegionId: string;
  status: OcrResult["status"];
}) {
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
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium text-[var(--color-muted)]">
          추출 문구
        </h3>
        <span className="text-xs tabular-nums text-[var(--color-muted)]">
          {regions.length}개 영역
        </span>
      </div>
      <ol className="divide-y divide-[var(--color-hairline)] overflow-hidden rounded-lg border border-[var(--color-hairline)]">
        {regions.map((region, index) => {
          const severity = getHighestSeverity(
            findingsByRegion.get(region.id) ?? [],
          );
          const isSelected = region.id === selectedRegionId;

          return (
            <li key={region.id}>
              <button
                aria-pressed={isSelected}
                className={cx(
                  "grid w-full grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-left text-sm leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-info-border)]",
                  isSelected
                    ? "bg-[var(--color-selected-row)]"
                    : "hover:bg-[var(--color-surface-soft)]",
                )}
                onClick={() => onSelectRegion(region.id)}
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
            </li>
          );
        })}
      </ol>
    </section>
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
