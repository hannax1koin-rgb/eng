import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { workflowApi } from "../../../api/workflowApi";
import { ENTITY_LABELS, ENTITY_TYPES, FIELD_TYPES, OFFICE_KEYS, OFFICE_LABELS } from "../../../constants/workflowConstants";

const emptyField = {
  key: "",
  label: "",
  type: "text",
  required: false,
  options: [],
};

export default function WorkflowConfigPage() {
  const [entityType, setEntityType] = useState(ENTITY_TYPES[0]);
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(false);

  const orderedSteps = useMemo(() => [...steps].sort((a, b) => a.order - b.order), [steps]);

  const normalizeOrders = (items) => items.map((step, index) => ({ ...step, order: index + 1 }));

  const loadConfig = async (type) => {
    setLoading(true);
    try {
      const { data } = await workflowApi.getConfig(type);
      setSteps(normalizeOrders(data.data.steps || []));
    } catch (_error) {
      setSteps([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig(entityType);
  }, [entityType]);

  const persistSteps = async (nextSteps) => {
    const payload = normalizeOrders(nextSteps).map((step) => ({
      ...step,
      officeName: OFFICE_LABELS[step.officeKey],
    }));

    try {
      await workflowApi.patchSteps(entityType, payload);
    } catch (error) {
      if (error?.response?.status === 404) {
        await workflowApi.createConfig({ entityType, steps: payload });
      } else {
        throw error;
      }
    }
    setSteps(payload);
  };

  const addStep = () => {
    const usedOffices = new Set(orderedSteps.map((s) => s.officeKey));
    const candidate = OFFICE_KEYS.find((k) => !usedOffices.has(k)) || OFFICE_KEYS[0];
    setSteps(normalizeOrders([...orderedSteps, { order: orderedSteps.length + 1, officeKey: candidate, officeName: OFFICE_LABELS[candidate], isActive: true, fields: [] }]));
  };

  const removeStep = (order) => {
    setSteps(normalizeOrders(orderedSteps.filter((s) => s.order !== order)));
  };

  const moveStep = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= orderedSteps.length) return;
    const next = [...orderedSteps];
    [next[index], next[target]] = [next[target], next[index]];
    setSteps(normalizeOrders(next));
  };

  const updateStep = (index, patch) => {
    const next = [...orderedSteps];
    next[index] = {
      ...next[index],
      ...patch,
      officeName: OFFICE_LABELS[patch.officeKey || next[index].officeKey],
    };
    setSteps(normalizeOrders(next));
  };

  const addField = (stepIndex) => {
    const next = [...orderedSteps];
    next[stepIndex].fields = [...(next[stepIndex].fields || []), { ...emptyField }];
    setSteps(next);
  };

  const updateField = (stepIndex, fieldIndex, patch) => {
    const next = [...orderedSteps];
    const prevField = next[stepIndex].fields[fieldIndex];
    next[stepIndex].fields[fieldIndex] = { ...prevField, ...patch };
    setSteps(next);
  };

  const removeField = (stepIndex, fieldIndex) => {
    const next = [...orderedSteps];
    next[stepIndex].fields = next[stepIndex].fields.filter((_, i) => i !== fieldIndex);
    setSteps(next);
  };

  const save = async () => {
    try {
      await persistSteps(orderedSteps);
      for (const step of orderedSteps) {
        await workflowApi.updateStepFields(entityType, step.order, (step.fields || []).map((field) => ({
          ...field,
          options: typeof field.options === "string" ? field.options.split(",").map((v) => v.trim()).filter(Boolean) : (field.options || []),
        })));
      }
      toast.success("تم حفظ إعدادات سير العمل بنجاح");
      await loadConfig(entityType);
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر حفظ الإعدادات");
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-bold">إدارة إعدادات سير العمل</h1>
      <div className="flex flex-wrap gap-2">
        {ENTITY_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setEntityType(type)}
            className={`px-3 py-2 rounded-md border ${entityType === type ? "bg-primary text-white" : "bg-white"}`}
          >
            {ENTITY_LABELS[type]}
          </button>
        ))}
      </div>

      <div className="bg-white p-4 rounded-lg border space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">الخطوات الحالية</h2>
          <button type="button" className="px-3 py-2 rounded-md bg-primary text-white" onClick={addStep}>إضافة مكتب</button>
        </div>

        {loading ? <p>جاري التحميل...</p> : orderedSteps.length === 0 ? <p>لا يوجد خطوات معرفة لهذا النوع.</p> : null}

        {orderedSteps.map((step, index) => (
          <div key={step.order} className="border rounded-md p-3 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">خطوة {step.order}</span>
              <select
                value={step.officeKey}
                onChange={(e) => updateStep(index, { officeKey: e.target.value })}
                className="border rounded px-2 py-1"
              >
                {OFFICE_KEYS.map((key) => <option key={key} value={key}>{OFFICE_LABELS[key]}</option>)}
              </select>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={step.isActive !== false}
                  onChange={(e) => updateStep(index, { isActive: e.target.checked })}
                />
                مفعل
              </label>
              <button type="button" onClick={() => moveStep(index, -1)} className="px-2 py-1 border rounded">⬆</button>
              <button type="button" onClick={() => moveStep(index, 1)} className="px-2 py-1 border rounded">⬇</button>
              <button type="button" onClick={() => removeStep(step.order)} className="px-2 py-1 border rounded text-red-600">حذف</button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">حقول المكتب</h3>
                <button type="button" className="px-2 py-1 border rounded" onClick={() => addField(index)}>إضافة حقل</button>
              </div>
              {(step.fields || []).map((field, fieldIndex) => (
                <div key={`${step.order}-${fieldIndex}`} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
                  <input value={field.key} onChange={(e) => updateField(index, fieldIndex, { key: e.target.value })} placeholder="key" className="border rounded px-2 py-1" />
                  <input value={field.label} onChange={(e) => updateField(index, fieldIndex, { label: e.target.value })} placeholder="اسم الحقل" className="border rounded px-2 py-1" />
                  <select value={field.type} onChange={(e) => updateField(index, fieldIndex, { type: e.target.value })} className="border rounded px-2 py-1">
                    {FIELD_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={Boolean(field.required)} onChange={(e) => updateField(index, fieldIndex, { required: e.target.checked })} />
                    إلزامي
                  </label>
                  <input
                    value={Array.isArray(field.options) ? field.options.join(",") : (field.options || "")}
                    onChange={(e) => updateField(index, fieldIndex, { options: e.target.value })}
                    placeholder="خيارات (مفصولة بفاصلة)"
                    className="border rounded px-2 py-1"
                  />
                  <button type="button" onClick={() => removeField(index, fieldIndex)} className="px-2 py-1 border rounded text-red-600">حذف</button>
                </div>
              ))}
            </div>
          </div>
        ))}

        <button type="button" onClick={save} className="px-4 py-2 rounded-md bg-green-600 text-white">حفظ الإعدادات</button>
      </div>
    </div>
  );
}
