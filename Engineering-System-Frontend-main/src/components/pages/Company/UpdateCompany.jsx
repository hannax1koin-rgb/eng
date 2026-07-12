import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useFieldArray, useForm, Controller } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCompany, updateCompanyAPI } from "../../../api/companyAPI";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import AppSelect from "../../ui/AppSelect/AppSelect";
import PageTitle from "../../ui/PageTitle/PageTitle";
import toast from "react-hot-toast";
import getFileUrl from "../../../utils/getDownladLink";
import {
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  Calendar,
  CalendarDays,
  Clock,
  FileText,
} from "lucide-react";

// Options for dropdowns (same as AddCompany)
const COMPANY_CATEGORIES = [
  { value: "أولي", label: "أولي" },
  { value: "ثانية", label: "ثانية" },
  { value: "ثالثة", label: "ثالثة" },
  { value: "رابعة", label: "رابعة" },
  { value: "خامسة", label: "خامسة" },
  { value: "سادسة", label: "سادسة" },
  { value: "سابعة", label: "سابعة" },
  { value: "استشارات", label: "استشارات" },
];

const LEGAL_FORMS = [
  { value: "تضامن", label: "تضامن" },
  { value: "توصية بسيطة", label: "توصية بسيطة" },
  { value: "مكتب استشاري هندسي", label: "مكتب استشاري هندسي" },
  { value: "مساهمة مصرية", label: "مساهمة مصرية" },
  { value: "مساهمة", label: "مساهمة" },
  { value: "مهندس استشاري", label: "مهندس استشاري" },
];

export default function UpdateCompany() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [showStatusHistory, setShowStatusHistory] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");

  // Fetch company
  const {
    data: company,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["company", { id }],
    queryFn: () => getCompany({ id }),
    select: (res) => res.data.data,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      phones: [{ phone: "" }],
      companyCategory: null,
      legalForm: null,
      securitySuspension: {
        isSuspended: "false",
        suspensionDate: "",
        notes: "",
      },
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "phones",
  });

  // Watch security suspension status
  const isSuspended = watch("securitySuspension.isSuspended") === "true";
  const suspensionDate = watch("securitySuspension.suspensionDate");

  // Pre-fill form when data is loaded
  useEffect(() => {
    if (company) {
      const phones =
        company.phones?.length > 0
          ? company.phones.map((p) => ({ phone: p }))
          : [{ phone: "" }];

      const parseDateToInput = (val) => {
        if (!val && val !== 0) return "";
        if (typeof val === "number" || /^\d{4}$/.test(String(val))) {
          return `${String(val).padStart(4, "0")}-01-01`;
        }
        const d = new Date(val);
        if (isNaN(d.getTime())) return "";
        return d.toISOString().split("T")[0];
      };

      const suspensionDate = company.securitySuspension?.suspensionDate
        ? new Date(company.securitySuspension.suspensionDate).toISOString().split("T")[0]
        : "";

      const securityApprovalDate = parseDateToInput(
        company.securityApprovalDate
      );

      // Convert dropdown string values to AppSelect object format
      const companyCategoryObj = COMPANY_CATEGORIES.find(
        (c) => c.value === company.companyCategory
      ) || null;
      const legalFormObj = LEGAL_FORMS.find(
        (l) => l.value === company.legalForm
      ) || null;

      reset({
        ...company,
        phones,
        securityApprovalDate,
        companyCategory: companyCategoryObj,
        legalForm: legalFormObj,
        securitySuspension: {
          isSuspended: company.securitySuspension?.isSuspended ? "true" : "false",
          suspensionDate: suspensionDate,
          notes: company.securitySuspension?.notes || "",
        },
        securityApprovalFile: undefined,
        companyDocuments: undefined,
      });
    }
  }, [company, reset]);

  // Update Mutation
  const mutation = useMutation({
    mutationFn: updateCompanyAPI,
    onSuccess: () => {
      toast.success("تم تحديث الشركة بنجاح");
      setActiveTab("basic");
      queryClient.invalidateQueries({ queryKey: ["company", { id }] });
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (err) => {
      toast.error("حدث خطأ أثناء التحديث");
    },
  });

  // Helper to extract value from AppSelect objects
  const getActualValue = (field) => {
    if (field && typeof field === "object" && field.value !== undefined) {
      return field.value;
    }
    return field || "";
  };

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

    // Simple text fields (excluding those handled by AppSelect)
    const textFields = [
      "companyCode",
      "commercialRegister",
      "securityApprovalNumber",
      "securityApprovalDate",
      "fiscalYear",
      "companyName",
      "companyBrand",
      "companyActivity",
      "ownerName",
      "ownerNID",
      "representativeName",
      "address",
      "email",
      "securityFileNumber",
      "fax",
    ];

    textFields.forEach((field) => {
      if (data[field] !== undefined && data[field] !== null) {
        formData.append(field, data[field]);
      }
    });

    // AppSelect fields
    formData.append("companyCategory", getActualValue(data.companyCategory));
    formData.append("legalForm", getActualValue(data.legalForm));

    // Security suspension
    formData.append("securitySuspension[isSuspended]", data.securitySuspension.isSuspended === "true");
    if (data.securitySuspension.isSuspended === "true") {
      if (data.securitySuspension.suspensionDate) {
        formData.append("securitySuspension[suspensionDate]", data.securitySuspension.suspensionDate);
      }
      if (data.securitySuspension.notes) {
        formData.append("securitySuspension[notes]", data.securitySuspension.notes);
      }
    }

    // Phones
    data.phones.forEach((item, index) => {
      if (item.phone) {
        formData.append(`phones[${index}]`, item.phone);
      }
    });

    // Files
    if (data.securityApprovalFile?.[0]) {
      formData.append("securityApprovalFile", data.securityApprovalFile[0]);
    }

    if (data.companyDocuments?.length > 0) {
      Array.from(data.companyDocuments).forEach((file) => {
        formData.append("companyDocuments", file);
      });
    }

    mutation.mutate({ id, formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  // Toggle handler with animation
  const handleToggle = () => {
    setValue("securitySuspension.isSuspended", isSuspended ? "false" : "true");
  };

  // Calculate days since suspension
  const getDaysSinceSuspension = () => {
    if (!suspensionDate) return null;
    const start = new Date(suspensionDate);
    const today = new Date();
    const diffTime = Math.abs(today - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (isLoading) return <div className="text-center py-10">جاري التحميل...</div>;
  if (isError) return <div className="text-red-500">خطأ: {error.message}</div>;
  if (!company) return <div>الشركة غير موجودة</div>;

  const daysSuspended = getDaysSinceSuspension();
  const existingCompanyDocuments = Array.isArray(company.companyDocuments)
    ? company.companyDocuments.filter(Boolean)
    : [];
  const securityApprovalFiles = company.securityApprovalFile ? [company.securityApprovalFile] : [];

  const tabs = [
    { id: "basic", label: "البيانات الأساسية" },
    { id: "contact", label: "بيانات التواصل" },
    { id: "security", label: "الموقف الأمني" },
    { id: "files", label: "المرفقات والمستندات" },
  ];

  return (
    <section>
      <div className="mb-8">
        <PageTitle title="تحديث الشركة" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "basic" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-2 mb-2">
            <div>
              <Input
                label="كود الشركة"
                {...register("companyCode", { required: "كود الشركة مطلوب" })}
                type="text"
                error={errors.companyCode}
              />
            </div>
            <div>
              <Input
                label="اسم الشركة"
                {...register("companyName", { required: "اسم الشركة مطلوب" })}
                type="text"
                error={errors.companyName}
              />
            </div>
            <div>
              <Input
                label="رقم السجل التجاري"
                {...register("commercialRegister", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.commercialRegister}
              />
            </div>
            <div>
              <Input
                label="رقم الموافقة الامنية"
                {...register("securityApprovalNumber", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.securityApprovalNumber}
              />
            </div>
            <div>
              <Input
                label="تاريخ الموافقة الامنية"
                {...register("securityApprovalDate", { required: "هذا الحقل مطلوب" })}
                type="date"
                error={errors.securityApprovalDate}
              />
            </div>
            <div>
              <Input
                label="رقم الملف بمكتب الامن"
                {...register("securityFileNumber")}
                type="text"
                error={errors.securityFileNumber}
              />
            </div>

            {/* Company Category - AppSelect */}
            <Controller
              name="companyCategory"
              control={control}
              rules={{ required: "فئة الشركة مطلوبة" }}
              render={({ field }) => (
                <div className="w-full">
                  <AppSelect
                    label="فئة الشركة"
                    options={COMPANY_CATEGORIES}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.companyCategory?.message}
                    isRequired
                    placeholder="اختر فئة الشركة"
                    className="w-full"
                  />
                </div>
              )}
            />

            <div>
              <Input
                label="العلامة التجارية للشركة"
                {...register("companyBrand")}
                type="text"
                error={errors.companyBrand}
              />
            </div>
            <div>
              <Input
                label="نشاط الشركة"
                {...register("companyActivity", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.companyActivity}
              />
            </div>
            <div>
              <Input
                label="مالك الشركة"
                {...register("ownerName", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.ownerName}
              />
            </div>
            <div>
              <Input
                label="رقم هوية مالك الشركة"
                {...register("ownerNID", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.ownerNID}
              />
            </div>
            <div>
              <Input
                label="اسم المندوب"
                {...register("representativeName")}
                type="text"
                error={errors.representativeName}
              />
            </div>
            <div>
              <Input
                label="عنوان الشركة"
                {...register("address", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.address}
              />
            </div>

            {/* Legal Form - AppSelect */}
            <Controller
              name="legalForm"
              control={control}
              rules={{ required: "الشكل القانوني مطلوب" }}
              render={({ field }) => (
                <div className="w-full">
                  <AppSelect
                    label="الشكل القانوني"
                    options={LEGAL_FORMS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.legalForm?.message}
                    isRequired
                    placeholder="اختر الشكل القانوني"
                    className="w-full"
                  />
                </div>
              )}
            />

            <div>
              <Input
                label="العام المالي"
                {...register("fiscalYear", { required: "هذا الحقل مطلوب" })}
                type="text"
                error={errors.fiscalYear}
              />
            </div>
          </div>
        )}

        {activeTab === "contact" && (
          <div className="border-b pb-2 mb-2">
            {/* Email and Fax in Same Row - First Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Input
                label="البريد الالكتروني"
                {...register("email", {
                  required: "هذا الحقل مطلوب",
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: "البريد الإلكتروني غير صحيح",
                  },
                })}
                type="email"
                error={errors.email}
              />

              <Input
                label="فاكس الشركة"
                {...register("fax")}
                type="text"
                error={errors.fax}
              />
            </div>

            {/* Phone Numbers Section - Below Email & Fax */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                أرقام الهاتف
              </label>
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-start mb-2">
                  <div className="flex-1">
                    <Input
                      label={`رقم هاتف ${index + 1}`}
                      {...register(`phones.${index}.phone`, {
                        required: index === 0 ? "هذا الحقل مطلوب" : false,
                        pattern: {
                          value: /^[0-9+\-\s]+$/,
                          message: "رقم الهاتف غير صحيح",
                        },
                      })}
                      type="tel"
                      error={errors.phones?.[index]?.phone}
                    />
                  </div>
                  {index > 0 && (
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => remove(index)}
                      className="mt-6"
                    >
                      حذف
                    </Button>
                  )}
                </div>
              ))}
              <Button type="button" onClick={() => append({ phone: "" })}>
                + اضافة رقم هاتف
              </Button>
            </div>
          </div>
        )}

        {activeTab === "security" && (
          <div className="border-b pb-2 mb-2">
            <div className={`rounded-xl border-2 transition-all duration-300 overflow-hidden ${
              isSuspended
                ? "border-red-200 bg-red-50/50"
                : "border-green-200 bg-green-50/50"
            }`}>
              <div className="p-6">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      isSuspended ? "bg-red-100" : "bg-green-100"
                    }`}>
                      {isSuspended ? (
                        <XCircle className="w-6 h-6 text-red-600" />
                      ) : (
                        <CheckCircle className="w-6 h-6 text-green-600" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">الموقف الأمني</h3>
                      <p className="text-sm text-gray-500">
                        {isSuspended
                          ? "الشركة لديها موقف أمني - يرجى تحديث البيانات"
                          : "الشركة ليس لديها أي موقف أمني"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      !isSuspended
                        ? "bg-green-100 text-green-700 border border-green-200"
                        : "bg-gray-100 text-gray-400 border border-gray-200"
                    }`}>
                      {!isSuspended && "✓"} ليس لها موقف أمني
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      isSuspended
                        ? "bg-red-100 text-red-700 border border-red-200"
                        : "bg-gray-100 text-gray-400 border border-gray-200"
                    }`}>
                      {isSuspended && "⚠"} موقف أمني
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-100">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700">تغيير حالة الموقف الأمني</p>
                    <p className="text-xs text-gray-500">
                      {isSuspended
                        ? "إلغاء الموقف الأمني للشركة"
                        : "تسجيل موقف أمني جديد للشركة"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggle}
                    className={`
                      group relative inline-flex h-8 w-16 items-center rounded-full transition-all duration-300
                      focus:outline-none focus:ring-2 focus:ring-offset-2 shadow-sm
                      ${isSuspended
                        ? "bg-red-500 focus:ring-red-500 hover:bg-red-600"
                        : "bg-green-500 focus:ring-green-500 hover:bg-green-600"
                      }
                    `}
                  >
                    <span
                      className={`
                        inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-all duration-300
                        ${isSuspended ? "translate-x-9" : "translate-x-1"}
                      `}
                    >
                      <span className={`absolute inset-0 flex items-center justify-center text-[10px] font-bold ${
                        isSuspended ? "text-red-500" : "text-green-500"
                      }`}>
                        {isSuspended ? "ON" : "OFF"}
                      </span>
                    </span>
                  </button>
                </div>

                {isSuspended && (
                  <div className="mt-6 animate-in slide-in-from-top-2 duration-300">
                    <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl border-2 border-red-100 shadow-lg overflow-hidden">
                      <div className="bg-gradient-to-l from-red-500 to-red-600 px-6 py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-white" />
                            <h4 className="text-white font-medium">تفاصيل الوقف الأمني</h4>
                          </div>
                          <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">
                            مطلوب
                          </span>
                        </div>
                      </div>

                      <div className="p-6 space-y-6">
                        {/* Suspension Date */}
                        <div className="relative">
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            تاريخ الوقف الأمني
                          </label>
                          <div className="relative group">
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
                              <CalendarDays className="w-5 h-5 text-gray-400 group-focus-within:text-red-500 transition-colors" />
                            </div>
                            <input
                              type="date"
                              {...register("securitySuspension.suspensionDate", {
                                required: isSuspended ? "تاريخ الوقف مطلوب" : false,
                              })}
                              className={`
                                w-full pr-12 pl-4 py-3.5 text-right
                                border-2 rounded-xl
                                focus:outline-none focus:ring-4 focus:ring-red-100
                                transition-all duration-200
                                ${errors.securitySuspension?.suspensionDate
                                  ? "border-red-300 bg-red-50/50"
                                  : "border-gray-200 bg-white hover:border-red-200 focus:border-red-400"
                                }
                                font-medium
                              `}
                              placeholder="اختر التاريخ"
                            />
                          </div>
                          {errors.securitySuspension?.suspensionDate && (
                            <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                              <AlertCircle className="w-4 h-4" />
                              {errors.securitySuspension.suspensionDate.message}
                            </p>
                          )}
                        </div>

                        {/* Notes Field */}
                        <div className="relative">
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            ملاحظات
                          </label>
                          <div className="relative group">
                            <div className="absolute right-3 top-3 z-10">
                              <FileText className="w-5 h-5 text-gray-400 group-focus-within:text-red-500 transition-colors" />
                            </div>
                            <textarea
                              {...register("securitySuspension.notes")}
                              rows={3}
                              className={`
                                w-full pr-12 pl-4 py-3 text-right
                                border-2 rounded-xl
                                focus:outline-none focus:ring-4 focus:ring-red-100
                                transition-all duration-200
                                border-gray-200 bg-white hover:border-red-200 focus:border-red-400
                                font-medium
                              `}
                              placeholder="أدخل ملاحظات حول الموقف الأمني (اختياري)"
                            />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            يمكنك إضافة أي تفاصيل إضافية حول سبب الوقف أو الإجراءات المتخذة
                          </p>
                        </div>

                        {suspensionDate && (
                          <>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-4 border border-red-100 transform hover:scale-105 transition-transform duration-200">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-red-100 rounded-lg">
                                    <Clock className="w-5 h-5 text-red-600" />
                                  </div>
                                  <div>
                                    <p className="text-2xl font-bold text-gray-800">{daysSuspended}</p>
                                    <p className="text-xs text-gray-600">يوم منذ الوقف</p>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100 transform hover:scale-105 transition-transform duration-200">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-blue-100 rounded-lg">
                                    <Calendar className="w-5 h-5 text-blue-600" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-bold text-gray-800">
                                      {new Date(suspensionDate).toLocaleDateString("ar-EG", {
                                        year: "numeric",
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </p>
                                    <p className="text-xs text-gray-600">تاريخ البدء</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                              <div className="p-2 bg-blue-100 rounded-full">
                                <Info className="w-4 h-4 text-blue-600" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-700">
                                  الشركة في حالة موقف أمني منذ يوم{" "}
                                  <span className="font-bold text-red-600">
                                    {new Date(suspensionDate).toLocaleDateString("ar-EG", {
                                      year: "numeric",
                                      month: "long",
                                      day: "numeric",
                                    })}
                                  </span>
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  يرجى التأكد من صحة التاريخ وإرفاق المستندات المطلوبة
                                </p>
                              </div>
                            </div>
                          </>
                        )}

                        {!suspensionDate && (
                          <div className="flex items-center justify-center p-6 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                            <div className="text-center">
                              <Calendar className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                              <p className="text-sm text-gray-500">لم يتم تحديد تاريخ الوقف بعد</p>
                              <p className="text-xs text-gray-400 mt-1">يرجى اختيار تاريخ من الحقل أعلاه</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {company.securitySuspension?.history?.length > 0 && (
                  <div className="mt-4 border-t border-gray-200 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowStatusHistory(!showStatusHistory)}
                      className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                    >
                      <span>عرض سجل الموقف الأمني</span>
                      <span className="text-xs">{showStatusHistory ? "▲" : "▼"}</span>
                    </button>

                    {showStatusHistory && (
                      <div className="mt-3 space-y-2">
                        {company.securitySuspension.history.map((item, index) => (
                          <div key={index} className="text-sm text-gray-600 bg-white p-2 rounded border border-gray-100">
                            {item.date}: {item.status}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "files" && (
          <div className="border-b pb-2 mb-2">
            <div className="col-span-full flex flex-col gap-6 mt-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <FileInput
                    label="تغيير الموافقة الأمنية (اختياري)"
                    id="securityApprovalFile"
                    existingFiles={securityApprovalFiles}
                    {...register("securityApprovalFile")}
                  />
                  <p className="text-xs text-gray-500 mt-1">مسموح: PDF, JPG, PNG (max 5MB)</p>
                </div>
                <div className="flex-1">
                  <FileInput
                    label="إضافة مستندات جديدة"
                    id="companyDocuments"
                    multiple
                    existingFiles={existingCompanyDocuments}
                    {...register("companyDocuments")}
                  />
                  <p className="text-xs text-gray-500 mt-1">مسموح: PDF, JPG, PNG, DOC (max 10MB)</p>
                </div>
              </div>



              <p className="text-xs text-gray-500">
                ملاحظة: المستندات الجديدة تُضاف إلى المستندات الموجودة
              </p>
            </div>
          </div>
        )}

        <div className="mt-6">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "جاري الحفظ..." : "حفظ التعديلات"}
          </Button>
        </div>
      </form>
    </section>
  );
}