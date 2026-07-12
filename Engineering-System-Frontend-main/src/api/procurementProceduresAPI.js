import api from "./axiosInstance";

export const getProcurementProcedures = (projectCode, taskId, mainProjectId, projectName) => api.get("/procurement-procedures", { params: { projectCode, taskId, mainProjectId, projectName } });
export const updateProcurementProcedures = (payload) => api.post("/procurement-procedures", payload);
