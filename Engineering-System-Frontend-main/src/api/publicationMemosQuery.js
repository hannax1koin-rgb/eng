const normalizeTextFilter = (value) =>
  typeof value === "string" ? value.trim() : "";

export const buildPublicationMemosQueryParams = (filters = {}) => {
  const params = { ...filters };
  const projectName = normalizeTextFilter(filters.projectName);
  const projectNumber = normalizeTextFilter(filters.projectNumber || filters.projectCode);
  const search = normalizeTextFilter(filters.search);

  if (!search) {
    params.search = [projectName, projectNumber].filter(Boolean).join(" ").trim();
  }

  delete params.projectName;
  delete params.projectNumber;
  delete params.projectCode;

  if (!normalizeTextFilter(params.search)) {
    delete params.search;
  }

  return params;
};
