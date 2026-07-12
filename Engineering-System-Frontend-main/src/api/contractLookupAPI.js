import api from "./axiosInstance";

const unwrapContracts = (payload) => payload?.data?.data || payload?.data?.docs || payload?.data || [];

const toContractLookup = (contract = {}) => ({
  _id: contract._id,
  contractId: contract._id,
  contractNumber: contract.contractNumber || "",
  projectCode: contract.contractNumber || contract.projectCode || "",
  projectName: contract.projectName || contract.contractName || "",
  contractName: contract.contractName || contract.projectName || "",
  companyCode: contract.company?._id || contract.companyCode || "",
  companyName: contract.companyName || contract.company?.companyName || "",
  contractorName: contract.companyName || contract.company?.companyName || "",
  beneficiary: contract.contractingParty || "",
  responsibleBranch: contract.subUnit || contract.mainUnit || "",
  estimatedCost: contract.contractValue || 0,
  commitmentValue: contract.contractValue || 0,
  disbursementValue: contract.totalDisbursed || 0,
  status: contract.status || "-",
  contractDate: contract.contractDate || "",
  notes: "",
});

export const getContractsLookup = async (filters = {}) => {
  const params = {
    page: filters.page || 1,
    limit: filters.limit || 10,
    search: filters.search || filters.projectName || filters.name || filters.projectCode || filters.code || "",
  };

  const response = await api.get("/contracts", { params });
  const contracts = unwrapContracts(response.data).map(toContractLookup);
  return { ...response.data, data: { docs: contracts } };
};
