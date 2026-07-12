import api from "./axiosInstance";

const SPECIAL_MODELS = new Set(["bill-of-quantities", "contracts", "procurements", "subprocurements", "extract-advances", "materials-company-allocations", "settlements"]);

const tryGet = async (paths) => {
  let lastError;
  for (const path of paths) {
    try {
      return await api.get(path, { responseType: "blob" });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};

const tryPost = async (paths, formData, onUploadProgress) => {
  let lastError;
  for (const path of paths) {
    try {
      return await api.post(path, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress,
      });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};

export const downloadBulkTemplate = async (model) => {
  if (SPECIAL_MODELS.has(model)) {
    const templatePaths = [
      `/bulk-import/templates/${model}`,
      `/bulk-import/template/${model}`,
      `/bulk-import/${model}/template`,
    ];

    if (model === "bill-of-quantities") {
      templatePaths.push("/bulk-import/templates/bill-of-quantitie");
      templatePaths.push("/bulk-import/template/bill-of-quantitie");
      templatePaths.push("/bulk-import/bill-of-quantitie/template");
    } else {
      templatePaths.push(`/${model}/template`);
    }

    return tryGet(templatePaths);
  }

  return api.get(`/${model}/template`, { responseType: "blob" });
};

export const importBulkExcel = async ({ model, formData, onUploadProgress }) => {
  if (SPECIAL_MODELS.has(model)) {
    const importPaths = [`/bulk-import/${model}`];
    if (model === "bill-of-quantities") {
      importPaths.push("/bulk-import/bill-of-quantitie");
    } else {
      importPaths.push(`/${model}/bulk`);
    }

    const res = await tryPost(importPaths, formData, onUploadProgress);
    return res.data;
  }

  const res = await api.post(`/${model}/bulk`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
  return res.data;
};
