"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cx } from "@/lib/utils";

type ThemeMode = "dark" | "light";

const themeStorageKey = "brandguard.theme";
const themeChangeEvent = "brandguard-theme-change";

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );
  const isDark = theme === "dark";

  return (
    <div
      aria-label="화면 테마 선택"
      className="inline-flex shrink-0 items-center rounded-full border border-[var(--color-hairline)] p-0.5"
      role="group"
    >
      <ThemeOption
        isActive={!isDark}
        label="라이트 모드"
        onClick={() => setTheme("light")}
        theme="light"
      />
      <ThemeOption
        isActive={isDark}
        label="다크 모드"
        onClick={() => setTheme("dark")}
        theme="dark"
      />
    </div>
  );
}

function ThemeOption({
  isActive,
  label,
  onClick,
  theme,
}: {
  isActive: boolean;
  label: string;
  onClick: () => void;
  theme: ThemeMode;
}) {
  const Icon = theme === "light" ? Sun : Moon;

  return (
    <button
      aria-label={label}
      aria-pressed={isActive}
      className={cx(
        "inline-grid size-7 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
        isActive
          ? "bg-[var(--color-surface-strong)] text-[var(--color-ink)]"
          : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
      )}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon aria-hidden="true" size={14} strokeWidth={1.9} />
    </button>
  );
}

function subscribeTheme(listener: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === themeStorageKey) {
      listener();
    }
  };

  window.addEventListener(themeChangeEvent, listener);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(themeChangeEvent, listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getThemeSnapshot(): ThemeMode {
  if (typeof document === "undefined") {
    return "light";
  }

  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getThemeServerSnapshot(): ThemeMode {
  return "light";
}

function setTheme(theme: ThemeMode) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem(themeStorageKey, theme);
  window.dispatchEvent(new Event(themeChangeEvent));
}
