import api from "./axiosInstance";

/**
 * Find or Create an AccountsOffice (PublicationOffice shared) record linked to a task
 * Body: { taskId, taskType, mainProject }
 */
export const findOrCreateAccountsOffice = async (body) => {
  const res = await api.post("/accounts-office/find-or-create", body);
  return res.data;
};

/**
 * Get single record by ID
 */
export const getAccountsOfficeById = async (id) => {
  const res = await api.get(`/accounts-office/${id}`);
  return res.data;
};

/**
 * Update AccountsOffice record
 */
export const updateAccountsOffice = async (id, data) => {
  const res = await api.patch(`/accounts-office/${id}`, data);
  return res.data;
};

/**
 * Delete record (Soft delete)
 */
export const deleteAccountsOffice = async (id) => {
  const res = await api.delete(`/accounts-office/${id}`);
  return res.data;
};

// Legacy compatibility (keeping the names but changing implementation to use the new unified model)
// Note: In the new unified model, we fetch the whole document which contains both guarantees and claims.

export const getGuaranteeLettersByProject = async (projectCode) => {
    // This is a bit tricky because the new API is ID-based or find-or-create based.
    // We'll keep it for now but the pages should move to findOrCreate.
    return api.get("/accounts-office", { params: { search: projectCode } });
};

export const getClaimsByProject = async (projectCode) => {
    return api.get("/accounts-office", { params: { search: projectCode } });
};
