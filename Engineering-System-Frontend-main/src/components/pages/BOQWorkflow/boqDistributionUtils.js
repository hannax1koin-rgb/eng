export const distributionDisciplineOptions = {
  GENERAL: { specialization: "اعتيادي", reviewerType: "ضابط (يُعيَّن من القسم)" },
  PLUMBING: { specialization: "صحي", reviewerType: "فرع" },
  ELECTRICAL: { specialization: "كهرباء", reviewerType: "فرع" },
  LANDSCAPING: { specialization: "زراعات", reviewerType: "فرع" },
  HVAC: { specialization: "تكييف", reviewerType: "فرع" },
  FIRE_FIGHTING: { specialization: "حريق", reviewerType: "فرع" },
  MEDICAL_GASES: { specialization: "غازات", reviewerType: "فرع" },
  MAINTENANCE: { specialization: "صيانة", reviewerType: "فرع" },
  MECHANICAL: { specialization: "ميكانيكا", reviewerType: "فرع" },
};

export function getProjectCode(boq) {
  return boq?.projectCode || boq?.project?.code || boq?.project?.projectCode || "—";
}

export function getDistributionRows(boq) {
  return (boq?.disciplines || []).map((discipline) => {
    const specializationKey = discipline?.type;
    const option = distributionDisciplineOptions[specializationKey] || {
      specialization: specializationKey || "تخصص غير محدد",
      reviewerType: "فرع",
    };

    return {
      specializationKey,
      specialization: option.specialization,
      reviewerType: option.reviewerType,
      branchName: "",
      amount: discipline?.amount,
    };
  }).filter((row) => Boolean(row.specializationKey));
}

export function hydrateDistributionFormState(boq, distributionRows, current = {}) {
  const existingAssignments = boq?.workflow?.assignments || [];
  const hydratedAssignments = distributionRows.map((row) => {
    const existing = existingAssignments.find((item) => item.specialization === row.specializationKey);
    return {
      specialization: row.specializationKey,
      specializationLabel: row.specialization,
      reviewerType: row.reviewerType,
      branchName: existing?.branchName || "",
      assignedToName: existing?.assignedToName || existing?.assignedTo?.fullNameArabic || existing?.assignedTo?.username || "",
    };
  });

  return {
    ...current,
    subStatus: current.subStatus || boq?.workflow?.currentSubStatus || "مراجعة",
    assignments: hydratedAssignments.map((assignment) => ({
      ...assignment,
      branchName: current.assignments?.find((item) => item.specialization === assignment.specialization)?.branchName || assignment.branchName,
      assignedToName: current.assignments?.find((item) => item.specialization === assignment.specialization)?.assignedToName || assignment.assignedToName,
    })),
  };
}

export function buildDistributionPayload(formState) {
  return {
    action: "DISTRIBUTE",
    data: formState,
    note: formState.notes || "",
    subStatus: formState.subStatus || "مراجعة",
    assignments: (formState.assignments || []).map((assignment) => ({
      ...assignment,
      branchName: assignment.reviewerType === "فرع" ? (assignment.branchName || "") : "",
      stage: assignment.reviewerType === "فرع" ? "BRANCH_HEAD_ASSIGNMENT" : "REVIEWER_REVIEW",
    })),
  };
}

export function validateDistributionForm(formState, distributionRows) {
  const assignments = formState.assignments || [];
  const missing = distributionRows.filter((row) => {
    const assignment = assignments.find((item) => item.specialization === row.specializationKey);
    if (row.reviewerType === "فرع") {
      const hasBranch = (assignment?.branchName || "").trim();
      const hasReviewer = (assignment?.assignedToName || "").trim();
      return !hasBranch || !hasReviewer;
    }

    const hasReviewer = (assignment?.assignedToName || "").trim();
    return !hasReviewer;
  });

  if (!missing.length) return null;

  if (missing.some((row) => row.reviewerType === "ضابط (يُعيَّن من القسم)")) {
    return "يجب تعيين ضابط من القسم للتخصص الاعتيادي";
  }

  const labels = missing.map((row) => row.specialization).join("، ");
  return `يجب تعيين الفرع والمراجع للتخصصات: ${labels}`;
}
