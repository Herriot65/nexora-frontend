import { Navigate, useLocation, useParams } from "react-router-dom";
import { legacyJournalHref } from "@/journals/journalScope";
export default function LegacyJournalRoute() {
  const { journalId, workspaceId } = useParams();
  const location = useLocation();
  return <Navigate replace to={legacyJournalHref(journalId ?? workspaceId, location.pathname.endsWith("/hub") ? "?tab=analytics" : location.search)} />;
}
