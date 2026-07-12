export const toNumber = (value, defaultValue = 0) => {
  if (value === null || value === undefined || value === "") return defaultValue;
  const n = Number(value);
  return Number.isFinite(n) ? n : defaultValue;
};

export const sumBoqDisciplines = (boq) =>
  (boq?.disciplines || []).reduce((sum, d) => sum + toNumber(d.amount), 0);

const extractDate = (extract) => new Date(extract?.createdAt || extract?.receiptDate || 0).getTime();

export const sumExtractMaterials = (extract) => {
  const explicitMaterialsValue =
    toNumber(extract?.totalDeductedMaterials) || toNumber(extract?.deductedMaterials);

  if (explicitMaterialsValue) return explicitMaterialsValue;

  return (extract?.materials || []).reduce((sum, mat) => {
    const direct = toNumber(mat.totalDeduction) + toNumber(mat.value);
    const qtyPrice = toNumber(mat.currentDeductionQuantity) * toNumber(mat.contractAllocation);
    return sum + direct + qtyPrice;
  }, 0);
};

export const hasConsultantValueAssigned = (boq) => {
  const value = boq?.consultantValue;
  return value !== null && value !== undefined && value !== "";
};

export const getLatestExtractByStatus = (extracts, statusPredicate = () => true) => {
  const filtered = extracts.filter(statusPredicate);
  if (!filtered.length) return null;
  return [...filtered].sort((a, b) => extractDate(b) - extractDate(a))[0];
};

export const calculateDisbursedByStatus = ({
  contracts = [],
  extracts = [],
  statusPredicate = () => true,
}) => {
  return contracts.reduce((sum, contract) => {
    const contractExtracts = extracts.filter((ext) => {
      const id = ext.contract?._id || ext.contract;
      return id === contract._id;
    });

    const latest = getLatestExtractByStatus(contractExtracts, statusPredicate);
    if (!latest) return sum;

    const allMaterials = contractExtracts.reduce((mSum, ext) => mSum + sumExtractMaterials(ext), 0);
    return sum + (toNumber(latest.extractValue) - allMaterials);
  }, 0);
};

export const collectExecutingCompanies = ({ contracts = [], boqs = [] }) => {
  const map = new Map();
  contracts.forEach((contract) => {
    const company = contract.company;
    if (!company) return;
    const id = company._id || company;
    if (!map.has(id)) map.set(id, company.name || company.companyName || "---");
  });

  boqs.forEach((boq) => {
    const company = boq.company;
    if (!company) return;
    const id = company._id || company;
    if (!map.has(id)) map.set(id, company.name || company.companyName || "---");
  });

  return Array.from(map.values());
};

export const getProjectTransferTotals = (projectId, transfers = []) => {
  return transfers.reduce(
    (acc, transfer) => {
      const amount = toNumber(transfer.amount_of_transaction);
      const fromId = transfer.from_project?._id || transfer.from_project;
      const toId = transfer.to_project?._id || transfer.to_project;
      if (fromId === projectId) acc.from += amount;
      if (toId === projectId) acc.to += amount;
      return acc;
    },
    { from: 0, to: 0 }
  );
};
