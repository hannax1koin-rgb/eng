import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const createBOQBranch = async ({ data }) => {
  const response = await api.post("/boq-branch", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const getBOQBranches = async (filters) => {
  const res = await api.get("/boq-branch", { params: filters });
  return res.data;
};

export const getBOQBranch = async (id, filters) => {
  const res = await api.get(`/boq-branch/${id}`, { params: filters });
  return res.data;
};

export const updateBOQBranch = async ({ id, data }) => {
  const res = await api.patch(`/boq-branch/${id}`, data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateStepOfBOQBranch = async ({ id, stepName, formData }) => {
  const res = await api.patch(`/boq-branch/${id}/${stepName}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const addConsultantValue = async (id, formData) => {
  const res = await api.patch(`/boq-branch/${id}/consultant-value`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const addManagementValue = async (id, formData) => {
  const res = await api.patch(`/boq-branch/${id}/management-value`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const addNumbers = async (id, data) => {
  const res = await api.patch(`/boq-branch/${id}/numbers`, data, {
    headers: { "Content-Type": "application/json" },
  });
  return res.data;
};

export const addUnits = async (id, data) => {
  const res = await api.patch(`/boq-branch/${id}/units`, data, {
    headers: { "Content-Type": "application/json" },
  });
  return res.data;
};

export const deleteBOQBranch = async (id) => {
  const res = await api.delete(`/boq-branch/${id}`);
  return res.data;
};

export const exportBOQBranches = async ({ search = "", filters = {}, columns = [] } = {}) => {
  const payload = { search, filters: JSON.stringify(filters), columns };
  const response = await api.post("/boq-branch/export", payload, { responseType: "blob" });
  saveExcelResponse(response, "فروع المقيسات");
};

export const getBOQBranchesOptions = async (inputValue = "", filters = {}) => {
  try {
    const params = new URLSearchParams({ search: inputValue, limit: String(filters.limit || 20) });
    if (filters.boq) params.append("boq", filters.boq);
    const response = await api.get(`/boq-branch/selection?${params.toString()}`);
    return Array.isArray(response.data?.data) ? response.data.data : [];
  } catch (error) {
    console.error("Error fetching BOQ branches:", error);
    return [];
  }
};
