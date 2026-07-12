import api from "./axiosInstance";
import { normalizeCreateProcedurePayload } from "./proceduresPayload.js";

const unwrapBoqs = (payload) => payload?.data?.billOfQuantities || payload?.data?.docs || payload?.billOfQuantities || payload?.docs || [];
const toProcedure = (boq) => ({
  _id: boq._id,
  project: boq.project,
  procedureType: boq.procurementType || "boq",
  status: boq.status || "draft",
  createdAt: boq.createdAt,
});

export const getProcedures = async ({ page = 1, limit = 10, search = "", projectId = "", procedureType = "" }) => {
  const { data } = await api.get("/bill-of-quantitie", { params: { page, limit, search, project: projectId, type: procedureType } });
  const docs = unwrapBoqs(data).map(toProcedure);
  return { success: true, data: { procedures: docs, docs } };
};

export const getProcedureById = async (id) => {
  const { data } = await api.get(`/bill-of-quantitie/${id}`);
  return { success: true, data: toProcedure(data?.data || data) };
};

export const getProceduresByProject = async (projectId) => getProcedures({ projectId });

export const createProcedure = async (formData) => {
  const payload = normalizeCreateProcedurePayload(formData);
  const { data } = await api.post("/bill-of-quantitie", payload);
  return data;
};

export const updateProcedure = async ({ id, ...updates }) => api.patch(`/bill-of-quantitie/${id}`, updates).then((res) => res.data);
export const deleteProcedure = async (id) => api.delete(`/bill-of-quantitie/${id}`).then((res) => res.data);
