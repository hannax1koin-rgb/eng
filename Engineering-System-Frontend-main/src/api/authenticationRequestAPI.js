import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

// ----------------------------------------------------------------------
// Helper to handle API errors consistently
// ----------------------------------------------------------------------
const handleApiError = (error, defaultMessage) => {
  if (error.response) {
    // Server responded with a status other than 2xx
    console.error("API Error Response:", error.response.data);
    throw new Error(error.response.data?.message || defaultMessage);
  } else if (error.request) {
    // Request was made but no response
    console.error("No response from server:", error.request);
    throw new Error("لا يمكن الاتصال بالخادم. تحقق من اتصالك بالإنترنت.");
  } else {
    // Something else happened
    console.error("Request setup error:", error.message);
    throw new Error(defaultMessage);
  }
};

// ----------------------------------------------------------------------
// CRUD operations
// ----------------------------------------------------------------------

/**
 * Fetch paginated authentication requests with filters, sorting, and search.
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>} { success, data, total, limit, page, totalPages }
 */
export const getAuthenticationRequests = async (params) => {
  try {
    const res = await api.get("/authentication-requests", { params });
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في جلب طلبات التصديق");
  }
};

/**
 * Fetch a single authentication request by ID.
 * @param {string} id
 * @returns {Promise<Object>} { success, data }
 */
export const getAuthenticationRequest = async (id) => {
  try {
    const res = await api.get(`/authentication-requests/${id}`);
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في جلب بيانات طلب التصديق");
  }
};

/**
 * Create a new authentication request with multipart/form-data.
 * @param {FormData} formData
 * @returns {Promise<Object>} { success, data }
 */
export const createAuthenticationRequest = async (formData) => {
  try {
    const res = await api.post("/authentication-requests", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في إنشاء طلب التصديق");
  }
};

/**
 * Update an existing authentication request.
 * @param {Object} payload - { id, formData }
 * @returns {Promise<Object>} { success, data }
 */
export const updateAuthenticationRequest = async ({ id, formData }) => {
  try {
    const res = await api.patch(`/authentication-requests/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في تحديث طلب التصديق");
  }
};

/**
 * Soft‑delete an authentication request.
 * @param {string} id
 * @returns {Promise<Object>} { success, message }
 */
export const deleteAuthenticationRequest = async (id) => {
  try {
    const res = await api.delete(`/authentication-requests/${id}`);
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في حذف طلب التصديق");
  }
};

// ----------------------------------------------------------------------
// Status progression (single step with notes & file)
// ----------------------------------------------------------------------

/**
 * Advance or revert a request by one step.
 * @param {string} id - Request ID
 * @param {string} step - "next" or "prev"
 * @param {FormData} formData - Contains notes and optional attachment
 * @returns {Promise<Object>} { success, data }
 */
export const updateStepAuthenticationRequest = async (id, step, formData) => {
  const res = await api.patch(`/authentication-requests/${id}/${step}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

// ----------------------------------------------------------------------
// Dedicated status progression endpoints (if you prefer them separate)
// ----------------------------------------------------------------------

export const registerRequest = async (id) => {
  try {
    const res = await api.patch(`/authentication-requests/${id}/register`);
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في تسجيل الطلب");
  }
};

export const sendToBrigade = async (id) => {
  try {
    const res = await api.patch(`/authentication-requests/${id}/send-to-brigade`);
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في إرسال الطلب إلى اللواء");
  }
};

export const acceptRequest = async (id) => {
  try {
    const res = await api.patch(`/authentication-requests/${id}/accept`);
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في قبول الطلب");
  }
};

// ----------------------------------------------------------------------
// Unit management (mainUnit / subUnit)
// ----------------------------------------------------------------------

/**
 * Update mainUnit and subUnit for a request.
 * @param {string} id
 * @param {Object} data - { mainUnit, subUnit }
 * @returns {Promise<Object>} { success, data }
 */
export const updateAuthenticationRequestUnits = async (id, data) => {
  try {
    const res = await api.patch(`/authentication-requests/${id}/units`, data);
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في تحديث التمام");
  }
};

// ----------------------------------------------------------------------
// Utilities (projects, export, filter options)
// ----------------------------------------------------------------------

/**
 * Get lightweight project list for dropdowns.
 * @param {Object} params - { search, page, limit }
 * @returns {Promise<Array>} Array of { value, label }
 */
export const getProjectsOptions = async (params = {}) => {
  try {
    const res = await api.get("/authentication-requests/options/projects", { params });
    // Backend returns { success, results, hasMore }
    return res.data.results; // array of { value, label }
  } catch (error) {
    throw handleApiError(error, "فشل في جلب قائمة المشاريع");
  }
};

/**
 * Export filtered authentication requests to an Excel file.
 * @param {Object} payload - { search, filters }
 */
export const exportAuthenticationRequests = async ({ search = "", filters = {} } = {}) => {
  try {
    const payload = {
      search,
      filters: JSON.stringify(filters),
    };

    const response = await api.post("/authentication-requests/export", payload, {
      responseType: "blob",
    });

    saveExcelResponse(response, "طلبات التصديق");
  } catch (error) {
    if (error.response?.status === 404) {
      throw new Error("لا توجد بيانات للتصدير بناءً على الفلاتر الحالية");
    }
    throw handleApiError(error, "فشل في تصدير الملف");
  }
};

/**
 * Get unique values for a given field (used in filter dropdowns).
 * @param {string} field - One of: itemName, status, mainUnit, subUnit
 * @param {string} search - Optional search term
 * @returns {Promise<Object>} { success, data: [...] }
 */
export const getFilterOptions = async (field, search = "") => {
  try {
    const res = await api.get(`/authentication-requests/filter/${field}`, {
      params: { search },
    });
    return res.data;
  } catch (error) {
    throw handleApiError(error, "فشل في جلب خيارات التصفية");
  }
};
