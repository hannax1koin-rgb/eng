import api from "./axiosInstance";

export const getOfficeSubCompletionSettings = async () => {
  const response = await api.get("/office-sub-completion-settings");
  return response.data;
};

export const getOfficeSubCompletionSetting = async (officeKey) => {
  const response = await api.get(`/office-sub-completion-settings/${officeKey}`);
  return response.data;
};

export const updateOfficeSubCompletionSetting = async ({ officeKey, types }) => {
  const response = await api.put(`/office-sub-completion-settings/${officeKey}`, { types });
  return response.data;
};

export const saveTaskSubCompletion = async ({ taskWorkflowId, officeKey, subCompletionTypeId, subCompletionTypeLabel }) => {
  const response = await api.patch(`/task-workflows/${taskWorkflowId}/sub-completion`, {
    officeKey,
    subCompletionTypeId,
    subCompletionTypeLabel,
  });
  return response.data;
};
