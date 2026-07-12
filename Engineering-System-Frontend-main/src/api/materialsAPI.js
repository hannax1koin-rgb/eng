import api from "./axiosInstance";

export const getMaterials = async () => {
    const response = await api.get("/materials/master");
    return response.data;
};

export const getMaterial = async (id) => {
    const response = await api.get(`/materials/master/${id}`);
    return response.data;
};

export const updateMaterial = async (id, data) => {
    const response = await api.put(`/materials/master/${id}`, data);
    return response.data;
};

export const getMaterialTransactions = async (params = {}) => {
    const response = await api.get("/materials", { params });
    return response.data;
};


export const getMaterialsByContract = async (contractId) => {
    const response = await api.get(`/materials/by-contract/${contractId}`);
    return response.data;
};
export const createMaterialTransaction = async (data) => {
    const response = await api.post("/materials", data);
    return response.data;
};

export const getMaterialTransaction = async (id) => {
    const response = await api.get(`/materials/${id}`);
    return response.data;
};

export const updateMaterialTransaction = async (id, data) => {
    const response = await api.put(`/materials/${id}`, data);
    return response.data;
};

export const deleteMaterialTransaction = async (id) => {
    const response = await api.delete(`/materials/${id}`);
    return response.data;
};

export const allocateToContracts = async (data) => {
    const response = await api.post("/materials/allocate-to-contracts", data);
    return response.data;
};

export const autoAllocateByContractProportion = async (data) => {
    const response = await api.post("/materials/auto-allocate/proportion", data);
    return response.data;
};

export const autoAllocateByRemainingAmounts = async (data) => {
    const response = await api.post("/materials/auto-allocate/remaining-amounts", data);
    return response.data;
};

export const getMaterialTypes = async () => {
    const response = await api.get("/materials/types");
    return response.data;
};

export const createMaterialType = async (data) => {
    const response = await api.post("/materials/types", data);
    return response.data;
};
export const getMaterialTransactionDashboard = async (id) => {
    const response = await api.get(`/materials/${id}`);
    return response.data;
};