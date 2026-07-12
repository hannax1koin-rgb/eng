import api from "./axiosInstance";

export const getHolidays = async (params = {}) => {
  const { data } = await api.get("/holidays", { params });
  return data;
};

export const createHoliday = async (payload) => {
  const { data } = await api.post("/holidays", payload);
  return data;
};

export const updateHoliday = async (id, payload) => {
  const { data } = await api.put(`/holidays/${id}`, payload);
  return data;
};

export const deleteHoliday = async (id) => {
  const { data } = await api.delete(`/holidays/${id}`);
  return data;
};
