const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const readObject = (value) => (isPlainObject(value) ? value : {});

const readText = (value, fallback = "-") => {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
};

const normalizeDate = (value) => {
  const text = readText(value, "");
  if (!text) return "";
  return text.slice(0, 10);
};

export const buildGuaranteeLettersQueryParams = (projectCode = "") => {
  const normalizedProjectCode = readText(projectCode, "");
  return {
    project_id: normalizedProjectCode,
    projectCode: normalizedProjectCode,
    contractCode: normalizedProjectCode,
  };
};

export const buildGuaranteeLetterPayload = ({ guaranteeData, committed, letterId }) => {
  const requestNumber = readText(guaranteeData?.requestNumber, "");
  if (!requestNumber) {
    return { valid: false, message: "رقم خطاب الضمان مطلوب" };
  }

  if (guaranteeData?.renewalStartDate && guaranteeData?.renewalEndDate && guaranteeData.renewalEndDate < guaranteeData.renewalStartDate) {
    return { valid: false, message: "تاريخ نهاية فترة التجديد يجب أن يكون بعد تاريخ البداية" };
  }

  return {
    valid: true,
    id: letterId,
    data: {
      projectCode: readText(committed?.projectCode, ""),
      contractCode: readText(committed?.projectCode, ""),
      fiscalYear: readText(committed?.fiscalYear, ""),
      guaranteeRequestNumber: requestNumber,
      guaranteeLetterDate: normalizeDate(guaranteeData?.issueDate),
      letterEndDate: normalizeDate(guaranteeData?.expiryDate),
      renewalDate: normalizeDate(guaranteeData?.renewalDate),
      guaranteeValue: Number(guaranteeData?.amount || 0),
      letterType: readText(guaranteeData?.type, ""),
      bankName: readText(guaranteeData?.bank, ""),
      entity: readText(guaranteeData?.entity, ""),
      notes: readText(guaranteeData?.notes, ""),
      expired: !!guaranteeData?.expired,
      renewalStartDate: normalizeDate(guaranteeData?.renewalStartDate),
      renewalEndDate: normalizeDate(guaranteeData?.renewalEndDate),
    },
  };
};

export const normalizeGuaranteeLetter = (record = {}) => {
  const base = readObject(record);

  return {
    id: base._id || base.id || "",
    _id: base._id || base.id || "",
    projectCode: readText(base.projectCode ?? base.contractCode),
    projectType: readText(base.projectType),
    projectDescription: readText(base.projectDescription),
    projectValue: readText(base.projectValue),
    companyName: readText(base.companyName),
    guaranteeRequestNumber: readText(base.guaranteeRequestNumber, ""),
    guaranteeLetterDate: normalizeDate(base.guaranteeLetterDate),
    letterEndDate: normalizeDate(base.letterEndDate),
    renewalDate: normalizeDate(base.renewalDate),
    guaranteeValue: readText(base.guaranteeValue, ""),
    letterType: readText(base.letterType, ""),
    bankName: readText(base.bankName, ""),
    entity: readText(base.entity, ""),
    notes: readText(base.notes, ""),
    expired: !!base.expired,
    renewalStartDate: normalizeDate(base.renewalStartDate),
    renewalEndDate: normalizeDate(base.renewalEndDate),
    itemNumber: readText(base.itemNumber ?? base.guaranteeItemNumber),
    description: readText(base.description ?? base.itemDescription),
    isActive: !!base.isActive,
  };
};

export const normalizeGuaranteeLetters = (records) => {
  if (!Array.isArray(records)) return [];
  return records.map(normalizeGuaranteeLetter);
};
