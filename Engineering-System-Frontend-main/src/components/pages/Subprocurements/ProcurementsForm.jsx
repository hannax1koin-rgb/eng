import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { FaSave, FaTimes, FaPlay, FaCheck, FaTimes as FaReject, FaCheckCircle, FaFilePdf, FaFileExcel } from "react-icons/fa";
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
} from "../../../api/subprocurementsAPI";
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
import ProcurementNameInput from "../../ui/Input/InputforProc";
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
  procurementTypeRequired: "نوع طلب التدبير مطلوب",
  projectRequired: "المشروع مطلوب",
  companyRequired: "الشركة مطلوبة",
  nameRequired: "اسم طلب التدبير مطلوب",
  categoryRequired: "الفئة مطلوبة",
  quantityRequired: "الكمية مطلوبة",
  unitRequired: "الوحدة التابعة لها مطلوبة",
  positiveNumber: "القيمة يجب أن تكون موجبة",
  fileRequired: "الملف مطلوب",
  fileTooLarge: "حجم الملف كبير جداً (الحد الأقصى 5 ميجابايت)",
};

export default function SubprocurementsForm({ mode = "create" }) {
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
      toast.success("تم إنشاء طلب التدبير بنجاح");
      clearStorage();
      navigate("/subprocurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
      setServerErrors(error.response?.data?.errors || []);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateProcurement(id, data),
    onSuccess: () => {
      toast.success("تم تحديث طلب التدبير بنجاح");
      navigate("/subprocurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
      setServerErrors(error.response?.data?.errors || []);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => submitProcurement(id),
    onSuccess: () => {
      toast.success("تم إرسال طلب التدبير بنجاح");
      navigate("/subprocurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const approveMutation = useMutation({
    mutationFn: (notes) => approveProcurement(id, { notes }),
    onSuccess: () => {
      toast.success("تم الموافقة على طلب التدبير بنجاح");
      navigate("/subprocurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (reason) => rejectProcurement(id, { reason }),
    onSuccess: () => {
      toast.success("تم رفض طلب التدبير بنجاح");
      navigate("/subprocurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const fulfillMutation = useMutation({
    mutationFn: () => fulfillProcurement(id),
    onSuccess: () => {
      toast.success("تم تنفيذ طلب التدبير بنجاح");
      navigate("/subprocurements");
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

  // Tab styling helper
  const getTabButtonClass = (tabName) => {
    const baseClass = "px-6 py-3 text-sm font-medium transition-all duration-200 rounded-t-lg flex items-center gap-2";
    if (activeTab === tabName) {
      return `${baseClass} bg-blue-50 text-blue-700 border-b-2 border-blue-600`;
    }
    return `${baseClass} text-gray-600 hover:text-gray-800 hover:bg-gray-50`;
  };

  if ((mode === "update" || mode === "read") && procurementLoading) return <Loading />;

  return (
    <section className="max-w-10xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-6">
        <PageTitle
          title={
            mode === "create"
              ? "إضافة طلب تدبير"
              : mode === "read"
              ? "عرض طلب تدبير"
              : "تعديل طلب تدبير"
          }
        />
      </div>

      {(createMutation.isPending || updateMutation.isPending) && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
          <svg className="animate-spin h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          جاري {mode === "create" ? "إنشاء" : "تحديث"} طلب التدبير...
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

      {/* Tabs */}
      {!isReadOnly && (
        <div className="border-b border-gray-200 mb-6">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("basic")}
              className={getTabButtonClass("basic")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              البيانات الأساسية
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("files")}
              className={getTabButtonClass("files")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              الملفات
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Basic Information Tab */}
        {(isReadOnly || activeTab === "basic") && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Procurement Type */}
              <Controller
                name="procurementType"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.procurementTypeRequired }}
                render={({ field }) => (
                  <AppSelect
                    label="نوع طلب التدبير"
                    options={materialTypes?.data?.map((type) => ({ value: type.name, label: type.name })) || procurementTypes}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.procurementType?.message}
                    isDisabled={isReadOnly || materialTypesLoading}
                    isRequired
                    placeholder="اختر نوع طلب التدبير"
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
              <Controller
                name="name"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.nameRequired }}
                render={({ field, fieldState }) => (
                  <ProcurementNameInput
                    label="الأسم"
                    value={field.value || ""}
                    onChange={field.onChange}
                    error={fieldState.error}
                    required
                    disabled={isReadOnly}
                  />
                )}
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
            <div className="mt-5">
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

            {/* Miscellaneous input */}
            {showMiscellaneousInput && (
              <div className="mt-5">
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
              <div className="mt-5">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الوحدة التابعة لها <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => canSelectUnit && !isReadOnly && setIsUnitModalOpen(true)}
                  className={`w-full p-3 border-2 rounded-xl transition-all duration-200 ${
                    isReadOnly || !canSelectUnit ? "bg-gray-100 cursor-default" : "cursor-pointer hover:border-gray-400"
                  } ${
                    selectedUnit && selectedUnit.length > 0
                      ? "border-green-400 bg-green-50"
                      : "border-gray-300"
                  } ${errors.organizationalUnit ? "border-red-500 bg-red-50" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <span className="font-medium">
                      {selectedUnit && selectedUnit.length > 0
                        ? selectedUnit.map((u) => u.name).join("، ")
                        : isReadOnly
                        ? "—"
                        : "اختر الوحدة التابعة لها"}
                    </span>
                  </div>
                </div>
                {errors.organizationalUnit && (
                  <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                    <span>⚠️</span>
                    {errors.organizationalUnit.message}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Files Tab - Now with two files in one row */}
        {!isReadOnly && activeTab === "files" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            {/* Two files in one row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Procurement Request PDF */}
              <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-red-100 p-2 rounded-lg">
                    <FaFilePdf className="w-5 h-5 text-red-600" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700">
                    ملف طلب التدبير PDF <span className="text-red-500">*</span>
                  </label>
                </div>
                <FileInput
                  label=""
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
                  <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                    <span>⚠️</span>
                    {errors.procurementRequestPdf.message}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-2">مسموح: PDF (max 5MB)</p>
              </div>

              {/* Procurement Request Excel */}
              <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <FaFileExcel className="w-5 h-5 text-green-600" />
                  </div>
                  <label className="text-sm font-semibold text-gray-700">
                    ملف طلب التدبير Excel <span className="text-red-500">*</span>
                  </label>
                </div>
                <FileInput
                  label=""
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
                  <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                    <span>⚠️</span>
                    {errors.procurementRequestExcel.message}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-2">مسموح: Excel (XLSX, XLS) (max 5MB)</p>
              </div>

              <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                <label className="text-sm font-semibold text-gray-700 block mb-3">سكان قيمة الإدارة</label>
                <FileInput
                  label=""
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
                  <p className="text-red-500 text-xs mt-2">{errors.managementValueFile.message}</p>
                )}
              </div>

              <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                <label className="text-sm font-semibold text-gray-700 block mb-3">سكان قيمة الهيئة</label>
                <FileInput
                  label=""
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
                  <p className="text-red-500 text-xs mt-2">{errors.entityValueFile.message}</p>
                )}
              </div>
            </div>

            {/* Quantity Approval File - shown conditionally */}
            {procurementTypeValue !== "حديد" && procurementTypeValue !== "اسمنت" && (
              <div className="mt-5 pt-4 border-t border-gray-200">
                <div className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <label className="text-sm font-semibold text-gray-700">
                      اعتماد الكميات PDF <span className="text-red-500">*</span>
                    </label>
                  </div>
                  <FileInput
                    label=""
                    id="quantityApprovalFile"
                    required={mode === "create"}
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
                    <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                      <span>⚠️</span>
                      {errors.quantityApprovalFile.message}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-2">مسموح: PDF (max 5MB)</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Existing files display in read-only mode */}
        {isReadOnly && existingProcurement?.data && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              الملفات المرفقة
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Procurement Request PDF link */}
              {existingProcurement.data.procurementRequestPdf && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FaFilePdf className="w-5 h-5 text-red-600" />
                      <label className="text-sm font-medium text-gray-700">ملف طلب التدبير PDF</label>
                    </div>
                    <a
                      href={existingProcurement.data.procurementRequestPdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:text-blue-700 text-sm flex items-center gap-1"
                    >
                      عرض الملف
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  </div>
                </div>
              )}

              {/* Procurement Request Excel link */}
              {existingProcurement.data.procurementRequestExcel && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FaFileExcel className="w-5 h-5 text-green-600" />
                      <label className="text-sm font-medium text-gray-700">ملف طلب التدبير Excel</label>
                    </div>
                    <a
                      href={existingProcurement.data.procurementRequestExcel}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:text-blue-700 text-sm flex items-center gap-1"
                    >
                      عرض الملف                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  </div>
                </div>
              )}

              {/* Quantity Approval File link - shown conditionally */}
              {procurementTypeValue !== "حديد" && procurementTypeValue !== "اسمنت" && existingProcurement.data.quantityApprovalFile && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <label className="text-sm font-medium text-gray-700">اعتماد الكميات PDF</label>
                    </div>
                    <a
                      href={existingProcurement.data.quantityApprovalFile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:text-blue-700 text-sm flex items-center gap-1"
                    >
                      عرض الملف
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action buttons for create/update */}
        {mode !== "read" && (
          <div className="mt-6 flex gap-3">
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || isSubmitting} icon={<FaSave />}>
              {mode === "create" ? "إنشاء طلب تدبير" : "تحديث طلب التدبير"}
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
