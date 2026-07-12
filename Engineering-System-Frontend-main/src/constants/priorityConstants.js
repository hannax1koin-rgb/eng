export const PRIORITY_COLORS = {
  BATTALION: { bg: "bg-green-50", text: "text-green-700", border: "border-green-300", label: "أولوية كتيبة", star: "text-green-500" },
  BRIGADE: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-300", label: "أولوية لواء", star: "text-blue-500" },
  OFFICE_MANAGER: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-300", label: "أولوية مدير مكتب", star: "text-orange-500" },
  DEPARTMENT_MANAGER: { bg: "bg-yellow-50", text: "text-yellow-700", border: "border-yellow-300", label: "أولوية مدير", star: "text-yellow-500" },
  ADMINISTRATION: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-300", label: "إدارة", star: "text-purple-500" },
};

const OFFICE_MANAGER_PRIORITY_ROLES = ["Manager", "OFFICE_HEAD"];
const ADMIN_PRIORITY_VIEW_ROLES = ["SUPER_ADMIN", "Admin", "DIRECTOR", "DEPUTY_DIRECTOR"];

// Map organizational unit types (from DB) to priority level names
// DEPARTMENT = battalion-level unit (كتيبة) → green star
// SUB_UNIT   = brigade-level unit (لواء)   → blue star
// MAIN_UNIT  = management (إدارة)           → yellow star
export const UNIT_TYPE_TO_PRIORITY_LEVEL = {
  BATTALION: 'BATTALION',
  BRIGADE: 'BRIGADE',
  DEPARTMENT: 'BATTALION',          // كتيبة → نجمة خضراء
  SUB_UNIT: 'BRIGADE',              // لواء  → نجمة زرقاء
  MAIN_UNIT: 'DEPARTMENT_MANAGER',  // إدارة → نجمة صفراء
  BRANCH_HEAD: 'DEPARTMENT_MANAGER',
  DEPARTMENT_MANAGER: 'DEPARTMENT_MANAGER',
  ADMINISTRATION: 'DEPARTMENT_MANAGER',
};

// Level visibility hierarchy:
// DEPARTMENT (كتيبة) sees 3 stars  → [كتيبة, لواء, إدارة]
// SUB_UNIT  (لواء)   sees 2 stars  → [لواء, إدارة]
// MAIN_UNIT (إدارة)  sees 1 star   → [إدارة]
export const LEVEL_HIERARCHY = {
  BATTALION: ['BATTALION', 'BRIGADE', 'OFFICE_MANAGER', 'DEPARTMENT_MANAGER'],
  DEPARTMENT: ['BATTALION', 'BRIGADE', 'OFFICE_MANAGER', 'DEPARTMENT_MANAGER'],
  BRIGADE: ['BRIGADE', 'OFFICE_MANAGER', 'DEPARTMENT_MANAGER'],
  SUB_UNIT: ['BRIGADE', 'OFFICE_MANAGER', 'DEPARTMENT_MANAGER'],
  BRANCH_HEAD: ['DEPARTMENT_MANAGER'],
  MAIN_UNIT: ['DEPARTMENT_MANAGER'],
  DEPARTMENT_MANAGER: ['DEPARTMENT_MANAGER'],
  ADMINISTRATION: ['DEPARTMENT_MANAGER'],
};

export const getVisiblePriorityLevels = (user) => {
  if (ADMIN_PRIORITY_VIEW_ROLES.includes(user?.role)) return ['DEPARTMENT_MANAGER'];
  const unitType = user?.organizationalUnit?.type;
  if (!unitType) return ['DEPARTMENT_MANAGER'];
  return LEVEL_HIERARCHY[unitType] || ['DEPARTMENT_MANAGER'];
};

export const getUserPriorityLevel = (user) => {
  if (ADMIN_PRIORITY_VIEW_ROLES.includes(user?.role)) return "DEPARTMENT_MANAGER";
  if (OFFICE_MANAGER_PRIORITY_ROLES.includes(user?.role)) return "OFFICE_MANAGER";

  if (user?.organizationalUnit?.type) {
    return UNIT_TYPE_TO_PRIORITY_LEVEL[user.organizationalUnit.type] || null;
  }
  return null;
};

export const canUserAddPriority = (user) => {
  if (!user) return false;
  const allowedRoles = ["SUPER_ADMIN", "Admin", "DIRECTOR", "DEPUTY_DIRECTOR", ...OFFICE_MANAGER_PRIORITY_ROLES];
  if (allowedRoles.includes(user.role)) return true;
  return !!getUserPriorityLevel(user);
};
