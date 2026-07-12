import api from "./axiosInstance";

// Get stats for all units: employee count, active tasks, avg task duration, efficiency
export const getUnitsStats = async () => {
  const res = await api.get("/units/stats");
  return res.data;
};

// Get stats for a specific unit
export const getUnitStats = async (id) => {
  const res = await api.get(`/units/${id}/stats`);
  return res.data;
};

// Get users in a unit
export const getUsersByUnit = async (unitId, params = {}) => {
  const res = await api.get("/users", { params: { ...params, organizationalUnit: unitId, limit: 1000 } });
  return res.data;
};

// Get tasks for a unit
export const getTasksByUnit = async (unitId, params = {}) => {
  const res = await api.get("/task-workflows", { params: { ...params, unitId } });
  return res.data;
};
