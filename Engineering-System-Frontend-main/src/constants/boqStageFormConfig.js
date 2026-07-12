/**
 * BOQ Workflow Stage-Specific Form Configuration
 * Defines which fields are editable, required, and visible at each stage
 * Based on the workflow document (ملخص_المقايسات.md)
 */

export const stageFormConfigs = {
  // Stage 1: Battalion Registration
  BATTALION_REGISTRATION: {
    title: "تسجيل المقايسة - الكتيبة",
    description: "إدخال بيانات المقايسة الأولية والمرفقات",
    editableFields: [
      "name",
      "projectId",
      "companyId",
      "securityApprovalCode",
      "classification",
      "disciplines",
      "disciplineValues",
      "duration",
      "area",
      "squareMeterPrice",
      "steelPrice",
      "cementPrice",
      "executionPercentage",
      "unit",
      "notes",
      "attachments",
    ],
    requiredFields: ["name", "projectId", "companyId", "classification", "disciplines"],
    readOnlyFields: ["boqNumber", "registrationDate", "dayCount"],
    allowedActions: ["APPROVE"],
    attachmentTypes: [
      "المقايسة Excel",
      "المقايسة PDF",
      "عروض وتحليل أسعار",
      "اللوحات PDF",
      "اللوحات DWG",
      "اعتماد الاستشاري",
      "ملف الشركة",
    ],
  },

  // Stage 2: Deputy Director Review
  DEPUTY_DIRECTOR_REVIEW: {
    title: "مراجعة المقايسة - مساعد المدير",
    description: "مراجعة المقايسة من قبل مساعد المدير للمشروعات",
    editableFields: ["notes"],
    readOnlyFields: [
      "name",
      "projectId",
      "companyId",
      "classification",
      "disciplines",
      "boqNumber",
    ],
    allowedActions: ["APPROVE", "RETURN_TO_BATTALION"],
    requirements: ["مراجعة البيانات"],
  },

  // Stage 4: BOQ Department Distribution
  BOQ_DEPT_DISTRIBUTION: {
    title: "توزيع المقايسة - قسم المقايسات",
    description: "توزيع المقايسة على الأفرع التخصصية والمراجعين",
    editableFields: ["specialtyReviewers", "specialtyBranches", "departmentOfficer", "notes"],
    readOnlyFields: ["boqNumber", "name", "disciplines"],
    allowedActions: ["DISTRIBUTE"],
    requirements: [
      "تعيين المراجعين حسب التخصصات",
      "توزيع الأفرع التخصصية",
      "تعيين ضابط القسم",
    ],
    specialtyAssignmentRules: {
      "اعتيادي": "ضابط قسم المقايسات",
      "صحي": "فرع الصحي",
      "كهرباء": "فرع الكهرباء",
      "تكييف": "فرع التكييف",
      "حريق": "فرع الحريق",
      "صيانة": "فرع الصيانة",
    },
  },

  // Stage 5: Branch Head Assignment
  BRANCH_HEAD_ASSIGNMENT: {
    title: "تعيين المراجع - رئيس الفرع",
    description: "تعيين الموظفين المكلفين بمراجعة التخصصات",
    editableFields: ["specialtyReviewerAssignments"],
    readOnlyFields: ["boqNumber", "specialties", "branchName"],
    allowedActions: ["ASSIGN_REVIEWERS"],
    requirements: ["تعيين مراجع واحد أو أكثر لكل تخصص"],
  },

  // Stage 6: Reviewer Review
  REVIEWER_REVIEW: {
    title: "مراجعة التخصص - المراجع",
    description: "مراجعة قيم التخصصات من قبل المراجع المتخصص",
    editableFields: [
      "squareMeterPrice",
      "steelPrice",
      "cementPrice",
      "executionPercentage",
      "unit",
      "reviewedValue",
      "reviewNotes",
      "attachments",
    ],
    readOnlyFields: ["originalValue", "boqNumber", "specialization"],
    allowedActions: ["SUBMIT_REVIEW", "REQUEST_RESTUDY"],
    requirements: [
      "مراجعة قيمة التخصص",
      "حساب القيمة المراجَعة",
      "رفع المرفقات الجديدة إن وجدت",
    ],
  },

  // Stage 7: Branch Head Approval
  BRANCH_HEAD_APPROVAL: {
    title: "اعتماد المراجعة - رئيس الفرع",
    description: "اعتماد مراجعة التخصصات من قبل رئيس الفرع",
    editableFields: ["approvalNotes"],
    readOnlyFields: ["reviewedValue", "originalValue", "specialization"],
    allowedActions: ["APPROVE", "RESTUDY"],
    requirements: [
      "مراجعة كل التخصصات",
      "حساب نسبة التجاوز",
      "اعتماد أو طلب إعادة دراسة",
    ],
  },

  // Stage 8: BOQ Officer Collection
  BOQ_OFFICER_COLLECTION: {
    title: "تجميع المقايسة - ضابط قسم المقايسات",
    description: "تجميع جميع المراجعات من الأفرع",
    editableFields: ["collectionNotes"],
    readOnlyFields: ["totalValue", "totalOverrun", "allReviews"],
    allowedActions: ["APPROVE", "RESTUDY"],
    requirements: [
      "مراجعة جميع تقارير المراجعين",
      "حساب الإجمالي",
      "اختيار التخصصات المطلوب إعادة دراستها",
    ],
  },

  // Stage 9: Registration Consultant
  REGISTRATION_CONSULTANT: {
    title: "مراجعة الاستشاري - قسم التسجيل",
    description: "إرسال المقايسة للاستشاري وتسجيل قيم المراجعة والأسعار الجديدة",
    editableFields: ["consultantValue", "newSteelPrice", "newCementPrice", "consultantScan"],
    readOnlyFields: ["boqNumber", "totalValue", "managementReviewTotal", "overrunPercentage"],
    allowedActions: ["COMPLETE"],
    requirements: [
      "عرض قيم مراجعة الإدارة قبل الإرسال للاستشاري",
      "تسجيل قيمة مراجعة الاستشاري",
      "تسجيل سعر الحديد الجديد وسعر الاسمنت الجديد",
      "رفع Scan مراجعة الاستشاري",
    ],
    subStatuses: {
      "SENT_TO_CONSULTANT": "تم الإرسال للاستشاري",
      "UNDER_CONSULTANT_REVIEW": "جاري مراجعة الاستشاري",
      "CONSULTANT_REVIEW_COMPLETED": "تمت مراجعة الاستشاري",
    },
  },

  // Stage 10: Battalion Approval
  BATTALION_APPROVAL: {
    title: "موافقة الكتيبة - بعد الاستشاري",
    description: "مقارنة قيم الكتيبة والإدارة والاستشاري ثم رفع خطاب الموافقة أو إعادة الدراسة",
    editableFields: ["approvalLetter", "restudyLetter", "restudyValues", "notes"],
    readOnlyFields: ["consultantValue", "totalValue", "newSteelPrice", "newCementPrice", "overrunPercentage"],
    allowedActions: ["APPROVE", "RESTUDY"],
    requirements: [
      "عرض قيمة مراجعة الاستشاري والأسعار الجديدة ونسبة التجاوز",
      "رفع Scan خطاب الموافقة عند الاعتماد",
      "رفع Scan خطاب إعادة الدراسة عند طلب إعادة الدراسة",
      "تسجيل قيم إعادة الدراسة لكل تخصص عند الحاجة",
    ],
  },

  // Stage 11: Registration Card
  REGISTRATION_CARD: {
    title: "الكارت - قسم التسجيل",
    description: "طباعة واعتماد الكارت ثم إرسال المقايسة لضابط المقايسات لتكليف الكراسات",
    editableFields: ["cardGeneratedFile", "cardScan", "notes"],
    requiredFields: ["cardScan"],
    readOnlyFields: ["boqNumber", "totalValue", "consultantValue", "managementValue"],
    allowedActions: ["COMPLETE"],
    attachmentTypes: ["الكارت المطبوع", "الكارت المعتمد Scan"],
    requiredAttachmentTypes: ["الكارت المعتمد Scan"],
    requirements: ["طباعة الكارت", "رفع نسخة الكارت المعتمدة Scan قبل الإرسال للكراسات"],
    subStatuses: {
      CARD: "كارت",
      FULFILLMENT: "استيفاء",
    },
  },

  // Stage 12: BOQ Officer Booklets
  BOQ_OFFICER_BOOKLETS: {
    title: "تعيين المكلف بالكراسات - ضابط قسم المقايسات",
    description: "مراجعة بيانات المقايسة والكارت ثم تعيين الموظف المكلف بإعداد الكراسات",
    editableFields: ["bookletsPreparer", "notes"],
    requiredFields: ["bookletsPreparer"],
    readOnlyFields: ["boqNumber", "consultantValue", "cardScan"],
    allowedActions: ["ASSIGN"],
    attachmentTypes: ["مراجعة الاستشاري Scan", "الكارت المعتمد Scan"],
    requirements: ["عرض مراجعة الاستشاري", "عرض الكارت المعتمد", "تعيين المكلف بالكراسات"],
  },

  // Stage 13: Booklets Preparation
  BOOKLETS_PREPARATION: {
    title: "إعداد الكراسات",
    description: "إعداد الكراسات وتحضيرها ثم إرسالها لرئيس قسم المقايسات",
    editableFields: ["bookletsUpload", "notes"],
    requiredFields: ["bookletsUpload"],
    readOnlyFields: ["boqNumber", "consultantValue", "cardScan"],
    allowedActions: ["COMPLETE"],
    attachmentTypes: ["مراجعة الاستشاري Scan", "الكارت المعتمد Scan", "الكراسات"],
    requiredAttachmentTypes: ["الكراسات"],
    requirements: ["رفع ملف الكراسات", "لا يمكن الإرسال لرئيس القسم بدون مرفق الكراسات"],
    blockingRequirement: true,
  },

  // Stage 14: BOQ Head Supply
  BOQ_HEAD_SUPPLY: {
    title: "إرسال للتموين - رئيس قسم المقايسات",
    description: "مراجعة مراجعة الاستشاري والكارت والكراسات وإرسال المقايسة المكتملة لفرع التموين",
    editableFields: ["availableForCommitment", "pendingSupplyCommitmentsTotal", "receiptDate", "notes"],
    readOnlyFields: ["boqNumber", "totalValue", "consultantValue", "overrunPercentage"],
    allowedActions: ["SEND"],
    attachmentTypes: ["مراجعة الاستشاري Scan", "الكارت المعتمد Scan", "الكراسات"],
    requiredAttachmentTypes: ["الكارت المعتمد Scan", "الكراسات"],
    requirements: ["التحقق من مراجعة الاستشاري والكارت والكراسات", "عرض نسبة التجاوز", "حساب القيمة المتاحة للارتباط", "إرسال لفرع التموين"],
  },

  // Stage 15: Supply Approval
  SUPPLY_APPROVAL: {
    title: "موافقة التموين",
    description: "مراجعة التموين للمقايسة واعتمادها للنشر أو إعادتها لرئيس قسم المقايسات للاستيفاء",
    editableFields: ["supplyApprovalNotes", "returnNote"],
    readOnlyFields: ["boqNumber", "totalValue", "consultantValue"],
    allowedActions: ["APPROVE", "RETURN"],
    attachmentTypes: ["مراجعة الاستشاري Scan", "الكارت المعتمد Scan", "الكراسات"],
    requiredAttachmentTypes: ["الكارت المعتمد Scan", "الكراسات"],
    requirements: ["عرض مراجعة الاستشاري والكارت والكراسات", "اعتماد للإرسال إلى قسم النشر", "أو إعادة لرئيس القسم لتعديل الكارت/الاستيفاء"],
  },

  OFFICE_WORKFLOW_RELEASED: {
    title: "تم التسليم لورك فلو مكاتب الإدارة",
    description: "المقايسة خرجت من صفحات عمل فرع المقايسات، وسيتم التعامل معها من خلال أي workflow مكاتب يتم إنشاؤه للمقايسات.",
    editableFields: [],
    readOnlyFields: ["boqNumber", "officeWorkflowReleasedAt"],
    allowedActions: [],
  },
};

/**
 * Get stage-specific configuration
 */
export function getStageFormConfig(stageKey) {
  return stageFormConfigs[stageKey] || {};
}

/**
 * Get list of editable fields for a stage
 */
export function getEditableFields(stageKey) {
  const config = getStageFormConfig(stageKey);
  return config.editableFields || [];
}

/**
 * Check if a field is editable at this stage
 */
export function isFieldEditable(stageKey, fieldName) {
  return getEditableFields(stageKey).includes(fieldName);
}

/**
 * Get required fields for a stage
 */
export function getRequiredFields(stageKey) {
  const config = getStageFormConfig(stageKey);
  return config.requiredFields || [];
}

/**
 * Get allowed actions for a stage
 */
export function getAllowedActions(stageKey) {
  const config = getStageFormConfig(stageKey);
  return config.allowedActions || [];
}

/**
 * Check if action is allowed at this stage
 */
export function isActionAllowed(stageKey, action) {
  return getAllowedActions(stageKey).includes(action);
}

/**
 * Get requirements/instructions for a stage
 */
export function getStageRequirements(stageKey) {
  const config = getStageFormConfig(stageKey);
  return config.requirements || [];
}
