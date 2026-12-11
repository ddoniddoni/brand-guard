import { BookOpen, FileClock, Plus, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const navigation = [
  { href: "/reviews/new", icon: Plus, label: "콘텐츠 검수", shortLabel: "새 검수" },
  { href: "/dictionaries", icon: BookOpen, label: "정책 사전", shortLabel: "정책 사전" },
  { href: "/history", icon: FileClock, label: "검수 기록", shortLabel: "검수 기록" },
  { href: "/settings/ai", icon: Sparkles, label: "AI 설정", shortLabel: "AI 설정" },
];

export function AppShell({
  activePath,
  children,
}: {
  activePath: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--color-canvas)] text-[var(--color-ink)] lg:fixed lg:inset-0 lg:h-dvh lg:overflow-hidden">
      <div className="grid min-h-screen min-w-0 lg:h-dvh lg:grid-cols-[var(--app-sidebar-w)_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">
          <div className="flex min-w-0 items-center justify-between gap-3 px-4 py-3 lg:h-[var(--app-header-h)] lg:shrink-0 lg:border-b lg:border-[var(--color-hairline)] lg:px-4 lg:py-0">
            <BrandLink />
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
          </div>

          <nav
            aria-label="주요 메뉴"
            className="grid grid-cols-4 gap-1 px-3 pb-3 lg:grid-cols-1 lg:gap-0.5 lg:px-3 lg:py-4"
          >
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = getIsActivePath(activePath, item.href);

              return (
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={cx(
                    "flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] lg:min-h-9 lg:justify-start lg:gap-2.5 lg:px-2.5 lg:text-sm",
                    isActive
                      ? "bg-[var(--color-surface-strong)] font-semibold text-[var(--color-ink)]"
                      : "text-[var(--color-muted)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-ink)]",
                  )}
                  href={item.href}
                  key={item.href}
                >
                  <Icon
                    aria-hidden="true"
                    className="shrink-0"
                    size={16}
                    strokeWidth={isActive ? 2 : 1.8}
                  />
                  <span className="truncate lg:hidden">{item.shortLabel}</span>
                  <span className="hidden truncate lg:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto hidden gap-3 border-t border-[var(--color-hairline)] px-5 py-4 lg:grid">
            <p className="text-2xs text-[var(--color-muted)]">
              검수 결과는 정책 매칭 후보입니다. 최종 수정 여부는 담당자가 맥락을
              보고 결정합니다. 데이터는 이 브라우저에만 저장됩니다.
            </p>
            <div className="flex items-center justify-between gap-3">
              <span className="text-2xs text-[var(--color-muted-soft)]">화면 테마</span>
              <ThemeToggle />
            </div>
          </div>
        </aside>

        <main className="min-w-0 overflow-x-clip bg-[var(--color-canvas)] lg:h-dvh lg:overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

function BrandLink() {
  return (
    <Link
      className="flex min-h-10 min-w-0 items-center gap-2.5 rounded-lg pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
      href="/reviews/new"
    >
      <span className="brand-mark flex size-8 shrink-0 items-center justify-center rounded-lg">
        <ShieldCheck aria-hidden="true" size={17} strokeWidth={1.9} />
      </span>
      <span className="min-w-0">
        <span className="brand-wordmark block truncate text-[15px] font-semibold leading-5 tracking-[-0.02em]">
          BrandGuard
        </span>
        <span className="block truncate text-2xs text-[var(--color-muted)]">
          브랜드 정책 기반 검수
        </span>
      </span>
    </Link>
  );
}

function getIsActivePath(activePath: string, href: string) {
  return activePath === href;
}
