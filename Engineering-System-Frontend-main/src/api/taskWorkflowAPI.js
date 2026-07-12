import api from "./axiosInstance";
import axios from "axios";

export const getManagerTasks = async (officeKey, params) => {
  const response = await api.get(`/task-workflows/manager/${officeKey}`, { params });
  return response.data;
};

export const getEmployeeTasks = async (officeKey, params) => {
  const response = await api.get(`/task-workflows/employee/${officeKey}`, { params });
  return response.data;
};

export const getEmployeeTaskWorkflowById = async (officeKey, id) => {
  const response = await api.get(`/task-workflows/employee/${officeKey}/${id}`);
  return response.data;
};

export const getTaskWorkflowById = async (id) => {
  const response = await api.get(`/task-workflows/${id}`);
  return response.data;
};

export const assignTaskEmployees = async (id, employeeIds) => {
  const response = await api.post(`/task-workflows/${id}/assign`, { employeeIds });
  return response.data;
};

export const advanceTaskWorkflow = async (id, notes) => {
  const response = await api.post(`/task-workflows/${id}/advance`, { notes });
  return response.data;
};

export const requestTaskFulfillment = async (id, payload) => {
  const response = await api.post(`/task-workflows/${id}/fulfillment`, payload);
  return response.data;
};

export const getAllUsers = async (params) => {
  const response = await api.get(`/users`, { params });
  return response.data;
};

// ─── Performance Rates (معدلات الأداء) ────────────────────────────────────────
const performanceApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "http://localhost:5000/api",
  withCredentials: false,
  timeout: 10000,
});

performanceApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getPerformanceOfficeStats = async () => {
  const { data } = await performanceApi.get("/task-workflows/performance/office-stats");
  return data;
};

export const getPerformanceEmployeeStats = async (officeKey) => {
  const { data } = await performanceApi.get(`/task-workflows/performance/office/${officeKey}/employee-stats`);
  return data;
};

export const getPerformanceOfficeTasks = async (officeKey, params) => {
  const { data } = await performanceApi.get(`/task-workflows/performance/office/${officeKey}/tasks`, { params });
  return data;
};

export const getPerformanceTimeStats = async (officeKey, params) => {
  const { data } = await performanceApi.get(`/task-workflows/performance/office/${officeKey}/time-stats`, { params });
  return data;
};
