import { useUserRole, AppRole } from "@/hooks/useUserRole";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

interface RoleGuardProps {
  requiredRole: AppRole;
  children: React.ReactNode;
}

const RoleGuard = ({ requiredRole, children }: RoleGuardProps) => {
  const { roles, loading, userId } = useUserRole();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not logged in → login page
  if (!userId) {
    return <Navigate to="/login" replace />;
  }

  // Logged in but wrong role → home
  if (!roles.includes(requiredRole)) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
};

export default RoleGuard;
