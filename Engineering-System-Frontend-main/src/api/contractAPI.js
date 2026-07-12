import axiosInstance from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

/**
 * Get list of contracts for selection dropdowns
 * @param {string} inputValue - Search input value
 * @param {Object} filters - Optional filters
 * @returns {Promise}
 */
export const getContractsOptions = async (inputValue = "", filters = {}) => {
    try {
        const params = new URLSearchParams({
            search: inputValue,
            limit: '20'
        });
        
        if (filters.company) params.append('company', filters.company);
        if (filters.project) params.append('project', filters.project);
        
        const response = await axiosInstance.get(
            `/contracts/selection?${params.toString()}`
        );

        return response.data.data || [];
    } catch (error) {
        console.error("Error fetching contract options:", error);
        return [];
    }
};

/**
 * Export contracts with filters
 * @param {Object} filters - Filter parameters
 * @returns {Promise<Blob>}
 */
export const exportContracts = async (filters = {}) => {
    try {
        const normalizedFilters = {
            ...filters,
            filters: typeof filters?.filters === "string"
                ? filters.filters
                : JSON.stringify(filters?.filters || {}),
        };
        const response = await axiosInstance.get("/contracts/export", {
            params: normalizedFilters,
            responseType: 'blob' 
        });
        saveExcelResponse(response, "العقود");
        return response.data;
    } catch (error) {
        console.error("Error exporting contracts:", error);
        throw error;
    }
};

/**
 * Get paginated contracts list
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>}
 */

export const getContractsByProject = async (projectId, additionalParams = {}) => {
    try {
        const params = {
            project: projectId,
            ...additionalParams
        };
        const response = await axiosInstance.get('/contracts', { params });
        return response.data;
    } catch (error) {
        console.error("Error fetching contracts by project:", error);
        throw error;
    }
};
/**
 * Update contract mainUnit and subUnit
 * @param {string} id - Contract ID
 * @param {Object} data - { mainUnit, subUnit }
 * @returns {Promise}
 */
export const updateContractUnits = async (id, data) => {
  try {
    const response = await axiosInstance.patch(`/contracts/${id}/units`, data);
    return response.data;
  } catch (error) {
    console.error("Error updating contract units:", error);
    throw error;
  }
};

export const getAllContracts = async (params = {}) => {
    try {
        const response = await axiosInstance.get('/contracts', { params });
        
        return response.data;
    } catch (error) {
        // Enhanced error logging
        console.error("Error fetching contracts:", {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            config: {
                url: error.config?.url,
                method: error.config?.method,
                params: error.config?.params
            }
        });
        
        // Return a properly structured error response
        return { 
            success: false, 
            data: [], 
            total: 0, 
            totalPages: 0,
            error: error.response?.data?.message || error.message 
        };
    }
};

/**
 * Create contract from confirmed Bill of Quantities
 * @param {Object} data - Contract data (minimal, most data comes from BOQ)
 * @returns {Promise}
 */
export const createContract = async (data) => {
    try {
        const response = await axiosInstance.post("/contracts", data, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error creating contract:", {
            message: error.message,
            status: error.response?.status,
            data: error.response?.data
        });
        throw error;
    }
};

/**
 * Get specific contract details with populated BOQ data
 * @param {string} id - Contract ID
 * @returns {Promise}
 */
export const getContract = async (id) => {
    try {
        const response = await axiosInstance.get(`/contracts/${id}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching contract:", {
            message: error.message,
            status: error.response?.status,
            data: error.response?.data
        });
        throw error;
    }
};

/**
 * Get contracts filtered by company IDs
 * @param {string[]} companyIds - Array of company IDs
 * @param {string} projectId - Optional project ID filter
 * @returns {Promise}
 */
export const getContractsByCompanies = async (companyIds, projectId = null) => {
    try {
        const params = new URLSearchParams();
        companyIds.forEach(id => params.append('companyIds[]', id));
        if (projectId) params.append('project', projectId);
        
        const response = await axiosInstance.get(`/contracts/by-companies?${params.toString()}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching contracts by companies:", error);
        throw error;
    }
};

/**
 * Calculate proportional allocations across multiple contracts
 * @param {Object} params - Allocation parameters
 * @returns {Promise}
 */
export const getProportionalAllocations = async ({ contractIds = [], quantity = 0, value = 0 }) => {
    try {
        const response = await axiosInstance.post('/contracts/proportional-allocations', { 
            contractIds, 
            quantity, 
            value 
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching proportional allocations:', error);
        return { success: false, data: [] };
    }
};

/**
 * Update contract (limited fields, most data comes from BOQ)
 * @param {string} id - Contract ID
 * @param {Object} data - Updated contract data
 * @returns {Promise}
 */
export const updateContract = async (id, data) => {
    try {
        const response = await axiosInstance.put(`/contracts/${id}`, data, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error updating contract:", error);
        throw error;
    }
};

/**
 * Delete/archive contract
 * @param {string} id - Contract ID
 * @returns {Promise}
 */
export const deleteContract = async (id) => {
    try {
        const response = await axiosInstance.delete(`/contracts/${id}`);
        return response.data;
    } catch (error) {
        console.error("Error deleting contract:", error);
        throw error;
    }
};

/**
 * Get next batch number for contract materials
 * @param {string} id - Contract ID
 * @returns {Promise}
 */
export const getNextBatchNumber = async (id) => {
    try {
        const response = await axiosInstance.get(`/contracts/${id}/next-batch`);
        return response.data;
    } catch (error) {
        console.error("Error fetching next batch number:", error);
        throw error;
    }
};

/**
 * Create variation order (Decrease/Increase Memo)
 * @param {string} id - Contract ID
 * @param {Object} data - Variation order data
 * @returns {Promise}
 */
export const createVariationOrder = async (id, data) => {
    try {
        const response = await axiosInstance.post(`/contracts/${id}/variation-order`, data);
        return response.data;
    } catch (error) {
        console.error("Error creating variation order:", error);
        throw error;
    }
};

/**
 * Approve variation memo and upload approval notification file
 * @param {string} contractId
 * @param {string} memoId
 * @param {FormData} data
 * @returns {Promise}
 */
export const approveVariationMemo = async (contractId, memoId, data) => {
    try {
        const response = await axiosInstance.post(
            `/contracts/${contractId}/memos/${memoId}/approve`,
            data,
            {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            }
        );
        return response.data;
    } catch (error) {
        console.error("Error approving variation memo:", error);
        throw error;
    }
};

/**
 * Get contract statistics for dashboard
 * @returns {Promise<Object>}
 */
export const getContractStatistics = async () => {
    try {
        const response = await axiosInstance.get("/contracts/statistics");
        return response.data.data || { 
            totalCount: 0, 
            totalValue: 0, 
            activeCount: 0,
            underReview: 0,
            technicalReview: 0,
            generalReview: 0,
            sentToWorks: 0
        };
    } catch (error) {
        console.error("Error fetching contract statistics:", error);
        return { totalCount: 0, totalValue: 0, activeCount: 0 };
    }
};

/**
 * Get latest contracts for dashboard
 * @param {number} limit - Number of contracts to fetch
 * @returns {Promise<Array>}
 */
export const getLatestContracts = async (limit = 5) => {
    try {
        const response = await axiosInstance.get('/contracts/latest', {
            params: { limit }
        });
        return response.data.data || [];
    } catch (error) {
        console.error("Error fetching latest contracts:", error);
        return [];
    }
};

/**
 * Get contract by project and company
 * @param {string} projectId - Project ID
 * @param {string} companyId - Company ID
 * @returns {Promise<Object|null>}
 */
export const getContractByProjectAndCompany = async (projectId, companyId) => {
    try {
        const response = await axiosInstance.get('/contracts/by-project-company', {
            params: { projectId, companyId }
        });
        return response.data;
    } catch (error) {
        console.error("Error fetching contract by project and company:", error);
        return null;
    }
};

/**
 * Add material to contract (updates BOQ disciplines)
 * @param {string} contractId - Contract ID
 * @param {Object} materialData - Material data to add
 * @returns {Promise}
 */
export const addMaterialToContract = async (contractId, materialData) => {
    try {
        const response = await axiosInstance.post(`/contracts/${contractId}/add-material`, materialData);
        return response.data;
    } catch (error) {
        console.error("Error adding material to contract:", error);
        throw error;
    }
};

/**
 * Get comprehensive contract dashboard with BOQ data
 * @param {string} contractId - Contract ID
 * @returns {Promise<Object>}
 */
export const getContractDashboard = async (contractId) => {
    try {
        const response = await axiosInstance.get(`/contracts/${contractId}/dashboard`);
        return response.data;
    } catch (error) {
        console.error("Error fetching contract dashboard:", error);
        throw error;
    }
};

/**
 * Get contract value breakdown from associated BOQ
 * @param {string} contractId - Contract ID
 * @returns {Promise<Object>}
 */
export const getContractValueBreakdown = async (contractId) => {
    try {
        const response = await axiosInstance.get(`/contracts/${contractId}/value-breakdown`);
        return response.data;
    } catch (error) {
        console.error("Error fetching contract value breakdown:", error);
        return { success: false, data: null };
    }
};

/**
 * Update contract status
 * @param {string} contractId - Contract ID
 * @param {string} status - New status (REVIEW, TECHNICAL, GENERAL, SENT)
 * @returns {Promise}
 */
export const updateContractStatus = async (contractId, status) => {
    try {
        const response = await axiosInstance.patch(`/contracts/${contractId}/status`, { status });
        return response.data;
    } catch (error) {
        console.error("Error updating contract status:", error);
        throw error;
    }
};

/**
 * Get all variation orders for a contract
 * @param {string} contractId - Contract ID
 * @returns {Promise<Array>}
 */
export const getContractVariations = async (contractId) => {
    try {
        const response = await axiosInstance.get(`/contracts/${contractId}/variations`);
        return response.data.data || [];
    } catch (error) {
        console.error("Error fetching contract variations:", error);
        return [];
    }
};


export const updateContractStep = async (id, stepName, payload = {}) => {
    const formData = new FormData();

    if (payload.notes && Array.isArray(payload.notes)) {
        payload.notes.forEach((note) => {
            if (note) formData.append("notes", note);
        });
    }

    if (payload.attachment) {
        formData.append("attachment", payload.attachment);
    }

    const response = await axiosInstance.patch(`/contracts/${id}/${stepName}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });

    return response.data;
};
