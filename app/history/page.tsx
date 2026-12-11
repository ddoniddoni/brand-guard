import { AppShell } from "@/components/layout/AppShell";
import { ReviewHistoryClient } from "@/components/review/ReviewHistoryClient";

export default function HistoryPage() {
  return (
    <AppShell activePath="/history">
      <ReviewHistoryClient />
    </AppShell>
  );
}
