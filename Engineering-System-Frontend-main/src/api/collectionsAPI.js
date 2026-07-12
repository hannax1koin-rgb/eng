import api from "./axiosInstance";
import { resolveContractAndProjectRefs } from "./contractProjectResolver";

const unwrapExtracts = (payload) => payload?.data?.extractAdvances || payload?.data?.docs || payload?.extractAdvances || payload?.docs || [];
const unwrapCompanies = (payload) => payload?.data?.companies || payload?.data?.docs || payload?.companies || payload?.docs || [];
const toCompaniesMap = (payload) => new Map(unwrapCompanies(payload).map((c) => [String(c._id), c.companyName || c.name || ""]));

const toCollection = (extract, companiesMap) => ({
  _id: extract._id,
  project: extract.project?._id || extract.project || null,
  projectCode: extract.project?.code || extract.projectCode || extract.projectNumber || extract.contractNumber || "",
  projectNumber: extract.project?.code || extract.projectNumber || extract.projectCode || extract.contractNumber || "",
  projectName: extract.projectName || extract.project?.name || extract.contract?.contractName || "",
  contract: extract.contract?._id || extract.contract || null,
  contractNumber: extract.contract?.contractNumber || extract.contractNumber || "",
  branchCode: extract.branchCode || "",
  executingBranchName: extract.executingBranchName || extract.subUnit || "",
  projectCost: extract.contractValue || extract.projectCost || extract.extractValue || 0,
  company: companiesMap.get(String(extract.company?._id || extract.company)) || extract.companyName || "",
  collectorName: extract.collectorName || "",
  value: extract.totalAmount || extract.disbursementValue || extract.extractValue || 0,
  status: extract.status || "draft",
  createdAt: extract.createdAt,
  paymentButtons: Array.isArray(extract.paymentButtons) ? extract.paymentButtons : [],
});

const withSearchFallback = (filters = {}) => {
  const next = { ...filters };
  if (!next.search && (next.projectNumber || next.projectCode)) {
    next.search = next.projectNumber || next.projectCode;
  }
  delete next.projectCode;
  return next;
};

export const getCollections = async (filters) => {
  const [extRes, companiesRes] = await Promise.all([
    api.get("/extract-advances", { params: withSearchFallback(filters) }),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  const docs = unwrapExtracts(extRes.data).map((e) => toCollection(e, companiesMap));
  return { success: true, data: { collections: docs, docs, pagination: extRes?.data?.pagination || {} } };
};

export const getCollectionById = async (id) => {
  const [extRes, companiesRes] = await Promise.all([
    api.get(`/extract-advances/${id}`),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  return { success: true, data: toCollection(extRes.data?.data || extRes.data, companiesMap) };
};

export const createCollection = async (data = {}) => {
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

  return api.post("/extract-advances", payload).then((res) => res.data);
};

export const updateCollection = async ({ id, data }) => api.put(`/extract-advances/${id}`, data).then((res) => res.data);
export const deleteCollection = async (id) => api.delete(`/extract-advances/${id}`).then((res) => res.data);
