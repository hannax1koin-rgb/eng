import React, { useState } from "react";
import { useFieldArray, useForm, Controller } from "react-hook-form";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCompany } from "../../../api/companyAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import useFormPersistence from "../../../hooks/useFormPersistence";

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

export default function AddCompany() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("basic");

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm({
    defaultValues: {
      phones: [{ phone: "" }],
      companyCategory: null,
      legalForm: null,
    },
  });

  const { clearStorage } = useFormPersistence("add_company_form", watch, setValue, "create");

  const { fields, append, remove } = useFieldArray({
    control,
    name: "phones",
  });

  const mutation = useMutation({
    mutationFn: createCompany,
    onSuccess: () => {
      toast.success("تم إضافة الشركة بنجاح!");
      reset();
      clearStorage();
      setActiveTab("basic");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (error) => {
      let errorMessage = "حدث خطأ أثناء إضافة الشركة";
      if (error.response) {
        const { status, data } = error.response;
        if (status === 400) errorMessage = data?.message || "بيانات غير صحيحة. يرجى التحقق من المدخلات";
        else if (status === 401) errorMessage = "غير مصرح لك بإضافة شركات. يرجى تسجيل الدخول مرة أخرى";
        else if (status === 403) errorMessage = "ليس لديك صلاحية لإضافة شركات";
        else if (status === 404) errorMessage = "الصفحة غير موجودة";
        else if (status === 409) errorMessage = data?.message || "الشركة موجودة بالفعل - كود مكرر";
        else if (status === 413) errorMessage = "الملفات كبيرة جداً. الرجاء تقليل حجم الملفات";
        else if (status === 422) errorMessage = data?.message || "بيانات غير صالحة. تحقق من الحقول المطلوبة";
        else if (status === 500) errorMessage = "خطأ في الخادم. يرجى المحاولة لاحقاً";
        else errorMessage = data?.message || `خطأ في الخادم (${status})`;
      } else if (error.request) {
        errorMessage = "لا يمكن الاتصال بالخادم. تحقق من اتصالك بالإنترنت";
      } else if (error.message) {
        if (error.message.includes("user no longer exists") || error.message.includes("المستخدم غير موجود"))
          errorMessage = "المستخدم غير موجود. يرجى تسجيل الخروج والمحاولة مرة أخرى";
        else if (error.message.includes("network") || error.message.includes("Network"))
          errorMessage = "خطأ في الشبكة. تحقق من اتصالك بالإنترنت";
        else if (error.message.includes("timeout"))
          errorMessage = "انتهت مهلة الطلب. يرجى المحاولة مرة أخرى";
        else if (error.message.includes("File too large"))
          errorMessage = "حجم الملف كبير جداً. الحد الأقصى مسموح به";
        else errorMessage = `خطأ: ${error.message}`;
      }
      toast.error(errorMessage, {
        duration: 6000,
        position: "top-center",
        style: {
          background: "#fee2e2",
          color: "#991b1b",
          border: "1px solid #fecaca",
          padding: "16px",
          fontSize: "14px",
          fontWeight: "bold",
        },
      });
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

    // Helper to extract the actual value from AppSelect objects
    const getActualValue = (field) => {
      if (field && typeof field === "object" && field.value !== undefined) {
        return field.value;
      }
      return field || "";
    };

    // Basic fields
    formData.append("companyCode", data.companyCode || "");
    formData.append("commercialRegister", data.commercialRegister || "");
    formData.append("securityApprovalNumber", data.securityApprovalNumber || "");
    formData.append("securityApprovalDate", data.securityApprovalDate || "");
    formData.append("fiscalYear", data.fiscalYear || "");
    formData.append("companyName", data.companyName || "");
    formData.append("companyCategory", getActualValue(data.companyCategory));
    formData.append("companyBrand", data.companyBrand || "");
    formData.append("companyActivity", data.companyActivity || "");
    formData.append("ownerName", data.ownerName || "");
    formData.append("ownerNID", data.ownerNID || "");
    formData.append("representativeName", data.representativeName || "");
    formData.append("fax", data.fax || "");
    formData.append("address", data.address || "");
    formData.append("email", data.email || "");
    formData.append("legalForm", getActualValue(data.legalForm));
    formData.append("securityFileNumber", data.securityFileNumber || "");

    // Phone numbers
    data.phones.forEach((phoneObj, index) => {
      if (phoneObj.phone) {
        formData.append(`phones[${index}]`, phoneObj.phone);
      }
    });

    // Files
    if (data.securityApprovalFile?.[0]) {
      formData.append("securityApprovalFile", data.securityApprovalFile[0]);
    }
    if (data.companyDocuments && data.companyDocuments.length > 0) {
      Array.from(data.companyDocuments).forEach((file) => {
        formData.append("companyDocuments", file);
      });
    }

    mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  return (
    <>
      <section>
        <div className="mb-4">
          <PageTitle title="اضافة شركة جديدة" />
        </div>

        {mutation.isPending && (
          <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
            <svg className="animate-spin h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            جاري إضافة الشركة...
          </div>
        )}

        {mutation.isError && !mutation.isPending && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg">
            فشل إضافة الشركة. يرجى المحاولة مرة أخرى.
          </div>
        )}

        <div className="flex border-b border-gray-200 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("basic")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "basic"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            البيانات الأساسية
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("contact")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "contact"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            بيانات التواصل
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "files"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            المرفقات والمستندات
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          {activeTab === "basic" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-2 mb-2">
              <div>
                <Input
                  label="كود الشركة"
                  {...register("companyCode", { 
                    required: "كود الشركة مطلوب",
                    maxLength: { value: 50, message: "كود الشركة طويل جداً" }
                  })}
                  type="text"
                  error={errors.companyCode}
                />
              </div>
              <div>
                <Input
                  label="اسم الشركة"
                  {...register("companyName", { 
                    required: "اسم الشركة مطلوب",
                    minLength: { value: 3, message: "اسم الشركة قصير جداً" }
                  })}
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
                      message: "البريد الإلكتروني غير صحيح"
                    }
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
                            message: "رقم الهاتف غير صحيح"
                          }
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

          {activeTab === "files" && (
            <div className="border-b pb-2 mb-2">
              <div className="col-span-full flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <FileInput
                    label="ملف الموافقة الامنية"
                    id="securityApprovalFile"
                    accept=".pdf,.jpg,.jpeg,.png"
                    {...register("securityApprovalFile")}
                  />
                  <p className="text-xs text-gray-500 mt-1">مسموح: PDF, JPG, PNG (max 5MB)</p>
                </div>
                <div className="flex-1">
                  <FileInput
                    label="مستندات الشركة"
                    id="companyDocuments"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    {...register("companyDocuments")}
                  />
                  <p className="text-xs text-gray-500 mt-1">مسموح: PDF, JPG, PNG, DOC (max 10MB)</p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex gap-2">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "جاري الإضافة..." : "إضافة شركة"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                reset();
                clearStorage();
                setActiveTab("basic");
                toast.success("تم إعادة تعيين النموذج");
              }}
            >
              إعادة تعيين
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
