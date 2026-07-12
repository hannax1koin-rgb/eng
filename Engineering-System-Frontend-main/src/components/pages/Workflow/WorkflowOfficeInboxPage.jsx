import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { workflowApi } from "../../../api/workflowApi";
import { OFFICE_KEYS, OFFICE_LABELS } from "../../../constants/workflowConstants";

export default function WorkflowOfficeInboxPage() {
  const [officeKey, setOfficeKey] = useState("publishing");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async (key) => {
    setLoading(true);
    try {
      const { data } = await workflowApi.listByOffice(key, { limit: 100 });
      setItems(data.data || []);
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر تحميل وارد المكتب");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(officeKey);
  }, [officeKey]);

  return (
    <div className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-bold">وارد المكاتب</h1>

      <div className="bg-white border rounded-md p-3 flex gap-2 items-center">
        <label htmlFor="officeKey">المكتب:</label>
        <select id="officeKey" value={officeKey} onChange={(e) => setOfficeKey(e.target.value)} className="border rounded px-2 py-1">
          {OFFICE_KEYS.map((key) => <option key={key} value={key}>{OFFICE_LABELS[key]}</option>)}
        </select>
      </div>

      <div className="bg-white border rounded-md overflow-auto">
        {loading ? <p className="p-4">جاري التحميل...</p> : null}
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 text-right">نوع الكيان</th>
              <th className="p-2 text-right">رقم الكيان</th>
              <th className="p-2 text-right">تاريخ الوصول</th>
              <th className="p-2 text-right">أيام الانتظار</th>
              <th className="p-2 text-right">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={`${item.entityType}-${item.entityId}`} className="border-t">
                <td className="p-2">{item.entityType}</td>
                <td className="p-2">{item.entityId}</td>
                <td className="p-2">{item.arrivedAt ? new Date(item.arrivedAt).toLocaleDateString("ar-EG") : "-"}</td>
                <td className="p-2">{item.daysWaiting ?? 0}</td>
                <td className="p-2">
                  <div className="flex gap-2">
                    <Link to={`/workflow/detail/${item.entityType}/${item.entityId}`} className="px-2 py-1 rounded border">التفاصيل</Link>
                    <Link to={`/workflow/fill/${item.entityType}/${item.entityId}`} className="px-2 py-1 rounded border">فتح النموذج</Link>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-gray-500">لا توجد عناصر حالياً.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
