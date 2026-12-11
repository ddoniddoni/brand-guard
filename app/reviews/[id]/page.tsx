import type { Metadata } from "next";
import { ReviewResultClient } from "@/components/review/ReviewResultClient";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = { title: "검수 결과" };

export default async function ReviewResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AppShell activePath="/history">
      <ReviewResultClient reviewId={id} />
    </AppShell>
  );
}
