import api from "./axiosInstance";

/**
 * Fetch all budget office records (Paginated)
 */
export const getBudgetOfficeList = async (params) => {
  const res = await api.get("/budget-office", { params });
  return res.data;
};

/**
 * Find or Create a BudgetOffice record linked to a task
 * Body: { taskId, taskType, mainProject }
 */
export const findOrCreateBudgetOffice = async (body) => {
  const res = await api.post("/budget-office/find-or-create", body);
  return res.data;
};

/**
 * Get single record by ID
 */
export const getBudgetOfficeById = async (id) => {
  const res = await api.get(`/budget-office/${id}`);
  return res.data;
};

/**
 * Update BudgetOffice record
 */
export const updateBudgetOffice = async (id, data) => {
  const res = await api.patch(`/budget-office/${id}`, data);
  return res.data;
};

/**
 * Delete record (Soft delete)
 */
export const deleteBudgetOffice = async (id) => {
  const res = await api.delete(`/budget-office/${id}`);
  return res.data;
};
