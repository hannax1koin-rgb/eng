import api from "./axiosInstance.js";
import { normalizeFinancialStatusPayload } from "./financialStatusPayload.js";

export const buildFinancialStatusesListParams = ({
  page = 1,
  limit = 10,
  search = "",
  projectId = "",
  status = "",
  financialYear = "",
  filters,
} = {}) => {
  const params = { page, limit, search, projectId, status, financialYear };
  if (filters !== undefined && filters !== null && filters !== "") params.filters = filters;
  return params;
};

const unwrapExtracts = (payload) => payload?.data?.extractAdvances || payload?.data?.docs || payload?.extractAdvances || payload?.docs || [];
const toFinancialStatus = (extract) => ({
  _id: extract._id,
  project: extract.project,
  status: extract.status || "planned",
  financialYear: extract.financialYear || "",
  estimatedAmount: extract.totalAmount || 0,
  actualAmount: extract.disbursementValue || 0,
  createdAt: extract.createdAt,
});

export const getFinancialStatuses = async (params = {}) => {
  const { data } = await api.get("/extract-advances", { params: buildFinancialStatusesListParams(params) });
  const docs = unwrapExtracts(data).map(toFinancialStatus);
  return { success: true, data: { financialStatuses: docs, docs } };
};

export const getFinancialStatusById = async (id) => {
  const { data } = await api.get(`/extract-advances/${id}`);
  return { success: true, data: toFinancialStatus(data?.data || data) };
};

export const getFinancialStatusesByProject = async (projectId) => getFinancialStatuses({ projectId });
export const getFinancialStatusByProjectCode = async (projectCode) => getFinancialStatuses({ search: projectCode });

export const createFinancialStatus = async (formData) => {
  const payload = normalizeFinancialStatusPayload(formData);
  const { data } = await api.post("/extract-advances", payload);
  return data;
};

export const upsertFinancialStatusByProjectCode = async ({ ...payload }) => {
  const normalizedPayload = normalizeFinancialStatusPayload(payload);
  const { data } = await api.post("/extract-advances", normalizedPayload);
  return data;
};

export const getFinancialStatusHistoryByProjectCode = async () => ({ success: true, data: [] });
export const updateFinancialStatus = async ({ id, ...updates }) => api.put(`/extract-advances/${id}`, updates).then((res) => res.data);
export const deleteFinancialStatus = async (id) => api.delete(`/extract-advances/${id}`).then((res) => res.data);
export const addEventToFinancialStatus = async () => ({ success: true });

// --- Direct financial-status endpoints (for ProjectFinancialStatus page) ---
export const getProjectFinancialStatus = (projectCode) => api.get("/financial-status", { params: { projectCode } });
export const updateProjectFinancialStatus = (payload) => api.post("/financial-status", payload);
