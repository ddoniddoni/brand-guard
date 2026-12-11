import { PolicyDictionaryClient } from "@/components/dictionary/PolicyDictionaryClient";
import { AppShell } from "@/components/layout/AppShell";

export default function DictionariesPage() {
  return (
    <AppShell activePath="/dictionaries">
      <PolicyDictionaryClient />
    </AppShell>
  );
}
