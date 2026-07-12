import api from "./axiosInstance";

export const getProjectSoilReport = async (projectId) => {
  const response = await api.get(`/projects/${projectId}/soil-report`);
  return response.data;
};

export const saveProjectSoilReport = async ({ projectId, payload }) => {
  const response = await api.post(`/projects/${projectId}/soil-report`, payload);
  return response.data;
};

export const deleteProjectSoilReport = async (projectId) => {
  const response = await api.delete(`/projects/${projectId}/soil-report`);
  return response.data;
};

export const uploadSoilReportFile = async ({ projectId, file }) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(`/projects/${projectId}/soil-report/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
};

export const deleteSoilReportFile = async ({ projectId, fileId }) => {
  const response = await api.delete(`/projects/${projectId}/soil-report/files/${fileId}`);
  return response.data;
};
