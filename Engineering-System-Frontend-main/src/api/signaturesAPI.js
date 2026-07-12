import api from "./axiosInstance";

export const getSignatures = (params) =>
  api.get("/signatures", { params }).then((res) => res.data);

export const getSignature = (id) =>
  api.get(`/signatures/${id}`).then((res) => res.data);

export const createSignature = (data) =>
  api.post("/signatures", data).then((res) => res.data);

export const updateSignature = (id, data) =>
  api.put(`/signatures/${id}`, data).then((res) => res.data);

export const deleteSignature = (id) =>
  api.delete(`/signatures/${id}`).then((res) => res.data);

export const insertSignatureIntoDocument = (payload) =>
  api.post("/signatures/insert-into-document", payload).then((res) => res.data);
