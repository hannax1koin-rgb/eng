import React from "react";
import { useAuth } from "../../../hooks/useAuth";
import { resolveUiPermission } from "../../../utils/uiPermission.utils";

export default function UiCan({
  children,
  permissionKey,
  action = "view",
  fallback = null,
}) {
  const { user } = useAuth();
  return resolveUiPermission(user, permissionKey, action) ? <>{children}</> : fallback;
}

