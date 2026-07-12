import api from "./axiosInstance";

/**
 * Get committees options (optionally filtered by contract)
 * @param {string} contractId - Optional contract ID to filter by
 * @returns {Promise}
 */
export const getCommitteesOptions = async (inputValue = "", contractId = null) => {
    const params = {};
    if (inputValue) params.search = inputValue;
    if (contractId) params.contractId = contractId;
    const res = await api.get('/committees/options', { params });
    return res.data.data;
};

/**
 * Get committee details by ID
 * @param {string} committeeId - Committee ID
 * @returns {Promise}
 */
export const getCommittee = async (committeeId) => {
    const res = await api.get(`/committees/${committeeId}`);
    return res.data;
};
