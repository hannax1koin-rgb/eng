import { toEnglishDigits } from "../../../../utils/numberUtils";

export const rowMatchesSearch = (row, term, visibleColumnKeys = null) => {
  if (!term) return true;

  const normalizedTerm = toEnglishDigits(term).toLowerCase();
  const entries = Object.entries(row || {});

  return entries.some(([key, value]) => {
    if (visibleColumnKeys?.length && !visibleColumnKeys.includes(key)) return false;
    if (value === null || value === undefined) return false;
    if (Array.isArray(value) || typeof value === "object") return false;

    return toEnglishDigits(value).toLowerCase().includes(normalizedTerm);
  });
};
