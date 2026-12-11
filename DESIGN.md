# BrandGuard Design System

BrandGuard is a review tool. People use it to read copy closely, compare it with a
policy, and make a call on each candidate. The interface should look like a quiet
document workspace, not a dashboard. Use neutral ink on paper. Color appears only
when it carries meaning.

Tokens live in [app/globals.css](app/globals.css). Shared components live in
[components/ui/](components/ui/) and [components/layout/](components/layout/).
The review result workspace ([components/review/result/](components/review/result/))
is the reference screen. When in doubt, match it.

---

## Principles

1. **Color means severity.** Red, orange, amber and green appear only for
   긴급/높음/보통/낮음. Text marks, OCR regions, badges and bars all use the same
   severity color, so a candidate looks the same everywhere. Do not use these
   colors to decorate anything else.
2. **One surface, divided by hairlines.** Pages are full-bleed sections separated
   by 1px lines. Cards are for things you act on, such as a finding card or the
   sample campaign strip. Never put a card inside a card. Never stack a row of
   metric cards.
3. **Numbers stay inline.** Page-level figures go in the header as
   `HeaderStats` ("활성 정책 5 · 금지어 2"). They go beside the title, not in big
   tiles above the content.
4. **Edit beside, not over.** Editing opens a side panel next to the list. The
   list stays visible and the selected row stays highlighted. Use modals only for
   destructive confirmation, and prefer an inline second click ("삭제 → 삭제 확인").
5. **Communicate uncertainty.** Every result surface carries human-review wording
   (see [Wording](#wording)). Visual weight never implies a final verdict.

---

## Tokens

### Color

| Token | Light | Use |
| --- | --- | --- |
| `--color-canvas` / `--color-panel` | `#ffffff` | Page and panel background |
| `--color-surface-soft` | `#f7f7f5` | Hover, secondary areas (form sidebar, quote boxes) |
| `--color-surface-strong` | `#ededeb` | Active nav item, empty bar track, selected toggle |
| `--color-selected-row` | `#f4f4f1` | Selected table row (with an inset 2px ink bar) |
| `--color-hairline` | `#e6e6e3` | Section and table borders |
| `--color-hairline-soft` | `#f1f1ee` | Row dividers inside a list |
| `--color-ink` | `#0a0a0a` | Headings, primary text |
| `--color-body` | `#2a2a2a` | Body copy |
| `--color-muted` | `#5f5f5c` | Labels, meta lines |
| `--color-muted-soft` | `#8a8a86` | Placeholders, counts on inactive controls |
| `--color-primary` | `#0a0a0a` | Primary buttons only |
| `--color-info-border` | `#0a0a0a` | Focus rings |
| `--color-brand*` | navy / lime / violet | Logo mark and wordmark only |

Dark mode (`:root[data-theme="dark"]`) redefines the same names. Components never
branch on the theme. Add `.theme-light` to force light tokens on a subtree. The
printable report paper does this, so a PDF printed from dark mode still matches
what was reviewed.

### Severity

| Severity | Label | Text (accent) | Background |
| --- | --- | --- | --- |
| critical | 긴급 | `--color-risk-critical-text` | `--color-risk-critical-bg` |
| high | 높음 | `--color-risk-high-text` | `--color-risk-high-bg` |
| medium | 보통 | `--color-risk-medium-text` | `--color-risk-medium-bg` |
| low | 낮음 | `--color-risk-low-text` | `--color-risk-low-bg` |

Use `getSeverityColor(severity)` from
[features/review/result-view.ts](features/review/result-view.ts) to get the accent
color, and pass it to elements as the `--sev` CSS variable. The `.finding-mark`,
`.ocr-region-*` and `.revision-*` classes read `--sev` and mix it with
`color-mix()`, so one variable styles the highlight, the border and the hover
state.

Review status badges reuse the severity backgrounds as plain status tones:
분석 완료 and 리포트 저장됨 use the low tone, 분석 중 uses medium, 재시도 필요
uses high. This is the only other place those colors appear.

### Type scale

The font is Inter, with Pretendard and Apple SD Gothic Neo as fallbacks for Hangul.

| Step | Size | Use |
| --- | --- | --- |
| `text-2xs` | 11px / 16px | Footnotes, sidebar footer, small chips |
| `text-xs` | 12px | Labels, meta lines, table headers, filter chips |
| `text-sm` | 14px | Body, table cells, inputs, buttons |
| `text-[15px]` | 15px | List item titles (history rows) |
| `text-base` | 16px | Section headings (`h2`) |
| `text-lg` / `text-xl` | 18 / 20px | Page title (`h1`), mobile / desktop |
| `text-2xl` | 24px | Report document title only |

Use weights 400, 500 for labels and controls, and 600 for headings and titles.
Never set body text in bold. Use `tabular-nums` for every count, ratio and time.

### Shape and spacing

- `--radius-panel` (12px): panels, cards, drop zones, the report paper.
- `--radius-input` (8px): text inputs and selects.
- `rounded-full`: buttons, chips, segmented controls, badges, switches.
- `rounded-[3px]`: inline text marks.
- Horizontal page gutter: `px-4` on mobile, `sm:px-6`, `lg:px-8`. Every header,
  toolbar, table edge and list row uses this same gutter so their left edges line up.
- Vertical rhythm: toolbars use `py-3.5`, list rows `py-4`, and sections are 24px
  (`gap-6`) to 40px apart.

### Layout

- `--app-sidebar-w` (232px) is the desktop sidebar width.
- `--app-header-h` (76px) is the height of the page header, the sidebar brand
  block and the result header. All three bottom borders form one continuous line.
- Desktop (`lg`, 1024px and up) uses a fixed-height layout. `main` scrolls, and the
  header, table head, date group headings and side panels stick at
  `top-[var(--app-header-h)]`.
- Below `lg`, the sidebar becomes a top bar with a four-column nav ("새 검수 · 정책
  사전 · 검수 기록 · AI 설정") that always fits a 360px screen.

---

## Components

| Component | File | Notes |
| --- | --- | --- |
| `AppShell` | [layout/AppShell.tsx](components/layout/AppShell.tsx) | Sidebar with nav, the human-review principle, a local storage note and the theme toggle. The result page highlights 검수 기록. |
| `PageHeader` | [layout/PageHeader.tsx](components/layout/PageHeader.tsx) | `title`, a one-line `description`, optional `meta` and `action`. Below `lg` the title takes the full first row. |
| `HeaderStats` | same file | Inline `dl` of figures separated by hairlines. Replaces metric cards. |
| `Button` / `buttonClassName` | [ui/Button.tsx](components/ui/Button.tsx) | Variants `primary`, `secondary`, `ghost`, `danger`; sizes `sm` (32px), `md` (40px), `lg` (48px). Use `buttonClassName` for links. Use one primary button per view. |
| `SegmentedControl` | [ui/SegmentedControl.tsx](components/ui/SegmentedControl.tsx) | Single-choice `radiogroup` with arrow-key movement and optional counts. Used for filters and short enums such as 유형 and 심각도. |
| `SeverityBadge` | [ui/SeverityBadge.tsx](components/ui/SeverityBadge.tsx) | Bordered tinted label. |
| `SeverityBar` | [ui/SeverityBar.tsx](components/ui/SeverityBar.tsx) | Stacked distribution bar with an accessible text summary. Used in the finding rail, history rows and the report. |
| `AdaptiveSelect` | [ui/AdaptiveSelect.tsx](components/ui/AdaptiveSelect.tsx) | Listbox select that opens upward near the viewport bottom. |
| `ReviewStatusBadge`, `SampleBadge` | [review/](components/review/) | Status tone pill, and a dashed "샘플" marker for seeded demo records. |
| `ThemeToggle` | [theme/ThemeToggle.tsx](components/theme/ThemeToggle.tsx) | Two icon buttons with `aria-pressed`. |

### Page patterns

- **List with side panel** (정책 사전): toolbar (search, segmented filters, count)
  → full-width table → a 400px sticky panel on the right that opens on row click or
  "정책 추가". When the panel is open, the table drops secondary columns until
  `2xl`. On mobile, the panel renders above the table and scrolls into view.
- **Timeline list** (검수 기록): toolbar → rows grouped under sticky date
  headings (오늘 / 어제 / 최근 7일 / month). A row has three columns: title and meta,
  findings (count, decision progress, `SeverityBar`), and status, time and actions.
  The whole row is clickable through a stretched title link, and secondary actions
  sit above it with `z-10`.
- **Form with sidebar** (새 콘텐츠 검수): primary input on the left, supporting
  inputs (images, applied dictionary, AI status) in a `surface-soft` sidebar, and the
  submit button pinned to the bottom of that sidebar. During analysis, the
  submit area becomes a step list (`role="status"`) showing per-image OCR progress.
- **Workspace** (검수 결과): evidence tabs on the left, a 400px finding rail
  on the right, and the report panel pinned under the rail.
- **Settings document** (AI 설정): a single 960px column with sections separated
  by `border-t`. The current state comes first, then configuration, then principles.
- **Printable report** (`/reviews/[id]/report`): rendered outside `AppShell` on
  `.theme-light` paper. `@media print` hides the toolbar and removes the paper
  frame. Finding items and image figures use `.report-avoid-break`.

### States

- **Loading**: skeleton rows or a single status line. Never show a spinner over a
  blank page.
- **Empty**: a centered icon in a soft circle, a one-line title, one line of
  guidance, and at most one primary action.
- **Errors**: field-level text in the critical tone under the field, with
  `role="alert"`, and `aria-invalid` on the input. Validation comes from Zod schemas
  in `features/*/schema.ts`.

---

## Interaction and accessibility

- Every interactive element shows a 2px `--color-info-border` focus ring
  (`focus-visible`). Buttons also get an offset ring.
- Touch targets are at least 32px. Primary actions are 40–48px.
- Toggles use the semantic role: `switch` with `aria-checked`, `radio` with
  `aria-checked`, `button` with `aria-pressed`, and `progressbar` with value
  attributes.
- Icon-only buttons need an `aria-label`. Keep labels distinct from nearby link
  names: a row's print button is "인쇄용 리포트 보기", not the review title.
- The result workspace has keyboard shortcuts (↑/↓, 1/2/3, A). They are ignored
  inside inputs.
- Motion is limited to 120–300ms color, width and transform transitions. There
  are no decorative animations.

---

## Wording

Use neutral, review-assistant language. Results are 검토 후보 or 정책 매칭, never
verdicts.

- Use: 검토 후보, 정책 매칭, 검토 필요, 수정 제안, 오탐 가능, 담당자 판정,
  "자동 확정 판정이 아닙니다", AI 이미지 분석 미연결.
- Avoid: 위험 확정, 논란 확정, AI 승인, 100% 안전, and anything that labels intent,
  ideology or group membership.

Every result surface (finding card, report footer, AI settings) includes a note
that the final call belongs to the reviewer.

---

## Do and don't

**Do**
- Reach for `PageHeader`, `Button`, `SegmentedControl` and `SeverityBar` before
  writing new markup.
- Use `--sev` for anything that reflects a finding's severity.
- Keep the shared gutters so headers, toolbars and rows align.
- Check new screens in dark mode and at 390px width.

**Don't**
- Add metric-card grids, nested cards, gradients, glows or decorative color blocks.
- Hard-code hex colors in components. Add or reuse a token instead.
- Use severity colors for brand accents, success toasts or illustrations.
- Put more than one primary button in the same view.
