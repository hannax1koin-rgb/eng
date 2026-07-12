import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";


export const createProject = async ({ data }) => {
    const response = await api.post("/projects", data, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};
export const getProjects = async (filters) => {
    const res = await api.get("/projects", { params: filters });
    return res.data;
};
export const getProjectsOptions = async (filters) => {
    const res = await api.get("/projects/options", { params: filters });
    return res.data.results;
};

// Test endpoint without organizational unit filtering
export const getProjectsOptionsTest = async (filters) => {
    const res = await api.get("/projects/options-test", { params: filters });
    return res.data.results;
};
export const getProject = async (id, filters) => {
    const res = await api.get(`/projects/${id}`, { params: filters });
    return res.data;
};

export const updateProject = async ({ id, data }) => {
    const res = await api.patch(`/projects/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updatePresentationFile = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/presentation-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateAerialPhotographyFile = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/aerial-photography-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateNetworkBudgetFile = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/network-budget-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateSiteHandoverFile = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/site-handover-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateSecurityApprovalFile = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/security-approval-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateEstimatedCostFile = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/estimated-cost-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};
export const updateProjectDelivery = async ({ id, formData }) => {
    const res = await api.patch(`/projects/${id}/delivery`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
};

export const deleteProject = async (id) => {
    const res = await api.delete(`/projects/${id}`);
    return res.data;
};

export const exportProjects = async ({ search = "", filters = {}, columns = [] } = {}) => {
    const payload = {
        search,
        filters: JSON.stringify(filters),
        columns,
    };

    const response = await api.post("/projects/export", payload, {
        responseType: "blob",
    });

    saveExcelResponse(response, "المشروعات");
};

export const getProjectDashboard = async (projectId) => {
    const res = await api.get(`/projects/${projectId}/dashboard`);
    return res.data;
};
