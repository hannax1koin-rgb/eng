import api from "./axiosInstance";

export const fetchPermissionGroups = async (params) => {
    const response = await api.get("/permission-groups", { params });
    return response.data;
};

export const fetchPermissionGroupById = async (id) => {
    const response = await api.get(`/permission-groups/${id}`);
    return response.data;
};

export const createPermissionGroup = async (data) => {
    const response = await api.post("/permission-groups", data);
    return response.data;
};

export const updatePermissionGroup = async (id, data) => {
    const response = await api.put(`/permission-groups/${id}`, data);
    return response.data;
};

export const deletePermissionGroup = async (id) => {
    const response = await api.delete(`/permission-groups/${id}`);
    return response.data;
};

// Assign permission groups to a user (replaces existing list)
export const assignPermissionGroupsToUser = async ({ userId, groupIds }) => {
    const response = await api.patch(`/users/${userId}`, { permissionGroups: groupIds });
    return response.data;
};
