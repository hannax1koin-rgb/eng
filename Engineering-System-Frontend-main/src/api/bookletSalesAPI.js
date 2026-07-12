import api from "./axiosInstance";
import { resolveContractAndProjectRefs } from "./contractProjectResolver";

const unwrapContracts = (payload) => payload?.data?.data || payload?.data?.contracts || payload?.data || payload?.contracts || [];
const unwrapCompanies = (payload) => payload?.data?.companies || payload?.data?.docs || payload?.companies || payload?.docs || [];

const makeCompaniesMap = (payload) => new Map(unwrapCompanies(payload).map((c) => [String(c._id), c.companyName || c.name || ""]));

const toBookletSale = (contract, companiesMap) => ({
  _id: contract._id,
  contract: contract._id,
  project: contract.project?._id || contract.project,
  projectNumber: contract.project?.code || contract.projectCode || contract.contractNumber || "",
  projectCode: contract.project?.code || contract.projectCode || contract.contractNumber || "",
  projectName: contract.projectName || contract.project?.name || contract.contractName || "",
  branchCode: contract.branchCode || "",
  executingBranchName: contract.executingBranchName || contract.subUnit || "",
  staffType: contract.staffType || "",
  company: companiesMap.get(String(contract.company?._id || contract.company)) || contract.companyName || "",
  contractNumber: contract.contractNumber || "",
  amount: contract.contractValue || contract.value || 0,
  projectCost: contract.contractValue || 0,
  createdAt: contract.createdAt,
});

const withSearchFallback = (filters = {}) => {
  const next = { ...filters };
  if (!next.search && (next.projectNumber || next.projectCode)) {
    next.search = next.projectNumber || next.projectCode;
  }
  return next;
};

export const getBookletSales = async (filters) => {
  const [contractsRes, companiesRes] = await Promise.all([
    api.get("/contracts", { params: withSearchFallback(filters) }),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = makeCompaniesMap(companiesRes.data);
  const docs = unwrapContracts(contractsRes.data).map((c) => toBookletSale(c, companiesMap));
  return { success: true, data: { bookletSales: docs, docs, pagination: { totalPages: contractsRes?.data?.totalPages || 1 } } };
};

export const getBookletSaleById = async (id) => {
  const [contractRes, companiesRes] = await Promise.all([
    api.get(`/contracts/${id}`),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = makeCompaniesMap(companiesRes.data);
  return { success: true, data: toBookletSale(contractRes.data?.data || contractRes.data, companiesMap) };
};

export const createBookletSale = async (data = {}) => {
  const refs = await resolveContractAndProjectRefs({
    projectCode: data.projectNumber || data.projectCode,
    explicitContractId: data.contract,
    explicitProjectId: data.project,
  });

  const payload = {
    ...data,
    contract: refs.contract || data.contract || null,
    project: refs.project || data.project || null,
  };

  return api.post("/contracts", payload).then((res) => res.data);
};
export const updateBookletSale = async ({ id, data }) => api.put(`/contracts/${id}`, data).then((res) => res.data);
export const deleteBookletSale = async (id) => api.delete(`/contracts/${id}`).then((res) => res.data);
