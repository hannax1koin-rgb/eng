import {
  getUiPermissionButtonKey,
  getUiPermissionFieldKey,
  getUiPermissionPageKey,
  getUiPermissionTabKey,
  getFlatUiPermissionItems,
  getUiPermissionItemById,
  loadPermissionData,
} from "./uiPermissionRegistry";
import { hasPermission } from "./permission.utils";

let _dataReady = false;
let _permissionDataPromise = loadPermissionData().then(() => {
  _dataReady = true;
  return true;
});

export const isUiPermissionDataReady = () => _dataReady;
export const ensureUiPermissionDataReady = () =>
  _dataReady ? Promise.resolve(true) : _permissionDataPromise;

const SUPER_ADMIN_ROLE = "SUPER_ADMIN";
const UI_RESTRICTED_ROLES = new Set(["Employee"]);

const UI_PERMISSION_KEY_ALIASES = {
  "section:battalion-system": "section:batalion-system",
};

const UI_PERMISSION_GRANT_ALIASES = {
  "section:batalion-system": ["section:battalion-system"],
};

const toPlainObject = (value) => {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value);
  return value;
};

const cloneActionMap = (actions) => ({ ...toPlainObject(actions) });

const cloneGrantMap = (grants) =>
  Object.fromEntries(
    Object.entries(toPlainObject(grants)).map(([key, actions]) => [key, cloneActionMap(actions)])
  );

const mergeTruthyGrants = (target, source) => {
  for (const [key, actions] of Object.entries(source || {})) {
    const plainActions = toPlainObject(actions);
    if (!plainActions || typeof plainActions !== "object") continue;
    target[key] = cloneActionMap(target[key]);

    for (const [action, value] of Object.entries(plainActions)) {
      if (value === true) target[key][action] = true;
    }
  }
};

export const normalizeUiPermissions = (uiPermissions) => {
  if (!uiPermissions) return {};
  if (uiPermissions.grants) return toPlainObject(uiPermissions.grants) || {};
  return toPlainObject(uiPermissions);
};

export const getUserUiPermissionGrants = (user) => {
  const grants = cloneGrantMap(normalizeUiPermissions(user?.uiPermissions));

  for (const group of user?.permissionGroups || []) {
    mergeTruthyGrants(grants, normalizeUiPermissions(group?.uiPermissions));
  }

  return grants;
};

const getGrantForKey = (grants, key) => {
  const normalizedKey = UI_PERMISSION_KEY_ALIASES[key] || key;
  if (grants[normalizedKey]) return grants[normalizedKey];
  for (const alias of UI_PERMISSION_GRANT_ALIASES[normalizedKey] || []) {
    if (grants[alias]) return grants[alias];
  }
  return undefined;
};

export const isSuperAdmin = (user) => user?.role === SUPER_ADMIN_ROLE;
export const hasUiPermissionProfile = (user) =>
  Object.keys(getUserUiPermissionGrants(user)).length > 0;
export const shouldUseUiPermissionProfile = (user) =>
  !isSuperAdmin(user) &&
  (hasUiPermissionProfile(user) || UI_RESTRICTED_ROLES.has(user?.role));

const getParentChain = (permissionKey) => {
  const itemById = getUiPermissionItemById();
  if (!itemById) return [];

  const chain = [];
  let current = itemById[UI_PERMISSION_KEY_ALIASES[permissionKey] || permissionKey];

  while (current?.parentId) {
    chain.unshift(current.parentId);
    current = itemById[current.parentId];
  }

  return chain;
};

export const resolveUiPermission = (user, permissionKey, action = "view") => {
  if (!user || !permissionKey) return false;
  if (isSuperAdmin(user)) return true;

  const normalizedPermissionKey = UI_PERMISSION_KEY_ALIASES[permissionKey] || permissionKey;
  const grants = getUserUiPermissionGrants(user);
  const keys = [...getParentChain(normalizedPermissionKey), normalizedPermissionKey];
  let resolved;

  for (const key of keys) {
    const nodeGrant = getGrantForKey(grants, key);
    if (!nodeGrant || typeof nodeGrant[action] !== "boolean") continue;
    resolved = nodeGrant[action];
  }

  if (typeof resolved === "boolean") return resolved;

  return false;
};

const resolveUiPermissionFromKeys = (user, keys, action = "view") => {
  if (!user || !keys?.length) return false;
  if (isSuperAdmin(user)) return true;

  const grants = getUserUiPermissionGrants(user);
  let resolved;

  for (const key of keys) {
    const nodeGrant = getGrantForKey(grants, key);
    if (!nodeGrant || typeof nodeGrant[action] !== "boolean") continue;
    resolved = nodeGrant[action];
  }

  return typeof resolved === "boolean" ? resolved : false;
};

const getPageAccessChain = (permissionKey) => {
  const itemById = getUiPermissionItemById();
  const normalizedPermissionKey = UI_PERMISSION_KEY_ALIASES[permissionKey] || permissionKey;
  if (!itemById) return [normalizedPermissionKey];

  const item = itemById[normalizedPermissionKey];
  if (!item) return [normalizedPermissionKey];

  return [...getParentChain(normalizedPermissionKey), normalizedPermissionKey].filter((key) => {
    const parent = itemById[key];
    return ["section", "branch", "page", "group", "route"].includes(parent?.type);
  });
};

export const resolveUiPagePermission = (user, permissionKey, action = "view") =>
  resolveUiPermissionFromKeys(user, getPageAccessChain(permissionKey), action);

const hasDescendantUiPagePermission = (user, path, action = "view") => {
  const normalizedPath = cleanPath(path);
  if (!user || !normalizedPath || normalizedPath === "/" || isSuperAdmin(user)) return false;

  const grants = getUserUiPermissionGrants(user);
  const pagePrefix = `page:${normalizedPath}/`;
  const routePrefix = `route:${normalizedPath}/`;

  return Object.entries(grants).some(([key, grant]) => (
    (key.startsWith(pagePrefix) || key.startsWith(routePrefix)) &&
    grant?.[action] === true
  ));
};

const actionToLegacyRead = {
  view: "read",
  create: "create",
  update: "update",
  delete: "delete",
};

const cleanPath = (path) => String(path || "").split("?")[0].split("#")[0];

const pathToRegex = (path) => {
  const pattern = cleanPath(path)
    .split("/")
    .map((part) => {
      if (!part) return "";
      if (part.startsWith(":")) return "[^/]+";
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return new RegExp(`^${pattern}$`);
};

export const resolveUiPermissionPathKey = (path) => {
  const normalizedPath = cleanPath(path);
  if (!normalizedPath) return null;

  const itemById = getUiPermissionItemById();
  const flatItems = getFlatUiPermissionItems();

  const exactPageKey = getUiPermissionPageKey(normalizedPath);
  if (itemById?.[exactPageKey]) return exactPageKey;

  const exactRouteKey = `route:${normalizedPath}`;
  if (itemById?.[exactRouteKey]) return exactRouteKey;

  const matchingRoute = (flatItems || [])
    .filter((item) => item.type === "route" && item.path?.includes("/:"))
    .sort((a, b) => b.path.length - a.path.length)
    .find((item) => pathToRegex(item.path).test(normalizedPath));

  return matchingRoute?.id || exactPageKey;
};

export const hasLegacyPagePermission = (user, path, action = "view") => {
  if (!user || !path) return false;
  if (isSuperAdmin(user)) return true;

  const itemById = getUiPermissionItemById();
  const pageItem = itemById?.[getUiPermissionPageKey(path)];
  const legacyAction = actionToLegacyRead[action];
  if (!legacyAction || !pageItem?.path) return false;

  const slug = pageItem.path.replace(/^\//, "").split("/")[0];
  if (!slug) return false;

  return hasPermission(user, `${slug}:${legacyAction}`);
};

export const canViewPage = (user, path) =>
  shouldUseUiPermissionProfile(user)
    ? resolveUiPagePermission(user, resolveUiPermissionPathKey(path), "view") ||
      hasDescendantUiPagePermission(user, path, "view")
    : hasLegacyPagePermission(user, path, "view");

export const canCreatePage = (user, path) =>
  shouldUseUiPermissionProfile(user)
    ? resolveUiPagePermission(user, resolveUiPermissionPathKey(path), "create")
    : hasLegacyPagePermission(user, path, "create");

export const canUpdatePage = (user, path) =>
  shouldUseUiPermissionProfile(user)
    ? resolveUiPagePermission(user, resolveUiPermissionPathKey(path), "update")
    : hasLegacyPagePermission(user, path, "update");

export const canDeletePage = (user, path) =>
  shouldUseUiPermissionProfile(user)
    ? resolveUiPagePermission(user, resolveUiPermissionPathKey(path), "delete")
    : hasLegacyPagePermission(user, path, "delete");

const getTabPermissionKeys = (path, tabId) => {
  const normalizedPath = cleanPath(path);
  const exactKey = getUiPermissionTabKey(normalizedPath, tabId);
  const keys = [exactKey];

  const pathPermissionKey = resolveUiPermissionPathKey(normalizedPath);
  const pathItem = getUiPermissionItemById()?.[pathPermissionKey];
  if (pathItem?.path && pathItem.path !== normalizedPath) {
    keys.push(getUiPermissionTabKey(pathItem.path, tabId));
  }

  return [...new Set(keys)];
};

export const canViewTab = (user, path, tabId) =>
  getTabPermissionKeys(path, tabId).some((permissionKey) =>
    resolveUiPermission(user, permissionKey, "view")
  );

export const canViewField = (user, path, fieldId) => {
  const key = getUiPermissionFieldKey(path, fieldId);
  return resolveUiPermission(user, key, "view") && !resolveUiPermission(user, key, "hide");
};

export const canUpdateField = (user, path, fieldId) => {
  const key = getUiPermissionFieldKey(path, fieldId);
  return (
    resolveUiPermission(user, key, "update") &&
    !resolveUiPermission(user, key, "readonly") &&
    !resolveUiPermission(user, key, "hide")
  );
};

export const getFieldPermissionState = (user, path, fieldId) => {
  const key = getUiPermissionFieldKey(path, fieldId);
  const hidden = resolveUiPermission(user, key, "hide") || !resolveUiPermission(user, key, "view");
  const readonly = resolveUiPermission(user, key, "readonly");
  const disabled = hidden || readonly || !resolveUiPermission(user, key, "update");

  return { hidden, readonly, disabled };
};

export const canUseButton = (user, path, buttonId) => {
  const key = getUiPermissionButtonKey(path, buttonId);
  return (
    resolveUiPermission(user, key, "view") &&
    resolveUiPermission(user, key, "enable") &&
    !resolveUiPermission(user, key, "hide")
  );
};
