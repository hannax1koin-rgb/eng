import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const getUsers = async (filters) => {
    const res = await api.get("/users", { params: filters });
    return res.data;
};
export const getUsersOptions = async ({ workflowRoles, search, ...rest } = {}) => {
    const params = { limit: 1000, ...rest };
    if (search) params.search = search;
    if (workflowRoles) {
        // Backend reads workflowRoles from the filters JSON payload
        params.filters = JSON.stringify({ workflowRoles });
    }
    const res = await api.get("/users", { params });
    if (res.data && res.data.data) {
        return res.data.data.map((user) => ({
            value: user._id,
            label: user.fullNameArabic || user.fullNameEnglish || user.username,
        }));
    }
    return [];
};
export const getUser = async ({ id, ...filters }) => {
    const res = await api.get(`/users/${id}`, {
        params: filters,
    });
    return res.data;
};
export const suggestionFilter = async (field, search) => {
    const res = await api.get(`/users/filter/${field}`, { params: search });
    return res.data;
};
export const createUser = async (data) => {
    const response = await api.post("/users", data);
    return response.data;
};

export const updateUser = async ({ id, data }) => {
    const res = await api.patch(`/users/${id}`, data);
    return res.data;
};

export const resetUserPassword = async ({ id, newPassword }) => {
    const res = await api.patch(`/users/${id}/reset-password`, { newPassword });
    return res.data;
};

export const deleteUser = async (id) => {
    const res = await api.delete(`/users/${id}`);
    return res.data;
};

// export excel
export const exportUsers = async ({ search = "", filters = {} } = {}) => {
    const payload = {
        search,
        filters: JSON.stringify(filters), // نفس اللي في الـ backend
    };

    const response = await api.post("/users/export", payload, {
        responseType: "blob", // الأهم جدًا
    });

    saveExcelResponse(response, "المستخدمين");
};
// updateUserPermissions
export const updateUserPermissions = async ({ id, data }) => {
    const res = await api.patch(`/users/${id}/permissions`, data);
    return res.data;
};
