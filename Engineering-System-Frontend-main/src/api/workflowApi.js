import api from "./axiosInstance";

export const workflowApi = {
  getConfigs: () => api.get("/workflow-config"),
  getConfig: (entityType) => api.get(`/workflow-config/${entityType}`),
  createConfig: (payload) => api.post("/workflow-config", payload),
  replaceConfig: (entityType, payload) => api.put(`/workflow-config/${entityType}`, payload),
  patchSteps: (entityType, steps) => api.patch(`/workflow-config/${entityType}/steps`, { steps }),
  updateStepFields: (entityType, stepOrder, fields) => api.patch(`/workflow-config/${entityType}/steps/${stepOrder}/fields`, { fields }),
  deleteStep: (entityType, stepOrder) => api.delete(`/workflow-config/${entityType}/steps/${stepOrder}`),

  initializeInstance: (payload) => api.post("/workflow-instances", payload),
  getInstance: (entityType, entityId) => api.get(`/workflow-instances/${entityType}/${entityId}`),
  advance: (entityType, entityId, payload = {}) => api.patch(`/workflow-instances/${entityType}/${entityId}/advance`, payload),
  sendBack: (entityType, entityId, payload = {}) => api.patch(`/workflow-instances/${entityType}/${entityId}/return`, payload),
  reject: (entityType, entityId, payload = {}) => api.patch(`/workflow-instances/${entityType}/${entityId}/reject`, payload),
  saveStepData: (entityType, entityId, order, formData) =>
    api.patch(`/workflow-instances/${entityType}/${entityId}/steps/${order}/data`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  listByEntityType: (entityType, params = {}) => api.get(`/workflow-instances/${entityType}`, { params }),
  listByOffice: (officeKey, params = {}) => api.get(`/workflow-instances/office/${officeKey}`, { params }),

  getDashboard: () => api.get("/workflow-dashboard"),
  getDashboardOffice: (officeKey) => api.get(`/workflow-dashboard/${officeKey}`),
};
