import { useNavigate } from "react-router-dom";
import AppShell from "@/components/layout/AppShell";
import UserSettings from "@/components/layout/UserSettings";
import { useJournal } from "@/journals/useJournal";
import { scopeHref } from "@/journals/journalScope";
export default function PersonalSettings() {
  const navigate = useNavigate();
  const { journalScope } = useJournal();
  return <AppShell><UserSettings embedded onClose={() => navigate(scopeHref("/dashboard", journalScope))} /></AppShell>;
}
