import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { FaSave, FaTimes, FaPlay, FaCheck, FaTimes as FaReject, FaCheckCircle } from "react-icons/fa";
import toast from "react-hot-toast";

// API
import {
  createProcurement,
  updateProcurement,
  getProcurement,
  submitProcurement,
  approveProcurement,
  rejectProcurement,
  fulfillProcurement
} from "../../../api/procurementsAPI";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getMaterialTypes, createMaterialType } from "../../../api/materialsAPI";
import { translateError } from "../../../utils/errorTranslator";

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";

import FileInput from "../../ui/FileInput/FileInput";
import Loading from "../../common/Loading/Loading";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";

// Hooks
import useFormPersistence from "../../../hooks/useFormPersistence";
import { useAuth } from "../../../hooks/useAuth";

// Constants
const procurementTypes = [
  { value: 'حديد', label: 'حديد' },
  { value: 'اسمنت', label: 'اسمنت' },
  { value: 'طوب', label: 'طوب' },
  { value: 'سيراميك', label: 'سيراميك' },
  { value: 'خرسانة', label: 'خرسانة' },
  { value: 'اخشاب', label: 'اخشاب' },
  { value: 'صحي', label: 'صحي' },
  { value: 'متنوع', label: 'متنوع' }
];

const VALIDATION_MESSAGES = {
  procurementTypeRequired: "نوع التوريد مطلوب",
  projectRequired: "المشروع مطلوب",
  companyRequired: "الشركة مطلوبة",
  nameRequired: "اسم أمر التوريد مطلوب",
  categoryRequired: "الفئة مطلوبة",
  quantityRequired: "الكمية مطلوبة",
  unitRequired: "الوحدة التابعة لها مطلوبة",
  positiveNumber: "القيمة يجب أن تكون موجبة",
  fileRequired: "الملف مطلوب",
  fileTooLarge: "حجم الملف كبير جداً (الحد الأقصى 5 ميجابايت)",
};

export default function ProcurementsForm({ mode = "create" }) {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isReadOnly = mode === "read";
  const isUpdate = mode === "update";
  const [activeTab, setActiveTab] = useState("basic");

  // Modal state
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [miscellaneousType, setMiscellaneousType] = useState("");
  const [serverErrors, setServerErrors] = useState([]);

  // Form initialization
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    reset,
    clearErrors,
  } = useForm({
    defaultValues: {
      procurementType: null,
      project: null,
      company: null,
      name: "",
      category: "",
      quantity: "",
      value: "",
      organizationalUnit: [],
      quantityApprovalFile: null,
      procurementRequestPdf: null,
      procurementRequestExcel: null,
    },
    mode: "onBlur",
  });

  // Persist form data
  const { clearStorage } = useFormPersistence("procurements-form", watch, setValue, mode);

  // Watch fields
  const procurementType = watch("procurementType");
  const watchedCategory = watch("category");
  const watchedQuantity = watch("quantity");
  const selectedUnit = watch("organizationalUnit");

  // Compute value automatically
  const computedValue = (parseFloat(watchedCategory) || 0) * (parseFloat(watchedQuantity) || 0);

  useEffect(() => {
    if (!isReadOnly) {
      setValue("value", computedValue, { shouldValidate: true });
    }
  }, [computedValue, setValue, isReadOnly]);

  // Fetch data
  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: () => getCompanies({ page: 1, limit: 100 }),
  });

  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 100 }),
  });

  const { data: materialTypes, isLoading: materialTypesLoading } = useQuery({
    queryKey: ["materialTypes"],
    queryFn: () => getMaterialTypes(),
    onError: (error) => {
      console.error("Error fetching material types:", error);
    }
  });

  const { data: existingProcurement, isLoading: procurementLoading } = useQuery({
    queryKey: ["procurement", id],
    queryFn: () => getProcurement(id),
    enabled: (mode === "update" || mode === "read") && !!id,
  });

  const canSelectUnit = user?.role === "SUPER_ADMIN";
  const userUnit = user?.organizationalUnit;

  // Set default unit for all users, but make it read-only (handled in render) for non-admins
  useEffect(() => {
    if (userUnit && mode === "create") {
      setValue("organizationalUnit", [userUnit], { shouldValidate: true });
    } else if (!canSelectUnit && userUnit) {
      setValue("organizationalUnit", [userUnit], { shouldValidate: true });
    }
  }, [canSelectUnit, userUnit, setValue, mode]);

  // Show miscellaneous input when type is "متنوع"
  const procurementTypeValue =
    typeof procurementType === "object" ? procurementType?.value : procurementType;

  const showMiscellaneousInput =
    procurementTypeValue === "متنوع" ||
    procurementTypeValue === "miscellaneous" ||
    existingProcurement?.data?.procurementType === "متنوع" ||
    existingProcurement?.data?.procurementType === "miscellaneous";

  // Populate form when data is loaded
  useEffect(() => {
    if (existingProcurement?.data && (mode === "read" || mode === "update")) {
      const data = existingProcurement.data;

      // Set select fields with proper format
      if (data.procurementType) setValue("procurementType", data.procurementType);
      if (data.project) {
        const projectId = typeof data.project === "object" ? data.project._id : data.project;
        const projectOption = projects?.data?.find((p) => p._id === projectId);
        if (projectOption) {
          setValue("project", { value: projectOption._id, label: projectOption.name });
        }
      }
      if (data.company) {
        const companyId = typeof data.company === "object" ? data.company._id : data.company;
        const companyOption = companies?.data?.find((c) => c._id === companyId);
        if (companyOption) {
          setValue("company", {
            value: companyOption._id,
            label: companyOption.securityApprovalNumber
              ? `${companyOption.companyName} (${companyOption.securityApprovalNumber})`
              : companyOption.companyName,
          });
        }
      }

      // Handle name (could be combined or simple)
      let combinedName = data.name;
      if (!combinedName && data.nameText !== undefined && data.nameNumber1 !== undefined && data.nameNumber2 !== undefined) {
        combinedName = `${data.nameText}/${data.nameNumber1}/${data.nameNumber2}`;
      }
      if (combinedName) setValue("name", combinedName);

      if (data.category) setValue("category", data.category);
      if (data.quantity !== undefined) setValue("quantity", data.quantity);
      if (data.value !== undefined) setValue("value", data.value);
      if (data.purchaseOrderNumber !== undefined) setValue("purchaseOrderNumber", data.purchaseOrderNumber);
      if (data.managementValue !== undefined) setValue("managementValue", data.managementValue);
      if (data.entityValue !== undefined) setValue("entityValue", data.entityValue);

      // Organizational unit (array of objects with _id, name, etc.)
      if (data.organizationalUnit && data.organizationalUnit.length > 0) {
        setValue("organizationalUnit", data.organizationalUnit);
      }

      // If the procurement type is متنوع, set the miscellaneous type
      if (data.procurementType === "متنوع" && data.name) {
        setMiscellaneousType(data.name);
      } else if (data.mainprocurementType === "متنوع") {
        // If mainprocurementType is متنوع, but procurementType holds the actual name
        setMiscellaneousType(data.procurementType);
      }
    }
  }, [existingProcurement, projects, companies, mode, setValue]);

  // Mutations
  const createMaterialTypeMutation = useMutation({
    mutationFn: createMaterialType,
    onSuccess: () => {
      toast.success("تم إضافة نوع المادة الجديد بنجاح");
      queryClient.invalidateQueries({ queryKey: ["materialTypes"] });
    },
    onError: (error) => {
      if (error?.response?.data?.message !== "Material type already exists") {
        toast.error("فشل في إضافة نوع المادة");
      }
    },
  });

  const createMutation = useMutation({
    mutationFn: createProcurement,
    onSuccess: () => {
      toast.success("تم إنشاء طلب التوريد بنجاح");
      clearStorage();
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
      setServerErrors(error.response?.data?.errors || []);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateProcurement(id, data),
    onSuccess: () => {
      toast.success("تم تحديث طلب التوريد بنجاح");
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
      setServerErrors(error.response?.data?.errors || []);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => submitProcurement(id),
    onSuccess: () => {
      toast.success("تم إرسال طلب التوريد بنجاح");
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const approveMutation = useMutation({
    mutationFn: (notes) => approveProcurement(id, { notes }),
    onSuccess: () => {
      toast.success("تم الموافقة على طلب التوريد بنجاح");
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (reason) => rejectProcurement(id, { reason }),
    onSuccess: () => {
      toast.success("تم رفض طلب التوريد بنجاح");
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const fulfillMutation = useMutation({
    mutationFn: () => fulfillProcurement(id),
    onSuccess: () => {
      toast.success("تم تنفيذ طلب التوريد بنجاح");
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Form submission handler
  const onSubmit = async (data) => {
    setServerErrors([]);

    // Validate miscellaneous type
    if (procurementTypeValue === "متنوع" && !miscellaneousType.trim()) {
      toast.error("نوع المادة المتنوعة مطلوب");
      return;
    }

    // Validate organizational unit
    if ((!selectedUnit || selectedUnit.length === 0) && canSelectUnit) {
      toast.error("الوحدة التابعة لها مطلوبة");
      return;
    }

    const finalData = { ...data };
    finalData.value = computedValue;

    // Set mainprocurementType based on selected type
    if (procurementTypeValue === "متنوع") {
      finalData.mainprocurementType = "متنوع";
      finalData.procurementType = miscellaneousType.trim(); // the actual type is the entered miscellaneous name
      // Do not override finalData.name – it comes from the name input
    } else {
      finalData.mainprocurementType = procurementTypeValue;
      finalData.procurementType = procurementTypeValue;
    }

    // If miscellaneous, we also want to create the material type if it doesn't exist
    if (procurementTypeValue === "متنوع" && miscellaneousType.trim()) {
      const existingMaterialTypes = materialTypes?.data || [];
      const materialTypeExists = existingMaterialTypes.some(
        (type) => type.name === miscellaneousType.trim()
      );

      if (!materialTypeExists) {
        try {
          await createMaterialTypeMutation.mutateAsync({ name: miscellaneousType.trim() });
        } catch (error) {
          if (error?.response?.data?.message !== "Material type already exists") {
            console.error("Error creating material type:", error);
          }
        }
      }
    }

    const formData = new FormData();

    // Append non-file fields
    Object.keys(finalData).forEach((key) => {
      if (
        key !== "quantityApprovalFile" &&
        key !== "procurementRequestPdf" &&
        key !== "procurementRequestExcel" &&
        key !== "managementValueFile" &&
        key !== "entityValueFile" &&
        finalData[key] !== undefined
      ) {
        if (key === "organizationalUnit") {
          const unitIds = finalData[key].map((u) => u._id);
          formData.append(key, JSON.stringify(unitIds));
        } else if (typeof finalData[key] === "object" && finalData[key] !== null) {
          formData.append(key, finalData[key].value);
        } else {
          formData.append(key, finalData[key]);
        }
      }
    });

    // Append files
    const fileFields = [
      "quantityApprovalFile",
      "procurementRequestPdf",
      "procurementRequestExcel",
      "managementValueFile",
      "entityValueFile",
    ];
    fileFields.forEach((field) => {
      if (data[field] && data[field].length > 0) {
        Array.from(data[field]).forEach((file) => {
          formData.append(field, file);
        });
      }
    });

    try {
      if (mode === "create") {
        await createMutation.mutateAsync(formData);
      } else {
        await updateMutation.mutateAsync(formData);
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error(translateError(error));
    }
  };

  const handleSubmitForApproval = () => {
    submitMutation.mutate();
  };

  const handleApprove = () => {
    const notes = prompt("أدخل ملاحظات الموافقة:");
    if (notes !== null) {
      approveMutation.mutate(notes);
    }
  };

  const handleReject = () => {
    const reason = prompt("أدخل سبب الرفض:");
    if (reason !== null) {
      rejectMutation.mutate(reason);
    }
  };

  const handleFulfill = () => {
    fulfillMutation.mutate();
  };

  const handleReset = () => {
    reset();
    setMiscellaneousType("");
    setActiveTab("basic");
    clearStorage();
    toast.success("تم إعادة تعيين النموذج");
  };

  if ((mode === "update" || mode === "read") && procurementLoading) return <Loading />;

  return (
    <section>
      <div className="mb-4">
        <PageTitle
          title={
            mode === "create"
              ? "إضافة طلب توريد جديد"
              : mode === "read"
              ? "عرض طلب التوريد"
              : "تعديل طلب التوريد"
          }
        />
      </div>

      {(createMutation.isPending || updateMutation.isPending) && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
          <svg className="animate-spin h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          جاري {mode === "create" ? "إنشاء" : "تحديث"} طلب التوريد...
        </div>
      )}

      {serverErrors.length > 0 && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-200">
          <p className="font-semibold mb-1">حدثت الأخطاء التالية:</p>
          <ul className="list-disc pr-5">
            {serverErrors.map((err, idx) => (
              <li key={idx}>{err.message || err}</li>
            ))}
          </ul>
        </div>
      )}

      {!isReadOnly && (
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
            البيانات الاساسية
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
            الملفات
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        {(isReadOnly || activeTab === "basic") && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-6 mb-4">
              {/* Procurement Type */}
              <Controller
                name="procurementType"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.procurementTypeRequired }}
                render={({ field }) => (
                  <AppSelect
                    label="نوع التوريد"
                    options={materialTypes?.data?.map((type) => ({ value: type.name, label: type.name })) || procurementTypes}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.procurementType?.message}
                    isDisabled={isReadOnly || materialTypesLoading}
                    isRequired
                    placeholder="اختر نوع التوريد"
                  />
                )}
              />

              {/* Project */}
              <Controller
                name="project"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.projectRequired }}
                render={({ field }) => (
                  <AppSelect
                    label="المشروع"
                    options={projects?.data?.map((p) => ({ value: p._id, label: p.name })) || []}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.project?.message}
                    isDisabled={isReadOnly}
                    isRequired
                    placeholder="اختر المشروع"
                  />
                )}
              />

              {/* Company */}
              <Controller
                name="company"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.companyRequired }}
                render={({ field }) => (
                  <AppSelect
                    label="الشركة"
                    options={
                      companies?.data?.map((c) => ({
                        value: c._id,
                        label: c.securityApprovalNumber
                          ? `${c.companyName} (${c.securityApprovalNumber})`
                          : c.companyName,
                      })) || []
                    }
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.company?.message}
                    isDisabled={isReadOnly}
                    isRequired
                    placeholder="اختر الشركة"
                  />
                )}
              />

              {/* Procurement Name */}
              <Input
                label="اسم أمر التوريد"
                type="text"
                {...register("name", { required: "اسم أمر التوريد مطلوب" })}
                error={errors.name?.message}
                disabled={isReadOnly}
                required
              />

              {/* Category */}
              <Input
                label="الفئة"
                type="number"
                step="any"
                {...register("category", {
                  required: VALIDATION_MESSAGES.categoryRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.category?.message}
                disabled={isReadOnly}
                required
              />

              {/* Quantity */}
              <Input
                label="الكمية"
                type="number"
                step="any"
                {...register("quantity", {
                  required: VALIDATION_MESSAGES.quantityRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.quantity?.message}
                disabled={isReadOnly}
                required
              />
            </div>

            {/* Value (computed, read-only) */}
            <div className="mb-4">
              <Input
                label="القيمة"
                type="number"
                step="any"
                {...register("value")}
                value={computedValue}
                disabled={true}
                error={errors.value?.message}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <Input
                label="رقم أمر التوريد"
                type="text"
                {...register("purchaseOrderNumber")}
                error={errors.purchaseOrderNumber?.message}
                disabled={isReadOnly}
              />
              <Input
                label="قيمة الإدارة"
                type="number"
                step="any"
                {...register("managementValue", {
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.managementValue?.message}
                disabled={isReadOnly}
              />
              <Input
                label="قيمة الهيئة"
                type="number"
                step="any"
                {...register("entityValue", {
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.entityValue?.message}
                disabled={isReadOnly}
              />
            </div>

            {/* Miscellaneous input */}
            {showMiscellaneousInput && (
              <div className="mb-4">
                <Input
                  label="نوع المادة المتنوعة"
                  value={miscellaneousType}
                  onChange={(e) => setMiscellaneousType(e.target.value)}
                  placeholder="ادخل اسم نوع المادة المتنوعة"
                  required={!isReadOnly}
                  error={
                    !isReadOnly && miscellaneousType.trim() === "" ? "نوع المادة المتنوعة مطلوب" : ""
                  }
                  disabled={isReadOnly}
                />
              </div>
            )}

            {(canSelectUnit || userUnit || selectedUnit?.length > 0) && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوحدة التابعة لها <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => canSelectUnit && !isReadOnly && setIsUnitModalOpen(true)}
                  className={`w-full p-2 border rounded-lg ${
                    isReadOnly || !canSelectUnit ? "bg-gray-100 cursor-default" : "cursor-pointer hover:border-gray-400"
                  } ${
                    selectedUnit && selectedUnit.length > 0
                      ? "border-green-300 bg-green-50"
                      : "border-gray-300"
                  } ${errors.organizationalUnit ? "border-red-500 bg-red-50" : ""}`}
                >
                  {selectedUnit && selectedUnit.length > 0
                    ? selectedUnit.map((u) => u.name).join("، ")
                    : isReadOnly
                    ? "—"
                    : "اختر الوحدة التابعة لها"}
                </div>
                {errors.organizationalUnit && (
                  <p className="text-red-500 text-xs mt-1 flex items-center">
                    <span className="ml-1">⚠️</span>
                    {errors.organizationalUnit.message}
                  </p>
                )}
              </div>
            )}

            {/* Main Unit and Sub Unit - read-only */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Input
                label="التمام الرئيسي"
                value={formData?.mainUnit || "إدارة الأشغال"}
                disabled
              />
              <Input
                label="التمام الفرعي"
                value={selectedUnit && selectedUnit.length > 0 ? selectedUnit[selectedUnit.length - 1]?.name || "" : ""}
                disabled
              />
            </div>
          </>
        )}

        {/* File uploads (only in create/update) */}
        {!isReadOnly && activeTab === "files" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b pb-6 mb-4">
            {/* Quantity Approval File - shown only if procurement type is not "حديد" and not "اسمنت" */}
            {procurementTypeValue !== "حديد" && procurementTypeValue !== "اسمنت" && (
              <div>
                <FileInput
                  label="اعتماد الكميات pdf"
                  id="quantityApprovalFile"
                  required={mode === "create"} // Required only in create mode
                  existingFiles={
                    isUpdate && existingProcurement?.data?.quantityApprovalFile
                      ? [existingProcurement.data.quantityApprovalFile]
                      : []
                  }
                  {...register("quantityApprovalFile", {
                    required: mode === "create" ? VALIDATION_MESSAGES.fileRequired : false,
                    validate: {
                      fileSize: (files) => {
                        if (files && files[0]) {
                          return files[0].size <= 5 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                        }
                        return true;
                      }
                    }
                  })}
                  accept=".pdf"
                />
                {errors.quantityApprovalFile && (
                  <p className="text-red-500 text-xs mt-1">{errors.quantityApprovalFile.message}</p>
                )}
              </div>
            )}

            {/* Procurement Request PDF - always shown */}
            <div>
              <FileInput
                label="ملف طلب التدبير pdf"
                id="procurementRequestPdf"
                required={mode === "create"}
                existingFiles={
                  isUpdate && existingProcurement?.data?.procurementRequestPdf
                    ? [existingProcurement.data.procurementRequestPdf]
                    : []
                }
                {...register("procurementRequestPdf", {
                  required: mode === "create" ? VALIDATION_MESSAGES.fileRequired : false,
                  validate: {
                    fileSize: (files) => {
                      if (files && files[0]) {
                        return files[0].size <= 5 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                      }
                      return true;
                    }
                  }
                })}
                accept=".pdf"
              />
              {errors.procurementRequestPdf && (
                <p className="text-red-500 text-xs mt-1">{errors.procurementRequestPdf.message}</p>
              )}
            </div>

            {/* Procurement Request Excel - always shown */}
            <div>
              <FileInput
                label="ملف طلب التدبير excel"
                id="procurementRequestExcel"
                required={mode === "create"}
                existingFiles={
                  isUpdate && existingProcurement?.data?.procurementRequestExcel
                    ? [existingProcurement.data.procurementRequestExcel]
                    : []
                }
                {...register("procurementRequestExcel", {
                  required: mode === "create" ? VALIDATION_MESSAGES.fileRequired : false,
                  validate: {
                    fileSize: (files) => {
                      if (files && files[0]) {
                        return files[0].size <= 5 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                      }
                      return true;
                    }
                  }
                })}
                accept=".xlsx,.xls"
              />
              {errors.procurementRequestExcel && (
                <p className="text-red-500 text-xs mt-1">{errors.procurementRequestExcel.message}</p>
              )}
            </div>

            <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <FileInput
                label="سكان قيمة الإدارة"
                id="managementValueFile"
                required={false}
                existingFiles={
                  isUpdate && existingProcurement?.data?.managementValueFile
                    ? [existingProcurement.data.managementValueFile]
                    : []
                }
                {...register("managementValueFile", {
                  validate: {
                    fileSize: (files) => {
                      if (files && files[0]) {
                        return files[0].size <= 5 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                      }
                      return true;
                    },
                  },
                })}
                accept=".pdf,.jpg,.jpeg,.png"
              />
              {errors.managementValueFile && (
                <p className="text-red-500 text-xs mt-1">{errors.managementValueFile.message}</p>
              )}
            </div>

            <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <FileInput
                label="سكان قيمة الهيئة"
                id="entityValueFile"
                required={false}
                existingFiles={
                  isUpdate && existingProcurement?.data?.entityValueFile
                    ? [existingProcurement.data.entityValueFile]
                    : []
                }
                {...register("entityValueFile", {
                  validate: {
                    fileSize: (files) => {
                      if (files && files[0]) {
                        return files[0].size <= 5 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                      }
                      return true;
                    },
                  },
                })}
                accept=".pdf,.jpg,.jpeg,.png"
              />
              {errors.entityValueFile && (
                <p className="text-red-500 text-xs mt-1">{errors.entityValueFile.message}</p>
              )}
            </div>
          </div>
        )}

        {/* Existing files display in read-only mode */}
        {isReadOnly && existingProcurement?.data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b pb-6 mb-4">
            {/* Quantity Approval File link - shown only if procurement type is not "حديد" and not "اسمنت" and file exists */}
            {procurementTypeValue !== "حديد" && procurementTypeValue !== "اسمنت" && existingProcurement.data.quantityApprovalFile && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اعتماد الكميات pdf</label>
                <a
                  href={existingProcurement.data.quantityApprovalFile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  عرض الملف
                </a>
              </div>
            )}

            {/* Procurement Request PDF link - always shown if file exists */}
            {existingProcurement.data.procurementRequestPdf && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ملف طلب التدبير pdf</label>
                <a
                  href={existingProcurement.data.procurementRequestPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  عرض الملف
                </a>
              </div>
            )}

            {/* Procurement Request Excel link - always shown if file exists */}
            {existingProcurement.data.procurementRequestExcel && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ملف طلب التدبير excel</label>
                <a
                  href={existingProcurement.data.procurementRequestExcel}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  عرض الملف
                </a>
              </div>
            )}
          </div>
        )}

        {/* Action buttons for create/update */}
        {mode !== "read" && (
          <div className="mt-4 flex gap-2">
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || isSubmitting} icon={<FaSave />}>
              {mode === "create" ? "إنشاء طلب توريد" : "تحديث طلب التوريد"}
            </Button>
            {mode === "create" && (
              <Button type="button" variant="secondary" onClick={handleReset}>
                إعادة تعيين
              </Button>
            )}
          </div>
        )}

        {/* Workflow buttons for update mode */}
        {mode === "update" && existingProcurement?.data && (
          <div className="flex justify-center gap-4 mt-8 p-4 bg-gray-50 rounded-lg">
            {existingProcurement.data.status === "draft" && (
              <Button
                type="button"
                onClick={handleSubmitForApproval}
                loading={submitMutation.isPending}
                icon={<FaPlay />}
                className="bg-blue-500 hover:bg-blue-600"
              >
                إرسال للمراجعة
              </Button>
            )}

            {(existingProcurement.data.status.includes("review") ||
              existingProcurement.data.status === "submitted") && (
              <>
                <Button
                  type="button"
                  onClick={handleApprove}
                  loading={approveMutation.isPending}
                  icon={<FaCheck />}
                  className="bg-green-500 hover:bg-green-600"
                >
                  موافقة
                </Button>
                <Button
                  type="button"
                  onClick={handleReject}
                  loading={rejectMutation.isPending}
                  icon={<FaReject />}
                  className="bg-red-500 hover:bg-red-600"
                >
                  رفض
                </Button>
              </>
            )}

            {existingProcurement.data.status === "approved" && (
              <Button
                type="button"
                onClick={handleFulfill}
                loading={fulfillMutation.isPending}
                icon={<FaCheckCircle />}
                className="bg-purple-500 hover:bg-purple-600"
              >
                تنفيذ
              </Button>
            )}
          </div>
        )}
      </form>

      {/* Unit Selection Modal */}
      <OrganizationalTreeModal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSelect={(units) => {
          setValue("organizationalUnit", units, { shouldValidate: true });
          clearErrors("organizationalUnit");
        }}
        multiple={true}
      />
    </section>
  );
}
