import React, { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import FormField from "../../ui/FormField/FormField";
import { FiSearch, FiStopCircle } from "react-icons/fi";
import api from "../../../api/axiosInstance";
import toast from "react-hot-toast";
import { saveExcelResponse } from "../../../utils/downloadExcel";

const userOptions = [
  { value: "ادارة الاشغال العسكرية", label: "ادارة الاشغال العسكرية" },
  { value: "ادارة المشروعات الكبرى", label: "ادارة المشروعات الكبرى", code: "82" },
  { value: "ادارة المهندسين العسكريين", label: "ادارة المهندسين العسكريين", code: "80" },
  { value: "ادارة المخابرات", label: "ادارة المخابرات", code: "114" },
  { value: "ادارة المدرعات", label: "ادارة المدرعات", code: "51" },
  { value: "ادارة المدفعية العسكرية", label: "ادارة المدفعية العسكرية", code: "97" },
  { value: "ادارة الفنية", label: "ادارة الفنية", code: "58" },
  { value: "ادارة المركبات", label: "ادارة المركبات", code: "52" },
  { value: "ادارة المساحة العسكرية", label: "ادارة المساحة العسكرية", code: "83" },
  { value: "ادارة المشاه", label: "ادارة المشاه", code: "59" },
  { value: "ادارة المطبوعات والنشر", label: "ادارة المطبوعات والنشر", code: "75" },
  { value: "ادارة المهمات", label: "ادارة المهمات", code: "71" },
  { value: "ادارة الموسيقات العسكرية", label: "ادارة الموسيقات العسكرية", code: "95" },
  { value: "ادارة المياه", label: "ادارة المياه", code: "84" },
  { value: "ادارة الميزانية", label: "ادارة الميزانية", code: "110" },
  { value: "ادارة النقل", label: "ادارة النقل", code: "74" },
  { value: "ادارة الوقود", label: "ادارة الوقود", code: "73" },
  { value: "ادارة شئون الضباط ق.م", label: "ادارة شئون الضباط ق.م", code: "86" },
  { value: "ادارة شئون العاملين المدنيين", label: "ادارة شئون العاملين المدنيين", code: "90" },
  { value: "ادارة نظم المعلومات", label: "ادارة نظم المعلومات", code: "61" },
  { value: "ادارة نوادى وفنادق القوات المسلحة", label: "ادارة نوادى وفنادق القوات المسلحة", code: "89" },
  { value: "استاد الجيش المصرى ببرج العرب", label: "استاد الجيش المصرى ببرج العرب", code: "7020" },
  { value: "الأكاديمية العسكرية للدراسات العليا والاستراتيجية", label: "الأكاديمية العسكرية للدراسات العليا والاستراتيجية", code: "250" },
  { value: "الادارة المركزية للحسابات", label: "الادارة المركزية للحسابات", code: "421" },
  { value: "الاكاديمية الطبية العسكرية", label: "الاكاديمية الطبية العسكرية", code: "251" },
];

const formTypes = [
  { id: "paid", label: "إستمارات تم الصرف" },
  { id: "pending", label: "إستمارات منتظر تحويل" },
  { id: "review", label: "إستمارات تحت المراجعة" },
  { id: "fulfillment", label: "إستمارات استيفاء" },
];

const STORAGE_KEY = "pullFromCentral_password";

const DEFAULT_PASSWORD = "WMA243548";

const parseCentralFetchError = async (error) => {
  const data = error.response?.data;

  if (data instanceof Blob) {
    const text = await data.text();
    if (!text) return error.message;

    try {
      const parsed = JSON.parse(text);
      return parsed.message || parsed.error || text;
    } catch {
      return text;
    }
  }

  return data?.message || data?.error || error.message || "حدث خطأ أثناء السحب من المركزية";
};

export default function PullFromCentral() {
  const [selectedType, setSelectedType] = useState("paid");
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("جاهز للبدء");
  const [statusKind, setStatusKind] = useState("idle");
  const [savePassword, setSavePassword] = useState(true);
  const [autoSchedule, setAutoSchedule] = useState(true);

  // Load saved password on mount, fallback to the 6Z (1).py default.
  const savedPassword = useMemo(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? atob(stored) : DEFAULT_PASSWORD;
    } catch { return DEFAULT_PASSWORD; }
  }, []);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      selectedUser: "ادارة الاشغال العسكرية",
      date: "2025-01-01",
      password: savedPassword || DEFAULT_PASSWORD,
    },
  });

  const onSubmit = async (data) => {
    try {
      const selectedUserOption = userOptions.find((option) => option.value === data.selectedUser);
      // Save password if checkbox is checked
      if (savePassword && data.password) {
        try { localStorage.setItem(STORAGE_KEY, btoa(data.password)); } catch {}
      }

      setLoading(true);
      setStatusKind("loading");
      setStatusText("جاري السحب ومعالجة البيانات... قد يستغرق ذلك بضع دقائق");

      const response = await api.post("/central-fetch", {
        username: data.selectedUser,
        usernameValue: selectedUserOption?.code || "",
        password: data.password,
        date: data.date,
        formType: selectedType,
        scheduleEnabled: autoSchedule,
        maxRowsPerPage: 0,
        scheduleUsers: userOptions.map((option) => ({
          label: option.label,
          value: option.code || "",
        })),
        scheduleFormTypes: formTypes.map((type) => type.id)
      }, {
        responseType: 'blob', // Important for downloading files
        timeout: 600000, // 10 minutes timeout for large scraping
        suppressErrorToast: true
      });

      saveExcelResponse(response, "استخراج_البيانات");

      const totalRows = response.headers?.["x-total-rows"];
      const serverPath = response.headers?.["x-export-path"];
      const successMessage = totalRows
        ? `تم السحب وحفظ ملف Excel بنجاح (${totalRows} صف)`
        : "تم السحب وحفظ ملف Excel بنجاح";
      setStatusKind("success");
      setStatusText(serverPath ? `${successMessage} - تم حفظ نسخة على السيرفر` : successMessage);
      toast.success(successMessage);
    } catch (error) {
      console.error(error);
      const errorMessage = (await parseCentralFetchError(error)) || "حدث خطأ أثناء السحب من المركزية";
      setStatusKind("error");
      setStatusText(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="p-4 md:p-6">
      <PageTitle title="موقع استمارات الصرف الخاصة بإدارة الأشغال العسكرية" />

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl shadow-md border border-primary-100 p-8 space-y-8">

        {/* User Dropdown */}
        <FormField label="اسم المستخدم">
          <select
            {...register("selectedUser", { required: "اسم المستخدم مطلوب" })}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            {userOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </FormField>

        {/* Date Input */}
        <FormField label="التاريخ">
          <Input
            type="date"
            {...register("date", { required: "التاريخ مطلوب" })}
          />
          {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
        </FormField>

        {/* Password Field */}
        <FormField label="الرقم السري">
          <input
            type="password"
            {...register("password", { required: "الرقم السري مطلوب" })}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
          {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
          <label className="flex items-center gap-2 mt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={savePassword}
              onChange={(e) => setSavePassword(e.target.checked)}
              className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
            />
            <span className="text-xs text-gray-500">حفظ الباسورد (للاستخدام في المرة القادمة)</span>
          </label>
          <label className="flex items-center gap-2 mt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSchedule}
              onChange={(e) => setAutoSchedule(e.target.checked)}
              className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
            />
            <span className="text-xs text-gray-500">تشغيل تلقائي كل 6 ساعات لكل المستخدمين ولكل أنواع الاستمارات</span>
          </label>
        </FormField>

        {/* Form Type Radio Buttons */}
        <FormField label="نوع الاستمارة">
          <div className="grid grid-cols-2 gap-3">
            {formTypes.map((type) => (
              <label
                key={type.id}
                className={`
                  flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all
                  ${selectedType === type.id
                    ? "border-primary-500 bg-primary-50 text-primary-700"
                    : "border-gray-200 bg-white hover:border-gray-300 text-gray-600"
                  }
                  ${loading ? "opacity-50 cursor-not-allowed" : ""}
                `}
              >
                <input
                  type="radio"
                  name="formType"
                  value={type.id}
                  checked={selectedType === type.id}
                  onChange={() => { if(!loading) setSelectedType(type.id) }}
                  disabled={loading}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium">{type.label}</span>
              </label>
            ))}
          </div>
        </FormField>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full bg-green-500 rounded-full transition-all duration-500 ${loading ? 'w-full animate-pulse' : 'w-0'}`}
            />
          </div>
        </div>

        {/* Status Text */}
        <p className={`text-center text-sm font-bold ${
          statusKind === "error"
            ? "text-red-600"
            : statusKind === "loading"
              ? "text-primary-600"
              : "text-green-600"
        }`}>
          {statusText}
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-4 pt-2">
          <Button 
            type="submit" 
            variant="info" 
            size="lg" 
            disabled={loading}
            icon={loading ? <span className="animate-spin inline-block border-2 border-white border-t-transparent rounded-full w-4 h-4" /> : <FiSearch className="size-4" />}
          >
            {loading ? "جاري السحب..." : "إستعلام واستخراج إكسل"}
          </Button>
          <Button 
            type="button" 
            variant="danger" 
            size="lg" 
            icon={<FiStopCircle className="size-4" />}
            onClick={() => {
              if (loading) {
                window.location.reload(); // Simple way to abort for now
              }
            }}
          >
            إيقاف
          </Button>
        </div>

      </form>
    </section>
  );
}
