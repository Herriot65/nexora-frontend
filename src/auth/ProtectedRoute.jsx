import { Link, Navigate } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, sessionExpired } = useAuth();
  if (isAuthenticated) return children;
  if (loading) return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="space-y-4 text-center">
        <div aria-hidden="true" className="mx-auto size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
        <p role="status" className="text-sm text-muted-foreground">Checking your session…</p>
        <Link to="/login" className="inline-block text-sm text-primary underline underline-offset-4">Go to sign in</Link>
      </div>
    </main>
  );
  return <Navigate to={sessionExpired ? "/login?reason=session-expired" : "/login"} replace />;
}
