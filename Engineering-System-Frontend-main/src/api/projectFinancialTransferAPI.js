import axiosInstance from "./axiosInstance";

const BASE_URL = "/project-financial-transfer";

/**
 * Create a new financial transfer (with optional file)
 * @param {FormData} formData - FormData containing from_project, to_project, amount_of_transaction, transfer_file
 * @returns {Promise}
 */
export const createProjectFinancialTransfer = async (formData) => {
  const response = await axiosInstance.post(BASE_URL, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Get all financial transfers with optional filters, pagination, sorting
 * @param {Object} params - { page, limit, filters, sortBy, sortOrder }
 * @returns {Promise}
 */
export const getAllProjectFinancialTransfers = async (params) => {
  const response = await axiosInstance.get(BASE_URL, { params });
  return response.data;
};

/**
 * Get a single financial transfer by ID
 * @param {string} id
 * @returns {Promise}
 */
export const getProjectFinancialTransferById = async (id) => {
  const response = await axiosInstance.get(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * Update an existing financial transfer (with optional new file)
 * @param {string} id - Transfer ID
 * @param {FormData} formData - Updated fields (from_project, to_project, amount_of_transaction, transfer_file)
 * @returns {Promise}
 */
export const updateProjectFinancialTransfer = async (id, formData) => {
  const response = await axiosInstance.patch(`${BASE_URL}/${id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Delete a financial transfer
 * @param {string} id
 * @returns {Promise}
 */
export const deleteProjectFinancialTransfer = async (id) => {
  const response = await axiosInstance.delete(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * Confirm a financial transfer (mark as confirmed)
 * @param {string} id
 * @returns {Promise}
 */
export const confirmProjectFinancialTransfer = async (id) => {
  const response = await axiosInstance.patch(`${BASE_URL}/confirm/${id}`);
  return response.data;
};

/**
 * Cancel a financial transfer (if needed)
 * @param {string} id
 * @returns {Promise}
 */
export const cancelProjectFinancialTransfer = async (id) => {
  const response = await axiosInstance.patch(`${BASE_URL}/cancel/${id}`);
  return response.data;
};