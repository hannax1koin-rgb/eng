import api from "./axiosInstance";

export const getTemplates = async (page) => {
    const response = await api.get(`/documents/templates?page=${encodeURIComponent(page)}`);
    return response.data;
};

export const generateDocument = async (templateId, filters) => {
    const response = await api.post(`/documents/generate/${templateId}`, { filters }, {
        responseType: 'blob'
    });
    return response;
};
