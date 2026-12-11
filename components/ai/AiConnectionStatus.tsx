import { Check, KeyRound, Minus, ServerCog, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import type { VisionConnection, VisionProviderId } from "@/features/vision-ai/types";
import { cx } from "@/lib/utils";

const connectionCopy = {
  configured: {
    status: "AI 이미지 분석 서버 연결 준비됨",
    tone: "var(--color-risk-low-text)",
  },
  connection_failed: {
    status: "AI 이미지 분석 서버 설정 확인 필요",
    tone: "var(--color-risk-high-text)",
  },
  mock_mode: {
    status: "AI 이미지 분석 Mock 모드",
    tone: "var(--color-risk-medium-text)",
  },
  not_configured: {
    status: "AI 이미지 분석 미연결",
    tone: "var(--color-muted-soft)",
  },
} as const;

const providerRows: Array<{
  description: string;
  env: string;
  id: VisionProviderId;
  name: string;
}> = [
  {
    description: "기본값입니다. 시각 분석 없이 빈 결과를 돌려주며 검수 흐름은 그대로 동작합니다.",
    env: "VISION_AI_MODE 미설정",
    id: "disabledVisionProvider",
    name: "Disabled",
  },
  {
    description: "OCR 문구의 위치와 크기로 시각 검토 후보 예시를 만들어 화면과 흐름을 확인합니다. 이미지 원본을 서버로 보내지 않고, 외부 호출이나 API Key를 쓰지 않습니다.",
    env: "VISION_AI_MODE=mock",
    id: "mockVisionProvider",
    name: "Mock",
  },
  {
    description: "서버에서만 외부 비전 모델을 호출하는 자리입니다. 실제 endpoint 연결은 확장 과제입니다.",
    env: "VISION_AI_MODE=server · VISION_AI_API_KEY",
    id: "serverVisionProvider",
    name: "Server",
  },
];

export function AiConnectionStatus({
  connection,
}: {
  connection: VisionConnection;
}) {
  const copy = connectionCopy[connection.state];
  const isVisionAvailable =
    connection.state === "configured" || connection.state === "mock_mode";
  const keyStatus =
    connection.state === "configured"
      ? "서버 환경 변수에 설정됨"
      : "클라이언트에 저장하지 않음";

  return (
    <div className="mx-auto grid w-full max-w-[960px] gap-10 px-4 py-8 sm:px-6 lg:px-8">
      <section aria-labelledby="ai-status-heading">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full"
            style={{ backgroundColor: copy.tone }}
          />
          <h2 className="text-base font-semibold" id="ai-status-heading">
            {copy.status}
          </h2>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--color-body)]">
          {connection.detail}
        </p>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-[var(--color-muted)]">
          AI 이미지 분석 결과는 자동 확정 판정이 아니며, 실제 캠페인 맥락에 따라
          담당자 검토가 필요합니다.
        </p>

        <ul className="mt-6 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-[var(--color-hairline)] bg-[var(--color-hairline)] sm:grid-cols-3">
          <Capability available label="대본·문구 정책 매칭" note="정책 사전 기준" />
          <Capability available label="이미지 OCR 문구 검사" note="Tesseract.js · 브라우저" />
          <Capability
            available={isVisionAvailable}
            label="시각 요소·장면 검토"
            note={isVisionAvailable ? "provider 사용" : "API Key 연결 시"}
          />
        </ul>
      </section>

      <Section
        description="서버 환경 변수로 provider를 고릅니다. 화면에서 키를 입력받지 않습니다."
        title="Provider"
      >
        <ul className="divide-y divide-[var(--color-hairline)] rounded-[var(--radius-panel)] border border-[var(--color-hairline)]">
          {providerRows.map((row) => {
            const isActive = row.id === connection.provider;

            return (
              <li
                aria-current={isActive ? "true" : undefined}
                className={cx(
                  "grid gap-2 px-4 py-3.5 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center sm:gap-4",
                  isActive && "bg-[var(--color-surface-soft)]",
                )}
                key={row.id}
              >
                <p className="flex items-center gap-2 text-sm font-medium">
                  <ServerCog aria-hidden="true" className="text-[var(--color-muted)]" size={15} strokeWidth={1.8} />
                  {row.name}
                </p>
                <div className="min-w-0">
                  <p className="text-sm leading-6 text-[var(--color-body)]">{row.description}</p>
                  <code className="mt-1 inline-block rounded bg-[var(--color-surface-strong)] px-1.5 py-0.5 font-mono text-2xs text-[var(--color-muted)]">
                    {row.env}
                  </code>
                </div>
                {isActive ? (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[var(--color-ink)] px-2.5 py-1 text-2xs font-medium text-[var(--color-canvas)]">
                    <Check aria-hidden="true" size={12} strokeWidth={2.2} />
                    사용 중
                  </span>
                ) : (
                  <span />
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <ReadOnlyField id="ai-provider" label="Provider" value={connection.provider} />
          <ReadOnlyField id="ai-key" label="API Key" value={keyStatus} />
        </div>
      </Section>

      <Section title="보안 원칙">
        <ul className="grid gap-3 text-sm leading-6 text-[var(--color-body)]">
          <Principle icon={<KeyRound size={15} strokeWidth={1.8} />}>
            API Key는 서버 환경 변수로만 읽습니다. 브라우저 번들, 공개 환경 변수,
            localStorage, mock 데이터에 넣지 않습니다.
          </Principle>
          <Principle icon={<ServerCog size={15} strokeWidth={1.8} />}>
            외부 비전 모델 호출은 서버 provider에서만 일어납니다. 클라이언트는
            연결 상태만 전달받습니다.
          </Principle>
          <Principle icon={<ShieldCheck size={15} strokeWidth={1.8} />}>
            업로드한 이미지는 내부 자료로 취급해 이 브라우저(IndexedDB)에만
            보관하고 공개 URL로 노출하지 않습니다.
          </Principle>
        </ul>
      </Section>
    </div>
  );
}

function Section({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description?: string;
  title: string;
}) {
  return (
    <section className="border-t border-[var(--color-hairline)] pt-8">
      <h2 className="text-base font-semibold">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-[var(--color-muted)]">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Capability({
  available,
  label,
  note,
}: {
  available: boolean;
  label: string;
  note: string;
}) {
  return (
    <li className="flex items-start gap-3 bg-[var(--color-canvas)] px-4 py-3.5">
      <span
        aria-hidden="true"
        className={cx(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
          available
            ? "bg-[var(--color-risk-low-bg)] text-[var(--color-risk-low-text)]"
            : "bg-[var(--color-surface-strong)] text-[var(--color-muted)]",
        )}
      >
        {available ? <Check size={12} strokeWidth={2.4} /> : <Minus size={12} strokeWidth={2.4} />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-[var(--color-muted)]">
          {available ? "사용 가능" : "미사용"} · {note}
        </span>
      </span>
    </li>
  );
}

function Principle({ children, icon }: { children: ReactNode; icon: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-1 shrink-0 text-[var(--color-muted)]">
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

function ReadOnlyField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div>
      <label className="text-xs font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        className="app-input mt-1.5 h-10 w-full px-3 font-mono text-xs text-[var(--color-muted)]"
        id={id}
        readOnly
        value={value}
      />
    </div>
  );
}
