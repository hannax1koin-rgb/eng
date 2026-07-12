import api from "./axiosInstance";
import { sanitizeProjectPublicationPatchPayload } from "./projectPublicationPayload";

const toCompaniesMap = (payload) => {
  const rows = payload?.data?.companies || payload?.data?.docs || payload?.companies || payload?.docs || [];
  return new Map(rows.map((c) => [String(c._id), c.companyName || c.name || c.arabicName || ""]));
};

const toProjectPublication = (project, companiesMap) => ({
  _id: project._id,
  projectCode: project.projectCode || project.code || project.projectNumber || "",
  financialYear: project.financialYear || "",
  projectType: project.projectType || project.type || project.projectCategory || "",
  projectName: project.projectName || project.name || "",
  issueDate: project.issueDate || project.startDate || "",
  siteExitDate: project.siteExitDate || project.siteHandoverDate || "",
  contractingMethod: project.contractingMethod || project.contractingParty || "",
  actualStartDate: project.actualStartDate || project.startDate || "",
  actualEndDate: project.actualEndDate || project.endDate || "",
  estimatedCost: project.estimatedCost || project.totalCost || 0,
  costPercentage: project.costPercentage || "",
  treasuryCode: project.treasuryCode || "",
  responsibleBranch: project.responsibleBranch || "",
  company: companiesMap.get(String(project.company)) || project.companyName || "",
  responsibleEmployee: project.responsibleEmployee || project.createdBy || "",
  openingDate: project.openingDate || "",
  publicationDate: project.publicationDate || project.publishedAt || "",
  mainProject: project.mainProject || project.parentProject || "",
  ownerEntity: project.ownerEntityName || project.ownerEntity || "",
  candidateCompanies: Array.isArray(project.candidateCompanies) ? project.candidateCompanies : [],
  publicationMemosList: Array.isArray(project.publicationMemosList) ? project.publicationMemosList : [],
  projectConditions: Array.isArray(project.projectConditions) ? project.projectConditions : [],
});

const unwrapProjects = (payload) => {
  const docs = payload?.data?.projects || payload?.data?.docs || payload?.projects || payload?.docs || [];
  const pagination = payload?.data?.pagination || payload?.pagination || {};
  return { docs, pagination };
};

export const getProjectPublications = async (filters = {}) => {
  const [projectsRes, companiesRes] = await Promise.all([
    api.get("/projects", { params: filters }),
    api.get("/companies", { params: { limit: 500 } }),
  ]);

  const { docs, pagination } = unwrapProjects(projectsRes.data);
  const companiesMap = toCompaniesMap(companiesRes.data);
  const mapped = docs.map((project) => toProjectPublication(project, companiesMap));

  return {
    success: true,
    data: {
      projectPublications: mapped,
      docs: mapped,
      pagination,
    },
  };
};

export const getProjectPublicationById = async (id) => {
  const [projectRes, companiesRes] = await Promise.all([
    api.get(`/projects/${id}`),
    api.get("/companies", { params: { limit: 500 } }),
  ]);
  const companiesMap = toCompaniesMap(companiesRes.data);
  return { success: true, data: toProjectPublication(projectRes.data?.data || projectRes.data, companiesMap) };
};

export const createProjectPublication = async (data) => {
  const res = await api.post("/projects", data);
  return res.data;
};

export const updateProjectPublication = async ({ id, data }) => {
  const payload = sanitizeProjectPublicationPatchPayload(data);
  const res = await api.patch(`/projects/${id}`, payload);
  return res.data;
};

export const deleteProjectPublication = async (id) => {
  const res = await api.delete(`/projects/${id}`);
  return res.data;
};
