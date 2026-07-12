import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { workflowApi } from "../../../api/workflowApi";

const buildInitialValues = (fields = [], current = {}) => {
  const state = {};
  fields.forEach((field) => {
    state[field.key] = current?.[field.key] ?? "";
  });
  return state;
};

export default function WorkflowFillPage() {
  const { entityType, entityId } = useParams();
  const [instance, setInstance] = useState(null);
  const [config, setConfig] = useState(null);
  const [values, setValues] = useState({});
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState({});

  const load = async () => {
    try {
      const [{ data: instanceRes }, { data: configRes }] = await Promise.all([
        workflowApi.getInstance(entityType, entityId),
        workflowApi.getConfig(entityType),
      ]);
      const currentInstance = instanceRes.data;
      const currentStep = currentInstance.steps.find((s) => s.order === currentInstance.currentStepOrder);
      const currentConfigStep = (configRes.data.steps || []).find((s) => s.order === currentInstance.currentStepOrder);

      setInstance(currentInstance);
      setConfig(configRes.data);
      setNotes(currentStep?.notes || "");
      setValues(buildInitialValues(currentConfigStep?.fields || [], currentStep?.data || {}));
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر تحميل نموذج الخطوة");
    }
  };

  useEffect(() => {
    load();
  }, [entityType, entityId]);

  const currentConfigStep = useMemo(() => {
    if (!instance || !config) return null;
    return (config.steps || []).find((s) => s.order === instance.currentStepOrder);
  }, [instance, config]);

  const setFieldValue = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const renderField = (field) => {
    const common = {
      className: "w-full border rounded p-2",
      value: values[field.key] ?? "",
      onChange: (e) => setFieldValue(field.key, e.target.value),
    };

    switch (field.type) {
      case "textarea":
        return <textarea {...common} rows={3} />;
      case "select":
        return (
          <select {...common}>
            <option value="">اختر</option>
            {(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        );
      case "number":
        return <input type="number" {...common} />;
      case "date":
        return <input type="date" {...common} />;
      case "file":
        return <input type="file" className="w-full border rounded p-2" onChange={(e) => setFiles((prev) => ({ ...prev, [field.key]: e.target.files?.[0] || null }))} />;
      default:
        return <input type="text" {...common} />;
    }
  };

  const save = async (submitFinal = false) => {
    if (!instance) return;

    try {
      const fd = new FormData();
      fd.append("notes", notes);
      fd.append("data", JSON.stringify(values));

      Object.values(files).forEach((file) => {
        if (file) fd.append("attachments", file);
      });

      await workflowApi.saveStepData(entityType, entityId, instance.currentStepOrder, fd);

      if (submitFinal) {
        await workflowApi.advance(entityType, entityId, { notes });
        toast.success("تم حفظ البيانات واعتماد الخطوة");
      } else {
        toast.success("تم حفظ البيانات كمسودة");
      }

      await load();
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر حفظ البيانات");
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-bold">نموذج تعبئة خطوة سير العمل</h1>

      {instance && currentConfigStep ? (
        <div className="bg-white border rounded-md p-4 space-y-3">
          <div className="grid md:grid-cols-3 gap-3">
            <div><strong>النوع:</strong> {instance.entityType}</div>
            <div><strong>الكيان:</strong> {instance.entityId}</div>
            <div><strong>الخطوة الحالية:</strong> {currentConfigStep.officeName}</div>
          </div>

          {(currentConfigStep.fields || []).map((field) => (
            <div key={field.key}>
              <label className="block mb-1 font-medium">{field.label} {field.required ? "*" : ""}</label>
              {renderField(field)}
            </div>
          ))}

          <div>
            <label className="block mb-1 font-medium">ملاحظات</label>
            <textarea className="w-full border rounded p-2" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <button type="button" className="px-3 py-2 rounded border" onClick={() => save(false)}>حفظ مسودة</button>
            <button type="button" className="px-3 py-2 rounded bg-green-600 text-white" onClick={() => save(true)}>اعتماد وإرسال للخطوة التالية</button>
          </div>
        </div>
      ) : (
        <p>جاري التحميل...</p>
      )}
    </div>
  );
}
