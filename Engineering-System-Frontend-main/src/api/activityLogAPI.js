import api from "./axiosInstance";

export const getUserActivityLogs = async (userId, params = {}) => {
  const response = await api.get(`/activity-logs/users/${userId}`, { params });
  return response.data;
};

export const getAllUsersActivitySummary = async (params = {}) => {
  const response = await api.get("/activity-logs/users/summary", { params });
  return response.data;
};

export const getUserDetailedActivity = async (userId, params = {}) => {
  const response = await api.get(`/activity-logs/users/${userId}/detailed`, { params });
  return response.data;
};

export const getActivityStats = async (params = {}) => {
  const response = await api.get("/activity-logs/stats", { params });
  return response.data;
};

export const trackPageView = async (page) => {
  try {
    await api.post("/activity-logs/page-view", { page });
  } catch {
    // silent
  }
};

export const logoutUser = async () => {
  try {
    await api.post("/auth/logout");
  } catch {
    // silent
  }
};
