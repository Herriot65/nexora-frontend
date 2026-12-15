import { useLanguage } from "@/i18n/useLanguage";
import { Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";

import Login from "./pages/Login";
import Journals from "./pages/Journals";
import LegacyJournalRoute from "./pages/LegacyJournalRoute";
import PersonalSettings from "./pages/PersonalSettings";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./auth/ProtectedRoute";
import GuestRoute from "./auth/GuestRoute";
import { preloadLandingPage } from "@/lib/landingPage";

const Landing = lazy(preloadLandingPage);
const Register = lazy(() => import("./pages/Register"));
const Coach = lazy(() => import("./pages/Coach"));
const Journal = lazy(() => import("./pages/Journal"));

export default function App() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<main className="min-h-screen bg-background p-8" role="status" aria-label={t("Loading page")}><div className="h-8 w-48 animate-pulse rounded bg-muted" /></main>}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Journal section="overview" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/journal/:journalId"
          element={
            <ProtectedRoute>
              <LegacyJournalRoute />
            </ProtectedRoute>
          }
        />
        <Route path="/journals" element={<ProtectedRoute><Journals /></ProtectedRoute>} />
        <Route path="/journals/:journalId/settings" element={<ProtectedRoute><Journal section="settings" /></ProtectedRoute>} />
        <Route path="/trades" element={<ProtectedRoute><Journal section="trades" /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><Journal section="analytics" /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><PersonalSettings /></ProtectedRoute>} />
        <Route path="/workspace/:workspaceId" element={<ProtectedRoute><LegacyJournalRoute /></ProtectedRoute>} />
        <Route path="/workspace/:workspaceId/hub" element={<ProtectedRoute><LegacyJournalRoute /></ProtectedRoute>} />
        <Route path="/coach" element={<ProtectedRoute><Coach /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
