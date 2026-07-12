export const toSafeNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const calculateTotalDeduction = (rate, currentDeductionQty) => {
  const safeRate = toSafeNumber(rate);
  const safeQty = toSafeNumber(currentDeductionQty);
  return safeRate * safeQty;
};

export const resolveMaterialRate = ({ categoryValue, materialType, steelPrice, cementPrice }) => {
  const safeCategory = toSafeNumber(categoryValue);
  if (safeCategory > 0) return safeCategory;

  if (materialType === 'حديد') return toSafeNumber(steelPrice);
  if (materialType === 'اسمنت') return toSafeNumber(cementPrice);

  return 0;
};
