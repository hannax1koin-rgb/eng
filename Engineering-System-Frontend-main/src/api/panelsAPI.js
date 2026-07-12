import api from "./axiosInstance";

export const createPanel = async (formData) => {
    const res = await api.post("/panels", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const updatePanel = async ({ id, formData }) => {
    const res = await api.put(`/panels/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const getPanelById = async (id) => {
    const res = await api.get(`/panels/${id}`);
    return res.data;
};

export const getAllPanels = async (filters = {}) => {
    const res = await api.get("/panels", { params: filters });
    return res.data;
};

export const deletePanel = async (id) => {
    const res = await api.delete(`/panels/${id}`);
    return res.data;
};
