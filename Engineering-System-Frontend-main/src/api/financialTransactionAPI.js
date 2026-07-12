import api from "./axiosInstance";

const unwrapContracts = (payload) => payload?.data?.data || payload?.data?.contracts || payload?.data || payload?.contracts || [];
const unwrapCompanies = (payload) => payload?.data?.companies || payload?.data?.docs || payload?.companies || payload?.docs || [];
const toCompaniesMap = (payload) => new Map(unwrapCompanies(payload).map((c) => [String(c._id), c.companyName || c.name || ""]));

const toFinancialTransaction = (contract, companiesMap) => ({
  _id: contract._id,
  project: contract.project,
  contractId: contract._id,
  contractNumber: contract.contractNumber,
  contractName: contract.contractName || contract.projectName || "",
  company: companiesMap.get(String(contract.company)) || contract.companyName || "",
  amount: contract.contractValue || 0,
  status: contract.status || "active",
  createdAt: contract.createdAt,
});

export const getAllFinancialTransactions = async (params = {}) => {
  const [contractsRes, companiesRes] = await Promise.all([
    api.get("/contracts", { params }),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  const docs = unwrapContracts(contractsRes.data).map((c) => toFinancialTransaction(c, companiesMap));
  return { success: true, data: { financialTransactions: docs, docs } };
};

export const getFinancialTransactionById = async (id) => {
  const [contractRes, companiesRes] = await Promise.all([
    api.get(`/contracts/${id}`),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  return { success: true, data: toFinancialTransaction(contractRes.data?.data || contractRes.data, companiesMap) };
};

export const createFinancialTransaction = async (transactionData) => api.post("/contracts", transactionData).then((res) => res.data);
export const updateFinancialTransaction = async (id, transactionData) => api.put(`/contracts/${id}`, transactionData).then((res) => res.data);
export const deleteFinancialTransaction = async (id) => api.delete(`/contracts/${id}`).then((res) => res.data);
