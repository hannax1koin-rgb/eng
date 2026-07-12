import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import Forbidden from "../Forbidden/Forbidden";
import Button from "../../ui/Button/Button";

const STORAGE_KEY = "superAdminEditMode.config.ar.v2";
const MODE_KEY = "superAdminEditMode.active.ar.v2";

const PAGE_OPTIONS = [
  { value: "/projects", label: "المشروعات" },
  { value: "/contracts", label: "العقود" },
  { value: "/materials", label: "المواد" },
  { value: "/procurements", label: "المشتريات" },
  { value: "/reports", label: "التقارير" },
  { value: "/users", label: "المستخدمون" },
  { value: "/super-admin-edit-mode", label: "وضع تعديل المشرف العام" },
];

const ELEMENT_TYPES = [
  { value: "button", label: "زر" },
  { value: "label", label: "عنوان" },
  { value: "input", label: "حقل إدخال" },
  { value: "select", label: "قائمة منسدلة" },
  { value: "table", label: "جدول" },
  { value: "table-cell", label: "خلية جدول" },
  { value: "card", label: "بطاقة" },
  { value: "link", label: "رابط" },
  { value: "report", label: "تقرير" },
  { value: "other", label: "أخرى" },
];

const DATA_SOURCES = [
  { value: "api", label: "واجهة API" },
  { value: "redux", label: "Redux Store" },
  { value: "local-storage", label: "Local Storage" },
  { value: "computed", label: "قيمة محسوبة" },
  { value: "manual", label: "إدخال يدوي" },
];

const EXPORT_FORMATS = [
  { value: "none", label: "بدون" },
  { value: "word", label: "Word" },
  { value: "excel", label: "Excel" },
  { value: "pdf", label: "PDF" },
  { value: "csv", label: "CSV" },
];

const PAGE_ELEMENT_MAP = {
  "/projects": ["project_name", "project_owner", "project_status", "project_budget"],
  "/contracts": ["contract_number", "contract_type", "contract_value", "contract_company"],
  "/materials": ["material_name", "material_quantity", "material_category"],
  "/procurements": ["procurement_title", "procurement_method", "procurement_amount"],
  "/reports": ["report_name", "report_period", "report_type"],
  "/users": ["user_name", "user_role", "user_status"],
  "/super-admin-edit-mode": ["mode_switch", "rule_table", "save_button"],
};

const SMART_TEMPLATES = {
  button: {
    purpose: "ينفذ إجراءً مباشراً للمستخدم بعد التحقق من الصلاحيات.",
    operations: "تحقق صلاحية المستخدم → تأكيد العملية → تنفيذ الطلب.",
  },
  input: {
    purpose: "يجمع البيانات من المستخدم مع تحقق فوري من صحة القيمة.",
    operations: "تنسيق القيمة العربية والإنجليزية → تحقق من الحقول المطلوبة.",
  },
  select: {
    purpose: "يعرض خيارات جاهزة لتقليل أخطاء الإدخال اليدوي.",
    operations: "تحميل الخيارات من المصدر المحدد → اختيار افتراضي ذكي حسب الصفحة.",
  },
  table: {
    purpose: "يعرض البيانات بطريقة منظمة مع إمكانية الفرز والتصفية.",
    operations: "تصفية حسب الصفحة → ترتيب تنازلي حسب آخر تحديث.",
  },
  report: {
    purpose: "يجهز بيانات قابلة للتصدير للطباعة أو المشاركة.",
    operations: "تجميع البيانات الأساسية → تطبيق القالب → تصدير.",
  },
};

const DEFAULT_FORM = {
  page: PAGE_OPTIONS[0].value,
  elementType: ELEMENT_TYPES[0].value,
  elementKey: PAGE_ELEMENT_MAP[PAGE_OPTIONS[0].value][0],
  label: "",
  purpose: "",
  dataSource: DATA_SOURCES[0].value,
  dataPath: "",
  operations: "",
  exportFormat: EXPORT_FORMATS[0].value,
  exportTemplate: "",
};

const buildId = () => `cfg_ar_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const buildRuleKey = (rule) =>
  `${(rule.page || "").trim().toLowerCase()}::${(rule.elementType || "").trim().toLowerCase()}::${(rule.elementKey || "")
    .trim()
    .toLowerCase()}`;

const normalizeConfigs = (items) => {
  const map = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const key = buildRuleKey(item);
    if (!key) return;

    const previous = map.get(key);
    const previousTime = previous?.updatedAt ? new Date(previous.updatedAt).getTime() : 0;
    const currentTime = item?.updatedAt ? new Date(item.updatedAt).getTime() : 0;

    if (!previous || currentTime >= previousTime) {
      map.set(key, item);
    }
  });

  return [...map.values()].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
};

export default function SuperAdminEditModeArabic() {
  const { user } = useSelector((state) => state.auth);

  const [isEditModeActive, setIsEditModeActive] = useState(localStorage.getItem(MODE_KEY) === "true");
  const [configs, setConfigs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return normalizeConfigs(parsed);
    } catch {
      return [];
    }
  });
  const [form, setForm] = useState(DEFAULT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");

  const elementOptions = useMemo(() => PAGE_ELEMENT_MAP[form.page] || [], [form.page]);

  if (user?.role !== "SUPER_ADMIN") {
    return <Forbidden />;
  }

  const persistConfigs = (nextConfigs) => {
    const normalized = normalizeConfigs(nextConfigs);
    setConfigs(normalized);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  };

  const resetForm = () => {
    const firstPage = PAGE_OPTIONS[0].value;
    setForm({
      ...DEFAULT_FORM,
      page: firstPage,
      elementKey: PAGE_ELEMENT_MAP[firstPage][0],
    });
    setEditingId(null);
  };

  const applySmartTemplate = () => {
    const template = SMART_TEMPLATES[form.elementType];
    if (!template) {
      setStatusMessage("لا يوجد قالب ذكي لهذا النوع حالياً.");
      return;
    }

    setForm((prev) => ({
      ...prev,
      purpose: prev.purpose || template.purpose,
      operations: prev.operations || template.operations,
    }));
    setStatusMessage("تم تطبيق الاقتراح الذكي بنجاح.");
  };

  const submitForm = (event) => {
    event.preventDefault();
    const payload = { id: editingId || buildId(), ...form, updatedAt: new Date().toISOString() };
    const payloadRuleKey = buildRuleKey(payload);

    if (editingId) {
      persistConfigs(configs.map((item) => (item.id === editingId ? payload : item)));
      setStatusMessage("تم تحديث القاعدة بنجاح.");
    } else {
      const duplicateIndex = configs.findIndex((item) => buildRuleKey(item) === payloadRuleKey);

      if (duplicateIndex >= 0) {
        const next = [...configs];
        next[duplicateIndex] = { ...payload, id: next[duplicateIndex].id };
        persistConfigs(next);
        setStatusMessage("تم استبدال القاعدة الحالية لنفس الصفحة والعنصر.");
      } else {
        persistConfigs([payload, ...configs]);
        setStatusMessage("تمت إضافة قاعدة جديدة.");
      }
    }

    resetForm();
  };

  const toggleMode = () => {
    const next = !isEditModeActive;
    setIsEditModeActive(next);
    localStorage.setItem(MODE_KEY, String(next));
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      page: item.page || PAGE_OPTIONS[0].value,
      elementType: item.elementType || ELEMENT_TYPES[0].value,
      elementKey: item.elementKey || "",
      label: item.label || "",
      purpose: item.purpose || "",
      dataSource: item.dataSource || DATA_SOURCES[0].value,
      dataPath: item.dataPath || "",
      operations: item.operations || "",
      exportFormat: item.exportFormat || EXPORT_FORMATS[0].value,
      exportTemplate: item.exportTemplate || "",
    });
  };

  const removeConfig = (id) => {
    persistConfigs(configs.filter((item) => item.id !== id));
    setStatusMessage("تم حذف القاعدة.");
    if (editingId === id) resetForm();
  };

  const handlePageChange = (value) => {
    const options = PAGE_ELEMENT_MAP[value] || [];
    setForm((prev) => ({
      ...prev,
      page: value,
      elementKey: options[0] || "",
    }));
  };

  return (
    <section className="space-y-6" dir="rtl">
      <div className="flex flex-col gap-2 text-right">
        <h1 className="text-2xl font-bold">وضع تعديل المشرف العام - النسخة الذكية</h1>
        <p className="text-sm opacity-80">
          نسخة جديدة بالكامل باللغة العربية مع قوائم منسدلة ذكية لاختيار الصفحة ونوع العنصر ومصدر البيانات وتصدير
          القوالب.
        </p>
      </div>

      <div className="rounded-xl border border-base-300 p-4 bg-base-100">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="text-right">
            <h2 className="font-semibold">حالة الوضع</h2>
            <p className="text-sm opacity-80">
              {isEditModeActive
                ? "مفعل: يمكن للمشرف العام إدارة بيانات سلوك الحقول."
                : "معطل: البيانات محفوظة لكن وضع التعديل غير مفعل."}
            </p>
          </div>
          <Button onClick={toggleMode}>{isEditModeActive ? "تعطيل الوضع" : "تفعيل الوضع"}</Button>
        </div>
      </div>

      <form onSubmit={submitForm} className="rounded-xl border border-base-300 p-4 bg-base-100 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h2 className="font-semibold text-right">{editingId ? "تحديث قاعدة" : "إضافة قاعدة"}</h2>
          <Button type="button" onClick={applySmartTemplate}>
            تطبيق اقتراح ذكي
          </Button>
        </div>

        {statusMessage && <p className="text-sm text-success text-right">{statusMessage}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <select
            className="select select-bordered w-full"
            value={form.page}
            onChange={(e) => handlePageChange(e.target.value)}
          >
            {PAGE_OPTIONS.map((page) => (
              <option key={page.value} value={page.value}>
                {page.label}
              </option>
            ))}
          </select>

          <select
            className="select select-bordered w-full"
            value={form.elementType}
            onChange={(e) => setForm((prev) => ({ ...prev, elementType: e.target.value }))}
          >
            {ELEMENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>

          <select
            className="select select-bordered w-full"
            value={form.elementKey}
            onChange={(e) => setForm((prev) => ({ ...prev, elementKey: e.target.value }))}
            required
          >
            {elementOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          <input
            className="input input-bordered w-full"
            placeholder="اسم العرض باللغة العربية"
            value={form.label}
            onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
            required
          />
        </div>

        <textarea
          className="textarea textarea-bordered w-full min-h-20"
          placeholder="وصف الهدف والسلوك المتوقع للحقل"
          value={form.purpose}
          onChange={(e) => setForm((prev) => ({ ...prev, purpose: e.target.value }))}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <select
            className="select select-bordered w-full"
            value={form.dataSource}
            onChange={(e) => setForm((prev) => ({ ...prev, dataSource: e.target.value }))}
          >
            {DATA_SOURCES.map((source) => (
              <option key={source.value} value={source.value}>
                {source.label}
              </option>
            ))}
          </select>

          <input
            className="input input-bordered w-full"
            placeholder="مسار البيانات (مثال: response.data.items)"
            value={form.dataPath}
            onChange={(e) => setForm((prev) => ({ ...prev, dataPath: e.target.value }))}
          />
        </div>

        <textarea
          className="textarea textarea-bordered w-full min-h-20"
          placeholder="عمليات التحويل أو المعادلات"
          value={form.operations}
          onChange={(e) => setForm((prev) => ({ ...prev, operations: e.target.value }))}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <select
            className="select select-bordered w-full"
            value={form.exportFormat}
            onChange={(e) => setForm((prev) => ({ ...prev, exportFormat: e.target.value }))}
          >
            {EXPORT_FORMATS.map((format) => (
              <option key={format.value} value={format.value}>
                {format.label}
              </option>
            ))}
          </select>

          <textarea
            className="textarea textarea-bordered w-full min-h-20"
            placeholder="قالب التصدير والنصوص البديلة"
            value={form.exportTemplate}
            onChange={(e) => setForm((prev) => ({ ...prev, exportTemplate: e.target.value }))}
          />
        </div>

        <div className="flex gap-2 justify-end">
          <Button type="submit">{editingId ? "حفظ التعديلات" : "إضافة القاعدة"}</Button>
          {editingId && (
            <Button type="button" onClick={resetForm}>
              إلغاء
            </Button>
          )}
        </div>
      </form>

      <div className="rounded-xl border border-base-300 p-4 bg-base-100">
        <h2 className="font-semibold mb-3 text-right">القواعد المعرفة ({configs.length})</h2>
        <div className="overflow-auto">
          <table className="table table-zebra w-full text-sm">
            <thead>
              <tr>
                <th>الصفحة</th>
                <th>نوع العنصر</th>
                <th>مفتاح العنصر</th>
                <th>مصدر البيانات</th>
                <th>التصدير</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {configs.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center opacity-60 py-6">
                    لا توجد قواعد حتى الآن.
                  </td>
                </tr>
              )}
              {configs.map((item) => (
                <tr key={item.id}>
                  <td>{item.page}</td>
                  <td>{item.elementType}</td>
                  <td>{item.elementKey}</td>
                  <td>{item.dataSource || "-"}</td>
                  <td>{item.exportFormat || "none"}</td>
                  <td className="flex gap-2">
                    <button className="btn btn-xs" onClick={() => startEdit(item)} type="button">
                      تعديل
                    </button>
                    <button className="btn btn-xs btn-error text-white" onClick={() => removeConfig(item.id)} type="button">
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
