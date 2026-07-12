import api from "./axiosInstance";

export const getOwnerEntity = async (filters) => {
    try {
        // Handle both string and object inputs
        let params = {};
        
        if (typeof filters === "string") {
            params.search = filters;
            params.page = 1;
            params.limit = 10;
        } else if (filters) {
            params = {
                search: filters.search || "",
                page: filters.page || 1,
                limit: 10
            };
        }

        const res = await api.get("/owner-entity", { params });
        
        // Format the response for react-select
        if (res.data.success) {
            return {
                options: res.data.results, // This should already be { value, label } format
                hasMore: res.data.hasMore
            };
        }
        
        return {
            options: [],
            hasMore: false
        };
    } catch (error) {
        console.error("Error in getOwnerEntity:", error.response?.data || error.message);
        throw error;
    }
};

export const createOwnerEntity = async (data) => {
    try {
        // Handle both string and object inputs
        const payload = typeof data === "string" ? { name: data } : data;
        
        console.log("📤 Creating owner entity with data:", payload);
        const response = await api.post("/owner-entity", payload);
        console.log("📥 Create response:", response.data);
        
        // IMPORTANT: Return the correct format for react-select
        if (response.data.success && response.data.data) {
            const formattedResponse = {
                value: response.data.data._id,
                label: response.data.data.name
            };
            console.log("✅ Formatted response:", formattedResponse);
            return formattedResponse;
        }
        
        // If response is already formatted
        if (response.data.value && response.data.label) {
            return response.data;
        }
        
        throw new Error("Unexpected response format");
    } catch (error) {
        console.error("❌ Error in createOwnerEntity:", {
            status: error.response?.status,
            data: error.response?.data,
            message: error.message
        });
        throw error;
    }
};