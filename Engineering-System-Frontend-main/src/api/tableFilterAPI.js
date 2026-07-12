import api from "./axiosInstance";

export const getColumnSuggestions = async ({ columnName, search = "", limit = 100 }) => {
  try {
    const response = await api.get(`/table/${columnName}/suggestions`, {
      params: { search, limit, pathname: window.location.pathname },
    });

    return response.data;
  } catch (error) {
    const status = error?.response?.status;
    const retryAfterHeader = error?.response?.headers?.["retry-after"];
    const retryAfterMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : 2000;

    const normalizedError = new Error(
      error?.response?.data?.message || "Unable to load suggestions",
    );
    normalizedError.status = status;
    normalizedError.retryAfterMs = Number.isFinite(retryAfterMs) ? retryAfterMs : 2000;

    throw normalizedError;
  }
};

export const getFilteredTableData = async (filters = {}) => {
  const response = await api.get("/table", { params: filters });
  return response.data;
};

export const getFilterOptionRows = async ({ pathname = "", limit = 0 } = {}) => {
  const response = await api.get("/table/filter-option-rows", {
    params: {
      pathname: pathname || window.location.pathname,
      limit,
    },
  });
  return response.data;
};
