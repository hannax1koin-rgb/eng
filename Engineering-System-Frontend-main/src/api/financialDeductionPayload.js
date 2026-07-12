const REQUIRED_FINANCIAL_DEDUCTION_FIELDS = [
  { key: "contract", label: "مرجع التعاقد" },
  { key: "deductionNumber", label: "رقم الخصم" },
  { key: "deductionDate", label: "تاريخ الخصم" },
  { key: "contractorName", label: "اسم المقاول" },
  { key: "deductionType", label: "نوع الخصم" },
  { key: "originalAmount", label: "المبلغ الأصلي" },
  { key: "deductionAmount", label: "قيمة الخصم" },
  { key: "netAmount", label: "المبلغ الصافي" },
];

const toNumberOrUndefined = (value) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : value;
};

export const normalizeFinancialDeductionPayload = (payload = {}) => {
  const originalAmount = toNumberOrUndefined(payload.originalAmount);
  const deductionAmount = toNumberOrUndefined(payload.deductionAmount);

  const normalizedPayload = {
    ...payload,
    contract: payload.contract || payload.contractId || payload.projectId || payload.project?._id,
    deductionNumber: payload.deductionNumber ?? payload.number,
    contractorName: payload.contractorName ?? payload.contractor,
    deductionType: payload.deductionType ?? payload.type,
    originalAmount,
    deductionAmount,
    netAmount: toNumberOrUndefined(payload.netAmount) ?? ((Number.isFinite(originalAmount) ? originalAmount : 0) - (Number.isFinite(deductionAmount) ? deductionAmount : 0)),
  };

  delete normalizedPayload.number;
  delete normalizedPayload.contractor;
  delete normalizedPayload.type;
  delete normalizedPayload.contractId;

  return normalizedPayload;
};

export const validateFinancialDeductionPayload = (payload = {}) => {
  const missingFields = REQUIRED_FINANCIAL_DEDUCTION_FIELDS.filter(({ key }) => {
    const fieldValue = payload[key];

    if (typeof fieldValue === "number") {
      return Number.isNaN(fieldValue);
    }

    return fieldValue === undefined || fieldValue === null || fieldValue === "";
  });

  return {
    isValid: missingFields.length === 0,
    missingFields,
  };
};
