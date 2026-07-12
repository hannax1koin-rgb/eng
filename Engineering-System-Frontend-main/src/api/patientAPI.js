import api from "./axiosInstance";

export const getPatients = async (params = {}) => {
  const response = await api.get("/patients", { params });
  return response.data;
};

export const getPatient = async (id) => {
  const response = await api.get(`/patients/${id}`);
  return response.data;
};

export const createPatient = async (data) => {
  const response = await api.post("/patients", data);
  return response.data;
};

export const updatePatient = async (id, data) => {
  const response = await api.put(`/patients/${id}`, data);
  return response.data;
};

export const deletePatient = async (id) => {
  const response = await api.delete(`/patients/${id}`);
  return response.data;
};

export const bulkImportPatients = async (formData) => {
  const response = await api.post("/bulk-import/patients", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};