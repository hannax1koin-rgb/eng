import { getLastOrganizationalUnitName } from "./organizationalUnitDisplay";

const hasCanonicalPaymentFields = (row) => Object.prototype.hasOwnProperty.call(row || {}, "organizationalunit");

export const getPaymentOrganizationalUnit = (row) => {
  const unit = row?.organizationalunit || row?.organizationalUnit;

  if (Array.isArray(unit)) {
    return getLastOrganizationalUnitName(unit);
  }

  if (unit && typeof unit === "object") return unit.name || "-";
  if (unit) return unit;

  return row?.organizationalUnitName || "-";
};

export const getPaymentSubUnit = (row) => row?.subUnit || "-";

export const getPaymentMainUnit = (row) => row?.mainUnit || "-";

export const normalizePaymentStatementRow = (row) => ({
  ...row,
  organizationalunit: getPaymentOrganizationalUnit(row),
  subUnit: getPaymentSubUnit(row),
  mainUnit: getPaymentMainUnit(row),
});
