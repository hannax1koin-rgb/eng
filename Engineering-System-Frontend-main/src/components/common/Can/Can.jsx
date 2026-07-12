// frontend/src/components/Can.jsx

import React from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { shouldUseUiPermissionProfile } from "../../../utils/uiPermission.utils";

/**
 * مكون Can: يعرض children فقط إذا كانت الصلاحية موجودة
 */
export default function Can({
  children,
  action, // صلاحية واحدة
  any, // مصفوفة من الصلاحيات
  unitId, // resourceUnitId
  fallback = null,
}) {
  const {
    user,
    hasPermission,
    hasAnyPermission,
    canViewPage,
    canCreatePage,
    canUpdatePage,
    canDeletePage,
  } = useAuth();
  const location = useLocation();

  if (!hasPermission || !hasAnyPermission) return fallback;

  const canByUiAction = (permissionAction) => {
    const actionPart = String(permissionAction || "").split(":")[1] || "view";

    if (actionPart === "create") return canCreatePage(location.pathname);
    if (actionPart === "update") return canUpdatePage(location.pathname);
    if (actionPart === "delete") return canDeletePage(location.pathname);
    return canViewPage(location.pathname);
  };

  const allowed = shouldUseUiPermissionProfile(user)
    ? any
      ? (Array.isArray(any) ? any : [any]).some(canByUiAction)
      : action
      ? canByUiAction(action)
      : true
    : any
    ? hasAnyPermission(any, unitId)
    : action
    ? hasPermission(action, unitId)
    : true;

  return allowed ? <>{children}</> : fallback;
}
