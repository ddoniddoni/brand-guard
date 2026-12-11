import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { ReviewHistoryClient } from "@/components/review/ReviewHistoryClient";

export const metadata: Metadata = { title: "검수 기록" };

export default function HistoryPage() {
  return (
    <AppShell activePath="/history">
      <ReviewHistoryClient />
    </AppShell>
  );
}
