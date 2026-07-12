import api from "./axiosInstance";

export const createPanel = async (formData) => {
    const res = await api.post("/panels", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const updatePanel = async (id, formData) => {
    const res = await api.patch(`/panels/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const getPanelById = async (id) => {
    const res = await api.get(`/panels/${id}`);
    return res.data;
};
