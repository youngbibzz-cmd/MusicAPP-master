import type { ReactNode } from "react"; // type for children
import { Navigate } from "react-router-dom"; // redirect helper
import { useAuth } from "../AuthContext"; // who is logged in
import type { Role } from "../types"; // role type

export default function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, loading } = useAuth(); // login state
  if (loading) return <p className="empty">Loading…</p>; // still checking the saved token
  if (!user) return <Navigate to="/login" replace />; // not logged in: go to login
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />; // wrong role: go home
  return <>{children}</>; // allowed: show the page
}