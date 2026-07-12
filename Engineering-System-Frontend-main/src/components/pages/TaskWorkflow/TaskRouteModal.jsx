import React, { useState } from "react";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import { toast } from "react-hot-toast";
import api from "../../../api/axiosInstance";

const DOCUMENT_TYPES = [
  { value: "Contract", label: "عقود", endpoint: "/contracts" },
  { value: "ExtractAdvance", label: "مستخلصات", endpoint: "/extract-advances" },
  { value: "BillOfQuantities", label: "مقايسات", endpoint: "/bill-of-quantitie" },
  { value: "Subprocurement", label: "طلبات تدبير", endpoint: "/subprocurements" },
  { value: "Procurement", label: "أوامر توريد", endpoint: "/procurements" },
];

const OFFICE_OPTIONS = [
  { value: "follow_up", label: "مكتب المتابعة" },
  { value: "boq_branch", label: "فرع المقايسات" },
  { value: "publishing", label: "مكتب النشر" },
  { value: "contracts", label: "مكتب العقود" },
  { value: "supplies", label: "مكتب التوريدات" },
  { value: "purchasing", label: "مكتب المشتروات" },
  { value: "maintenance", label: "مكتب الصيانة" },
  { value: "budget", label: "مكتب الميزانية" },
  { value: "accounts", label: "مكتب الحسابات" },
];

export default function TaskRouteModal({ isOpen, onClose, onSave }) {
  const [taskTitle, setTaskTitle] = useState("");
  const [description, setDescription] = useState("");
  const [route, setRoute] = useState([]);
  const [relatedDocumentType, setRelatedDocumentType] = useState("");
  const [relatedDocumentId, setRelatedDocumentId] = useState("");
  const [documentsList, setDocumentsList] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);

  const fetchDocuments = async (typeValue) => {
    if (!typeValue) {
      setDocumentsList([]);
      return;
    }
    const typeInfo = DOCUMENT_TYPES.find(t => t.value === typeValue);
    if (!typeInfo) return;

    try {
      setIsLoadingDocs(true);
      const res = await api.get(typeInfo.endpoint);
      const docs = res.data?.data?.docs || res.data?.data || [];
      setDocumentsList(docs);
    } catch (err) {
      toast.error("فشل في جلب المستندات");
      setDocumentsList([]);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const handleTypeChange = (e) => {
    const val = e.target.value;
    setRelatedDocumentType(val);
    setRelatedDocumentId("");
    fetchDocuments(val);
  };

  if (!isOpen) return null;

  const handleAddOffice = (officeKey) => {
    if (!officeKey) return;
    const officeName = OFFICE_OPTIONS.find((o) => o.value === officeKey)?.label;
    setRoute([
      ...route,
      {
        officeKey,
        officeName,
        order: route.length + 1,
      },
    ]);
  };

  const handleRemoveOffice = (index) => {
    const newRoute = route.filter((_, i) => i !== index).map((step, i) => ({
      ...step,
      order: i + 1,
    }));
    setRoute(newRoute);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      return toast.error("يرجى إدخال عنوان المهمة");
    }
    if (route.length === 0) {
      return toast.error("يرجى إضافة مكتب واحد على الأقل للمسار");
    }

    const payload = {
      taskTitle,
      description,
      route,
      relatedDocumentType: relatedDocumentType || undefined,
      relatedDocumentId: relatedDocumentId || undefined,
      isTemplate: !!(relatedDocumentType && !relatedDocumentId)
    };

    onSave(payload);
    setTaskTitle("");
    setDescription("");
    setRoute([]);
    setRelatedDocumentType("");
    setRelatedDocumentId("");
    setDocumentsList([]);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.5)",
        padding: "1rem",
      }}
    >
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "0.5rem",
          boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
          width: "100%",
          maxWidth: "42rem",
          display: "flex",
          flexDirection: "column",
          maxHeight: "90vh",
        }}
      >
        {/* Fixed header */}
        <div style={{ padding: "1.5rem 1.5rem 0.75rem", flexShrink: 0, borderBottom: "1px solid #e5e7eb" }}>
          <h2 className="text-xl font-bold">إنشاء مسار سير عمل جديد</h2>
        </div>

        {/* Scrollable body */}
        <div style={{ overflowY: "auto", flex: 1, padding: "1rem 1.5rem" }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">عنوان المهمة</label>
              <Input
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="أدخل عنوان المهمة"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الوصف (اختياري)</label>
              <textarea
                className="w-full border rounded-md p-2"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="وصف المهمة"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">نوع المستند (اختياري)</label>
                <select
                  className="w-full border rounded-md p-2"
                  value={relatedDocumentType}
                  onChange={handleTypeChange}
                >
                  <option value="">لا يوجد مستند مرتبط</option>
                  {DOCUMENT_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">المستند (اختياري)</label>
                <select
                  className="w-full border rounded-md p-2"
                  value={relatedDocumentId}
                  onChange={(e) => setRelatedDocumentId(e.target.value)}
                  disabled={!relatedDocumentType || isLoadingDocs}
                >
                  <option value="">{isLoadingDocs ? "جاري التحميل..." : "كل المستندات (قالب)"}</option>
                  {documentsList.map(doc => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name || doc.projectName || doc.projectCode || "مستند بدون اسم"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border p-4 rounded-md bg-gray-50">
              <h3 className="font-semibold mb-2">تحديد مسار المكاتب</h3>
              <div className="flex gap-2 mb-4">
                <select
                  id="office-select"
                  className="flex-1 border rounded-md p-2"
                  defaultValue=""
                >
                  <option value="" disabled>اختر المكتب...</option>
                  {OFFICE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  onClick={() => {
                    const select = document.getElementById("office-select");
                    handleAddOffice(select.value);
                    select.value = "";
                  }}
                >
                  إضافة للمسار
                </Button>
              </div>

              {route.length > 0 ? (
                <ul className="space-y-2">
                  {route.map((step, index) => (
                    <li key={index} className="flex items-center justify-between bg-white p-2 border rounded-md">
                      <span>
                        {step.order}. {step.officeName}
                      </span>
                      <button
                        type="button"
                        className="text-red-500 text-sm font-bold hover:underline"
                        onClick={() => handleRemoveOffice(index)}
                      >
                        إزالة
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500 text-center py-2">لا توجد مكاتب في المسار حالياً</p>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6 pb-2">
              <Button variant="danger" type="button" onClick={onClose}>
                إلغاء
              </Button>
              <Button variant="primary" type="submit">
                حفظ سير العمل
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
