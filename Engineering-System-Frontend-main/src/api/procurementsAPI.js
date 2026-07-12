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
  const response = await api.get("/procurements", { params });
  return response.data;
};

/**
 * Get a single procurement by ID
 * @param {string} id
 */
export const getProcurement = async (id) => {
  const response = await api.get(`/procurements/${id}`);
  return response.data;
};

/**
 * Create a new procurement (multipart/form-data)
 * @param {FormData} data
 */
export const createProcurement = async (data) => {
  const response = await api.post("/procurements", data, {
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
  const response = await api.patch(`/procurements/${id}`, data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * Soft delete a procurement
 * @param {string} id
 */
export const deleteProcurement = async (id) => {
  const response = await api.delete(`/procurements/${id}`);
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
  const response = await api.post(`/procurements/${id}/submit`);
  return response.data;
};

/**
 * Approve procurement at current stage
 * @param {string} id
 * @param {Object} data - { notes }
 */
export const approveProcurement = async (id, data) => {
  const response = await api.post(`/procurements/${id}/approve`, data);
  return response.data;
};

/**
 * Reject procurement
 * @param {string} id
 * @param {Object} data - { reason }
 */
export const rejectProcurement = async (id, data) => {
  const response = await api.post(`/procurements/${id}/reject`, data);
  return response.data;
};

/**
 * Mark procurement as fulfilled
 * @param {string} id
 */
export const fulfillProcurement = async (id) => {
  const response = await api.post(`/procurements/${id}/fulfill`);
  return response.data;
};

/**
 * Get procurements pending current user's approval
 */
export const getMyPendingApprovals = async () => {
  const response = await api.get("/procurements/approvals/pending");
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
  const response = await api.patch(`/procurements/${id}/${stepName}`, formData, {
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
  const response = await api.patch(`/procurements/${id}/units`, data);
  return response.data;
};

// =====================
// Disbursement - NEW and IMPROVED
// =====================

/**
// =====================
// Disbursement
// =====================

/**
 * Add a disbursement to a procurement
 * @param {string} id - procurement ID
 * @param {Object} data - { disbursementType, settlementValue, notes }
 */
export const addProcurementDisbursement = async (id, data) => {
  try {
    console.log("API - Sending disbursement to backend:", { id, data });
    
    const response = await api.post(`/procurements/${id}/disburse`, {
      disbursementType: data.disbursementType,
      settlementValue: Number(data.settlementValue),
      notes: data.notes || ''
    });
    
    console.log("API - Backend response:", response.data);
    return response.data;
  } catch (error) {
    console.error("API - Error:", error.response?.data || error.message);
    throw error;
  }
};

/**
 * Get all disbursements for a procurement
 * @param {string} id - procurement ID
 */
export const getProcurementDisbursements = async (id) => {
  const response = await api.get(`/procurements/${id}/disbursements`);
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
  const response = await api.post(`/procurements/${id}/variation`, data);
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
  const response = await api.get(`/procurements/${procurementId}/dashboard`);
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

  const response = await api.post("/procurements/export", payload, {
    responseType: "blob",
  });

  saveExcelResponse(response, "أوامر التوريد");
};

// =====================
// Options for dropdowns
// =====================

/**
 * Get procurement options for selection dropdowns
 * @param {Object} params - { search, limit, company, project }
 */
export const getProcurementOptions = async (params = {}) => {
  const response = await api.get("/procurements/options", { params });
  return response.data;
};

// =====================
// Ongoing Procurements
// =====================

/**
 * Get ongoing procurements (with remaining quantity)
 * @param {Object} params - { project }
 */
export const getOngoingProcurements = async (params = {}) => {
  const response = await api.get("/procurements/ongoing", { params });
  return response.data;
};
