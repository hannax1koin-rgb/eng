const getUnitId = (unit) => {
  if (!unit) return null;
  if (typeof unit === "string" || typeof unit === "number") return unit;
  return unit._id || unit.id || unit.value || null;
};

export const getOrganizationalUnitName = (unit, fallback = "-") => {
  if (!unit) return fallback;
  if (typeof unit === "string" || typeof unit === "number") return String(unit);
  return unit.name || unit.label || unit.title || getUnitId(unit) || fallback;
};

export const getLastOrganizationalUnit = (organizationalUnit) => {
  const units = Array.isArray(organizationalUnit)
    ? organizationalUnit
    : organizationalUnit
      ? [organizationalUnit]
      : [];

  return units.find((unit) => getUnitId(unit)) || units[0] || null;
};

export const getFirstOrganizationalUnit = (organizationalUnit) => {
  const units = Array.isArray(organizationalUnit)
    ? organizationalUnit
    : organizationalUnit
      ? [organizationalUnit]
      : [];

  return units.find((unit) => getUnitId(unit)) || units[0] || null;
};

export const getLastOrganizationalUnitName = (organizationalUnit, fallback = "-") =>
  getOrganizationalUnitName(getLastOrganizationalUnit(organizationalUnit), fallback);

export const getFirstOrganizationalUnitName = (organizationalUnit, fallback = "-") =>
  getOrganizationalUnitName(getFirstOrganizationalUnit(organizationalUnit), fallback);
