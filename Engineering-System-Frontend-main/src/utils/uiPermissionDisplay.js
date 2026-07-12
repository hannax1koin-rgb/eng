import { boqWorkflowStages } from "../constants/boqWorkflow";
import { stageFormConfigs } from "../constants/boqStageFormConfig";

const mojibakePattern = /[ØÙÃâŠ„…‚‹’“”•–—™šœžŸ]/;
const replacementPattern = /\?{2,}|�/;

const utf8Decoder = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8") : null;

const win1252ByteOf = (code) => {
  if (code <= 0xff) return code;
  const map = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84,
    0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88,
    0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C,
    0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93,
    0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B,
    0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F,
  };
  return map[code] !== undefined ? map[code] : (code & 0xff);
};

export const decodeArabicMojibake = (value) => {
  if (typeof value !== "string" || !mojibakePattern.test(value) || !utf8Decoder) return value;

  try {
    const bytes = Uint8Array.from(Array.from(value), (char) => win1252ByteOf(char.charCodeAt(0)));
    const decoded = utf8Decoder.decode(bytes);
    return decoded.includes("�") ? value : decoded;
  } catch {
    return value;
  }
};

const cleanArabicText = (value) =>
  String(decodeArabicMojibake(value) || "")
    .replaceAll("—", "-")
    .replaceAll("✓", "✓")
    .trim();

const stageLabelByKey = Object.fromEntries(
  boqWorkflowStages.map((stage) => [
    stage.key,
    `${stage.order}. ${cleanArabicText(stage.owner)}`,
  ])
);

const fieldLabelById = {
  name: "اسم المقايسة",
  projectId: "اسم المشروع",
  companyId: "اسم الشركة",
  securityApprovalCode: "كود الموافقة الأمنية",
  classification: "تصنيف المقايسة",
  disciplines: "التخصصات",
  disciplineValues: "قيمة كل تخصص",
  duration: "مدة المشروع",
  area: "المسطح",
  squareMeterPrice: "سعر المتر المسطح",
  steelPrice: "سعر الحديد",
  cementPrice: "سعر الأسمنت",
  executionPercentage: "نسبة التنفيذ",
  unit: "الوحدة التابعة لها",
  notes: "ملاحظات",
  attachments: "المرفقات الأساسية",
  boqNumber: "رقم المقايسة",
  registrationDate: "تاريخ التسجيل",
  dayCount: "عدد الأيام",
  specialtyReviewers: "تعيين المراجعين حسب التخصصات",
  specialtyBranches: "توزيع الأفرع التخصصية",
  departmentOfficer: "تعيين ضابط القسم",
  specialtyReviewerAssignments: "تعيين مراجع لكل تخصص",
  reviewNotes: "ملاحظات المراجعة",
  reviewedValue: "القيمة بعد المراجعة",
  originalValue: "القيمة الأصلية",
  specialization: "التخصص",
  specialties: "التخصصات",
  branchName: "اسم الفرع",
  reviewAttachments: "المرفقات الجديدة",
  approvalNotes: "ملاحظات الاعتماد",
  collectionNotes: "ملاحظات التجميع",
  totalValue: "إجمالي القيمة",
  totalOverrun: "إجمالي نسبة التجاوز",
  allReviews: "كل المراجعات",
  managementReviewTotal: "إجمالي مراجعة الإدارة",
  overrunPercentage: "نسبة التجاوز",
  consultantValue: "قيمة مراجعة الاستشاري",
  newSteelPrice: "سعر الحديد الجديد",
  newCementPrice: "سعر الأسمنت الجديد",
  consultantScan: "مراجعة الاستشاري Scan",
  approvalLetter: "خطاب الاعتماد / لا مانع Scan",
  restudyLetter: "خطاب إعادة الدراسة Scan",
  restudyValues: "القيم الجديدة عند إعادة الدراسة",
  cardPdf: "طباعة الكارت",
  signedCard: "الكارت Scan",
  cardGeneratedFile: "الكارت المطبوع",
  cardScan: "الكارت المعتمد Scan",
  managementValue: "قيمة مراجعة الإدارة",
  bookletsOfficer: "المسؤول عن الكراسات",
  bookletsPreparer: "المكلف بالكراسات",
  bookletsUpload: "رفع الكراسات",
  availableForCommitment: "القيمة المتاحة للارتباط",
  pendingSupplyCommitmentsTotal: "إجمالي المقايسات جاري الارتباط (التموين)",
  receiptDate: "تاريخ الاستلام",
  sendToSupply: "إرسال لفرع التموين",
  returnNote: "ملاحظات الاستيفاء / تعديل الكارت",
  supplyApprovalNotes: "ملاحظات اعتماد التموين",
  publishingOfficer: "موظف النشر المكلف",
  publishingEmployee: "موظف النشر المكلف",
  publishingStatus: "تمام النشر الفرعي",
  publishingNotes: "ملاحظات النشر",
  projectDetails: "بيانات المشروع",
  projectConditions: "شروط المشروع",
  budgetOfficer: "موظف الميزانية المكلف",
  budgetEmployee: "موظف الميزانية المكلف",
  budgetNotes: "ملاحظات الميزانية",
  estimatedCost: "التكلفة التقديرية",
  totalContracts: "إجمالي التعاقدات / أوامر التوريد",
  deductedMaterials: "قيمة الخامات / أوامر التوريد المخصومة",
  linkedAmount: "المبلغ المتاح للتعاقد / الربط",
  contractsOfficer: "موظف العقود المكلف",
  contractsEmployee: "موظف العقود المكلف",
  publishingProcedure: "إجراء النشر",
  bookletsPurchased: "تم شراء الكراسات",
  projectData: "بيانات المشروع",
  companyNomination: "ترشيح الشركات",
  workItems: "بنود الأعمال",
  contractsPublishingNotes: "ملاحظات نشر العقود",
  contractSubCompletion: "التمام الفرعي للعقد",
  contractProcedure: "إجراء العقد",
  technicalFinancialOffer: "العرض الفني والمالي",
  signatures: "التوقيعات / الختم / الهيئة",
  redistribute: "إعادة التوزيع",
  contractCopy: "نسخة العقد",
  variationMemo: "مذكرة التغير",
  contractsReviewNotes: "ملاحظات مراجعة العقود",
  newContractsEmployee: "موظف العقود الجديد",
  redistributionNotes: "ملاحظات إعادة التوزيع",
  previousReview: "المراجعة السابقة",
  notificationDocument: "مستند الإخطار",
  agreementSignature: "توقيع الاتفاقية",
  finalSecurityDeposit: "التأمين النهائي",
  finalInsurance: "التأمين النهائي",
  signedBoq: "توقيع المقايسة",
  timelineReport: "التقرير الزمني الكامل",
  allData: "كل البيانات",
};

const attachmentLabelBySlug = {
  boqExcel: "المقايسة Excel",
  boqPdf: "المقايسة PDF",
  priceAnalysisPdf: "عروض وتحليل أسعار",
  approvedDrawingsPdf: "اللوحات PDF",
  approvedDrawingsDwg: "اللوحات DWG",
  consultantApprovalPdf: "اعتماد الاستشاري",
  companyProfilePdf: "ملف الشركة",
  brigadeLetterScan: "خطاب المقايسة Scan",
  consultantReviewScan: "مراجعة الاستشاري Scan",
  cardGeneratedFile: "الكارت المطبوع",
  cardScan: "الكارت المعتمد Scan",
  booklets: "الكراسات",
  priceApprovalLetter: "خطاب الموافقة",
  restudyLetter: "خطاب إعادة الدراسة",
  contractCopy: "نسخة العقد",
  variationMemo: "مذكرة التغير",
  finalContractSignature: "توقيع المقايسة النهائي",
};

const buttonLabelById = {
  SUBMIT: "إرسال",
  SAVE_DRAFT: "حفظ كمسودة",
  APPROVE: "اعتماد",
  RETURN_TO_BATTALION: "إعادة للكتيبة",
  RETURN: "إعادة",
  DISTRIBUTE: "توزيع",
  ASSIGN_REVIEWERS: "تعيين المراجعين",
  ASSIGN: "تعيين",
  SUBMIT_REVIEW: "إرسال المراجعة",
  REQUEST_RESTUDY: "طلب إعادة دراسة",
  COMPLETE: "إتمام",
  RESTUDY: "إعادة دراسة",
  SEND: "إرسال",
  REDISTRIBUTE: "إعادة توزيع",
  VIEW_SUMMARY: "عرض الملخص",
  PRINT_REPORT: "طباعة التقرير",
};

const rootBoqFieldLabelById = {
  class: "تنسيق العرض",
  "existingFile-?-\"تحديث-الملف\"---\"إرفاق-الملف\"-49": "إرفاق / تحديث الملف",
};

const getBoqRootButtonLabel = (node) => {
  const buttonId = getButtonIdFromNode(node);
  const source = cleanArabicText(node.sourceLabel || node.label || buttonId);

  if (buttonId.includes("setActiveTab")) return "تغيير التبويب";
  if (buttonId.includes("navigate-boq-workflow-battalion-registration-edit")) return "تعديل المقايسة";
  if (buttonId.includes("onSubmit")) return "حفظ وإرسال تعيينات الموظفين";
  if (buttonId.includes("onApprovebranchApprovalPayload")) return "اعتماد الفرع / إرسال لقسم المقايسات";
  if (buttonId.includes("setShowRestudyPaneltrue")) return "إعادة دراسة";
  if (buttonId.includes("setShowRestudyPanelfalse")) return "إغلاق";
  if (buttonId.includes("onRestudy")) return "إرسال إعادة الدراسة للمراجع";
  if (buttonId.includes("setIsRestudyMode")) return "تبديل وضع إعادة الدراسة";
  if (buttonId.includes("const-toNumber")) return "توليد ملف PDF للكارت";
  if (buttonId.includes("window.opengetFileUrlfile")) return "فتح الملف";
  if (buttonId.includes("DISCIPLINES.length")) return "إضافة تخصص";
  if (buttonId.includes("onReturnaction")) return "إعادة";
  if (buttonId.includes("onApproveaction")) return "اعتماد";
  if (buttonId.includes("variant=\"secondary\"")) return "حفظ البيانات";
  if (buttonId.includes("handleActionForBoqrow.original,-\"APPROVE\"")) return "اعتماد وإرسال لضابط المقايسات";
  if (buttonId.includes("handleActionForBoqrow.original,-\"RESTUDY\"")) return "إعادة دراسة للمراجع";
  if (buttonId.includes("setSelectedBoqId")) return "تحديد";
  if (buttonId.includes("handleActionaction") || buttonId.includes("onActionaction")) return "تنفيذ إجراء المرحلة";
  if (buttonId === ";--17" || buttonId.includes("className=\"w-full-sm:w-auto\"") || buttonId.includes("className=\"w-full-sm-w-auto\"")) return "إجراء عام";
  if (buttonId.includes("navigate\"-boq-workflow\"")) {
    return source.includes("BOQ") ? "العودة لصفحة BOQ" : "العودة";
  }
  if (buttonId.includes("onClick=")) return "فتح";

  const readableText = source
    .replace(/^.*>\s*/, "")
    .replace(/[{}"`]/g, "")
    .trim();

  return readableText || null;
};

const fallbackLabelsById = {
  "page:/boq-workflow": "نظام فرع المقايسات الشامل",
  "group:/boq-workflow:stage-work-pages": "صفحات عمل المراحل",
  "group:/boq-workflow": "مراحل المقايسة",
};

const labelLabelsById = {
  "اسم-المقايسة": "اسم المقايسة",
  "بيانات-المشروع": "بيانات المشروع",
  "companyId": "اسم الشركة",
  "كود-الموافقة-الأمنية": "كود الموافقة الأمنية",
  "البيانات-الأساسية": "البيانات الأساسية",
  "المرفقات": "المرفقات",
  "توزيع-التخصصات": "توزيع التخصصات",
  "المراجعة-الفنية": "المراجعة الفنية",
  "الاعتماد": "الاعتماد",
  "التجميع": "التجميع",
  "الاستشاري": "الاستشاري",
  "الكارت": "الكارت",
  "الكراسات": "الكراسات",
  "إرسال-للتموين": "إرسال للتموين",
  "اعتماد-التموين": "اعتماد التموين",
};

const getStageKeyFromId = (id = "") => id.match(/\/boq-workflow\/steps\/([^/:]+)/)?.[1];
const getFieldIdFromNode = (node) => node.fieldId || String(node.id || "").split(":").pop();
const getButtonIdFromNode = (node) => node.buttonId || String(node.id || "").split(":").pop();

const getTabLabelFromNode = (node) => {
  const tabId = node.tabId || String(node.id || "").split(":").pop();
  if (!tabId) return null;
  const normalized = cleanArabicText(tabId.replace(/^sub-status-/, "").replaceAll("-", " "));
  return tabId.startsWith("sub-status-") ? `حالة فرعية: ${normalized}` : normalized;
};

const getStageConfigFieldLabel = (fieldId) => {
  for (const config of Object.values(stageFormConfigs)) {
    const allFields = [
      ...(config.editableFields || []),
      ...(config.readOnlyFields || []),
      ...(config.requiredFields || []),
    ];
    if (allFields.includes(fieldId)) return fieldLabelById[fieldId] || fieldId;
  }
  return fieldLabelById[fieldId];
};

const getBoqWorkflowNodeLabel = (node) => {
  if (fallbackLabelsById[node.id]) return fallbackLabelsById[node.id];

  const stageKey = node.stageKey || getStageKeyFromId(node.id);
  const stageLabel = stageKey ? stageLabelByKey[stageKey] : null;

  if (node.type === "route" && stageLabel) {
    return String(node.path || "").endsWith("/:id") ? `تفاصيل المرحلة: ${stageLabel}` : stageLabel;
  }

  if (node.type === "group") {
    return `مجموعة: ${stageLabel || cleanArabicText(node.label)}`;
  }

  if (node.type === "field") {
    const fieldId = getFieldIdFromNode(node);
    if (node.path === "/boq-workflow" && rootBoqFieldLabelById[fieldId]) {
      return rootBoqFieldLabelById[fieldId];
    }

    if (fieldId?.startsWith("attachment-")) {
      const attachmentKey = fieldId.replace("attachment-", "");
      const attachmentLabel = attachmentLabelBySlug[attachmentKey] || cleanArabicText(attachmentKey.replaceAll("-", " "));
      return `مرفق: ${attachmentLabel}`;
    }

    const label = getStageConfigFieldLabel(fieldId) || cleanArabicText(node.label) || fieldId;
    return node.readonlyByStage ? `${label} (قراءة فقط)` : label;
  }

  if (node.type === "button") {
    if (node.path === "/boq-workflow") {
      const rootLabel = getBoqRootButtonLabel(node);
      if (rootLabel) return rootLabel;
    }

    const buttonId = getButtonIdFromNode(node);
    return buttonLabelById[buttonId] || cleanArabicText(node.label) || buttonId;
  }

  if (node.type === "tab") {
    return getTabLabelFromNode(node) || cleanArabicText(node.label);
  }

  if (node.type === "label") {
    const labelId = getFieldIdFromNode(node);
    return labelLabelsById[labelId] || cleanArabicText(node.label) || labelId;
  }

  if (node.type === "table") {
    return `جدول: ${cleanArabicText(node.label) || getFieldIdFromNode(node)}`;
  }

  return null;
};

const jsExpressionPattern = /(?:===|!==|=>|length\s*[=!]=|[.{\[\(]\s*\w+\s+)/;
const hasMeaningfulArabic = (text) => /[\u0600-\u06FF\u0750-\u077F]{2,}/.test(text);

export const getUiPermissionDisplayLabel = (node) => {
  const isBoqWorkflowNode = String(node.id || "").includes("/boq-workflow");
  const boqLabel = isBoqWorkflowNode ? getBoqWorkflowNodeLabel(node) : null;
  if (boqLabel) return boqLabel;

  const label = cleanArabicText(node.label);
  
  if (replacementPattern.test(label)) {
    const cleaned = label.replace(/\?{2,}/g, "").trim();
    if (hasMeaningfulArabic(cleaned)) {
      const arabicOnly = cleaned.replace(/[^\u0600-\u06FF\u0750-\u077F\s\-]/g, "").trim();
      if (arabicOnly) return arabicOnly;
    }
    return fallbackLabelsById[node.id] || cleaned || node.id;
  }
  
  if (jsExpressionPattern.test(label) || label.includes(".length") || label.includes("&&") || label.includes("||")) {
    return node.id.split(":").pop() || node.id;
  }
  
  return label || node.id;
};

const isBoqStageRoute = (node) =>
  node?.type === "route" &&
  /^\/boq-workflow\/steps\/[^/]+$/.test(String(node.path || ""));

const isBoqStageDetailRoute = (node, stagePath) =>
  node?.type === "route" &&
  String(node.path || "") === `${stagePath}/:id`;

const isBoqStageDetailChild = (node, detailPath) => {
  const path = String(node.path || "");
  if (node?.type === "route") return path.startsWith(`${detailPath}/`);
  return ["field", "button", "label", "table", "tab"].includes(node?.type);
};

const mergeUniqueChildren = (...childGroups) => {
  const seen = new Set();
  return childGroups.flat().filter((child) => {
    if (!child?.id || seen.has(child.id)) return false;
    seen.add(child.id);
    return true;
  });
};

const groupBoqStageDetailContents = (node) => {
  if (!isBoqStageRoute(node) || !node.children?.length) return node;

  const detailRoute = node.children.find((child) => isBoqStageDetailRoute(child, node.path));
  if (!detailRoute) return node;

  const movedChildren = node.children.filter(
    (child) => child.id !== detailRoute.id && isBoqStageDetailChild(child, detailRoute.path)
  );
  const remainingChildren = node.children.filter(
    (child) => child.id === detailRoute.id || !isBoqStageDetailChild(child, detailRoute.path)
  );

  const detailRouteWithContents = {
    ...detailRoute,
    children: mergeUniqueChildren(detailRoute.children || [], movedChildren),
  };

  return {
    ...node,
    children: remainingChildren.map((child) =>
      child.id === detailRoute.id ? detailRouteWithContents : child
    ),
  };
};

export const normalizeUiPermissionRegistryForDisplay = (nodes) =>
  nodes.map((node) => {
    const normalizedNode = {
      ...node,
      label: getUiPermissionDisplayLabel(node),
      children: node.children?.length ? normalizeUiPermissionRegistryForDisplay(node.children) : [],
    };

    return groupBoqStageDetailContents(normalizedNode);
  });
