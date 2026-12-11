"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Trash2, X } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AdaptiveSelect } from "@/components/ui/AdaptiveSelect";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { findTermMatches } from "@/features/policy/filter-engine";
import {
  getMatchTypeDescription,
  getMatchTypeLabel,
  getPolicyCategoryLabel,
  getSeverityLabel,
} from "@/features/policy/labels";
import {
  matchTypeValues,
  policyCategoryValues,
  policyTermDraftSchema,
  severityValues,
  type PolicyTermDraft,
} from "@/features/policy/schema";
import type { MatchType, PolicyCategory, Severity } from "@/features/policy/types";
import { getSeverityColor } from "@/features/review/result-view";

export function PolicyTermPanel({
  initialDraft,
  mode,
  onCancel,
  onDelete,
  onSubmit,
}: {
  initialDraft: PolicyTermDraft;
  mode: "add" | "edit";
  onCancel: () => void;
  onDelete?: () => void;
  onSubmit: (draft: PolicyTermDraft) => void;
}) {
  const form = useForm<PolicyTermDraft>({
    defaultValues: initialDraft,
    resolver: zodResolver(policyTermDraftSchema),
  });
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const values = useWatch({ control: form.control }) as PolicyTermDraft;
  const errors = form.formState.errors;
  const fieldId = (name: string) => `policy-term-${name}`;

  return (
    <form
      aria-label={mode === "edit" ? "정책 수정" : "새 정책 추가"}
      className="flex h-full min-h-0 flex-col"
      id="policy-term-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--color-hairline)] px-5 py-3.5">
        <div>
          <h2 className="text-base font-semibold">
            {mode === "edit" ? "정책 수정" : "새 정책 추가"}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            저장하면 다음 검수부터 적용됩니다.
          </p>
        </div>
        <button
          aria-label="패널 닫기"
          className="inline-grid size-8 place-items-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
          onClick={onCancel}
          type="button"
        >
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>

      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-5 py-5">
        <FormField error={errors.term?.message} htmlFor={fieldId("term")} label="표현">
          <input
            aria-invalid={Boolean(errors.term)}
            autoFocus={mode === "add"}
            className="app-input h-10 w-full px-3 text-sm"
            id={fieldId("term")}
            placeholder={values.matchType === "regex" ? "예: (완치|치료)\\s*보장" : "예: 무료 보장"}
            {...form.register("term")}
          />
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <FormGroup label="유형">
            <SegmentedControl
              label="유형"
              onChange={(value) => form.setValue("type", value)}
              options={[
                { label: "금지어", value: "forbidden" },
                { label: "주의어", value: "caution" },
              ]}
              stretch
              value={values.type}
            />
          </FormGroup>
          <FormGroup label="심각도">
            <SegmentedControl
              label="심각도"
              onChange={(value) => form.setValue("severity", value as Severity)}
              options={severityValues.map((severity) => ({
                icon: (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: getSeverityColor(severity) }}
                  />
                ),
                label: getSeverityLabel(severity),
                value: severity,
              }))}
              stretch
              value={values.severity}
            />
          </FormGroup>
        </div>

        <FormGroup label="카테고리">
          <AdaptiveSelect
            label="카테고리"
            onValueChange={(value) => form.setValue("category", value as PolicyCategory)}
            options={policyCategoryValues.map((category) => ({
              label: getPolicyCategoryLabel(category),
              value: category,
            }))}
            value={values.category}
          />
        </FormGroup>

        <FormGroup
          hint={getMatchTypeDescription(values.matchType)}
          label="매칭 방식"
        >
          <AdaptiveSelect
            label="매칭 방식"
            onValueChange={(value) => form.setValue("matchType", value as MatchType)}
            options={matchTypeValues.map((matchType) => ({
              label: getMatchTypeLabel(matchType),
              value: matchType,
            }))}
            value={values.matchType}
          />
        </FormGroup>

        <FormField error={errors.reason?.message} htmlFor={fieldId("reason")} label="검출 사유">
          <textarea
            aria-invalid={Boolean(errors.reason)}
            className="app-input min-h-20 w-full resize-y px-3 py-2 text-sm leading-6"
            id={fieldId("reason")}
            placeholder="정책상 검토가 필요한 이유"
            {...form.register("reason")}
          />
        </FormField>

        <FormField
          error={errors.replacementSuggestion?.message}
          htmlFor={fieldId("replacement")}
          hint="검수 결과에서 한 번에 적용할 수 있는 수정 제안으로 표시됩니다."
          label="대체 표현"
        >
          <input
            className="app-input h-10 w-full px-3 text-sm"
            id={fieldId("replacement")}
            placeholder="예: 조건 충족 시 제공"
            {...form.register("replacementSuggestion")}
          />
        </FormField>

        <MatchPreview
          matchType={values.matchType}
          severity={values.severity}
          term={values.term ?? ""}
        />
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-hairline)] px-5 py-3">
        {onDelete ? (
          isConfirmingDelete ? (
            <span className="flex items-center gap-1.5">
              <Button onClick={onDelete} size="sm" variant="danger">
                삭제 확인
              </Button>
              <Button onClick={() => setIsConfirmingDelete(false)} size="sm" variant="ghost">
                유지
              </Button>
            </span>
          ) : (
            <Button onClick={() => setIsConfirmingDelete(true)} size="sm" variant="ghost">
              <Trash2 aria-hidden="true" size={14} strokeWidth={1.8} />
              삭제
            </Button>
          )
        ) : (
          <span />
        )}
        <span className="flex gap-2">
          <Button onClick={onCancel} variant="secondary">
            취소
          </Button>
          <Button type="submit" variant="primary">
            <Check aria-hidden="true" size={15} strokeWidth={1.8} />
            {mode === "edit" ? "수정 저장" : "추가"}
          </Button>
        </span>
      </div>
    </form>
  );
}

/** Runs the draft term through the real matcher against a sample sentence. */
function MatchPreview({
  matchType,
  severity,
  term,
}: {
  matchType: MatchType;
  severity: Severity;
  term: string;
}) {
  const [sample, setSample] = useState("");
  const trimmedTerm = term.trim();
  const ranges = useMemo(
    () => (trimmedTerm && sample ? findTermMatches(sample, { matchType, term: trimmedTerm }) : []),
    [matchType, sample, trimmedTerm],
  );
  const chunks = useMemo(() => {
    const parts: Array<{ isMatch: boolean; text: string }> = [];
    let cursor = 0;

    for (const range of ranges) {
      if (range.start > cursor) {
        parts.push({ isMatch: false, text: sample.slice(cursor, range.start) });
      }
      parts.push({ isMatch: true, text: sample.slice(range.start, range.end) });
      cursor = range.end;
    }

    if (cursor < sample.length) {
      parts.push({ isMatch: false, text: sample.slice(cursor) });
    }

    return parts;
  }, [ranges, sample]);

  return (
    <section
      aria-label="매칭 미리보기"
      className="rounded-[var(--radius-panel)] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3.5"
    >
      <label className="block">
        <span className="text-xs font-medium">매칭 미리보기</span>
        <textarea
          className="app-input mt-2 min-h-16 w-full resize-y px-3 py-2 text-sm leading-6"
          onChange={(event) => setSample(event.target.value)}
          placeholder="예시 문장을 입력하면 이 정책이 어디에 걸리는지 보여줍니다."
          value={sample}
        />
      </label>
      {sample && trimmedTerm ? (
        <div className="mt-2.5" aria-live="polite">
          <p className="text-xs text-[var(--color-muted)]">
            {ranges.length > 0 ? `일치 ${ranges.length}건` : "일치하는 표현이 없습니다."}
          </p>
          {ranges.length > 0 ? (
            <p
              className="mt-1.5 whitespace-pre-wrap break-keep text-sm leading-7"
              style={{ "--sev": getSeverityColor(severity) } as CSSProperties}
            >
              {chunks.map((chunk, index) =>
                chunk.isMatch ? (
                  <mark className="finding-mark rounded-[3px] px-0.5" key={index}>
                    {chunk.text}
                  </mark>
                ) : (
                  <span key={index}>{chunk.text}</span>
                ),
              )}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function FormField({
  children,
  error,
  hint,
  htmlFor,
  label,
}: {
  children: ReactNode;
  error?: string;
  hint?: string;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className="min-w-0">
      <label className="text-xs font-medium" htmlFor={htmlFor}>
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p className="mt-1.5 text-xs text-[var(--color-risk-critical-text)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-5 text-[var(--color-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

function FormGroup({
  children,
  hint,
  label,
}: {
  children: ReactNode;
  hint?: string;
  label: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium">{label}</p>
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <p className="mt-1.5 text-xs leading-5 text-[var(--color-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}
