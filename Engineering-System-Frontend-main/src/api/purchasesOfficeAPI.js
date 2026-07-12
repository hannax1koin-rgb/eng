import axiosInstance from "./axiosInstance";

/**
 * Fetch all purchases office records (Paginated)
 */
export const getPurchasesOfficeList = async (params = {}) => {
  const response = await axiosInstance.get("/purchases-office", { params });
  return response.data;
};

/**
 * Find or Create a PurchasesOffice record linked to a task
 */
export const findOrCreatePurchasesOffice = async (data) => {
  const response = await axiosInstance.post("/purchases-office", data);
  return response.data;
};

/**
 * Get single record by ID
 */
export const getPurchasesOfficeById = async (id) => {
  const response = await axiosInstance.get(`/purchases-office/${id}`);
  return response.data;
};

/**
 * Update PurchasesOffice record
 */
export const updatePurchasesOffice = async (id, data) => {
  const response = await axiosInstance.patch(`/purchases-office/${id}`, data);
  return response.data;
};

/**
 * Soft delete
 */
export const deletePurchasesOffice = async (id) => {
  const response = await axiosInstance.delete(`/purchases-office/${id}`);
  return response.data;
};
