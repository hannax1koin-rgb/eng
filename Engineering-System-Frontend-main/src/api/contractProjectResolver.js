import api from "./axiosInstance";

const normalize = (value) => String(value || "").trim().toLowerCase();

const pickProjectId = (projectPayload = {}, projectCode = "") => {
  const rows = projectPayload?.data?.docs || projectPayload?.data?.projects || projectPayload?.data || [];
  const needle = normalize(projectCode);
  const found = rows.find((row) => {
    const code = normalize(row?.code || row?.projectCode || row?.projectNumber);
    return code && code === needle;
  });
  return found?._id || null;
};

const pickContractId = (contractsPayload = {}, projectCode = "") => {
  const rows = contractsPayload?.data?.data || contractsPayload?.data?.docs || contractsPayload?.data || [];
  const needle = normalize(projectCode);
  const found = rows.find((row) => {
    const contractNumber = normalize(row?.contractNumber);
    const projectCodeValue = normalize(row?.project?.code || row?.projectCode || row?.code);
    return (needle && (projectCodeValue === needle || contractNumber === needle));
  });

  return found?._id || rows?.[0]?._id || null;
};

export const resolveContractAndProjectRefs = async ({ projectCode, explicitContractId, explicitProjectId } = {}) => {
  const normalizedCode = String(projectCode || "").trim();
  if (!normalizedCode) {
    return {
      contract: explicitContractId || null,
      project: explicitProjectId || null,
    };
  }

  const [contractsRes, projectsRes] = await Promise.all([
    explicitContractId ? Promise.resolve({ data: { data: [{ _id: explicitContractId }] } }) : api.get("/contracts", { params: { limit: 100, search: normalizedCode } }),
    explicitProjectId ? Promise.resolve({ data: { data: [{ _id: explicitProjectId }] } }) : api.get("/projects", { params: { limit: 100, search: normalizedCode } }),
  ]);

  return {
    contract: explicitContractId || pickContractId(contractsRes.data, normalizedCode),
    project: explicitProjectId || pickProjectId(projectsRes.data, normalizedCode),
  };
};
