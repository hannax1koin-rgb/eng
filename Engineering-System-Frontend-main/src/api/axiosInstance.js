import axios from "axios";
import toast from "react-hot-toast";
import { translateError } from "../utils/errorTranslator";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "http://localhost:5000/api",
    withCredentials: false,
    timeout: 10000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.config?.suppressErrorToast) {
            return Promise.reject(error);
        }

        if (error.response?.data) {
            const { errors, message } = error.response.data;
            if (errors && Array.isArray(errors)) {
                errors.forEach(err => toast.error(err.message || err));
            } else if (errors && typeof errors === "object") {
                if (error.response?.status !== 401) {
                    toast.error(translateError(error));
                }
            } else if (message) {
                if (error.response?.status !== 401) {
                    toast.error(translateError(error));
                }
            }
        } else if (error.message !== "canceled") {
            toast.error("حدث خطأ في الاتصال بالخادم");
        }
        return Promise.reject(error);
    }
);

export default api;
