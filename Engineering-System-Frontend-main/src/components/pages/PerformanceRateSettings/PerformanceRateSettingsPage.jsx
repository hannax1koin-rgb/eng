import React, { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HiPlus, HiTrash, HiChevronDown, HiChevronLeft } from "react-icons/hi2";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import {
  getOfficeSubCompletionSetting,
  updateOfficeSubCompletionSetting,
} from "../../../api/officeSubCompletionSettingsAPI";

const emptyType = () => ({ label: "", points: 0, penalty: 0, isActive: true });

const OFFICE_KEY_MAP = {
  "مكتب الحسابات": "accounts",
  "مكتب المشتريات": "purchasing",
  "مكتب العقود": "contracts",
  "مكتب الميزانية": "budget",
  "مكتب التوريدات": "supplies",
  "مكتب المتابعة": "follow_up",
  "مكتب الصيانة": "maintenance",
  "مكتب النشر": "publishing",
  "قسم المقايسات": "boq_branch",
};

const MANAGEMENT_TREE = [
  {
    name: "فرع التموين",
    children: [
      "مكتب الحسابات",
      "مكتب المشتريات",
      "مكتب العقود",
      "مكتب الميزانية",
      "مكتب التوريدات",
      "مكتب المتابعة",
      "مكتب الصيانة",
      "مكتب النشر",
    ],
  },
  "فرع المشروعات",
  "قسم الامن",
  "قسم المقايسات",
  "قسم الإمداد",
  "قسم اللجان",
];

export default function PerformanceRateSettingsPage() {
  const queryClient = useQueryClient();
  const [selectedName, setSelectedName] = useState(null);
  const [selectedKey, setSelectedKey] = useState(null);
  const [types, setTypes] = useState([emptyType()]);
  const [expandedBranch, setExpandedBranch] = useState(null);
  const selectedKeyRef = useRef(selectedKey);
  useEffect(() => { selectedKeyRef.current = selectedKey; }, [selectedKey]);

  const { data, isLoading } = useQuery({
    queryKey: ["office-sub-completion-setting", selectedKey],
    queryFn: () => getOfficeSubCompletionSetting(selectedKey),
    enabled: Boolean(selectedKey),
  });

  useEffect(() => {
    if (!data || !selectedKey) return;
    const savedTypes = data?.data?.types || [];
    setTypes(savedTypes.length ? savedTypes : [emptyType()]);
  }, [data, selectedKey]);

  const mutation = useMutation({
    mutationFn: updateOfficeSubCompletionSetting,
    onSuccess: (result) => {
      toast.success("تم حفظ أنواع التمام الفرعي");
      const savedTypes = result?.data?.types || [];
      setTypes(savedTypes.length ? savedTypes : [emptyType()]);
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "تعذر حفظ أنواع التمام الفرعي");
    },
  });

  const toggleBranch = (name) => {
    setExpandedBranch((prev) => (prev === name ? null : name));
  };

  const handleSelect = (name) => {
    setSelectedName(name);
    const key = OFFICE_KEY_MAP[name];
    setSelectedKey(key || null);
    if (!key) {
      setTypes([emptyType()]);
    }
  };

  const updateType = (index, changes) => {
    setTypes((current) => current.map((type, itemIndex) => (itemIndex === index ? { ...type, ...changes } : type)));
  };

  const removeType = (index) => {
    setTypes((current) => (current.length === 1 ? [emptyType()] : current.filter((_, itemIndex) => itemIndex !== index)));
  };

  const addType = () => {
    setTypes((prev) => [...prev, emptyType()]);
  };

  const handleSave = () => {
    if (!selectedKey) return;
    const cleanedTypes = types
      .map((type) => ({
        _id: type._id,
        label: String(type.label || "").trim(),
        points: Number(type.points) || 0,
        penalty: Number(type.penalty) || 0,
        isActive: type.isActive !== false,
      }))
      .filter((type) => type.label);

    mutation.mutate({ officeKey: selectedKey, types: cleanedTypes });
  };

  return (
    <section className="space-y-4" dir="rtl">
      <PageTitle title="إعدادات معدلات الأداء" subTitle="حدد التمامات ونقاطها وجزاءاتها لكل مكتب" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow border border-base-200 p-4 max-h-[70vh] overflow-y-auto">
          <h3 className="font-bold text-lg mb-3">منظومة الإدارة</h3>

          {MANAGEMENT_TREE.map((item) => {
            if (typeof item === "string") {
              const isSelected = selectedName === item;
              const hasKey = !!OFFICE_KEY_MAP[item];
              return (
                <div
                  key={item}
                  onClick={() => handleSelect(item)}
                  className={`flex items-center justify-between p-3 rounded-lg mb-1 cursor-pointer transition ${
                    isSelected ? "bg-primary-50 border border-primary-300" : "hover:bg-gray-100"
                  }`}
                >
                  <span className="font-bold text-sm">{item}</span>
                  {!hasKey && <span className="text-xs text-gray-400">لا يوجد إعدادات تمام</span>}
                </div>
              );
            }

            const isExpanded = expandedBranch === item.name;

            return (
              <div key={item.name} className="mb-2 bg-white rounded-lg border border-base-200 overflow-hidden">
                <button
                  onClick={() => toggleBranch(item.name)}
                  className="w-full flex items-center gap-2 p-3 bg-gradient-to-l from-primary-500 to-primary-600 text-white font-bold text-sm hover:from-primary-600 hover:to-primary-700 transition"
                >
                  {isExpanded ? <HiChevronDown className="size-4" /> : <HiChevronLeft className="size-4" />}
                  {item.name}
                </button>

                {isExpanded && (
                  <div className="divide-y divide-base-100">
                    {item.children.map((childName) => {
                      const isSelected = selectedName === childName;
                      return (
                        <div
                          key={childName}
                          onClick={() => handleSelect(childName)}
                          className={`flex items-center justify-between p-3 pr-6 cursor-pointer transition ${
                            isSelected ? "bg-primary-50 border-r-4 border-primary-500" : "hover:bg-gray-50"
                          }`}
                        >
                          <span className="font-medium text-sm">{childName}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-xl shadow border border-base-200 p-4">
          {!selectedName ? (
            <div className="text-center text-gray-500 py-8">اختر مكتباً من القائمة</div>
          ) : !selectedKey ? (
            <div className="text-center text-gray-500 py-8">هذه الوحدة لا تحتوي على إعدادات تمام</div>
          ) : isLoading ? (
            <Loading />
          ) : (
            <>
              <h3 className="font-bold text-lg mb-3">أنواع التمام - {selectedName}</h3>

              <table className="w-full text-sm border-collapse mb-4">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-2 text-right font-bold text-gray-600">التمام</th>
                    <th className="p-2 text-center font-bold text-gray-600">النقاط</th>
                    <th className="p-2 text-center font-bold text-red-600">الجزاء</th>
                    <th className="p-2 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {types.map((t, idx) => (
                    <tr key={idx} className="border-b border-gray-100">
                      <td className="p-1">
                        <input
                          type="text"
                          value={t.label}
                          onChange={(e) => updateType(idx, { label: e.target.value })}
                          placeholder="اسم التمام"
                          className="w-full p-2 border rounded text-sm"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={t.points || 0}
                          onChange={(e) => updateType(idx, { points: Number(e.target.value) || 0 })}
                          className="w-full p-2 border rounded text-sm text-center"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={t.penalty || 0}
                          onChange={(e) => updateType(idx, { penalty: Number(e.target.value) || 0 })}
                          className="w-full p-2 border rounded text-sm text-center"
                        />
                      </td>
                      <td className="p-1">
                        <button
                          onClick={() => removeType(idx)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <HiTrash className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex gap-2">
                <button
                  onClick={addType}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-1 transition"
                >
                  <HiPlus className="size-4" /> إضافة تمام
                </button>
                <button
                  onClick={handleSave}
                  disabled={mutation.isPending}
                  className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition"
                >
                  حفظ الإعدادات
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}