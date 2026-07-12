const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const toEnglishDigits = (value) =>
  String(value ?? "").replace(/[٠-٩]/g, (digit) => String(ARABIC_INDIC_DIGITS.indexOf(digit)));

const DEVICE_ID_KEY = "table_pref_device_id";

const generateDeviceId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `device_${Math.random().toString(36).slice(2)}_${Date.now()}`;
};

const getDeviceId = () => {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const created = generateDeviceId();
    localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return "device";
  }
};

export const resolveUserOrDeviceId = () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return getDeviceId();
    const payload = token.split(".")[1];
    if (!payload) return getDeviceId();
    const decodedPayload = JSON.parse(atob(payload));
    return (
      decodedPayload?._id
      || decodedPayload?.id
      || decodedPayload?.userId
      || decodedPayload?.sub
      || getDeviceId()
    );
  } catch {
    return getDeviceId();
  }
};

export const buildColumnPreferenceKey = ({ routeSlug, tableName = "main", identity }) => {
  const safeRouteSlug = String(routeSlug || "unknown_route")
    .replace(/^\/+/, "")
    .replace(/\//g, "_")
    .replace(/[^a-zA-Z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .toLowerCase();

  return `column_pref_${safeRouteSlug}_${tableName}_${identity || resolveUserOrDeviceId()}`;
};
