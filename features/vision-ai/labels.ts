import type { VisionConnectionState } from "@/features/review/types";
import type { VisionProviderId } from "@/features/vision-ai/types";

export function getVisionStatusLabel(state: VisionConnectionState) {
  const labels: Record<VisionConnectionState, string> = {
    configured: "AI 이미지 분석 연결됨",
    connection_failed: "AI 이미지 분석 설정 확인 필요",
    mock_mode: "AI 이미지 분석 Mock",
    not_configured: "AI 이미지 분석 미연결",
  };

  return labels[state];
}

export function getVisionProviderLabel(provider: VisionProviderId) {
  const labels: Record<VisionProviderId, string> = {
    disabledVisionProvider: "Disabled",
    mockVisionProvider: "Mock",
    serverVisionProvider: "Server",
  };

  return labels[provider];
}
