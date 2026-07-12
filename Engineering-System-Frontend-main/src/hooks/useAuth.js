// src/hooks/useAuth.js
import { useSelector } from "react-redux";

import { hasPermission, hasAnyPermission } from "../utils/permission.utils";
import {
    canCreatePage,
    canDeletePage,
    canUpdateField,
    canUpdatePage,
    canUseButton,
    canViewField,
    canViewPage,
    canViewTab,
    resolveUiPermission,
} from "../utils/uiPermission.utils";
import { getUserPriorityLevel, canUserAddPriority } from "../constants/priorityConstants";

export { getUserPriorityLevel, canUserAddPriority };

const STAR_ALLOWED_ORG_TYPES = [
    "BATTALION",
    "DEPARTMENT",
    "BRIGADE",
    "SUB_UNIT",
    "BRANCH_HEAD",
    "MAIN_UNIT",
    "DEPARTMENT_MANAGER",
    "ADMINISTRATION",
];
const STAR_ALLOWED_ROLES = ["SUPER_ADMIN", "Admin", "DIRECTOR", "DEPUTY_DIRECTOR", "Manager", "OFFICE_HEAD"];

export const canAddStar = (user) => {
    if (!user) return false;
    if (STAR_ALLOWED_ROLES.includes(user.role)) return true;
    const orgType = user.organizationalUnit?.type;
    return STAR_ALLOWED_ORG_TYPES.includes(orgType);
};

export const useAuth = () => {
    const { token, user, loading, initialized, error } = useSelector(
        (state) => state.auth
    );
    return {
        token,
        user,
        isLoading: loading,
        initialized,
        error,
        hasPermission: (action, resourceUnitId = null) =>
            hasPermission(user, action, resourceUnitId),
        hasAnyPermission: (permsArray, resourceUnitId = null) =>
            hasAnyPermission(user, permsArray, resourceUnitId),
        resolveUiPermission: (permissionKey, action = "view") =>
            resolveUiPermission(user, permissionKey, action),
        canViewPage: (path) => canViewPage(user, path),
        canCreatePage: (path) => canCreatePage(user, path),
        canUpdatePage: (path) => canUpdatePage(user, path),
        canDeletePage: (path) => canDeletePage(user, path),
        canViewTab: (path, tabId) => canViewTab(user, path, tabId),
        canViewField: (path, fieldId) => canViewField(user, path, fieldId),
        canUpdateField: (path, fieldId) => canUpdateField(user, path, fieldId),
        canUseButton: (path, buttonId) => canUseButton(user, path, buttonId),
        canAddStar: () => canAddStar(user),
        getUserPriorityLevel: () => getUserPriorityLevel(user),
        canUserAddPriority: () => canUserAddPriority(user),
    };
};
