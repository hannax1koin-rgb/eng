import api from "./axiosInstance";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const requestWith429Backoff = async (requestFactory, { maxRetries = 3, baseDelayMs = 400 } = {}) => {
  let attempt = 0;

  while (true) {
    try {
      return await requestFactory();
    } catch (error) {
      const status = error?.response?.status;
      if (status !== 429 || attempt >= maxRetries) {
        throw error;
      }

      const retryAfterHeader = error?.response?.headers?.["retry-after"];
      const retryAfterMsFromHeader = Number(retryAfterHeader) * 1000;
      const exponentialDelay = baseDelayMs * (2 ** attempt);
      const delayMs = Number.isFinite(retryAfterMsFromHeader)
        ? Math.max(exponentialDelay, retryAfterMsFromHeader)
        : exponentialDelay;

      await sleep(delayMs);
      attempt += 1;
    }
  }
};

export const getCivilianProjectsTable = async ({ page = 1, limit = 10, filters = {}, search = "", sortBy, sortOrder } = {}) => {
  const response = await api.get("/projects/civilian", {
    params: {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
      filters: JSON.stringify(filters || {}),
    },
  });

  return response.data;
};

export const getCivilianColumnUniqueValues = async ({ column, search = "", limit = 500 } = {}) => {
  if (!column) return { values: [] };

  const response = await requestWith429Backoff(
    () =>
      api.get(`/projects/civilian/filters/${column}/unique-values`, {
        params: { search, limit },
      }),
    { maxRetries: 3, baseDelayMs: 500 },
  );

  return response.data;
};
