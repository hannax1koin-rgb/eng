import api from "./axiosInstance";

export const login = async (data) => {
    const res = await api.post("/auth/login", data);
    return res.data;
};

export const pingActivity = async () => {
    const res = await api.post("/users/ping-activity");
    return res.data;
};