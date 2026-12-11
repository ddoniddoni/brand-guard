import type { Metadata } from "next";
import { ReviewResultClient } from "@/components/review/ReviewResultClient";
import { AppShell } from "@/components/layout/AppShell";
import { getVisionProviderSetup } from "@/features/vision-ai/provider";

export const metadata: Metadata = { title: "검수 결과" };

export const dynamic = "force-dynamic";

export default async function ReviewResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { connection } = getVisionProviderSetup();

  return (
    <AppShell activePath="/history">
      <ReviewResultClient
        reviewId={id}
        visionConnection={{ needsImageData: connection.needsImageData, state: connection.state }}
      />
    </AppShell>
  );
}
