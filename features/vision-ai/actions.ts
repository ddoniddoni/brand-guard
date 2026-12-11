"use server";

import { z } from "zod";
import { getVisionProviderSetup } from "@/features/vision-ai/provider";
import {
  canRunVisionAnalysis,
  type VisionAnalysisRecord,
} from "@/features/vision-ai/types";

const regionSchema = z.object({
  confidence: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
  id: z.string().max(200),
  text: z.string().max(500),
  width: z.number().min(0).max(1),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

const inputSchema = z.object({
  brandName: z.string().max(100),
  images: z
    .array(
      z.object({
        fileName: z.string().max(260).optional(),
        imageId: z.string().max(200),
        ocrRegions: z.array(regionSchema).max(300),
      }),
    )
    .max(10),
  imageUrls: z.array(z.string().max(15_000_000)).max(10),
  ocrText: z.string().max(20_000),
  policySummary: z.string().max(4_000),
  reviewJobId: z.string().max(100),
});

export type VisionActionResult =
  | { ok: true; record: VisionAnalysisRecord }
  | { message: string; ok: false };

/**
 * Runs the configured vision provider on the server. API keys and provider
 * calls never reach the browser; the client receives only the result.
 */
export async function analyzeReviewImagesAction(
  rawInput: unknown,
): Promise<VisionActionResult> {
  const parsed = inputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { message: "AI 이미지 분석 요청 형식이 올바르지 않습니다.", ok: false };
  }

  const { connection, provider } = getVisionProviderSetup();

  if (!canRunVisionAnalysis(connection.state)) {
    return {
      message:
        connection.state === "connection_failed"
          ? "AI 이미지 분석 서버 설정을 확인해야 합니다."
          : "AI 이미지 분석이 연결되지 않았습니다.",
      ok: false,
    };
  }

  try {
    const result = await provider.analyzeImages({
      ...parsed.data,
      // Pixels are dropped unless the active provider actually needs them.
      imageUrls: connection.needsImageData ? parsed.data.imageUrls : [],
    });

    return {
      ok: true,
      record: {
        ...result,
        analyzedAt: new Date().toISOString(),
        provider: connection.provider,
        state: connection.state,
      },
    };
  } catch {
    return { message: "AI 이미지 분석 중 오류가 발생했습니다.", ok: false };
  }
}
