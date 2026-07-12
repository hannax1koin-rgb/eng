import api from "./axiosInstance";

export const getOffices = async () => {
  const res = await api.get("/document-attachment/offices");
  return res.data;
};

export const getFieldTree = async () => {
  const res = await api.get("/document-attachment/field-tree");
  return res.data;
};

export const getOfficePages = async (officeKey) => {
  const res = await api.get(`/document-attachment/offices/${officeKey}/pages`);
  return res.data;
};



export const getAllConfigs = async () => {
  const res = await api.get("/document-attachment/configs");
  return res.data;
};

export const getConfig = async (id) => {
  const res = await api.get(`/document-attachment/configs/${id}`);
  return res.data;
};

export const getConfigByButton = async (officeKey, pageId, buttonId) => {
  const res = await api.get(`/document-attachment/configs/by-button/${officeKey}/${pageId}/${buttonId}`);
  return res.data;
};

export const createConfig = async (data) => {
  const res = await api.post("/document-attachment/configs", data);
  return res.data;
};

export const updateConfig = async (id, data) => {
  const res = await api.put(`/document-attachment/configs/${id}`, data);
  return res.data;
};

export const deleteConfig = async (id) => {
  const res = await api.delete(`/document-attachment/configs/${id}`);
  return res.data;
};

export const uploadTemplate = async (formData) => {
  const res = await api.post("/document-attachment/upload-template", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const generateDocumentAttachment = async (configId, filters = {}) => {
  const res = await api.post(`/document-attachment/generate/${configId}`, { filters }, {
    responseType: "blob",
  });
  return res;
};

export const saveConfigToJsonFile = async (configId) => {
  const res = await api.post(`/document-attachment/configs/${configId}/save-json`);
  return res.data;
};
