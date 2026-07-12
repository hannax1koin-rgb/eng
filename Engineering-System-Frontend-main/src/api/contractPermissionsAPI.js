import api from "./axiosInstance";

export const createContractPermission = async ({ id, formData }) => {
    const response = await api.post(`/projects/${id}/contract-permissions`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};
export const updateContractPermission = async ({ projectID, contractID, formData }) => {
    const response = await api.patch(`/projects/${projectID}/contract-permissions/${contractID}`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};
