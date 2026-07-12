import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";

export const createExtractAdvance = async ({ data }) => {
    const response = await api.post("/extract-advances", data, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const getExtractAdvances = async (filters = {}) => {
    const params = { ...filters };

    if (!params.populate) {
        params.populate = "contract.billOfQuantities";
    }

    const res = await api.get("/extract-advances", { params });
    return res.data;
};

export const exportExtractAdvances = async ({ search = "", filters = {}, columns = [] } = {}) => {
    const payload = {
        search,
        filters: typeof filters === "string" ? filters : JSON.stringify(filters),
        columns,
    };
    const res = await api.post("/extract-advances/export", payload, {
        responseType: 'blob' 
    });
    saveExcelResponse(res, "المستخلصات");
    return res.data;
};

export const getExtractAdvance = async (id, filters) => {
    const res = await api.get(`/extract-advances/${id}`, { params: filters });
    return res.data;
};

export const reviewExtractAdvance = async ({ id, data }) => {
    const res = await api.put(`/extract-advances/${id}/review`, data);
    return res.data;
};

export const sendToBrigade = async ({ id, data }) => {
    const res = await api.put(`/extract-advances/${id}/send-to-brigade`, data);
    return res.data;
};

export const completeFulfillment = async ({ id, data }) => {
    const res = await api.put(`/extract-advances/${id}/complete-fulfillment`, data);
    return res.data;
};

export const sendToAdmin = async ({ id, data }) => {
    const res = await api.put(`/extract-advances/${id}/send-to-admin`, data);
    return res.data;
};

export const updateExtractAdvance = async ({ id, data }) => {
    const response = await api.put(`/extract-advances/${id}`, data, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const markExtractAdvanceAsDisbursed = async ({ id, data }) => {
    const response = await api.put(`/extract-advances/${id}`, data);
    return response.data;
};

export const deleteExtractAdvance = async (id) => {
    const res = await api.delete(`/extract-advances/${id}`);
    return res.data;
};


export const updateExtractAdvanceStep = async (id, stepName, payload = {}) => {
    const formData = new FormData();

    if (payload.notes && Array.isArray(payload.notes)) {
        payload.notes.forEach((note) => {
            if (note) formData.append("notes", note);
        });
    }

    if (payload.attachment) {
        formData.append("attachment", payload.attachment);
    }

    const res = await api.patch(`/extract-advances/${id}/${stepName}`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });

    return res.data;
};
