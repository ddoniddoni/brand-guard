import type { Metadata } from "next";
import { PolicyDictionaryClient } from "@/components/dictionary/PolicyDictionaryClient";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = { title: "정책 사전" };

export default function DictionariesPage() {
  return (
    <AppShell activePath="/dictionaries">
      <PolicyDictionaryClient />
    </AppShell>
  );
}
