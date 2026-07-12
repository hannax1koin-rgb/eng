import api from "./axiosInstance";

const unwrapProcurements = (payload) => payload?.data?.procurements || payload?.data?.docs || payload?.procurements || payload?.docs || [];
const toFinancialProcedure = (procurement) => ({
  _id: procurement._id,
  project: procurement.project,
  procedureType: procurement.procurementType || "general",
  status: procurement.status || "draft",
  notes: procurement.notes || [],
  createdAt: procurement.createdAt,
});

export const getFinancialProcedures = async ({ page = 1, limit = 10, search = "", projectId = "", procedureType = "" }) => {
  const { data } = await api.get("/procurements", { params: { page, limit, search, project: projectId, type: procedureType } });
  const docs = unwrapProcurements(data).map(toFinancialProcedure);
  return { success: true, data: { financialProcedures: docs, docs } };
};

export const getFinancialProcedureById = async (id) => {
  const { data } = await api.get(`/procurements/${id}`);
  return { success: true, data: toFinancialProcedure(data?.data || data) };
};

export const getFinancialProceduresByProject = async (projectId) => getFinancialProcedures({ projectId });
export const createFinancialProcedure = async (formData) => api.post("/procurements", formData).then((res) => res.data);
export const updateFinancialProcedure = async ({ id, ...updates }) => api.patch(`/procurements/${id}`, updates).then((res) => res.data);
export const deleteFinancialProcedure = async (id) => api.delete(`/procurements/${id}`).then((res) => res.data);
