import { ReviewResultClient } from "@/components/review/ReviewResultClient";
import { AppShell } from "@/components/layout/AppShell";

export default async function ReviewResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AppShell activePath="/reviews">
      <ReviewResultClient reviewId={id} />
    </AppShell>
  );
}
