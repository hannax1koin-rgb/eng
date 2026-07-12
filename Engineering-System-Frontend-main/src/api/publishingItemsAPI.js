import api from "./axiosInstance";

export const getWorkItems = async (projectId) => {
  const res = await api.get("/publishing-items/work-items", { params: { projectId } });
  return res.data;
};

export const saveWorkItems = async (projectId, items) => {
  const res = await api.post("/publishing-items/work-items", { projectId, items });
  return res.data;
};

export const getProjectItems = async (projectId) => {
  const res = await api.get("/publishing-items/project-items", { params: { projectId } });
  return res.data;
};

export const saveProjectItems = async (projectId, items) => {
  const res = await api.post("/publishing-items/project-items", { projectId, items });
  return res.data;
};
