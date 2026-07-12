/**
 * ENUM MAPPINGS - Label/Value Reference
 * 
 * These mappings define the relationship between raw database values (keys)
 * and user-facing labels (values). Used for:
 * - Filter dropdowns
 * - Display formatting
 * - Ensuring consistency across the application
 */

// Material Transaction Status
export const MATERIAL_STATUS_MAP = {
  pending: "معلق",
  approved: "معتمد",
  rejected: "مرفوض",
};

export const MATERIAL_STATUS_OPTIONS = [
  { value: "pending", label: "معلق" },
  { value: "approved", label: "معتمد" },
  { value: "rejected", label: "مرفوض" },
];

// Project Status
export const PROJECT_STATUS_MAP = {
  STUDY: "دراسة",
  ONGOING: "جاري",
  FINISHED: "منهي",
};

export const PROJECT_STATUS_OPTIONS = [
  { value: "STUDY", label: "دراسة" },
  { value: "ONGOING", label: "جاري" },
  { value: "FINISHED", label: "منهي" },
];

// Project Contracting Party
export const CONTRACTING_PARTY_MAP = {
  CIVILIAN: "مدني",
  MILITARY: "عسكري",
  BUDGET: "ميزانية",
};

export const CONTRACTING_PARTY_OPTIONS = [
  { value: "CIVILIAN", label: "مدني" },
  { value: "MILITARY", label: "عسكري" },
  { value: "BUDGET", label: "ميزانية" },
];

// Contract Status
export const CONTRACT_STATUS_MAP = {
  draft: "مسودة",
  approved: "معتمد",
  active: "نشط",
  material_allocation_closed: "إغلاق تخصيص الخامات",
  completed: "مكتمل",
  terminated: "منهي",
  suspended: "معلق",
};

export const CONTRACT_STATUS_OPTIONS = [
  { value: "draft", label: "مسودة" },
  { value: "approved", label: "معتمد" },
  { value: "active", label: "نشط" },
  { value: "material_allocation_closed", label: "إغلاق تخصيص الخامات" },
  { value: "completed", label: "مكتمل" },
  { value: "terminated", label: "منهي" },
  { value: "suspended", label: "معلق" },
];

// User Role
export const USER_ROLE_MAP = {
  SUPER_ADMIN: "مسؤول عام",
  DIRECTOR: "سيادة المدير",
  SOLDIER: "عسكري",
  BATTALION_TECHNICAL_OFFICE_COMMANDER: "قائد مكتب فني الكتيبه",
  BATTALION_COMMANDER: "قائد كتيبه",
  BRIGADE_TECHNICAL_OFFICE_COMMANDER: "قائد مكتب فني اللواء",
  DEPUTY_DIRECTOR: "مساعد مدير",
  ESTIMATION_DEPT_HEAD: "رئيس قسم المقايسات",
  BRANCH_HEAD: "رئيس الفرع",
  ESTIMATION_OFFICER: "ظابط المقايسات",
  OFFICE_HEAD: "رئيس مكتب",
  OFFICE_EMPLOYEE: "موظف مكتب",
};

export const USER_ROLE_OPTIONS = [
  { value: "SUPER_ADMIN", label: "مسؤول عام" },
  { value: "DIRECTOR", label: "سيادة المدير" },
  { value: "SOLDIER", label: "عسكري" },
  { value: "BATTALION_TECHNICAL_OFFICE_COMMANDER", label: "قائد مكتب فني الكتيبه" },
  { value: "BATTALION_COMMANDER", label: "قائد كتيبه" },
  { value: "BRIGADE_TECHNICAL_OFFICE_COMMANDER", label: "قائد مكتب فني اللواء" },
  { value: "DEPUTY_DIRECTOR", label: "مساعد مدير" },
  { value: "ESTIMATION_DEPT_HEAD", label: "رئيس قسم المقايسات" },
  { value: "BRANCH_HEAD", label: "رئيس الفرع" },
  { value: "ESTIMATION_OFFICER", label: "ظابط المقايسات" },
  { value: "OFFICE_HEAD", label: "رئيس مكتب" },
  { value: "OFFICE_EMPLOYEE", label: "موظف مكتب" },
];

// Jobs that belong to a battalion (need battalion unit selection)
export const BATTALION_JOBS = new Set([
  "SOLDIER",
  "BATTALION_TECHNICAL_OFFICE_COMMANDER",
  "BATTALION_COMMANDER",
]);

// Jobs that belong to a brigade (need brigade unit selection)
export const BRIGADE_JOBS = new Set([
  "BRIGADE_TECHNICAL_OFFICE_COMMANDER",
]);

// Jobs that belong to an office (need office selection)
export const OFFICE_JOBS = new Set([
  "OFFICE_HEAD",
  "OFFICE_EMPLOYEE",
  "BRANCH_HEAD",
]);

// BOQ Workflow Roles
export const BOQ_WORKFLOW_ROLE_MAP = {
  BATTALION_OFFICER: "ضابط / مستخدم الكتيبة",
  BRIGADE_COMMANDER: "قائد المكتب الفني للواء",
  DEPUTY_DIRECTOR: "مساعد المدير للمشروعات",
  BOQ_DEPT_HEAD: "رئيس قسم المقايسات",
  BOQ_OFFICER: "ضابط قسم المقايسات",
  BRANCH_HEAD: "رئيس فرع تخصصي",
  BRANCH_REVIEWER: "مراجع فرع تخصصي",
  GENERAL_REVIEWER: "مراجع اعتيادي",
  REGISTRATION_OFFICER: "موظف / ضابط قسم التسجيل",
  BOOKLETS_OFFICER: "المكلف بالكراسات",
  SUPPLY_HEAD: "رئيس فرع التموين",
  PUBLISHING_HEAD: "رئيس قسم النشر",
  PUBLISHING_OFFICER: "موظف قسم النشر",
  BUDGET_HEAD: "رئيس قسم الميزانية",
  BUDGET_OFFICER: "موظف قسم الميزانية",
  CONTRACTS_HEAD: "رئيس قسم العقود",
  CONTRACTS_OFFICER: "موظف قسم العقود",
};

export const BOQ_WORKFLOW_ROLE_OPTIONS = [
  { value: "BATTALION_OFFICER", label: "ضابط / مستخدم الكتيبة" },
  { value: "BRIGADE_COMMANDER", label: "قائد المكتب الفني للواء" },
  { value: "DEPUTY_DIRECTOR", label: "مساعد المدير للمشروعات" },
  { value: "BOQ_DEPT_HEAD", label: "رئيس قسم المقايسات" },
  { value: "BOQ_OFFICER", label: "ضابط قسم المقايسات" },
  { value: "BRANCH_HEAD", label: "رئيس فرع تخصصي" },
  { value: "BRANCH_REVIEWER", label: "مراجع فرع تخصصي" },
  { value: "GENERAL_REVIEWER", label: "مراجع اعتيادي" },
  { value: "REGISTRATION_OFFICER", label: "موظف / ضابط قسم التسجيل" },
  { value: "BOOKLETS_OFFICER", label: "المكلف بالكراسات" },
  { value: "SUPPLY_HEAD", label: "رئيس فرع التموين" },
  { value: "PUBLISHING_HEAD", label: "رئيس قسم النشر" },
  { value: "PUBLISHING_OFFICER", label: "موظف قسم النشر" },
  { value: "BUDGET_HEAD", label: "رئيس قسم الميزانية" },
  { value: "BUDGET_OFFICER", label: "موظف قسم الميزانية" },
  { value: "CONTRACTS_HEAD", label: "رئيس قسم العقود" },
  { value: "CONTRACTS_OFFICER", label: "موظف قسم العقود" },
];

// User Office
export const USER_OFFICE_MAP = {
  follow_up: "مكتب المتابعة",
  boq_branch: "فرع المقايسات",
  battalion: "الكتيبة",
  brigade_technical_office: "المكتب الفني للواء",
  projects_deputy_office: "مكتب مساعد المدير للمشروعات",
  boq_department: "قسم المقايسات",
  technical_branch: "فرع تخصصي",
  registration: "قسم التسجيل",
  booklets: "قسم / مجموعة الكراسات",
  supply: "فرع التموين",
  publishing: "قسم النشر",
  budget: "قسم الميزانية",
  contracts: "قسم العقود",
  purchasing: "قسم المشتروات",
  maintenance: "قسم الصيانة",
  accounts: "قسم الحسابات",
};

export const USER_OFFICE_OPTIONS = [
  { value: "follow_up", label: "مكتب المتابعة" },
  { value: "boq_branch", label: "فرع المقايسات" },
  { value: "battalion", label: "الكتيبة" },
  { value: "brigade_technical_office", label: "المكتب الفني للواء" },
  { value: "projects_deputy_office", label: "مكتب مساعد المدير للمشروعات" },
  { value: "boq_department", label: "قسم المقايسات" },
  { value: "technical_branch", label: "فرع تخصصي" },
  { value: "registration", label: "قسم التسجيل" },
  { value: "booklets", label: "قسم / مجموعة الكراسات" },
  { value: "supply", label: "فرع التموين" },
  { value: "publishing", label: "قسم النشر" },
  { value: "budget", label: "قسم الميزانية" },
  { value: "contracts", label: "قسم العقود" },
  { value: "purchasing", label: "قسم المشتروات" },
  { value: "maintenance", label: "قسم الصيانة" },
  { value: "accounts", label: "قسم الحسابات" },
];

// Authorization Status (Arabic values)
export const AUTHORIZATION_STATUS_MAP = {
  "جارية": "جارية",
  "منتهية": "منتهية",
  "ملغاة": "ملغاة",
};

export const AUTHORIZATION_STATUS_OPTIONS = [
  { value: "جارية", label: "جارية" },
  { value: "منتهية", label: "منتهية" },
  { value: "ملغاة", label: "ملغاة" },
];

// Extract Advances Status (Arabic values)
export const EXTRACT_ADVANCES_STATUS_MAP = {
  "جاري": "جاري",
  "ختامي": "ختامي",
  "اول ختامي": "أول ختامي",
  "تامين نهائي": "تأمين نهائي",
  "سلفة": "سلفة",
};

export const EXTRACT_ADVANCES_STATUS_OPTIONS = [
  { value: "جاري", label: "جاري" },
  { value: "ختامي", label: "ختامي" },
  { value: "اول ختامي", label: "أول ختامي" },
  { value: "تامين نهائي", label: "تأمين نهائي" },
  { value: "سلفة", label: "سلفة" },
];

// Authentication Request Status
export const AUTH_REQUEST_STATUS_MAP = {
  pending: "معلق",
  registered: "مسجل",
  sentToBrigade: "مرسل للكتيبة",
  sentToAdmin: "مرسل للإدارة",
  approved: "معتمد",
  rejected: "مرفوض",
  cancelled: "ملغى",
};

export const AUTH_REQUEST_STATUS_OPTIONS = [
  { value: "pending", label: "معلق" },
  { value: "registered", label: "مسجل" },
  { value: "sentToBrigade", label: "مرسل للكتيبة" },
  { value: "sentToAdmin", label: "مرسل للإدارة" },
  { value: "approved", label: "معتمد" },
  { value: "rejected", label: "مرفوض" },
  { value: "cancelled", label: "ملغى" },
];

// Authentication Request Stage
export const AUTH_REQUEST_STAGE_MAP = {
  1: "المهندس",
  2: "قائد الكتيبة",
  3: "المتابعة",
};

export const AUTH_REQUEST_STAGE_OPTIONS = [
  { value: 1, label: "المهندس" },
  { value: 2, label: "قائد الكتيبة" },
  { value: 3, label: "المتابعة" },
];

// Material Type (Already Arabic, no mapping needed)
export const MATERIAL_TYPE_MAP = {
  "حديد": "حديد",
  "اسمنت": "اسمنت",
  "طوب": "طوب",
  "سيراميك": "سيراميك",
  "خرسانة": "خرسانة",
  "اخشاب": "أخشاب",
  "صحي": "صحي",
  "متنوع": "متنوع",
};

// Boolean status for Company Security Suspension
export const SECURITY_SUSPENSION_MAP = {
  true: "موقوف",
  false: "غير موقوف",
};

export const SECURITY_SUSPENSION_OPTIONS = [
  { value: "true", label: "موقوف" },
  { value: "false", label: "غير موقوف" },
];

// Procurement Status
export const PROCUREMENT_STATUS_MAP = {
  draft: "مسودة",
  works_department_review: "قيد مراجعة قسم الأعمال",
  approved: "معتمد",
  rejected: "مرفوض",
};

export const PROCUREMENT_STATUS_OPTIONS = [
  { value: "draft", label: "مسودة" },
  { value: "works_department_review", label: "قيد مراجعة قسم الأعمال" },
  { value: "approved", label: "معتمد" },
  { value: "rejected", label: "مرفوض" },
];

// Bill of Quantity Status
export const BOQ_STATUS_MAP = {
  REVIEW: "قيد المراجعة",
  RETURNED: "مرجع",
  SUBMITTED: "مقدم",
  REVIEWING: "قيد المراجعة",
};

export const BOQ_STATUS_OPTIONS = [
  { value: "REVIEW", label: "قيد المراجعة" },
  { value: "RETURNED", label: "مرجع" },
  { value: "SUBMITTED", label: "مقدم" },
  { value: "REVIEWING", label: "قيد المراجعة" },
];
