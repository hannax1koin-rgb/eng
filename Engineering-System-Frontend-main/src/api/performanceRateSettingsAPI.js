import api from "./axiosInstance";

export const getPerformanceRateSettings = async () => {
  const { data } = await api.get("/performance-rate-settings");
  return data;
};

export const getPerformanceRateSettingByOffice = async (officeId) => {
  const { data } = await api.get(`/performance-rate-settings/${officeId}`);
  return data;
};

export const createPerformanceRateSetting = async (payload) => {
  const { data } = await api.post("/performance-rate-settings", payload);
  return data;
};

export const updatePerformanceRateSetting = async (officeId, payload) => {
  const { data } = await api.put(`/performance-rate-settings/${officeId}`, payload);
  return data;
};

export const deletePerformanceRateSetting = async (officeId) => {
  const { data } = await api.delete(`/performance-rate-settings/${officeId}`);
  return data;
};
