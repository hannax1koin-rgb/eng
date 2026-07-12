import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

// =====================
// Procurement CRUD
// =====================

/**
 * Get all procurements with pagination, search, filters, sorting
 * @param {Object} params - query parameters
 */
export const getProcurements = async (params = {}) => {
  const response = await api.get("/subprocurements", { params });
  return response.data;
};

/**
 * Get a single procurement by ID
 * @param {string} id
 */
export const getProcurement = async (id) => {
  const response = await api.get(`/subprocurements/${id}`);
  return response.data;
};

/**
 * Create a new procurement (multipart/form-data)
 * @param {FormData} data
 */
export const createProcurement = async (data) => {
  const response = await api.post("/subprocurements", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * Update an existing procurement (multipart/form-data)
 * @param {string} id
 * @param {FormData} data
 */
export const updateProcurement = async (id, data) => {
  const response = await api.patch(`/subprocurements/${id}`, data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * Soft delete a procurement
 * @param {string} id
 */
export const deleteProcurement = async (id) => {
  const response = await api.delete(`/subprocurements/${id}`);
  return response.data;
};

// =====================
// Procurement Workflow (specific steps)
// =====================

/**
 * Submit procurement for approval
 * @param {string} id
 */
export const submitProcurement = async (id) => {
  const response = await api.post(`/subprocurements/${id}/submit`);
  return response.data;
};

/**
 * Approve procurement at current stage
 * @param {string} id
 * @param {Object} data - { notes }
 */
export const approveProcurement = async (id, data) => {
  const response = await api.post(`/subprocurements/${id}/approve`, data);
  return response.data;
};

/**
 * Reject procurement
 * @param {string} id
 * @param {Object} data - { reason }
 */
export const rejectProcurement = async (id, data) => {
  const response = await api.post(`/subprocurements/${id}/reject`, data);
  return response.data;
};

/**
 * Mark procurement as fulfilled
 * @param {string} id
 */
export const fulfillProcurement = async (id) => {
  const response = await api.post(`/subprocurements/${id}/fulfill`);
  return response.data;
};

/**
 * Get procurements pending current user's approval
 */
export const getMyPendingApprovals = async () => {
  const response = await api.get("/subprocurements/approvals/pending");
  return response.data;
};

// =====================
// Generic step transition (next/prev)
// =====================

/**
 * Update procurement status to next or previous step
 * @param {string} id
 * @param {string} stepName - "next" or "prev"
 * @param {Object} payload - optional { notes: [], attachment: File }
 */
export const updateProcurementStatus = async (id, stepName, payload = {}) => {
  const formData = new FormData();
  if (payload.notes && Array.isArray(payload.notes)) {
    payload.notes.forEach((note) => {
      if (note) formData.append("notes", note);
    });
  }
  if (payload.attachment) {
    formData.append("attachment", payload.attachment);
  }
  const response = await api.patch(`/subprocurements/${id}/${stepName}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

// =====================
// Units (mainUnit / subUnit)
// =====================

/**
 * Update mainUnit and subUnit of a procurement
 * @param {string} id
 * @param {Object} data - { mainUnit, subUnit }
 */
export const updateProcurementUnits = async (id, data) => {
  const response = await api.patch(`/subprocurements/${id}`, data);
  return response.data;
};

// =====================
// Variation Orders
// =====================

/**
 * Create a variation order for a procurement
 * @param {string} id - procurement ID
 * @param {FormData|Object} data
 */
export const createVariationOrder = async (id, data) => {
  const response = await api.post(`/subprocurements/${id}/variation`, data);
  return response.data;
};

/**
 * Confirm subprocurement as contracted:
 * - move/copy to procurements collection
 * - soft delete from subprocurements
 * @param {string} id
 * @param {Object} data - { purchaseOrderNumber }
 */
export const confirmSubprocurementContract = async (id, data = {}) => {
  const response = await api.post(`/subprocurements/${id}/contract`, data);
  return response.data;
};

// Alias for backward compatibility
export const createProcurementVariation = createVariationOrder;

// =====================
// Dashboard
// =====================

/**
 * Get dashboard data for a specific procurement
 * @param {string} procurementId
 */
export const getProcurementDashboard = async (procurementId) => {
  const response = await api.get(`/subprocurements/${procurementId}/dashboard`);
  return response.data;
};

// =====================
// Export to Excel
// =====================

/**
 * Export procurements to Excel file (POST with filters in body)
 * @param {Object} filters - { search, filters }
 */
export const exportProcurements = async ({ search = "", filters = {}, columns = [] } = {}) => {
  const payload = {
    search,
    filters: typeof filters === "string" ? filters : JSON.stringify(filters),
    columns,
  };

  const response = await api.post("/subprocurements/export", payload, {
    responseType: "blob",
  });

  saveExcelResponse(response, "طلبات التدبير");
};

// =====================
// Options for dropdowns
// =====================

/**
 * Get procurement options for selection dropdowns
 * @param {Object} params - { search, limit, company, project }
 */
export const getProcurementOptions = async (params = {}) => {
  const response = await api.get("/subprocurements/options", { params });
  return response.data;
};

// Optional aliases for subprocurement pages naming
export const getSubprocurements = getProcurements;
export const getSubprocurement = getProcurement;
export const createSubprocurement = createProcurement;
export const updateSubprocurement = updateProcurement;
export const deleteSubprocurement = deleteProcurement;
export const exportSubprocurements = exportProcurements;
export const createSubprocurementVariationOrder = createVariationOrder;
export const updateSubprocurementUnits = updateProcurementUnits;
export const getSubprocurementDashboard = getProcurementDashboard;
export const getSubprocurementOptions = getProcurementOptions;

// =====================
// Disbursement
// =====================

/**
 * Add a disbursement to a subprocurement
 * @param {string} id - subprocurement ID
 * @param {Object} data - { disbursementType, settlementValue, notes }
 */
export const addSubprocurementDisbursement = async (id, data) => {
  const response = await api.post(`/subprocurements/${id}/disburse`, {
    disbursementType: data.disbursementType,
    settlementValue: Number(data.settlementValue),
    notes: data.notes || ''
  });
  return response.data;
};
