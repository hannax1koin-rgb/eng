import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

// Get all authorizations with pagination and filters
export const getAuthorizations = async (params = {}) => {
    const response = await api.get("/authorizations", { params });
    return response.data;
};

// Get ongoing authorizations only (status = "جارية") - used in materials forms
export const getOngoingAuthorizations = async (params = {}) => {
    const response = await api.get("/authorizations/ongoing", { params });
    return response.data;
};

// Get single authorization by ID
export const getAuthorization = async (id) => {
    const response = await api.get(`/authorizations/${id}`);
    return response.data;
};

// Create new authorization
export const createAuthorization = async (data) => {
    const response = await api.post("/authorizations", data);
    return response.data;
};

// Update authorization
export const updateAuthorization = async ({ id, data }) => {
    const response = await api.put(`/authorizations/${id}`, data);
    return response.data;
};

// Soft delete authorization
export const deleteAuthorization = async (id) => {
    const response = await api.delete(`/authorizations/${id}`);
    return response.data;
};

// Disburse from authorization (validate quantity before materials transaction)
export const disburseFromAuthorization = async (data) => {
    const response = await api.post("/authorizations/disburse", data);
    return response.data;
};

export const exportAuthorizations = async ({ search = "", filters = {} } = {}) => {
    const response = await api.post(
        "/authorizations/export",
        { search, filters: JSON.stringify(filters) },
        { responseType: "blob" },
    );
    saveExcelResponse(response, "التفاويض");
};

export const getAuthorizationFilterOptions = async (field, search = "") => {
    const response = await api.get(`/authorizations/filter/${field}`, { params: { search } });
    return response.data;
};
