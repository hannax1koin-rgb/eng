import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import toast from "react-hot-toast";
import { BiArrowBack, BiPlus, BiTrash } from "react-icons/bi";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Loading from "../../common/Loading/Loading";
import {
  getOfficeSubCompletionSetting,
  updateOfficeSubCompletionSetting,
} from "../../../api/officeSubCompletionSettingsAPI";

const emptyType = () => ({ label: "", isActive: true });

export default function OfficeSubCompletionTypes() {
  const { officeKey } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [types, setTypes] = useState([emptyType()]);

  const { data, isLoading } = useQuery({
    queryKey: ["office-sub-completion-setting", officeKey],
    queryFn: () => getOfficeSubCompletionSetting(officeKey),
    enabled: Boolean(officeKey),
  });

  useEffect(() => {
    const savedTypes = data?.data?.types || [];
    setTypes(savedTypes.length ? savedTypes : [emptyType()]);
  }, [data]);

  const mutation = useMutation({
    mutationFn: updateOfficeSubCompletionSetting,
    onSuccess: () => {
      toast.success("تم حفظ أنواع التمام الفرعي");
      queryClient.invalidateQueries({ queryKey: ["office-sub-completion-settings"] });
      queryClient.invalidateQueries({ queryKey: ["office-sub-completion-setting", officeKey] });
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "تعذر حفظ أنواع التمام الفرعي");
    },
  });

  const updateType = (index, changes) => {
    setTypes((current) => current.map((type, itemIndex) => (itemIndex === index ? { ...type, ...changes } : type)));
  };

  const removeType = (index) => {
    setTypes((current) => (current.length === 1 ? [emptyType()] : current.filter((_, itemIndex) => itemIndex !== index)));
  };

  const handleSave = () => {
    const cleanedTypes = types
      .map((type) => ({
        _id: type._id,
        label: String(type.label || "").trim(),
        isActive: type.isActive !== false,
      }))
      .filter((type) => type.label);

    mutation.mutate({ officeKey, types: cleanedTypes });
  };

  if (isLoading) return <Loading />;

  return (
    <div dir="rtl" className="p-4 space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/office-settings")}
            className="rounded-full p-2 text-gray-600 transition-colors hover:bg-gray-100"
          >
            <BiArrowBack className="size-6 rotate-180" />
          </button>
          <PageTitle
            title={`انواع التمام الفرعي - ${data?.data?.officeName || officeKey}`}
            subTitle="أضف أو عدل الأنواع التي ستظهر في أسفل صفحات المكتب"
          />
        </div>
        <Button variant="success" onClick={handleSave} loading={mutation.isPending}>
          حفظ
        </Button>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="space-y-3">
          {types.map((type, index) => (
            <div key={type._id || index} className="grid grid-cols-1 gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3 md:grid-cols-[1fr_auto_auto]">
              <input
                value={type.label}
                onChange={(event) => updateType(index, { label: event.target.value })}
                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
                placeholder="اكتب نوع التمام الفرعي"
              />
              <label className="flex items-center gap-2 rounded-md bg-white px-3 py-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={type.isActive !== false}
                  onChange={(event) => updateType(index, { isActive: event.target.checked })}
                />
                نشط
              </label>
              <Button variant="danger" size="icon" icon={<BiTrash />} onClick={() => removeType(index)} aria-label="حذف" />
            </div>
          ))}
        </div>

        <div className="mt-4">
          <Button variant="secondary" icon={<BiPlus />} onClick={() => setTypes((current) => [...current, emptyType()])}>
            إضافة نوع
          </Button>
        </div>
      </div>
    </div>
  );
}
