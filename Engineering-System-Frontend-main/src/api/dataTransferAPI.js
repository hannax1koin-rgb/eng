import api from "./axiosInstance";

const TRANSFER_TIMEOUT = 180000;

const parseDownloadFileName = (contentDisposition) => {
  if (!contentDisposition) return null;

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);

  const plainMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] || null;
};

export const getDataTransferRegistry = () =>
  api.get("/data-transfer/registry", { timeout: TRANSFER_TIMEOUT }).then((response) => response.data.data);

export const exportDataTransfer = async (payload) => {
  const response = await api.post("/data-transfer/export", payload, {
    responseType: "blob",
    timeout: TRANSFER_TIMEOUT,
  });

  return {
    blob: response.data,
    fileName:
      parseDownloadFileName(response.headers["content-disposition"]) ||
      `data-transfer-${new Date().toISOString().slice(0, 10)}.edb`,
  };
};

export const previewDataTransfer = (file) => {
  const formData = new FormData();
  formData.append("file", file);

  return api
    .post("/data-transfer/preview", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: TRANSFER_TIMEOUT,
    })
    .then((response) => response.data.data);
};

export const importDataTransfer = ({ file, receiverType, mode }) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("receiverType", receiverType);
  formData.append("mode", mode);

  return api
    .post("/data-transfer/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: TRANSFER_TIMEOUT,
    })
    .then((response) => response.data.data);
};
