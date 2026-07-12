import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { workflowApi } from "../../../api/workflowApi";
import { OFFICE_LABELS } from "../../../constants/workflowConstants";

export default function WorkflowDetailPage() {
  const { entityType, entityId } = useParams();
  const navigate = useNavigate();
  const [instance, setInstance] = useState(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await workflowApi.getInstance(entityType, entityId);
      setInstance(data.data);
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر جلب البيانات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [entityType, entityId]);

  const withAction = async (fn, successMessage) => {
    try {
      await fn(entityType, entityId, { notes });
      toast.success(successMessage);
      setNotes("");
      await load();
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر تنفيذ العملية");
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-bold">تفاصيل سير العمل</h1>
      {loading ? <p>جاري التحميل...</p> : null}

      {instance ? (
        <>
          <div className="bg-white border rounded-md p-3 grid md:grid-cols-4 gap-3">
            <div><strong>النوع:</strong> {instance.entityType}</div>
            <div><strong>الكيان:</strong> {instance.entityId}</div>
            <div><strong>المكتب الحالي:</strong> {OFFICE_LABELS[instance.currentOfficeKey] || instance.currentOfficeKey}</div>
            <div><strong>الحالة:</strong> {instance.status}</div>
          </div>

          <div className="bg-white border rounded-md p-3">
            <h2 className="font-semibold mb-2">المسار الزمني</h2>
            <ol className="space-y-2">
              {instance.steps.map((step) => (
                <li key={step.order} className="border rounded p-2">
                  <div className="font-medium">{step.order}. {step.officeName}</div>
                  <div>الحالة: {step.status}</div>
                  <div>البداية: {step.startedAt ? new Date(step.startedAt).toLocaleString("ar-EG") : "-"}</div>
                  <div>الاعتماد: {step.completedAt ? new Date(step.completedAt).toLocaleString("ar-EG") : "-"}</div>
                  <div>البيانات: <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">{JSON.stringify(step.data || {}, null, 2)}</pre></div>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-white border rounded-md p-3 space-y-2">
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border rounded p-2" rows={3} placeholder="ملاحظات الإجراء" />
            <div className="flex gap-2 flex-wrap">
              <button type="button" className="px-3 py-2 rounded bg-green-600 text-white" onClick={() => withAction(workflowApi.advance, "تم التقدم للخطوة التالية")}>تقدم للخطوة التالية</button>
              <button type="button" className="px-3 py-2 rounded bg-amber-500 text-white" onClick={() => withAction(workflowApi.sendBack, "تم إرجاع المعاملة")}>إرجاع للخطوة السابقة</button>
              <button type="button" className="px-3 py-2 rounded bg-red-600 text-white" onClick={() => withAction(workflowApi.reject, "تم رفض المعاملة")}>رفض</button>
              <button type="button" className="px-3 py-2 rounded border" onClick={() => navigate(`/workflow/fill/${entityType}/${entityId}`)}>فتح نموذج تعبئة الخطوة الحالية</button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
