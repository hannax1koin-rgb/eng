import api from "./axiosInstance";

export const getHomeTasks = async (params) => {
  const { data } = await api.get("/director-tasks/home", { params });
  return data;
};

export const getUrgentStarTasks = async (params = {}) => {
  const { data } = await api.get("/director-tasks/urgent-stars", { params });
  return data;
};

export const getNotifications = async () => {
  const { data } = await api.get("/director-tasks/notifications");
  return data;
};

export const getProposedPriorities = async (params = {}) => {
  const { data } = await api.get("/director-tasks/proposed-priorities", { params });
  return data;
};

export const getPriorities = async (params = {}) => {
  const { data } = await api.get("/director-tasks/priorities", { params });
  return data;
};

export const getPrioritiesStats = async () => {
  const { data } = await api.get("/director-tasks/priorities-stats");
  return data;
};

export const resetPrioritiesStats = async () => {
  const { data } = await api.post("/director-tasks/reset-priorities-stats");
  return data;
};

export const clearPaidItem = async (taskId) => {
  const { data } = await api.post(`/director-tasks/clear-paid-item/${taskId}`);
  return data;
};

export const getPaymentStatement = async (params) => {
  const { data } = await api.get("/director-tasks/payment-statement", { params });
  return data;
};

export const getAllDocuments = async (params) => {
  const { data } = await api.get("/director-tasks/all-documents", { params });
  return data;
};

export const toggleUrgent = async (docId) => {
  const { data } = await api.post(`/director-tasks/${docId}/toggle-urgent`);
  return data;
};

export const toggleStar = async (docId) => {
  const { data } = await api.post(`/director-tasks/${docId}/toggle-star`);
  return data;
};

export const toggleUrgentStar = async ({ docType, docId }) => {
  const { data } = await api.post(`/director-tasks/${docType}/${docId}/toggle-urgent-star`);
  return data;
};

export const toggleExclude = async (docId) => {
  const { data } = await api.post(`/director-tasks/${docId}/exclude`);
  return data;
};

export const togglePriority = async (docId) => {
  const { data } = await api.post(`/director-tasks/${docId}/toggle-priority`);
  return data;
};

export const savePriorities = async (docIds) => {
  const { data } = await api.post("/director-tasks/save-priorities", { taskIds: docIds });
  return data;
};

export const clearPaidPriorities = async () => {
  const { data } = await api.post("/director-tasks/clear-paid");
  return data;
};

export const removePriority = async (taskId) => {
  const { data } = await api.delete(`/director-tasks/${taskId}/priority`);
  return data;
};

export const clearNotification = async (taskId) => {
  const { data } = await api.post(`/director-tasks/${taskId}/clear-notification`);
  return data;
};

export const clearAllNotifications = async () => {
  const { data } = await api.post("/director-tasks/clear-all-notifications");
  return data;
};

export const submitBattalionProposal = async (payload) => {
  const { data } = await api.post("/director-tasks/battalion/propose", payload);
  return data;
};

export const getBattalionNotifications = async () => {
  const { data } = await api.get("/director-tasks/battalion-notifications");
  return data;
};

export const markBattalionNotificationsRead = async () => {
  const { data } = await api.post("/director-tasks/mark-battalion-notifications-read");
  return data;
};

export const getNotificationCount = async (type = "director") => {
  const { data } = await api.get("/director-tasks/notification-count", { params: { type } });
  return data;
};

export const getBattalionPriorities = async () => {
  const { data } = await api.get("/director-tasks/battalion-priorities");
  return data;
};

export const getEstifaTasks = async (params = {}) => {
  const { data } = await api.get('/director-tasks/estifa', { params });
  return data;
};

