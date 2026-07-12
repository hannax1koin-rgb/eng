// Utility function to get first non-empty value
const firstNonEmpty = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== "") || "";

// Normalize backend/display aliases for Project data
// Prefer canonical backend fields first, then fallback to legacy UI aliases
export const normalizeProject = (project = {}) => {
  if (!project) return {};

  return {
    ...project,
    projectCode: firstNonEmpty(
      project.projectCode,
      project.code,
      project.projectNumber,
      ""
    ),
    projectType: firstNonEmpty(
      project.projectType,
      project.type,
      project.projectCategory,
      ""
    ),
    financialYear: firstNonEmpty(project.financialYear, project.fiscalYear, ""),
    projectName: firstNonEmpty(project.projectName, project.name, ""),
    issueDate: firstNonEmpty(project.issueDate, project.startDate, ""),
    siteExitDate: firstNonEmpty(
      project.siteExitDate,
      project.siteHandoverDate,
      ""
    ),
    contractingMethod: firstNonEmpty(
      project.contractingMethod,
      project.contractingParty,
      ""
    ),
    actualStartDate: firstNonEmpty(project.actualStartDate, project.startDate, ""),
    actualEndDate: firstNonEmpty(project.actualEndDate, project.endDate, ""),
    estimatedCost:
      typeof project.estimatedCost === "object"
        ? firstNonEmpty(
            project.estimatedCost.value,
            project.estimatedCost,
            ""
          )
        : firstNonEmpty(
            project.estimatedCost,
            project.currentValue,
            ""
          ),
    company: firstNonEmpty(
      project.company,
      project.companyName,
      project.contractingParty,
      ""
    ),
    publicationDate: firstNonEmpty(project.publicationDate, project.publishedAt, ""),
    openingDate: firstNonEmpty(project.openingDate, ""),
    responsibleEmployee: firstNonEmpty(project.responsibleEmployee, project.createdBy, ""),
    mainProject: firstNonEmpty(project.mainProject, project.parentProject, ""),
    ownerEntity: firstNonEmpty(project.ownerEntity, project.ownerEntityName, ""),
    beneficiaryEntity: firstNonEmpty(project.beneficiaryEntity, ""),
  };
};

// Normalize backend/display aliases for Contract data
export const normalizeContract = (contract = {}) => {
  if (!contract) return {};

  return {
    ...contract,
    contractCode: firstNonEmpty(
      contract.contractCode,
      contract.code,
      contract.contractNumber,
      ""
    ),
    contractName: firstNonEmpty(contract.contractName, contract.name, ""),
    contractDate: firstNonEmpty(contract.contractDate, contract.signedDate, ""),
    contractValue: firstNonEmpty(
      contract.contractValue,
      contract.value,
      ""
    ),
    totalDisbursed: firstNonEmpty(contract.totalDisbursed, 0),
    remainingValue: firstNonEmpty(
      contract.remainingValue,
      (contract.contractValue || 0) - (contract.totalDisbursed || 0),
      ""
    ),
    status: firstNonEmpty(contract.status, ""),
    company: firstNonEmpty(
      typeof contract.company === "object" ? contract.company?.companyName || contract.company?.name : contract.company,
      contract.companyName,
      ""
    ),
    project: firstNonEmpty(
      typeof contract.project === "object" ? contract.project?._id : contract.project,
      ""
    ),
    projectCode: firstNonEmpty(
      contract.project?.code,
      contract.projectCode,
      ""
    ),
    projectName: firstNonEmpty(
      contract.project?.name,
      contract.projectName,
      ""
    ),
    mainUnit: firstNonEmpty(contract.mainUnit, contract.mainOrganizationalUnit, ""),
    subUnit: firstNonEmpty(contract.subUnit, contract.subOrganizationalUnit, ""),
    billOfQuantities: firstNonEmpty(contract.billOfQuantities, ""),
    committeeNumber: firstNonEmpty(contract.committeeNumber, ""),
    approval_status: firstNonEmpty(contract.approval_status, ""),
    approval_date: firstNonEmpty(contract.approval_date, ""),
    variationOrders: contract.variationOrders || [],
  };
};

// Format date utility for display
export const formatDate = (d) => {
  if (!d) return "";
  const value =
    typeof d === "object"
      ? d?.date ||
        d?.value ||
        d?.createdAt ||
        d?.issueDate ||
        d?.publicationDate ||
        ""
      : d;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
};

// Resolve value from various data structures
export const resolveValue = (value) => {
  if (value == null) return "";
  if (Array.isArray(value))
    return value
      .map(resolveValue)
      .filter(Boolean)
      .join(", ");
  if (typeof value === "object") {
    return (
      value?.value ??
      value?.name ??
      value?.fullNameArabic ??
      value?.projectName ??
      value?.projectCode ??
      value?.label ??
      value?.title ??
      ""
    );
  }
  return value;
};

// Normalize candidate company aliases used by the read-only table/search
export const normalizeCandidateCompany = (company = {}) => ({
  companyName: firstNonEmpty(company.companyName, company.companies, company.name),
  commercialRegister: firstNonEmpty(
    company.recordNumber,
    company.commercialRegister
  ),
  securityApprovalNumber: firstNonEmpty(
    company.approvalNumber,
    company.securityApprovalNumber,
    company.registrationNumber
  ),
});

// Normalize project conditions for display
export const normalizeCondition = (condition = {}, index = 0) => ({
  order: firstNonEmpty(condition.order, index + 1),
  conditionTypeCode: firstNonEmpty(
    condition.conditionCode,
    condition.conditionTypeCode
  ),
  conditionTypeName: firstNonEmpty(
    condition.conditionType,
    condition.conditionTypeName
  ),
  serialCode: firstNonEmpty(condition.conditionSerialNumber, condition.serialCode),
  conditionDesc: firstNonEmpty(condition.conditionDescription, condition.conditionDesc),
  value: firstNonEmpty(condition.conditionValue, condition.value),
});

export { firstNonEmpty };
