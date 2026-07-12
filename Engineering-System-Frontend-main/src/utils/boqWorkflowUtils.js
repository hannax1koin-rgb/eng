/**
 * BOQ Workflow Utilities
 * Helper functions for workflow operations, calculations, and validations
 */

import {
  OFFICE_WORKFLOW_RELEASE_STAGE,
  boqWorkflowStages,
  normalizeBoqWorkflowStageKey,
  workflowTransitions,
} from "../constants/boqWorkflow";
export {
  getStageFormConfig,
  getRequiredFields,
  getEditableFields,
  getAllowedActions,
} from "../constants/boqStageFormConfig";

/**
 * Calculate days in current stage
*/

export function getDaysInCurrentStage(boq) {
  const arrivedAt =
    boq?.workflow?.stageArrivedAt ||
    boq?.updatedAt ||
    boq?.createdAt;

  if (!arrivedAt) return 0;

  const now = new Date();
  const arrived = new Date(arrivedAt);
  const diffMs = now - arrived;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return Math.max(0, diffDays);
}

/**
 * Check if BOQ is overdue (7+ days in same stage)
 */
export function isBoqOverdue(boq) {
  return getDaysInCurrentStage(boq) >= 7;
}

/**
 * Calculate overrun percentage
 */
export function calculateOverrunPercent(originalValue, reviewedValue) {
  if (!originalValue || originalValue === 0) return 0;
  return Math.round(((reviewedValue - originalValue) / originalValue) * 100 * 10) / 10;
}

/**
 * Determine if overrun is critical (> 20%)
 */
export function isOverrunCritical(overrunPercent) {
  return Math.abs(overrunPercent) > 20;
}

/**
 * Get current stage of a BOQ
 */
export function getCurrentStage(boq) {
  const stageKey =
    boq?.workflow?.currentStage ||
    boq?.lifecycle?.currentStageKey ||
    "BATTALION_REGISTRATION";
  const normalizedStageKey = normalizeBoqWorkflowStageKey(stageKey);

  return boqWorkflowStages.find((stage) => stage.key === normalizedStageKey);
}

/**
 * Get next possible stages for a BOQ
 */
export function getNextStages(boq) {
  const currentStageKey = getCurrentStage(boq)?.key;
  if (!currentStageKey) return [];

  const transitions = workflowTransitions[currentStageKey] || {};
  const nextStageKeys = Object.values(transitions);

  return nextStageKeys
    .map((key) => boqWorkflowStages.find((stage) => stage.key === key))
    .filter(Boolean);
}

/**
 * Validate BOQ data for current stage
 */
export function validateBoqForStage(boq, stageKey) {
  const config = getStageFormConfig(stageKey);
  const requiredFields = getRequiredFields(stageKey);

  const errors = [];

  requiredFields.forEach((fieldName) => {
    const value = boq[fieldName];
    if (!value || (typeof value === "string" && value.trim() === "")) {
      errors.push(`${fieldName} is required`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Check if user can perform action on BOQ at current stage
 */
export function canPerformAction(boq, action) {
  const stageKey = getCurrentStage(boq)?.key;
  const allowedActions = getAllowedActions(stageKey);

  return allowedActions.includes(action);
}

/**
 * Get specialization review status summary
 */
export function getSpecializationReviewSummary(boq) {
  const reviews = boq?.workflow?.specializationReviews || [];

  return {
    total: reviews.length,
    completed: reviews.filter((r) => r.status === "COMPLETED").length,
    approved: reviews.filter((r) => r.status === "APPROVED").length,
    pending: reviews.filter((r) => r.status === "PENDING").length,
    underReview: reviews.filter((r) => r.status === "IN_PROGRESS").length,
  };
}

/**
 * Calculate total value from specialization reviews
 */
export function calculateTotalReviewedValue(boq) {
  const reviews = boq?.workflow?.specializationReviews || [];
  return reviews.reduce((sum, review) => sum + (review.reviewedValue || 0), 0);
}

/**
 * Get list of assignments for current stage
 */
export function getAssignmentsForStage(boq, stageKey) {
  const assignments = boq?.workflow?.assignments || [];
  return assignments.filter((a) => a.routeStage === stageKey);
}

/**
 * Check if all required specialties are reviewed
 */
export function areAllSpecialtiesReviewed(boq) {
  const disciplines = boq?.disciplines || [];
  const reviews = boq?.workflow?.specializationReviews || [];

  const reviewedSpecializations = reviews.map((r) => r.specialization);
  const allReviewSpecializations = disciplines.map((d) => d.specialization);

  return allReviewSpecializations.every((spec) =>
    reviewedSpecializations.includes(spec)
  );
}

/**
 * Get average overrun across all specialties
 */
export function getAverageOverrun(boq) {
  const reviews = boq?.workflow?.specializationReviews || [];
  if (reviews.length === 0) return 0;

  const totalOverrun = reviews.reduce(
    (sum, review) => sum + (review.overrunPercent || 0),
    0
  );

  return Math.round((totalOverrun / reviews.length) * 10) / 10;
}

/**
 * Get total value from disciplines
 */
export function getTotalDisciplineValue(boq) {
  const disciplines = boq?.disciplines || [];
  return disciplines.reduce((sum, d) => sum + (d.amount || 0), 0);
}

/**
 * Get BOQ status badge color
 */
export function getStageStatusColor(stageKey) {
  const colorMap = {
    BATTALION_REGISTRATION: "bg-blue-100 text-blue-800",
    DEPUTY_DIRECTOR_REVIEW: "bg-purple-100 text-purple-800",
    BOQ_DEPT_DISTRIBUTION: "bg-indigo-100 text-indigo-800",
    BRANCH_HEAD_ASSIGNMENT: "bg-indigo-100 text-indigo-800",
    REVIEWER_REVIEW: "bg-yellow-100 text-yellow-800",
    BRANCH_HEAD_APPROVAL: "bg-orange-100 text-orange-800",
    BOQ_OFFICER_COLLECTION: "bg-orange-100 text-orange-800",
    CONSULTANT_REGISTRATION: "bg-pink-100 text-pink-800",
    BATTALION_APPROVAL: "bg-pink-100 text-pink-800",
    REGISTRATION_CARD: "bg-red-100 text-red-800",
    BOQ_OFFICER_BOOKLETS: "bg-red-100 text-red-800",
    BOOKLETS_PREPARATION: "bg-red-100 text-red-800",
    BOQ_HEAD_SUPPLY: "bg-green-100 text-green-800",
    SUPPLY_APPROVAL: "bg-green-100 text-green-800",
    [OFFICE_WORKFLOW_RELEASE_STAGE]: "bg-emerald-100 text-emerald-800",
  };

  return colorMap[stageKey] || "bg-gray-100 text-gray-800";
}

/**
 * Get workflow transitions for current stage
 */
export function getWorkflowTransitionsForStage(stageKey) {
  return workflowTransitions[stageKey] || {};
}

/**
 * Format workflow action for display
 */
export function formatWorkflowAction(action) {
  const actionMap = {
    APPROVE: "اعتماد",
    SUBMIT: "إرسال",
    RETURN_TO_BATTALION: "إرجاع للكتيبة",
    DISTRIBUTE: "توزيع",
    ASSIGN: "تعيين",
    ASSIGN_REVIEWERS: "تعيين المراجعين",
    SEND_TO_SUPPLY: "إرسال للتموين",
    SEND_TO_CONSULTANT: "إرسال للاستشاري",
    COMPLETE_COLLECTION: "إتمام التجميع",
    REQUEST_RESTUDY_FOR_SPECIALTIES: "طلب إعادة دراسة",
    COMPLETE_BOOKLETS: "إتمام الكراسات",
    RECORD_CONSULTANT_REVIEW: "تسجيل مراجعة الاستشاري",
  };

  return actionMap[action] || action.replace(/_/g, " ");
}

/**
 * Get user permissions needed for a stage
 */
export function getRequiredPermissionsForStage(stageKey) {
  const permissionMap = {
    BATTALION_REGISTRATION: ["billOfQuantitie:create", "billOfQuantitie:update"],
    DEPUTY_DIRECTOR_REVIEW: ["billOfQuantitie:review"],
    REVIEWER_REVIEW: ["billOfQuantitie:review:specialization"],
  };

  return permissionMap[stageKey] || ["billOfQuantitie:read"];
}

/**
 * Check if specialization review has critical overrun
 */
export function hasSpecializationCriticalOverrun(review) {
  return isOverrunCritical(review.overrunPercent || 0);
}

/**
 * Get list of specializations requiring restudy
 */
export function getSpecializationsForRestudy(boq) {
  const reviews = boq?.workflow?.specializationReviews || [];
  return reviews
    .filter((r) => r.status === "REQUIRES_RESTUDY")
    .map((r) => r.specialization);
}

/**
 * Check if BOQ can be archived
 */
export function canArchiveBoq(boq) {
  const stage = getCurrentStage(boq);
  return stage?.key === OFFICE_WORKFLOW_RELEASE_STAGE;
}

/**
 * Get workflow stage history
 */
export function getStageHistory(boq) {
  const history = boq?.workflow?.stageHistory || [];
  return history.sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );
}

/**
 * Format date in Arabic
 */
export function formatArabicDate(date) {
  if (!date) return "—";

  const options = {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };

  return new Intl.DateTimeFormat("ar-SA", options).format(new Date(date));
}

/**
 * Get stage order number
 */
export function getStageOrder(stageKey) {
  const stage = boqWorkflowStages.find((s) => s.key === stageKey);
  return stage?.order || 0;
}

/**
 * Get stage progress percentage
 */
export function getWorkflowProgressPercentage(boq) {
  const currentStageOrder = getStageOrder(getCurrentStage(boq)?.key);
  const totalStages = boqWorkflowStages.length;

  return Math.round((currentStageOrder / totalStages) * 100);
}
