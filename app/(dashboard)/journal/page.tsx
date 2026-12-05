import { requireUser } from "@/lib/auth";
import { loadJournal } from "@/lib/load-journal";
import { JournalView } from "./JournalView";

export default async function JournalPage() {
  await requireUser();
  const journal = await loadJournal();
  if (!journal) return <div className="error" role="alert">Could not load your journal. Run supabase/setup.sql, then refresh.</div>;
  return <JournalView journal={journal} />;
}
