import api from "./axiosInstance";

// ── existing functions (unchanged) ───────────────────────────
export const getProjectData = async (filters) => {
    const res = await api.get("/project-data", { params: filters });
    return res.data;
};

export const getProjectDataById = async (id) => {
    const res = await api.get(`/project-data/${id}`);
    return res.data;
};

export const createProjectData = async (data) => {
    const res = await api.post("/project-data", data);
    return res.data;
};

const isValidObjectId = (value) =>
    typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);

const sanitizeProjectDataPatchPayload = (payload = {}) => {
    const cleaned = { ...payload };

    if (cleaned.ownerEntity === "" || cleaned.ownerEntity == null) {
        delete cleaned.ownerEntity;
    } else if (typeof cleaned.ownerEntity === "object") {
        if (cleaned.ownerEntity._id) {
            cleaned.ownerEntity = cleaned.ownerEntity._id;
        } else if (cleaned.ownerEntity.value) {
            cleaned.ownerEntity = cleaned.ownerEntity.value;
        } else {
            delete cleaned.ownerEntity;
        }
    } else if (!isValidObjectId(cleaned.ownerEntity)) {
        delete cleaned.ownerEntity;
    }

    return cleaned;
};

export const updateProjectData = async ({ id, data }) => {
    const payload = sanitizeProjectDataPatchPayload(data);
    const res = await api.patch(`/projects/${id}`, payload);
    return res.data;
};

export const deleteProjectData = async (id) => {
    const res = await api.delete(`/project-data/${id}`);
    return res.data;
};

export const addWorkItem = async ({ id, data }) => {
    const res = await api.post(`/project-data/${id}/work-items`, data);
    return res.data;
};

export const addCandidateCompany = async ({ id, data }) => {
    const res = await api.post(`/project-data/${id}/candidate-companies`, data);
    return res.data;
};

export const addProjectCondition = async ({ id, data }) => {
    const res = await api.post(`/project-data/${id}/project-conditions`, data);
    return res.data;
};

// ── NEW: fetch one record by projectCode + optional financialYear ─
export const getProjectDataByCode = async ({ projectCode, financialYear }) => {
    const params = { projectCode };
    if (financialYear) params.financialYear = financialYear;
    const res = await api.get("/project-data/by-code", { params });
    return res.data;
};


// Fetch project publication data by linked source entity (contract/boq/procurement/extractAdvance)
export const getProjectDataBySource = async ({ sourceType, sourceId }) => {
    const res = await api.get("/project-data/by-source", {
        params: { sourceType, sourceId },
    });
    return res.data;
};

// Update project publication data by linked source entity
export const updateProjectDataBySource = async ({ sourceType, sourceId, data }) => {
    const payload = sanitizeProjectDataPatchPayload(data);
    const res = await api.patch("/project-data/by-source", payload, {
        params: { sourceType, sourceId },
    });
    return res.data;
};

// Find-or-create a ProjectData record by entity reference.
// Body: { entityType, mainProject, contract|billOfQuantities|procurement|extractAdvance }
export const findOrCreateProjectData = async (body) => {
    const res = await api.post("/project-data/find-or-create", body);
    return res.data;
};

// Patch top-level fields on an existing ProjectData record.
export const patchProjectData = async (id, data) => {
    const payload = sanitizeProjectDataPatchPayload(data);
    const res = await api.patch(`/project-data/${id}`, payload);
    return res.data;
};
