// api/entityAggregatesApi.js
import axiosInstance from "./axiosInstance";

/**
 * Get total contracts value for all projects of a given owner entity.
 * Sum of contractValue from all contracts + sum of value from all procurements
 * for projects where ownerEntity = entityId.
 * 
 * @param {string} entityId - Owner entity ID
 * @returns {Promise<number>} Total contracts value
 */
export const getEntityContractTotal = async (entityId) => {
  try {
    const response = await axiosInstance.get(`/entities/${entityId}/contract-total`);
    return response.data?.total || 0;
  } catch (error) {
    console.error(`Error fetching contract total for entity ${entityId}:`, error);
    return 0;
  }
};

/**
 * Get total actual disbursements (paid extracts) for all projects of a given owner entity.
 * Sum of netExtractWithoutMaterials from extract advances whose status === "done"
 * for contracts linked to projects where ownerEntity = entityId.
 * 
 * @param {string} entityId - Owner entity ID
 * @returns {Promise<number>} Total actual disbursements
 */
export const getEntityActualDisbursement = async (entityId) => {
  try {
    const response = await axiosInstance.get(`/entities/${entityId}/actual-disbursement`);
    return response.data?.total || 0;
  } catch (error) {
    console.error(`Error fetching actual disbursement for entity ${entityId}:`, error);
    return 0;
  }
};

/**
 * Get total pending disbursements (unpaid extracts) for all projects of a given owner entity.
 * Sum of netExtractWithoutMaterials from extract advances whose status !== "done"
 * for contracts linked to projects where ownerEntity = entityId.
 * 
 * @param {string} entityId - Owner entity ID
 * @returns {Promise<number>} Total pending disbursements
 */
export const getEntityPendingDisbursement = async (entityId) => {
  try {
    const response = await axiosInstance.get(`/entities/${entityId}/pending-disbursement`);
    return response.data?.total || 0;
  } catch (error) {
    console.error(`Error fetching pending disbursement for entity ${entityId}:`, error);
    return 0;
  }
};

/**
 * Get total ongoing contracts value for all projects of a given owner entity.
 * Sum of (sum of amount in disciplines) from all bill of quantities
 * for projects where ownerEntity = entityId.
 * 
 * @param {string} entityId - Owner entity ID
 * @returns {Promise<number>} Total ongoing contracts value
 */
export const getEntityOngoingContractsTotal = async (entityId) => {
  try {
    const response = await axiosInstance.get(`/entities/${entityId}/ongoing-contracts-total`);
    return response.data?.total || 0;
  } catch (error) {
    console.error(`Error fetching ongoing contracts total for entity ${entityId}:`, error);
    return 0;
  }
};

/**
 * Get all entity aggregates in one request (if backend supports it).
 * 
 * @param {string} entityId - Owner entity ID
 * @returns {Promise<Object>} Object with all totals
 */
export const getEntityAllAggregates = async (entityId) => {
  try {
    const response = await axiosInstance.get(`/entities/${entityId}/aggregates`);
    return response.data || {};
  } catch (error) {
    console.error(`Error fetching all aggregates for entity ${entityId}:`, error);
    return {};
  }
};