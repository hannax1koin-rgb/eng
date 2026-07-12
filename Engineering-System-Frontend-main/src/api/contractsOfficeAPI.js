import axiosInstance from "./axiosInstance";

/**
 * Fetch all contracts office records (Paginated)
 */
export const getContractsOfficeList = async (params = {}) => {
  const response = await axiosInstance.get("/contracts-office", { params });
  return response.data;
};

/**
 * Find or Create a ContractsOffice record linked to a task
 */
export const findOrCreateContractsOffice = async (data) => {
  const response = await axiosInstance.post("/contracts-office/find-or-create", data);
  return response.data;
};

/**
 * Get single record by ID
 */
export const getContractsOfficeById = async (id) => {
  const response = await axiosInstance.get(`/contracts-office/${id}`);
  return response.data;
};

/**
 * Get record by projectId
 */
export const getContractsOfficeByProjectId = async (projectId) => {
  const response = await axiosInstance.get(`/contracts-office/by-project/${projectId}`);
  return response.data;
};

/**
 * Update ContractsOffice record
 */
export const updateContractsOffice = async (id, data) => {
  const response = await axiosInstance.patch(`/contracts-office/${id}`, data);
  return response.data;
};

/**
 * Soft delete
 */
export const deleteContractsOffice = async (id) => {
  const response = await axiosInstance.delete(`/contracts-office/${id}`);
  return response.data;
};

/**
 * Import workItems from Excel
 */
export const importWorkItems = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/contracts-office/${id}/import-work-items`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * Download work items template
 */
export const downloadWorkItemsTemplate = async () => {
  const response = await axiosInstance.get("/contracts-office/download-template", {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "نموذج_اصناف_الشركات.xlsx");
  document.body.appendChild(link);
  link.click();
  link.remove();
};
/**
 * Import companies from Excel
 */
export const importCompanies = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/contracts-office/${id}/import-companies`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * Import conditions from Excel
 */
export const importConditions = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/contracts-office/${id}/import-conditions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
/**
 * Import memo conditions from Excel
 */
export const importMemoConditions = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/contracts-office/${id}/import-memo-conditions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
