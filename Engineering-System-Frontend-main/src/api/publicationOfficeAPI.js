import api from "./axiosInstance";

/**
 * Fetch all publication records (Paginated)
 */
export const getPublicationOfficeList = async (params) => {
  const res = await api.get("/publication-office", { params });
  return res.data;
};

/**
 * Find or Create a PublicationOffice record linked to a task
 * Body: { taskId, taskType, mainProject }
 */
export const findOrCreatePublicationOffice = async (body) => {
  const res = await api.post("/publication-office/find-or-create", body);
  return res.data;
};

/**
 * Get single record by ID
 */
export const getPublicationOfficeById = async (id) => {
  const res = await api.get(`/publication-office/${id}`);
  return res.data;
};

/**
 * Update PublicationOffice record
 */
export const updatePublicationOffice = async (id, data) => {
  const res = await api.patch(`/publication-office/${id}`, data);
  return res.data;
};

/**
 * Delete record (Soft delete)
 */
export const deletePublicationOffice = async (id) => {
  const res = await api.delete(`/publication-office/${id}`);
  return res.data;
};

/**
 * Import work items from Excel
 */
export const importWorkItems = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post(`/publication-office/${id}/import-work-items`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

/**
 * Download work items template
 */
export const downloadWorkItemsTemplate = async () => {
  const response = await api.get("/publication-office/download-template", {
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
  const res = await api.post(`/publication-office/${id}/import-companies`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

/**
 * Import conditions from Excel
 */
export const importConditions = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post(`/publication-office/${id}/import-conditions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

/**
 * Import memo conditions from Excel
 */
export const importMemoConditions = async (id, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post(`/publication-office/${id}/import-memo-conditions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};
