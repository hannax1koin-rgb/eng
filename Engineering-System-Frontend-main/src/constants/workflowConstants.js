export const OFFICE_LABELS = {
  publishing: "مكتب النشر",
  contracts: "مكتب العقود",
  budget: "مكتب الميزانية",
  accounts: "مكتب الحسابات",
  supply: "مكتب التوريدات",
  purchasing: "مكتب المشتروات",
};

export const ENTITY_LABELS = {
  subprocurement: "طلبات التدبير",
  boq: "المقايسات",
  contract: "العقود",
  procurement: "اوامر التوريد",
  extractAdvance: "المستخلصات",
};

export const OFFICE_KEYS = Object.keys(OFFICE_LABELS);
export const ENTITY_TYPES = Object.keys(ENTITY_LABELS);

export const FIELD_TYPES = ["text", "number", "date", "file", "select", "textarea"];
