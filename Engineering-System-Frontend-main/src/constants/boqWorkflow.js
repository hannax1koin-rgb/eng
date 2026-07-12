export const OFFICE_WORKFLOW_RELEASE_STAGE = "OFFICE_WORKFLOW_RELEASED";
export const legacyOfficeWorkflowStageKeys = new Set([
  "PUBLISHING_HEAD",
  "PUBLISHING_REVIEW",
  "BUDGET_HEAD",
  "BUDGET_ALLOCATION",
  "CONTRACTS_HEAD",
  "CONTRACTS_PUBLISHING",
  "CONTRACTS_REVIEW",
  "CONTRACTS_REDISTRIBUTION",
  "CONTRACTS_COMPLETION",
  "COMPLETED",
]);

export const normalizeBoqWorkflowStageKey = (stageKey) => {
  if (stageKey === "BRIGADE_REVIEW") return "DEPUTY_DIRECTOR_REVIEW";
  return legacyOfficeWorkflowStageKeys.has(stageKey) ? OFFICE_WORKFLOW_RELEASE_STAGE : stageKey;
};

export const boqWorkflowStages = [
  ["BATTALION_REGISTRATION", "الكتيبة", "تسجيل المقايسة والمرفقات والخطاب"],
  ["DEPUTY_DIRECTOR_REVIEW", "مساعد المدير", "اعتماد مبدئي أو إعادة للكتيبة"],
  ["BOQ_DEPT_DISTRIBUTION", "رئيس قسم المقايسات", "توزيع متوازي على الفروع"],
  ["BRANCH_HEAD_ASSIGNMENT", "رئيس الفرع", "تعيين المراجع التخصصي"],
  ["REVIEWER_REVIEW", "المراجع", "تعديل القيم والأسعار ورفع المرفقات"],
  ["BRANCH_HEAD_APPROVAL", "رئيس الفرع", "موافقة أو إعادة دراسة"],
  ["BOQ_OFFICER_COLLECTION", "ضابط المقايسات", "تجميع مراجعات كل التخصصات"],
  ["REGISTRATION_CONSULTANT", "قسم التسجيل", "إرسال ومتابعة مراجعة الاستشاري"],
  ["BATTALION_APPROVAL", "الكتيبة", "مقارنة واعتماد نهائي"],
  ["REGISTRATION_CARD", "قسم التسجيل", "إنشاء ورفع الكارت"],
  ["BOQ_OFFICER_BOOKLETS", "ضابط المقايسات", "تكليف عمل الكراسات"],
  ["BOOKLETS_PREPARATION", "مكلف الكراسات", "رفع الكراسات قبل الإرسال"],
  ["BOQ_HEAD_SUPPLY", "رئيس القسم", "إرسال لفرع التموين"],
  ["SUPPLY_APPROVAL", "فرع التموين", "اعتماد أو إعادة لتعديل الكارت"],
  [OFFICE_WORKFLOW_RELEASE_STAGE, "تم التسليم لمكاتب الإدارة", "تم إنشاء أو ربط workflow المكاتب تلقائياً", { isWorkPage: false }],
].map(([key, owner, description, options], index) => ({ key, owner, description, order: index + 1, ...(options || {}) }));

export const boqWorkflowWorkStages = boqWorkflowStages.filter((stage) => stage.isWorkPage !== false);

export function getPreviousWorkflowStage(stageKey) {
  const index = boqWorkflowStages.findIndex((stage) => stage.key === stageKey);
  return index > 0 ? boqWorkflowStages[index - 1] : null;
}

export const specializations = ["اعتيادي", "صحي", "كهرباء", "زراعات", "تكييف", "حريق", "غازات", "صيانة", "ميكانيكا"];
export const classifications = ["متكاملة", "ميكانيكا", "كهرباء", "صحي", "صيانة"];

export const workflowTransitions = {
  BATTALION_REGISTRATION: { APPROVE: "DEPUTY_DIRECTOR_REVIEW" },
  DEPUTY_DIRECTOR_REVIEW: { APPROVE: "BOQ_DEPT_DISTRIBUTION", RETURN: "BATTALION_REGISTRATION" },
  BOQ_DEPT_DISTRIBUTION: { DISTRIBUTE: "BRANCH_HEAD_ASSIGNMENT", RETURN: "BATTALION_REGISTRATION" },
  BRANCH_HEAD_ASSIGNMENT: { ASSIGN: "REVIEWER_REVIEW" },
  REVIEWER_REVIEW: { COMPLETE: "BRANCH_HEAD_APPROVAL" },
  BRANCH_HEAD_APPROVAL: { APPROVE: "BOQ_OFFICER_COLLECTION", RESTUDY: "REVIEWER_REVIEW" },
  BOQ_OFFICER_COLLECTION: { APPROVE: "REGISTRATION_CONSULTANT", RESTUDY: "REVIEWER_REVIEW" },
  REGISTRATION_CONSULTANT: { COMPLETE: "BATTALION_APPROVAL" },
  BATTALION_APPROVAL: { APPROVE: "REGISTRATION_CARD", RESTUDY: "BOQ_DEPT_DISTRIBUTION" },
  REGISTRATION_CARD: { COMPLETE: "BOQ_OFFICER_BOOKLETS" },
  BOQ_OFFICER_BOOKLETS: { ASSIGN: "BOOKLETS_PREPARATION" },
  BOOKLETS_PREPARATION: { COMPLETE: "BOQ_HEAD_SUPPLY" },
  BOQ_HEAD_SUPPLY: { SEND: "SUPPLY_APPROVAL" },
  SUPPLY_APPROVAL: { APPROVE: OFFICE_WORKFLOW_RELEASE_STAGE, RETURN: "BOQ_HEAD_SUPPLY" },
};

export const stageWorkConfig = {
  BATTALION_REGISTRATION: {
    displayType: "إدخال بيانات كاملة",
    additions: ["تسجيل بيانات المشروع والشركة وكود الموافقة الأمنية", "إدخال التخصصات والقيم والأسعار والمسطح والمدة", "رفع المرفقات الأساسية وتوليد خطاب المقايسة"],
    subStatuses: ["مراجعة", "استيفاء"],
    primaryFields: ["project", "company", "securityCode", "classification", "specializations", "attachments"],
  },
  DEPUTY_DIRECTOR_REVIEW: {
    displayType: "اعتماد إداري",
    additions: ["اعتماد التوجيه الإداري.", "إرسال لرئيس قسم المقايسات أو إعادة للكتيبة."],
    primaryFields: ["notes"],
  },
  BOQ_DEPT_DISTRIBUTION: {
    displayType: "توزيع متوازي على الفروع",
    additions: [
      "كود المشروع (display — مسجل مسبقاً).",
      "رقم المقايسة يُولَّد تلقائياً بناءً على كود المشروع وتسلسل المقايسة، وغير قابل للتعديل بعد الحفظ.",
      "التمام الفرعي: مراجعة / استيفاء.",
      "شاشة توزيع التخصصات: اعتيادي لضابط من القسم وباقي التخصصات للأفرع.",
    ],
    subStatuses: ["مراجعة", "استيفاء"],
    primaryFields: ["distribution", "assignments"],
  },
  BRANCH_HEAD_ASSIGNMENT: {
    displayType: "تعيين مراجع",
    additions: ["فتح صفحة مستقلة لكل فرع تعرض بيانات المقايسة + التخصصات المرسلة لهذا الفرع فقط.", "كل فرع يعمل كمسار متوازي مستقل حسب اسم الفرع المدخل في التوزيع.", "اختيار المسؤول من أسماء موظفي القسم، ويمكن توزيع كل تخصص على موظف مختلف."],
    primaryFields: ["reviewer", "assignmentNotes"],
  },
  REVIEWER_REVIEW: {
    displayType: "مراجعة فنية",
    additions: ["فتح صفحة مستقلة لكل موظف معين داخل كل فرع تعرض تخصصاته فقط.", "تصحيح سعر المتر المسطح، سعر الحديد، سعر الاسمنت، نسبة التنفيذ، الوحدة الرئيسية/الفرعية داخل نموذج تعديل المقايسة الكامل.", "قيمة الأعمال بعد المراجعة (إدخال يدوي) مع رفع مرفقات جديدة.", "التمام الفرعي: مراجعة / استيفاء، والمقايسة مقسمة بالتخصصات."],
    subStatuses: ["جاري المراجعة", "تم المراجعة", "استيفاء"],
    primaryFields: ["reviewedWorkValue", "reviewAttachments"],
  },
  BRANCH_HEAD_APPROVAL: {
    displayType: "اعتماد مراجعة الفرع",
    additions: ["صفحة مستقلة لرئيس الفرع بنفس نموذج تعديل المقايسة الكامل.", "كل اعتماد فرع يعتبر اعتماداً لتخصصات هذا الفرع فقط، ولا يتم التجميع إلا بعد اعتماد جميع التخصصات المتوازية.", "إظهار قيمة الأعمال بعد المراجعة ونسبة التجاوز وسعر المتر المسطح الجديد.", "لوحة جانبية لإعادة الدراسة تعرض بيانات ومرفقات مراجعة المرحلة 6 فقط وتسمح برفع مرفقات جديدة."],
    primaryFields: ["approve", "restudy", "justification"],
  },
  BOQ_OFFICER_COLLECTION: {
    displayType: "تجميع ومراجعة نهائية",
    additions: ["تجميع كل مراجعات التخصصات.", "منع الإرسال قبل اكتمال كل الفروع.", "إعادة دراسة انتقائية: التخصصات التخصصية تظهر عند رئيس الفرع، والاعتيادي يظهر عند المراجع مباشرةً."],
    primaryFields: ["collection", "selectiveRestudy"],
  },
  REGISTRATION_CONSULTANT: {
    displayType: "مراجعة استشاري الهيئة",
    additions: ["متابعة الإرسال للاستشاري (9.1).", "جاري المراجعة بالاستشاري (9.2).", "عند تمام المراجعة (9.3): إدخال قيمة مراجعة الاستشاري، سعر الحديد الجديد، سعر الاسمنت الجديد، نسبة التجاوز (تلقائي)، رفع scan مراجعة الاستشاري."],
    subStatuses: ["جاري الإرسال لاستشاري الهيئة الهندسية", "جاري المراجعة باستشاري الهيئة الهندسية", "تم المراجعة بالمكتب الاستشاري"],
    primaryFields: ["consultantValue", "consultantScan"],
  },
  BATTALION_APPROVAL: {
    displayType: "موافقة نهائية أو إعادة دراسة",
    additions: ["مقارنة قيمة الكتيبة والإدارة والاستشاري.", "رفع خطاب موافقة (لا مانع) scan أو خطاب إعادة دراسة scan.", "عند الموافقة: إرسال لقسم التسجيل.", "عند إعادة الدراسة: تظهر عند رئيس قسم المقايسات للموافقة وإعادة التوزيع، مع إظهار قيمة مراجعة الاستشاري لكل تخصص والقيم الجديدة القابلة للتعديل لكل تخصص."],
    primaryFields: ["approvalLetter", "restudyValues"],
  },
  REGISTRATION_CARD: {
    displayType: "إدارة الكارت",
    additions: ["توليد كارت المقايسة PDF.", "رفع نسخة الكارت الموقعة.", "إرسال لضابط المقايسات للكراسات."],
    subStatuses: ["كارت", "استيفاء"],
    primaryFields: ["cardPdf", "signedCard"],
  },
  BOQ_OFFICER_BOOKLETS: {
    displayType: "تكليف الكراسات",
    additions: ["عرض بيانات المقايسة كاملة.", "عرض مراجعة الاستشاري.", "عرض الكارت.", "تعيين المكلف بالكراسات من أسماء موظفي القسم.", "إرسال للتنفيذ."],
    primaryFields: ["bookletsOfficer"],
  },
  BOOKLETS_PREPARATION: {
    displayType: "تنفيذ الكراسات",
    additions: ["رفع ملفات الكراسات.", "منع الإرسال بدون مرفق الكراسات.", "إرسال لرئيس القسم بعد الرفع."],
    subStatuses: ["جاري عمل الكراسات", "استيفاء"],
    primaryFields: ["bookletsUpload"],
  },
  BOQ_HEAD_SUPPLY: {
    displayType: "إرسال للتموين",
    additions: ["عرض نسبة التجاوز.", "عرض القيمة المتاحة للارتباط.", "عرض إجمالي المقايسات جاري الارتباط (التموين).", "تاريخ الاستلام بالقسم.", "إرسال لفرع التموين."],
    primaryFields: ["availableForCommitment", "sendToSupply"],
  },
  SUPPLY_APPROVAL: {
    displayType: "اعتماد التموين",
    additions: ["عرض الاستشاري والكارت والكراسات.", "اعتماد للنشر أو إعادة لرئيس القسم لتعديل الكارت."],
    primaryFields: ["approve", "returnNote"],
  },
  [OFFICE_WORKFLOW_RELEASE_STAGE]: {
    displayType: "تسليم لورك فلو المكاتب",
    additions: ["المقايسة خرجت من BOQ workflow وتم تسليمها تلقائياً إلى workflow مكاتب الإدارة إن وجد قالب نشط."],
    primaryFields: ["officeWorkflowReleasedAt"],
  },
};

export const getStageKey = (stageNumberOrKey) => {
  if (!stageNumberOrKey) return boqWorkflowStages[0].key;
  const normalizedStageKey = normalizeBoqWorkflowStageKey(stageNumberOrKey);
  const byKey = boqWorkflowStages.find((stage) => stage.key === normalizedStageKey);
  if (byKey) return byKey.key;
  const byOrder = boqWorkflowStages.find((stage) => String(stage.order) === String(stageNumberOrKey));
  return byOrder?.key || boqWorkflowStages[0].key;
};

export const getStageWorkConfig = (stageKey) => stageWorkConfig[getStageKey(stageKey)] || stageWorkConfig.BATTALION_REGISTRATION;

export const calculateOverrun = (originalValue, reviewedValue) => {
  const original = Number(originalValue || 0);
  if (!original) return 0;
  return (((Number(reviewedValue || 0) - original) / original) * 100).toFixed(1);
};

export const formatMoney = (value) => new Intl.NumberFormat("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));

export const getDaysBadgeClass = (days) => {
  if (days > 14) return "bg-red-100 text-red-800 border-red-200";
  if (days > 7) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-green-100 text-green-800 border-green-200";
};
