import api from "./axiosInstance";

export const getUserUiPermissions = async (userId) => {
  const response = await api.get(`/users/${userId}/ui-permissions`);
  return response.data?.data || { version: 1, grants: {} };
};

export const updateUserUiPermissions = async ({ id, uiPermissions }) => {
  const response = await api.patch(`/users/${id}/ui-permissions`, {
    uiPermissions: {
      version: uiPermissions?.version || 1,
      grants: uiPermissions?.grants || {},
    },
  });
  return response.data;
};
