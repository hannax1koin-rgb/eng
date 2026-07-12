import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import PageTitle from "../../ui/PageTitle/PageTitle";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";
import Loading from "../../common/Loading/Loading";

import { createOwnerEntity, getOwnerEntity } from "../../../api/ownerEntityApi";
import { createProject, getProject, updateProject } from "../../../api/projectApi";
import { useAuth } from "../../../hooks/useAuth";
import useFormPersistence from "../../../hooks/useFormPersistence";

// Constants
const CONTRACTING_PARTIES = [
  { value: "MILITARY", label: "جهة قوات مسلحة" },
  { value: "CIVILIAN", label: "جهة مدنية" },
  { value: "BUDGET", label: "جهة موازنة" },
];

const PROJECT_STATUSES = [
  { value: "STUDY", label: "دراسة" },
  { value: "ONGOING", label: "جاري" },
  { value: "FINISHED", label: "منتهي" },
];

// Utility function to get nested values
const getNestedValue = (obj, path) =>
  path
    .replace(/\[(\w+)\]/g, ".$1")
    .split(".")
    .reduce((acc, key) => acc?.[key], obj);

export default function ProjectForm({ mode = "create" }) {
  const { user } = useAuth();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");

  const isUpdate = mode === "update";

  // Fetch project data for update mode
  const { data: projectData, isLoading } = useQuery({
    queryKey: ["project", id],
    queryFn: () => getProject(id),
    select: (res) => res.data,
    enabled: isUpdate,
  });

  // Form initialization with default contracting party for create mode
  const getDefaultValues = () => {
    const baseDefaults = {
      coordinates: [
        { e: "", n: "" },
        { e: "", n: "" },
        { e: "", n: "" },
      ],
      contractingParty: { value: "BUDGET", label: "جهة موازنة" },
      status: { value: "STUDY", label: "دراسة" },
    };
    
    return baseDefaults;
  };

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    defaultValues: getDefaultValues(),
  });

  const { clearStorage } = useFormPersistence("project_form", watch, setValue, mode);
  const { fields: coordinatesFields, append } = useFieldArray({ 
    control, 
    name: "coordinates" 
  });

  // Watched values
  const contractingParty = useWatch({ control, name: "contractingParty" });
  const selectedUnit = useWatch({ control, name: "organizationalUnit" });

  // Permission checks
  const canSelectUnit = user?.permissions?.some(
    (p) =>
      p.action === "projects:create:project" &&
      (p.scope === "ALL" || p.scope === "CUSTOM_UNIT")
  );

  const fixedUnit = user?.permissions?.some(
    (p) => p.action === "projects:create:project" && p.scope === "OWN_UNIT"
  )
    ? user.organizationalUnit
    : null;

  // Mutation
  const mutation = useMutation({
    mutationFn: (formData) => {
      if (isUpdate) {
        return updateProject({ id, data: formData });
      } else {
        return createProject({ data: formData });
      }
    },
    onSuccess: () => {
      toast.success(
        isUpdate ? "تم تحديث المشروع بنجاح!" : "تم إنشاء المشروع بنجاح!"
      );
      
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      
      if (mode === "create") {
        reset(getDefaultValues());
        clearStorage();
      }
    },
    onError: (error) => {
      
      let errorMessage = isUpdate 
        ? "حدث خطأ أثناء تحديث المشروع" 
        : "حدث خطأ أثناء إنشاء المشروع";
      
      if (error.response) {
        const { status, data } = error.response;
        
        if (status === 400) {
          errorMessage = data?.message || "بيانات غير صحيحة. يرجى التحقق من المدخلات";
        } else if (status === 401) {
          errorMessage = "غير مصرح لك بإضافة مشاريع. يرجى تسجيل الدخول مرة أخرى";
        } else if (status === 403) {
          errorMessage = "ليس لديك صلاحية لإضافة مشاريع";
        } else if (status === 409) {
          errorMessage = data?.message || "المشروع موجود بالفعل - كود مكرر";
        } else if (status === 422) {
          errorMessage = data?.message || "بيانات غير صالحة. تحقق من الحقول المطلوبة";
        } else {
          errorMessage = data?.message || `خطأ في الخادم (${status})`;
        }
      } else if (error.request) {
        errorMessage = "لا يمكن الاتصال بالخادم. تحقق من اتصالك بالإنترنت";
      }
      
      toast.error(errorMessage, {
        duration: 6000,
        position: 'top-center',
      });
    },
  });

  // Form submission
  const onSubmit = (data) => {
    try {
      // Validate required fields
      if (!data.name || data.name.trim() === "") {
        toast.error("اسم المشروع مطلوب");
        return;
      }
      
      if (!data.code || data.code.trim() === "") {
        toast.error("كود المشروع مطلوب");
        return;
      }
      
      if (!data.contractingParty || !data.contractingParty.value) {
        toast.error("جهة التعاقد مطلوبة");
        return;
      }
      
      if (!data.location || data.location.trim() === "") {
        toast.error("موقع المشروع مطلوب");
        return;
      }
      
      if (!data.startDate) {
        toast.error("تاريخ بدء المشروع مطلوب");
        return;
      }
      
      if (!data.landArea || isNaN(parseFloat(data.landArea)) || parseFloat(data.landArea) <= 0) {
        toast.error("مساحة المشروع مطلوبة ويجب أن تكون أكبر من 0");
        return;
      }

      // Validate coordinates (at least 3 points with values)
      const validCoordinates = data.coordinates?.filter(c => c.e && c.n && !isNaN(parseFloat(c.e)) && !isNaN(parseFloat(c.n))) || [];
      if (validCoordinates.length < 3) {
        toast.error("يجب إدخال 3 نقاط إحداثيات على الأقل");
        return;
      }

      const formData = new FormData();

      // Basic text fields
      formData.append("name", data.name.trim());
      formData.append("code", data.code.trim());
      formData.append("location", data.location.trim());
      
      if (data.startDate) {
        formData.append("startDate", data.startDate);
      }
      
      if (data.landArea) {
        formData.append("landArea", parseFloat(data.landArea));
      }

      // Select fields
      if (data.contractingParty?.value) {
        formData.append("contractingParty", data.contractingParty.value);
      }
      
      if (data.status?.value) {
        formData.append("status", data.status.value);
      }
      
      if (data.organizationalUnit?._id) {
        formData.append("organizationalUnit", data.organizationalUnit._id);
      }
      
      if (data.ownerEntity?.value) {
        formData.append("ownerEntity", data.ownerEntity.value);
      }

      // Optional fields
      if (data.fiscalYear) {
        formData.append("fiscalYear", data.fiscalYear.trim());
      }
      
      if (data.estimatedCost?.value && !isNaN(parseFloat(data.estimatedCost.value))) {
        formData.append("estimatedCost[value]", parseFloat(data.estimatedCost.value));
      }

      // Coordinates
      validCoordinates.forEach((c, i) => {
        formData.append(`coordinates[${i}][e]`, parseFloat(c.e));
        formData.append(`coordinates[${i}][n]`, parseFloat(c.n));
      });

      // Files
      const fileFields = [
        { name: "networkBudgetFile", required: true },
        { name: "siteHandoverFile", required: true },
        { name: "estimatedCost.file", required: contractingParty?.value === "MILITARY" || contractingParty?.value === "BUDGET" },
        { name: "securityApprovalFile", required: contractingParty?.value === "MILITARY" || contractingParty?.value === "BUDGET" },
      ];

      for (const { name, required } of fileFields) {
        const fileValue = getNestedValue(data, name);
        if (fileValue instanceof FileList && fileValue.length > 0) {
          formData.append(name, fileValue[0]);
        } else if (required && mode === "create" && !isUpdate) {
          const fileName = name === "estimatedCost.file" ? "ملف التكلفة الاسترشادية" :
                          name === "securityApprovalFile" ? "ملف تصديق الأمانة" :
                          name === "networkBudgetFile" ? "ملف الميزانية الشبكية" :
                          "ملف استلام الموقع";
          toast.error(`${fileName} مطلوب`);
          return;
        }
      }

      mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  // Reset form with project data
  useEffect(() => {
    if (isUpdate && projectData) {
      reset({
        ...projectData,
        startDate: projectData.startDate ? projectData.startDate.split("T")[0] : "",
        contractingParty: projectData.contractingParty
          ? {
              value: projectData.contractingParty,
              label: CONTRACTING_PARTIES.find(p => p.value === projectData.contractingParty)?.label || "",
            }
          : { value: "BUDGET", label: "جهة موازنة" },
        status: projectData.status
          ? {
              value: projectData.status,
              label: PROJECT_STATUSES.find(s => s.value === projectData.status)?.label || "",
            }
          : { value: "STUDY", label: "دراسة" },
        ownerEntity: projectData.ownerEntity
          ? {
              value: projectData.ownerEntity._id,
              label: projectData.ownerEntity.name,
            }
          : null,
        organizationalUnit: projectData.organizationalUnit?.[0] || null,
        coordinates: projectData.coordinates?.length >= 3 ? projectData.coordinates : [
          { e: "", n: "" },
          { e: "", n: "" },
          { e: "", n: "" },
        ],
      });
    }
  }, [isUpdate, projectData, reset]);

  // Set fixed unit
  useEffect(() => {
    if (fixedUnit) {
      setValue("organizationalUnit", fixedUnit);
    }
  }, [fixedUnit, setValue]);

  // Add coordinate point
  const addCoordinatePoint = () => {
    append({ e: "", n: "" });
  };

  if (isLoading) return <Loading />;

  return (
    <section>
      {/* Header */}
      <div className="mb-6">
        <PageTitle title={isUpdate ? "تعديل المشروع" : "إضافة مشروع جديد"} />
      </div>

      {/* Loading indicator */}
      {mutation.isPending && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
          <svg className="animate-spin h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          {isUpdate ? "جاري تحديث المشروع..." : "جاري إنشاء المشروع..."}
        </div>
      )}

      {/* Tabs */}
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
          المعلومات الأساسية
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("location")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "location"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          الموقع والإحداثيات
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("documents")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "documents"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          المستندات
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Basic Information Tab */}
        {activeTab === "basic" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b border-gray-200 pb-6 mb-4">
            {/* Project Name */}
            <div>
              <Input
                label="اسم المشروع"
                {...register("name", { 
                  required: "اسم المشروع مطلوب",
                })}
                error={errors.name}
              />
            </div>

            {/* Project Code */}
            <div>
              <Input
                label="كود المشروع"
                {...register("code", { 
                  required: "كود المشروع مطلوب",
                })}
                error={errors.code}
              />
            </div>

            {/* Contracting Party */}
            <div>
              <Controller
                name="contractingParty"
                control={control}
                rules={{ required: "جهة التعاقد مطلوبة" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={CONTRACTING_PARTIES}
                    label="جهة التعاقد"
                    value={field.value}
                    onChange={field.onChange}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                    placeholder="اختر جهة التعاقد"
                  />
                )}
              />
            </div>

            {/* Project Status */}
            <div>
              <Controller
                name="status"
                control={control}
                rules={{ required: "حالة المشروع مطلوبة" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={PROJECT_STATUSES}
                    label="حالة المشروع"
                    value={field.value}
                    onChange={field.onChange}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                    placeholder="اختر حالة المشروع"
                  />
                )}
              />
            </div>

            {/* Start Date */}
            <div>
              <Input
                type="date"
                label="تاريخ بدء المشروع"
                {...register("startDate", {
                  required: "تاريخ بدء المشروع مطلوب",
                })}
                error={errors.startDate}
              />
            </div>

            {/* Location */}
            <div>
              <Input
                label="موقع المشروع"
                {...register("location", {
                  required: "موقع المشروع مطلوب",
                })}
                error={errors.location}
              />
            </div>

            {/* Land Area */}
            <div>
              <Input
                label="مساحة المشروع (متر مربع)"
                type="number"
                step="any"
                {...register("landArea", {
                  required: "مساحة المشروع مطلوبة",
                  min: { value: 0.01, message: "المساحة يجب أن تكون أكبر من 0" }
                })}
                error={errors.landArea}
              />
            </div>

            {/* Dynamic Fields based on Contracting Party */}
            {contractingParty?.value === "MILITARY" && (
              <div>
                <Input
                  label="التكلفة الاسترشادية"
                  type="number"
                  step="any"
                  {...register("estimatedCost.value", {
                    required: "التكلفة الاسترشادية مطلوبة",
                  })}
                  error={errors.estimatedCost?.value}
                />
              </div>
            )}

            {contractingParty?.value === "BUDGET" && (
              <>
                <div>
                  <Input
                    label="التكلفة الاسترشادية"
                    type="number"
                    step="any"
                    {...register("estimatedCost.value", {
                      required: "التكلفة الاسترشادية مطلوبة",
                    })}
                    error={errors.estimatedCost?.value}
                  />
                </div>
                <div>
                  <Input
                    label="العام المالي"
                    {...register("fiscalYear")}
                    error={errors.fiscalYear}
                  />
                </div>
              </>
            )}

            {contractingParty?.value === "CIVILIAN" && (
              <div>
                <Controller
                  name="ownerEntity"
                  control={control}
                  rules={{ required: "الجهة المالكة مطلوبة" }}
                  render={({ field, fieldState }) => (
                    <AppSelect
                      loadOptionsFn={getOwnerEntity}
                      createOptionsFn={createOwnerEntity}
                      isCreatable
                      label="الجهة المالكة"
                      value={field.value}
                      onChange={field.onChange}
                      isInvalid={!!fieldState.error}
                      error={fieldState.error?.message}
                      isRequired
                      placeholder="اختر أو أضف جهة مالكة"
                    />
                  )}
                />
              </div>
            )}

            {/* Unit Selection */}
            {canSelectUnit && (
              <div className="col-span-full">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوحدة التابع لها
                </label>
                <div
                  onClick={() => setIsUnitModalOpen(true)}
                  className={`w-full p-2 border rounded-lg cursor-pointer transition-colors ${
                    selectedUnit 
                      ? 'border-green-300 bg-green-50 text-gray-700' 
                      : 'border-gray-300 bg-white hover:border-gray-400 text-gray-500'
                  }`}
                >
                  {selectedUnit?.name || "اختر الوحدة التابع لها"}
                </div>
                {errors.organizationalUnit && (
                  <p className="text-red-500 text-xs mt-1">{errors.organizationalUnit.message}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Location Tab */}
        {activeTab === "location" && (
          <div className="border-b border-gray-200 pb-6 mb-4">
            <div className="col-span-full">
              <div className="border border-gray-200 rounded-lg overflow-hidden mb-4">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="p-3 text-center font-medium text-gray-600 w-16">الزاوية</th>
                      <th className="p-3 text-center font-medium text-gray-600">الإحداثي الشرقي (E)</th>
                      <th className="p-3 text-center font-medium text-gray-600">الإحداثي الشمالي (N)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coordinatesFields.map((field, index) => (
                      <tr key={field.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                        <td className="p-2 text-center">
                          <span className="font-medium text-gray-700">{index + 1}</span>
                        </td>
                        <td className="p-2">
                          <div className="relative">
                            <input
                              type="number"
                              step="any"
                              id={`coordinates.${index}.e`}
                              className="block px-2.5 pb-2.5 pt-4 w-full text-sm text-heading bg-transparent rounded-lg border disabled:cursor-not-allowed appearance-none focus:outline-none focus:ring-0 peer focus:border-primary-500"
                              placeholder=" "
                              {...register(`coordinates.${index}.e`, {
                                required: "الإحداثي الشرقي مطلوب",
                              })}
                            />
                            <label
                              htmlFor={`coordinates.${index}.e`}
                              className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-right bg-background px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 right-2 text-body peer-focus:text-primary-500"
                            >
                              الإحداثي الشرقي
                            </label>
                          </div>
                          {errors.coordinates?.[index]?.e && (
                            <p className="text-red-500 text-xs mt-1">{errors.coordinates[index].e.message}</p>
                          )}
                        </td>
                        <td className="p-2">
                          <div className="relative">
                            <input
                              type="number"
                              step="any"
                              id={`coordinates.${index}.n`}
                              className="block px-2.5 pb-2.5 pt-4 w-full text-sm text-heading bg-transparent rounded-lg border disabled:cursor-not-allowed appearance-none focus:outline-none focus:ring-0 peer focus:border-primary-500"
                              placeholder=" "
                              {...register(`coordinates.${index}.n`, {
                                required: "الإحداثي الشمالي مطلوب",
                              })}
                            />
                            <label
                              htmlFor={`coordinates.${index}.n`}
                              className="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-right bg-background px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 right-2 text-body peer-focus:text-primary-500"
                            >
                              الإحداثي الشمالي
                            </label>
                          </div>
                          {errors.coordinates?.[index]?.n && (
                            <p className="text-red-500 text-xs mt-1">{errors.coordinates[index].n.message}</p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Add point button */}
                <div className="p-2 bg-gray-50 border-t border-gray-200 flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    onClick={addCoordinatePoint}
                  >
                    + إضافة نقطة
                  </Button>
                </div>
                
                <div className="bg-gray-50 p-2 text-xs text-gray-500 text-center border-t border-gray-200">
                  * يجب إدخال 3 نقاط إحداثيات على الأقل لتحديد موقع المشروع
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === "documents" && (
          <div className="border-b border-gray-200 pb-6 mb-4">
            {contractingParty?.value && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Network Budget File */}
                <FileInput
                  label="ملف الميزانية الشبكية"
                  id="networkBudgetFile"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  existingFiles={
                    isUpdate && projectData?.networkBudgetFile
                      ? [projectData.networkBudgetFile]
                      : []
                  }
                  {...register("networkBudgetFile")}
                />

                {/* Site Handover File */}
                <FileInput
                  label="ملف استلام الموقع"
                  id="siteHandoverFile"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  existingFiles={
                    isUpdate && projectData?.siteHandoverFile
                      ? [projectData.siteHandoverFile]
                      : []
                  }
                  {...register("siteHandoverFile")}
                />

                {/* Estimated Cost File - for MILITARY and BUDGET */}
                {(contractingParty?.value === "MILITARY" || contractingParty?.value === "BUDGET") && (
                  <FileInput
                    label="ملف التكلفة الاسترشادية"
                    id="estimatedCost.file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    existingFiles={
                      isUpdate && projectData?.estimatedCost?.file
                        ? [projectData.estimatedCost.file]
                        : []
                    }
                    {...register("estimatedCost.file")}
                  />
                )}

                {/* Security Approval File - for MILITARY and BUDGET */}
                {(contractingParty?.value === "MILITARY" || contractingParty?.value === "BUDGET") && (
                  <FileInput
                    label="ملف تصديق الأمانة"
                    id="securityApprovalFile"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    existingFiles={
                      isUpdate && projectData?.securityApprovalFile
                        ? [projectData.securityApprovalFile]
                        : []
                    }
                    {...register("securityApprovalFile")}
                  />
                )}
              </div>
            )}

            {/* Helper Text */}
            <div className="mt-4">
              <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
                <span className="font-bold">ملاحظة:</span> {isUpdate 
                  ? "اترك الحقل فارغاً إذا لم ترد تغيير الملف" 
                  : "جميع الملفات المطلوبة حسب نوع جهة التعاقد"}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                * الملفات المسموحة: PDF, JPG, PNG, DOC (الحد الأقصى 30MB)
              </p>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="mt-6 flex gap-2">
          <Button 
            type="submit" 
            disabled={mutation.isPending}
            className="min-w-[120px]"
          >
            {mutation.isPending 
              ? (isUpdate ? "جاري التحديث..." : "جاري الحفظ...") 
              : (isUpdate ? "تحديث المشروع" : "حفظ المشروع")
            }
          </Button>
          
          {mode === "create" && (
            <Button 
              type="button" 
              variant="secondary" 
              onClick={() => {
                reset(getDefaultValues());
                clearStorage();
                setActiveTab("basic");
                toast.success("تم إعادة تعيين النموذج");
              }}
            >
              إعادة تعيين
            </Button>
          )}
        </div>
      </form>

      {/* Unit Selection Modal */}
      <OrganizationalTreeModal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSelect={(unit) => {
          setValue("organizationalUnit", unit[0], { shouldValidate: true });
          setIsUnitModalOpen(false);
          toast.success(`تم اختيار: ${unit[0].name}`);
        }}
        multiple={false}
      />
    </section>
  );
}