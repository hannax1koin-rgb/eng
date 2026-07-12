export const URGENT_STAR_LEVELS = {
  BATTALION: "BATTALION",
  BRIGADE: "BRIGADE",
  BRANCH_DIRECTOR: "BRANCH_DIRECTOR",
  MANAGEMENT_DIRECTOR: "MANAGEMENT_DIRECTOR",
  ADMINISTRATION: "ADMINISTRATION",
};

export const URGENT_STAR_COLORS = {
  BATTALION: "text-green-500",
  BRIGADE: "text-blue-500",
  BRANCH_DIRECTOR: "text-red-500",
  MANAGEMENT_DIRECTOR: "text-yellow-400",
  ADMINISTRATION: "text-purple-500",
};

export const URGENT_STAR_LABELS = {
  BATTALION: "أولوية كتيبة",
  BRIGADE: "أولوية لواء",
  BRANCH_DIRECTOR: "أولوية رئيس الفرع",
  MANAGEMENT_DIRECTOR: "أولوية مدير الإدارة",
  ADMINISTRATION: "إدارة",
};

const ADMIN_ROLES = new Set(["SUPER_ADMIN", "Admin"]);

export const getUrgentStarLevel = (user) => {
  if (!user) return null;
  if (user.role === "ADMINISTRATION") return URGENT_STAR_LEVELS.ADMINISTRATION;
  if (user.role === "DIRECTOR") return URGENT_STAR_LEVELS.MANAGEMENT_DIRECTOR;
  if (user.role === "DEPUTY_DIRECTOR") return URGENT_STAR_LEVELS.BRANCH_DIRECTOR;

  const unitType = user.organizationalUnit?.type;
  if (unitType === "DEPARTMENT" || unitType === "BATTALION") return URGENT_STAR_LEVELS.BATTALION;
  if (unitType === "SUB_UNIT" || unitType === "BRIGADE") return URGENT_STAR_LEVELS.BRIGADE;

  return null;
};

export const getUrgentStarColorClass = (user, fallback = "text-amber-500") => {
  const level = getUrgentStarLevel(user);
  return URGENT_STAR_COLORS[level] || fallback;
};

export const getVisibleUrgentStarLevels = (user) => {
  if (!user) return [];
  if (ADMIN_ROLES.has(user.role) || user.role === "ADMINISTRATION") {
    return Object.values(URGENT_STAR_LEVELS);
  }

  const level = getUrgentStarLevel(user);
  if (level === URGENT_STAR_LEVELS.BATTALION) return Object.values(URGENT_STAR_LEVELS);
  if (level === URGENT_STAR_LEVELS.BRIGADE) {
    return [
      URGENT_STAR_LEVELS.BRIGADE,
      URGENT_STAR_LEVELS.BRANCH_DIRECTOR,
      URGENT_STAR_LEVELS.MANAGEMENT_DIRECTOR,
      URGENT_STAR_LEVELS.ADMINISTRATION,
    ];
  }
  if (level === URGENT_STAR_LEVELS.BRANCH_DIRECTOR) {
    return [
      URGENT_STAR_LEVELS.BRANCH_DIRECTOR,
      URGENT_STAR_LEVELS.MANAGEMENT_DIRECTOR,
      URGENT_STAR_LEVELS.ADMINISTRATION,
    ];
  }
  if (level === URGENT_STAR_LEVELS.MANAGEMENT_DIRECTOR) {
    return [URGENT_STAR_LEVELS.MANAGEMENT_DIRECTOR, URGENT_STAR_LEVELS.ADMINISTRATION];
  }

  return level ? [level] : [];
};

const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

export const formatUrgentStarTooltip = (star) => {
  const parts = [
    star?.label || URGENT_STAR_LABELS[star?.level] || "نجمة عاجلة",
    star?.userName ? `المستخدم: ${star.userName}` : "",
    star?.organizationalUnitName ? `الوحدة: ${star.organizationalUnitName}` : "",
    star?.createdAt ? `التاريخ: ${formatDateTime(star.createdAt)}` : "",
  ];

  return parts.filter(Boolean).join("\n");
};
