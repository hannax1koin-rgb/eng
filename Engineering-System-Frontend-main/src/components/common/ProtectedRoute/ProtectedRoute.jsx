import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import { Navigate, useLocation } from "react-router-dom";
import Loading from "../Loading/Loading";
import { pingActivity } from "../../../api/authApi";
import ActivityTracker from "../ActivityTracker/ActivityTracker";
import {
  canViewPage,
  ensureUiPermissionDataReady,
  isUiPermissionDataReady,
  shouldUseUiPermissionProfile,
} from "../../../utils/uiPermission.utils";

function ActivityPinger() {
  const pingedRef = useRef(false);
  useEffect(() => {
    if (pingedRef.current) return;
    pingedRef.current = true;
    const interval = setInterval(() => {
      pingActivity().catch((err) => console.warn("Activity ping failed:", err));
    }, 60000);
    return () => clearInterval(interval);
  }, []);
  return null;
}

export default function ProtectedRoute({
  children,
  requirePermissions,
  require,
  roles,
  uiPermissionPath,
  resourceUnitId = null,
}) {
  const { token, hasAnyPermission, isLoading, initialized, user } = useAuth();
  const location = useLocation();
  const [uiPermissionDataReady, setUiPermissionDataReady] = useState(isUiPermissionDataReady());

  useEffect(() => {
    if (uiPermissionDataReady) return;
    let mounted = true;
    ensureUiPermissionDataReady().then(() => {
      if (mounted) setUiPermissionDataReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [uiPermissionDataReady]);

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (!initialized || isLoading) {
    return <Loading />;
  }
  if (initialized && !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (roles?.length && !roles.includes(user?.role)) {
    return <Navigate to="/forbidden" replace />;
  }
  if (shouldUseUiPermissionProfile(user)) {
    if (!uiPermissionDataReady) {
      return <Loading />;
    }

    const legacyAllowed =
      (requirePermissions || require) &&
      hasAnyPermission(requirePermissions || require, resourceUnitId);

    if (!canViewPage(user, uiPermissionPath || location.pathname) && !legacyAllowed) {
      return <Navigate to="/forbidden" replace />;
    }
  }
  if (
    !shouldUseUiPermissionProfile(user) &&
    (requirePermissions || require) &&
    !hasAnyPermission(requirePermissions || require, resourceUnitId)
  ) {
    return <Navigate to="/forbidden" replace />;
  }

  return <>{children}<ActivityPinger /><ActivityTracker user={user} /></>;
}
