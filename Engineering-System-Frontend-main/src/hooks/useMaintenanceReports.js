import { useQuery } from "@tanstack/react-query";
import api from "../api/axiosInstance";

const getMaintenanceReports = async ({ page = 1, limit = 10, search = "" } = {}) => {
  const response = await api.get("/maintenance-reports", {
    params: { page, limit, search },
  });

  return {
    success: response.data?.success,
    data: {
      docs: response.data?.data || [],
      total: response.data?.total || 0,
      page: response.data?.page || page,
      totalPages: response.data?.totalPages || 1,
    },
  };
};

export const useMaintenanceReports = ({ page = 1, limit = 10, search = "" } = {}) =>
  useQuery({
    queryKey: ["maintenanceReports", page, limit, search],
    queryFn: () => getMaintenanceReports({ page, limit, search }),
  });
