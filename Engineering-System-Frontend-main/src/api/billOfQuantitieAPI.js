import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const createBillOfQuantitie = async ({ data }) => {
    const response = await api.post("/bill-of-quantitie", data, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};
export const getBillOfQuantities = async (filters) => {
    const res = await api.get("/bill-of-quantitie", { params: filters });
    return res.data;
};

export const addUnits = async (id, data) => {
    const response = await api.patch(`/bill-of-quantitie/${id}/units`, data, {
        headers: { 'Content-Type': 'application/json' },
    });
    return response.data;
};
export const getBillOfQuantitie = async (id, filters) => {
    const res = await api.get(`/bill-of-quantitie/${id}`, { params: filters });
    return res.data;
};
export const updateBillOfQuantitie = async ({ id, data }) => {
    const res = await api.patch(`/bill-of-quantitie/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateStepOfBillOfQuantitie = async ({ id, stepName, formData }) => {
    const res = await api.patch(`/bill-of-quantitie/${id}/${stepName}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const confirmBillOfQuantitie = async (id, formData) => {
    const res = await api.post(`/bill-of-quantitie/${id}/confirm`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const addConsultantValue = async (id, formData) => {
    const res = await api.patch(`/bill-of-quantitie/${id}/consultant-value`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const addManagementValue = async (id, formData) => {
    const res = await api.patch(`/bill-of-quantitie/${id}/management-value`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

// FIX: Send as JSON (not FormData) because the backend route has no file upload middleware
// and reads committeeNumber/contractNumber from req.body directly
export const addNumbers = async (id, data) => {
    const res = await api.patch(`/bill-of-quantitie/${id}/numbers`, data, {
        headers: { "Content-Type": "application/json" },
    });
    return res.data;
};

export const getBOQDashboard = async (boqId) => {
    const res = await api.get(`/bill-of-quantitie/${boqId}/dashboard`);
    return res.data;
};

export const getBillOfQuantitieLifecycleDefinition = async () => {
    const res = await api.get("/bill-of-quantitie/lifecycle-definition");
    return res.data;
};

export const initializeBillOfQuantitieLifecycle = async (id, data = {}) => {
    const res = await api.post(`/bill-of-quantitie/${id}/lifecycle/initialize`, data);
    return res.data;
};

export const updateBillOfQuantitieLifecycleStage = async (id, stageKey, data = {}) => {
    const res = await api.patch(`/bill-of-quantitie/${id}/lifecycle/stages/${stageKey}`, data);
    return res.data;
};

export const deleteBillOfQuantitie = async (id) => {
    const res = await api.delete(`/bill-of-quantitie/${id}`);
    return res.data;
};

export const exportBillOfQuantities = async ({ search = "", filters = {}, columns = [] } = {}) => {
    const payload = {
        search,
        filters: JSON.stringify(filters),
        columns,
    };

    const response = await api.post("/bill-of-quantitie/export", payload, {
        responseType: "blob",
    });

    saveExcelResponse(response, "المقايسات");
};

export const getBOQsByCompanies = (companyIds, projectId) => {
  return api.get('/boqs/by-companies', {
    params: { companies: companyIds.join(','), project: projectId }
  });
};

export const updateBOQ = (boqId, updateData) => {
  return api.patch(`/boqs/${boqId}`, updateData);
};

/**
 * Get list of bill of quantities for selection
 * @param {string} inputValue - Search input value
 * @param {Object} filters - Optional filters (company, project)
 * @returns {Promise}
 */
export const getBillOfQuantitiesOptions = async (inputValue = "", filters = {}) => {
    try {
        const params = new URLSearchParams({
            search: inputValue,
            limit: '20'
        });
        
        // Add filters if provided
        if (filters.company) {
            params.append('company', filters.company);
        }
        if (filters.project) {
            params.append('project', filters.project);
        }
        
        const response = await api.get(
            `/bill-of-quantitie/selection?${params.toString()}`
        );

        if (!response.data.data || !Array.isArray(response.data.data)) {
            return [];
        }

        return response.data.data;
    } catch (error) {
        console.error("Error fetching bill of quantities:", error);
        return [];
    }
};

export const getBoqWorkflowDefinition = async () => {
    const res = await api.get("/bill-of-quantitie/workflow-definition");
    return res.data;
};

export const getBoqWorkflowSummary = async (id) => {
    const res = await api.get(`/bill-of-quantitie/${id}/workflow/summary`);
    return res.data;
};

export const transitionBoqWorkflow = async (id, data) => {
    const res = await api.post(`/bill-of-quantitie/${id}/workflow/transition`, data);
    return res.data;
};

export const submitBoqSpecializationReview = async (id, data) => {
    const res = await api.post(`/bill-of-quantitie/${id}/workflow/reviews`, data);
    return res.data;
};
