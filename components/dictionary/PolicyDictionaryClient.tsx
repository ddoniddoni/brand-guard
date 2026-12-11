"use client";

import { Plus, Search } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { PolicyTermPanel } from "@/components/dictionary/PolicyTermPanel";
import { PolicyTermTable } from "@/components/dictionary/PolicyTermTable";
import { HeaderStats, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  getDefaultPolicyTerms,
  getStoredPolicyTerms,
  savePolicyTerms,
  subscribeToPolicyTerms,
} from "@/features/policy/local-policy-store";
import { emptyPolicyTermDraft, type PolicyTermDraft } from "@/features/policy/schema";
import type { PolicyTerm, PolicyTermType } from "@/features/policy/types";
import { cx } from "@/lib/utils";

type TypeFilter = "all" | PolicyTermType;
type StatusFilter = "all" | "enabled" | "disabled";
type PanelState = { mode: "closed" } | { mode: "add" } | { mode: "edit"; termId: string };

export function PolicyDictionaryClient() {
  const terms = useSyncExternalStore(
    subscribeToPolicyTerms,
    getStoredPolicyTerms,
    getDefaultPolicyTerms,
  );
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [panel, setPanel] = useState<PanelState>({ mode: "closed" });

  const editingTerm =
    panel.mode === "edit" ? terms.find((term) => term.id === panel.termId) : undefined;
  const isPanelOpen = panel.mode === "add" || Boolean(editingTerm);

  const counts = useMemo(() => {
    const enabled = terms.filter((term) => term.enabled);
    return {
      caution: terms.filter((term) => term.type === "caution").length,
      enabled: enabled.length,
      enabledCaution: enabled.filter((term) => term.type === "caution").length,
      enabledForbidden: enabled.filter((term) => term.type === "forbidden").length,
      forbidden: terms.filter((term) => term.type === "forbidden").length,
    };
  }, [terms]);

  const filteredTerms = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("ko-KR");

    return terms.filter((term) => {
      if (typeFilter !== "all" && term.type !== typeFilter) {
        return false;
      }
      if (statusFilter === "enabled" && !term.enabled) {
        return false;
      }
      if (statusFilter === "disabled" && term.enabled) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }

      return [term.term, term.reason, term.replacementSuggestion ?? ""]
        .join(" ")
        .toLocaleLowerCase("ko-KR")
        .includes(normalizedQuery);
    });
  }, [query, statusFilter, terms, typeFilter]);

  const openPanel = (next: PanelState) => {
    setPanel(next);
    // On narrow screens the panel sits above the table; bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      window.requestAnimationFrame(() => {
        document.getElementById("policy-term-panel")?.scrollIntoView({ block: "start" });
      });
    }
  };

  const handleSubmit = (draft: PolicyTermDraft) => {
    const timestamp = new Date().toISOString();
    const fields = {
      category: draft.category,
      matchType: draft.matchType,
      reason: draft.reason,
      replacementSuggestion: draft.replacementSuggestion || undefined,
      severity: draft.severity,
      term: draft.term,
      type: draft.type,
    };

    if (editingTerm) {
      savePolicyTerms(
        terms.map((term) =>
          term.id === editingTerm.id ? { ...term, ...fields, updatedAt: timestamp } : term,
        ),
      );
    } else {
      const nextTerm: PolicyTerm = {
        ...fields,
        brandId: "brand-northstar",
        createdAt: timestamp,
        enabled: true,
        id: `term-local-${Date.now().toString(36)}`,
        updatedAt: timestamp,
      };
      savePolicyTerms([nextTerm, ...terms]);
    }

    setPanel({ mode: "closed" });
  };

  const handleDelete = () => {
    if (!editingTerm) {
      return;
    }
    savePolicyTerms(terms.filter((term) => term.id !== editingTerm.id));
    setPanel({ mode: "closed" });
  };

  return (
    <>
      <PageHeader
        action={
          <Button onClick={() => openPanel({ mode: "add" })} variant="primary">
            <Plus aria-hidden="true" size={16} strokeWidth={1.8} />
            정책 추가
          </Button>
        }
        description="공개 전 확인해야 하는 금지어·주의어와 대체 표현을 관리합니다. 모든 검수에 같은 사전이 적용됩니다."
        meta={
          <HeaderStats
            items={[
              { label: "활성 정책", value: counts.enabled },
              { label: "금지어", value: counts.enabledForbidden },
              { label: "주의어", value: counts.enabledCaution },
            ]}
          />
        }
        title="정책 사전 관리"
      />

      <div
        className={cx(
          "grid min-w-0",
          isPanelOpen && "lg:grid-cols-[minmax(0,1fr)_400px]",
        )}
      >
        <section aria-label="정책 목록" className="order-2 min-w-0 lg:order-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3.5 sm:px-6 lg:px-8">
            <label className="relative w-full sm:w-64">
              <span className="sr-only">정책 검색</span>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
                size={15}
                strokeWidth={1.8}
              />
              <input
                className="app-input h-9 w-full pl-9 pr-3 text-sm"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="표현, 사유, 대체 표현 검색"
                type="search"
                value={query}
              />
            </label>
            <SegmentedControl
              label="유형 필터"
              onChange={setTypeFilter}
              options={[
                { count: terms.length, label: "전체", value: "all" },
                { count: counts.forbidden, label: "금지어", value: "forbidden" },
                { count: counts.caution, label: "주의어", value: "caution" },
              ]}
              value={typeFilter}
            />
            <SegmentedControl
              label="사용 상태 필터"
              onChange={setStatusFilter}
              options={[
                { label: "전체", value: "all" },
                { label: "사용 중", value: "enabled" },
                { label: "사용 안 함", value: "disabled" },
              ]}
              value={statusFilter}
            />
            <p aria-live="polite" className="ml-auto text-xs text-[var(--color-muted)]">
              {filteredTerms.length}개 표시
            </p>
          </div>

          <div className="border-t border-[var(--color-hairline)]">
            {filteredTerms.length > 0 ? (
              <PolicyTermTable
                compact={isPanelOpen}
                onEdit={(term) => openPanel({ mode: "edit", termId: term.id })}
                onToggle={(nextTerm) =>
                  savePolicyTerms(
                    terms.map((term) => (term.id === nextTerm.id ? nextTerm : term)),
                  )
                }
                selectedTermId={editingTerm?.id ?? ""}
                terms={filteredTerms}
              />
            ) : (
              <div className="px-4 py-16 text-center sm:px-6 lg:px-8">
                <p className="text-sm font-medium">
                  {terms.length === 0 ? "등록된 정책이 없습니다" : "조건에 맞는 정책이 없습니다"}
                </p>
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  {terms.length === 0
                    ? "정책 추가로 금지어나 주의어를 등록하세요."
                    : "검색어나 필터를 바꿔 다시 확인해 주세요."}
                </p>
              </div>
            )}
          </div>
        </section>

        {isPanelOpen ? (
          <aside
            className="order-1 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] lg:sticky lg:top-[var(--app-header-h)] lg:order-2 lg:h-[calc(100dvh-var(--app-header-h))] lg:border-b-0 lg:border-l"
            id="policy-term-panel"
          >
            <PolicyTermPanel
              initialDraft={editingTerm ? toDraft(editingTerm) : emptyPolicyTermDraft}
              key={editingTerm?.id ?? "new"}
              mode={editingTerm ? "edit" : "add"}
              onCancel={() => setPanel({ mode: "closed" })}
              onDelete={editingTerm ? handleDelete : undefined}
              onSubmit={handleSubmit}
            />
          </aside>
        ) : null}
      </div>
    </>
  );
}

function toDraft(term: PolicyTerm): PolicyTermDraft {
  return {
    category: term.category,
    matchType: term.matchType,
    reason: term.reason,
    replacementSuggestion: term.replacementSuggestion ?? "",
    severity: term.severity,
    term: term.term,
    type: term.type,
  };
}
