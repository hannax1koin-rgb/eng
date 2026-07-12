import api from "./axiosInstance";

export const getProjectSourceLinkOptions = async (search = "") => {
  const response = await api.get("/projects/source-link-options", {
    params: { search },
  });

  return response.data?.results || response.data?.data || [];
};

export const updateProjectSourceLinks = async ({ projectId, formData }) => {
  const response = await api.patch(`/projects/${projectId}/source-links`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};
