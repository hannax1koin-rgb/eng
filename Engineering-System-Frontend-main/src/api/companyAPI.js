import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const getCompanies = async (filters) => {
    const res = await api.get("/companies", { params: filters });
    return res.data;
};
export const getCompaniesOptions = async (filters) => {
    let params = {};
    if (typeof filters === "string") {
        params = { search: filters };
    } else {
        params = filters;
    }
    const res = await api.get("/companies/options", { params });
    return res.data.results;
};

export const getCompany = async (filters) => {
    const res = await api.get(`/companies/${filters.id}`, { params: filters });
    return res.data;
};
export const suggestionFilter = async (field, search) => {
    const res = await api.get(`/companies/filter/${field}`, { params: search });
    return res.data;
};
export const createCompany = async (formData) => {
    const response = await api.post("/companies", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const updateCompanyAPI = async ({ id, formData }) => {
    const res = await api.patch(`/companies/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const deleteCompany = async (id) => {
    const res = await api.delete(`/companies/${id}`);
    return res.data;
};

// export excel
export const exportCompanies = async ({ search = "", filters = {}, columns = [] } = {}) => {
    const payload = {
        search,
        filters: JSON.stringify(filters), // نفس اللي في الـ backend
        columns,
    };

    const response = await api.post("/companies/export", payload, {
        responseType: "blob", // الأهم جدًا
    });

    saveExcelResponse(response, "الشركات");
};

export const getCompanyPosition = async () => {
    const res = await api.get("/companies/position");
    return res.data;
};

export const getCompanyDashboard = async (id) => {
    const res = await api.get(`/companies/${id}/dashboard`);
    return res.data;
};
