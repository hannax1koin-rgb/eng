import api from "./axiosInstance";

export const getBattalionProposedPriorities = async (params = {}) => {
  const { data } = await api.get("/director-tasks/proposed-priorities", { params });
  return data;
};

export const submitBattalionProposal = async (payload) => {
  const { data } = await api.post("/director-tasks/battalion/propose", payload);
  return data;
};

export const toggleBattalionStar = async (docId) => {
  const { data } = await api.post(`/director-tasks/${docId}/toggle-star`);
  return data;
};