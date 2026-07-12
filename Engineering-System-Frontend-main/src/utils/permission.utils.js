// frontend/src/utils/permission.utils.js

const RESOURCE_ALIASES = {
    authenticationRequest: ["authenticationRequests"],
    authenticationRequests: ["authenticationRequest"],
    procurement: ["procurements"],
    procurements: ["procurement"],
};

const getPermissionAction = (permission) =>
    typeof permission === "string" ? permission : permission?.action;

const normalizePermission = (permission) =>
    typeof permission === "string"
        ? { action: permission, scope: "ALL", units: [] }
        : { ...permission, scope: permission?.scope || "ALL", units: permission?.units || [] };

const getEffectivePermissions = (user) => {
    const directPermissions = (user?.permissions || []).map(normalizePermission);
    const groupPermissions = (user?.permissionGroups || [])
        .flatMap((group) => group?.permissions || [])
        .map(normalizePermission);

    return [...directPermissions, ...groupPermissions].filter((permission) => permission.action);
};

const getPermissionActionCandidates = (requiredAction) => {
    const action = getPermissionAction(requiredAction);
    if (!action) return [];

    const [resource, operation, ...rest] = action.split(":");
    if (!resource || !operation) return [action];

    const resources = [resource, ...(RESOURCE_ALIASES[resource] || [])];
    const suffixes = [`${operation}${rest.length ? `:${rest.join(":")}` : ""}`];
    if (rest.length) suffixes.push(operation);

    return [...new Set(resources.flatMap((currentResource) =>
        suffixes.map((suffix) => `${currentResource}:${suffix}`)
    ))];
};

export const hasPermission = (user, requiredAction, resourceUnitId = null) => {
    if (!user) return false;
    if (user.role === "SUPER_ADMIN") return true;

    const actionCandidates = getPermissionActionCandidates(requiredAction);
    if (!actionCandidates.length) return false;

    const matchingPermissions = getEffectivePermissions(user).filter((permission) =>
        actionCandidates.includes(getPermissionAction(permission))
    );

    if (!matchingPermissions.length) return false;

    if (resourceUnitId === null) {
        return true;
    }

    const resourceUnits = Array.isArray(resourceUnitId) ? resourceUnitId : [resourceUnitId];
    const userUnitId = user.organizationalUnit?._id?.toString() || user.organizationalUnit?.toString();

    return matchingPermissions.some((matchingPerm) => {
        const scope = matchingPerm.scope || "ALL";

        if (scope === "ALL") return true;
        if (!userUnitId) return false;

        if (scope === "OWN_UNIT") {
            return resourceUnits.some((unitId) => unitId?.toString() === userUnitId);
        }

        if (scope === "CUSTOM_UNITS") {
            return resourceUnits.some((unitId) =>
                (matchingPerm.units || []).some((unit) => unit?.toString() === unitId?.toString())
            );
        }

        if (scope === "OWN_UNIT_AND_CHILDREN") {
            return user.organizationalUnit?.path?.some((unitId) =>
                resourceUnits.some((resourceId) => unitId?.toString() === resourceId?.toString())
            );
        }

        return false;
    });
};

export const hasAnyPermission = (user, permsArray, resourceUnitId = null) => {
    if (!user) return false;
    if (user.role === "SUPER_ADMIN") return true;

    const actions = Array.isArray(permsArray) ? permsArray : [permsArray];
    return actions.some((action) => hasPermission(user, action, resourceUnitId));
};
