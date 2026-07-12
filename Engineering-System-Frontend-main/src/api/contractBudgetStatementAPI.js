import axiosInstance from "./axiosInstance";

const unwrapContracts = (payload) => payload?.data?.data || payload?.data?.contracts || payload?.data || payload?.contracts || [];
const unwrapCompanies = (payload) => payload?.data?.companies || payload?.data?.docs || payload?.companies || payload?.docs || [];
const toCompaniesMap = (payload) => new Map(unwrapCompanies(payload).map((c) => [String(c._id), c.companyName || c.name || ""]));

const toBudgetStatement = (contract, companiesMap) => ({
  _id: contract._id,
  project: contract.project,
  projectName: contract.projectName || contract.contractName || "",
  company: companiesMap.get(String(contract.company)) || contract.companyName || "",
  contractNumber: contract.contractNumber,
  projectCode: contract.contractNumber,
  contractValue: contract.contractValue || 0,
  status: contract.status || "draft",
  contractualData: {
    contractorName: companiesMap.get(String(contract.company)) || contract.companyName || "",
  },
  disbursementData: {
    totalBudget: contract.contractValue || 0,
    totalDisbursed: contract.totalDisbursed || 0,
    disbursementPercentage: contract.contractValue ? Math.round(((contract.totalDisbursed || 0) / contract.contractValue) * 100) : 0,
  },
  createdAt: contract.createdAt,
});

const toDetailedBudgetStatement = (contract, companiesMap) => {
  const projectObj = contract.project || {};
  const companyName = companiesMap.get(String(contract.company)) || contract.companyName || "";
  
  return {
    _id: contract._id,
    // Project Data
    project: projectObj,
    projectCode: contract.contractNumber || "",
    projectName: projectObj?.name || contract.projectName || contract.contractName || "",
    financialYear: projectObj?.financialYear || "",
    projectTypeCode: projectObj?.type || "",
    startDate: projectObj?.startDate ? new Date(projectObj.startDate).toISOString().split('T')[0] : "",
    endDate: projectObj?.endDate ? new Date(projectObj.endDate).toISOString().split('T')[0] : "",
    agreementNumber: contract.committeeNumber || "",
    financingEntity: projectObj?.financingEntity || "",
    beneficiary: projectObj?.beneficiary || "",
    responsibleBranch: contract.mainUnit || "",
    mainProjectName: projectObj?.parentProject || "",
    companyCode: companyName,
    
    // Contractual Data
    contractNumber: contract.contractNumber || "",
    projectDescription: contract.contractName || "",
    budget: projectObj?.budget || "",
    item: contract.subUnit || "",
    disbursement: contract.totalDisbursed || 0,
    deductionItem: "",
    contractValue: contract.contractValue || 0,
    estimatedValue: contract.contractValue || 0,
    
    // Disbursement Summary
    totalBudget: contract.contractValue || 0,
    remainingBalance: contract.remainingValue || (contract.contractValue - (contract.totalDisbursed || 0)),
    previousDisbursement: contract.totalDisbursed || 0,
    totalDisbursed: contract.totalDisbursed || 0,
    
    // Material Data
    materialFinancialYear: projectObj?.financialYear || "",
    materialBudget: projectObj?.budget || "",
    
    // Additional metadata
    status: contract.status || "draft",
    company: contract.company,
    companyName,
    contractDate: contract.contractDate ? new Date(contract.contractDate).toISOString().split('T')[0] : "",
    createdAt: contract.createdAt,
  };
};

export const getContractBudgetStatements = async (params = {}) => {
  const [contractsRes, companiesRes] = await Promise.all([
    axiosInstance.get("/contracts", { params }),
    axiosInstance.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  const docs = unwrapContracts(contractsRes.data).map((c) => toBudgetStatement(c, companiesMap));
  return { success: true, data: { contractBudgetStatements: docs, docs } };
};

export const getContractBudgetStatementById = async (id) => {
  const [contractRes, companiesRes] = await Promise.all([
    axiosInstance.get(`/contracts/${id}`),
    axiosInstance.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  return { success: true, data: toDetailedBudgetStatement(contractRes.data?.data || contractRes.data, companiesMap) };
};

export const getStatementsByProject = async (projectId, params = {}) => getContractBudgetStatements({ ...params, project: projectId });
export const createContractBudgetStatement = async (data) => axiosInstance.post("/contracts", data).then((response) => response.data);
export const updateContractBudgetStatement = async ({ id, data }) => axiosInstance.put(`/contracts/${id}`, data).then((response) => response.data);
export const deleteContractBudgetStatement = async (id) => axiosInstance.delete(`/contracts/${id}`).then((response) => response.data);

export const updateProjectData = async ({ id, data }) => updateContractBudgetStatement({ id, data });
export const updateContractualData = async ({ id, data }) => updateContractBudgetStatement({ id, data });
export const updateDisbursementData = async ({ id, data }) => updateContractBudgetStatement({ id, data });
export const updateMaterialsDisbursement = async ({ id, data }) => updateContractBudgetStatement({ id, data });

export const approveStatement = async ({ id, approvalNotes }) => axiosInstance.patch(`/contracts/${id}`, { approvalNotes }).then((response) => response.data);
export const rejectStatement = async ({ id, rejectionNotes }) => axiosInstance.patch(`/contracts/${id}`, { rejectionNotes }).then((response) => response.data);
