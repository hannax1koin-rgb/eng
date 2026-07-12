import api from "./axiosInstance";
import { saveExcelResponse } from "../utils/downloadExcel";
import { buildMaintenanceReportsListParams } from "./maintenanceReportsPayload";

const unwrapExtracts = (payload) => payload?.data?.extractAdvances || payload?.data?.docs || payload?.extractAdvances || payload?.docs || [];
const toMaintenanceReport = (extract) => ({
  _id: extract._id,
  project: extract.project,
  status: extract.status || "draft",
  notes: extract.notes || "",
  createdAt: extract.createdAt,
});

export const exportMaintenanceReports = async (payload) => {
  const res = await api.post("/maintenance-reports/export", payload, {
    responseType: "blob",
  });
  saveExcelResponse(res, "تقارير الصيانة");
};

export const getMaintenanceReports = async (filters) => {
  const res = await api.get("/extract-advances", { params: buildMaintenanceReportsListParams(filters) });
  const docs = unwrapExtracts(res.data).map(toMaintenanceReport);
  return { success: true, data: { maintenanceReports: docs, docs } };
};

export const getMaintenanceReportById = async (id) => {
  const res = await api.get(`/extract-advances/${id}`);
  return { success: true, data: toMaintenanceReport(res.data?.data || res.data) };
};

export const createMaintenanceReport = async (data) => api.post("/extract-advances", data).then((res) => res.data);
export const updateMaintenanceReport = async ({ id, data }) => api.put(`/extract-advances/${id}`, data).then((res) => res.data);
export const deleteMaintenanceReport = async (id) => api.delete(`/extract-advances/${id}`).then((res) => res.data);

export const getProjectsDropdown = async (filters) => api.get("/projects", { params: filters }).then((res) => res.data);
