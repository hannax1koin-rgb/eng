import api from "./axiosInstance";

export const getBanks = async (search = "") => {
  const res = await api.get("/banks", { params: { search } });
  return res.data;
};

export const createBank = async (name) => {
  const res = await api.post("/banks", { name });
  return res.data;
};
