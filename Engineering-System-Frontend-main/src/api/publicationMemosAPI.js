import api from "./axiosInstance";
import { buildPublicationMemosQueryParams } from "./publicationMemosQuery.js";
import { resolveContractAndProjectRefs } from "./contractProjectResolver";

export { buildPublicationMemosQueryParams };

const unwrapList = (payload) => payload?.data?.docs || payload?.data?.procurements || payload?.docs || payload?.procurements || payload?.data || [];
const unwrapCompanies = (payload) => payload?.data?.companies || payload?.data?.docs || payload?.companies || payload?.docs || [];
const toCompaniesMap = (payload) => new Map(unwrapCompanies(payload).map((c) => [String(c._id), c.companyName || c.name || ""]));

const toMemo = (procurement, companiesMap) => ({
  _id: procurement._id,
  project: procurement.project?._id || procurement.project || null,
  projectNumber: procurement.project?.code || procurement.projectNumber || procurement.projectCode || "",
  projectCode: procurement.project?.code || procurement.projectCode || procurement.projectNumber || "",
  projectName: procurement.projectName || procurement.project?.name || procurement.name || "",
  projectCost: procurement.projectCost || procurement.value || 0,
  branchCode: procurement.branchCode || "",
  executingBranchName: procurement.executingBranchName || procurement.subUnit || "",
  staffType: procurement.staffType || "",
  company: companiesMap.get(String(procurement.company?._id || procurement.company)) || procurement.companyName || "",
  title: procurement.title || procurement.subject || procurement.procurementType || "مذكرة",
  memoType: procurement.procurementType || "procurement",
  status: procurement.status || "draft",
  createdAt: procurement.createdAt,
});

export const getPublicationMemos = async (filters) => {
  const [procRes, companiesRes] = await Promise.all([
    api.get("/procurements", { params: buildPublicationMemosQueryParams(filters) }),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  const docs = unwrapList(procRes.data).map((p) => toMemo(p, companiesMap));
  return { success: true, data: { publicationMemos: docs, docs, pagination: { totalPages: procRes?.data?.totalPages || 1 } } };
};

export const getPublicationMemoById = async (id) => {
  const [procRes, companiesRes] = await Promise.all([
    api.get(`/procurements/${id}`),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  return { success: true, data: toMemo(procRes.data?.data || procRes.data, companiesMap) };
};

export const createPublicationMemo = async (data = {}) => {
  const refs = await resolveContractAndProjectRefs({
    projectCode: data.projectNumber || data.projectCode,
    explicitProjectId: data.project,
  });

  const payload = {
    ...data,
    project: refs.project || data.project || null,
  };

  return api.post("/procurements", payload).then((res) => res.data);
};
export const updatePublicationMemo = async ({ id, data }) => api.patch(`/procurements/${id}`, data).then((res) => res.data);
export const deletePublicationMemo = async (id) => api.delete(`/procurements/${id}`).then((res) => res.data);
