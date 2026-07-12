import React from "react";
import { useAuth } from "../../../hooks/useAuth";
import { getFieldPermissionState } from "../../../utils/uiPermission.utils";

export default function UiPermissionField({
  path,
  fieldId,
  children,
  fallback = null,
}) {
  const { user } = useAuth();
  const state = getFieldPermissionState(user, path, fieldId);

  if (state.hidden) return fallback;

  if (typeof children === "function") {
    return children(state);
  }

  return React.isValidElement(children)
    ? React.cloneElement(children, {
        disabled: children.props.disabled || state.disabled,
        readOnly: children.props.readOnly || state.readonly,
      })
    : children;
}
