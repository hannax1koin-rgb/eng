import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const createIncomingLetter = async (formData) => {
    const res = await api.post("/incoming-letters", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const updateIncomingLetter = async ({ id, formData }) => {
    const res = await api.put(`/incoming-letters/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const getIncomingLetterById = async (id) => {
    const res = await api.get(`/incoming-letters/${id}`);
    return res.data;
};

export const getAllIncomingLetters = async (filters = {}) => {
    const res = await api.get("/incoming-letters", { params: filters });
    return res.data;
};

export const exportIncomingLetters = async ({ search = "", filters = {}, columns = [] } = {}) => {
    const res = await api.get("/incoming-letters/export", {
        params: {
            search,
            filters: JSON.stringify(filters),
            columns,
        },
        responseType: "blob",
    });

    saveExcelResponse(res, "المكاتبات الواردة");
};

export const deleteIncomingLetter = async (id) => {
    const res = await api.delete(`/incoming-letters/${id}`);
    return res.data;
};
