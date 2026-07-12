import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const createOutgoingLetter = async (formData) => {
    const res = await api.post("/outgoing-letters", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const updateOutgoingLetter = async ({ id, formData }) => {
    const res = await api.put(`/outgoing-letters/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const getOutgoingLetterById = async (id) => {
    const res = await api.get(`/outgoing-letters/${id}`);
    return res.data;
};

export const getAllOutgoingLetters = async (filters = {}) => {
    const res = await api.get("/outgoing-letters", { params: filters });
    return res.data;
};

export const exportOutgoingLetters = async ({ search = "", filters = {}, columns = [] } = {}) => {
    const res = await api.get("/outgoing-letters/export", {
        params: {
            search,
            filters: JSON.stringify(filters),
            columns,
        },
        responseType: "blob",
    });

    saveExcelResponse(res, "المكاتبات الصادرة");
};

export const deleteOutgoingLetter = async (id) => {
    const res = await api.delete(`/outgoing-letters/${id}`);
    return res.data;
};
