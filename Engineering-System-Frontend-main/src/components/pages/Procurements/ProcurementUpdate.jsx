import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useParams, useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaSave, FaTimes, FaPlay, FaCheck, FaTimes as FaReject, FaCheckCircle } from "react-icons/fa";
import toast from "react-hot-toast";

// API
import {
  getProcurement,
  updateProcurement,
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
  procurementTypeRequired: "نوع التوريد مطلوب",
  projectRequired: "المشروع مطلوب",
  companyRequired: "الشركة مطلوبة",
  nameRequired: "اسم طلب التدبير مطلوب",
  categoryRequired: "الفئة مطلوبة",
  quantityRequired: "الكمية مطلوبة",
  unitRequired: "الوحدة التابعة لها مطلوبة",
  positiveNumber: "القيمة يجب أن تكون موجبة",
  fileRequired: "الملف مطلوب",
  fileTooLarge: "حجم الملف كبير جداً (الحد الأقصى 5 ميجابايت)",
  miscellaneousRequired: "نوع المادة المتنوعة مطلوب",
};

export default function ProcurementUpdate() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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
  const { clearStorage } = useFormPersistence("procurement-update-form", watch, setValue, "update");

  // Watch fields
  const procurementType = watch("procurementType");
  const watchedCategory = watch("category");
  const watchedQuantity = watch("quantity");
  const selectedUnit = watch("organizationalUnit");

  // Compute value automatically
  const computedValue = (parseFloat(watchedCategory) || 0) * (parseFloat(watchedQuantity) || 0);

  useEffect(() => {
    setValue("value", computedValue, { shouldValidate: true });
  }, [computedValue, setValue]);

  // Fetch procurement data
  const { data: procurement, isLoading: procurementLoading } = useQuery({
    queryKey: ["procurement", id],
    queryFn: () => getProcurement(id),
    enabled: !!id,
  });

  // Fetch dropdown data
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

  // Permission-based unit handling
  const canSelectUnit = user?.role === "SUPER_ADMIN";
  const fixedUnit = canSelectUnit ? null : user?.organizationalUnit;

  useEffect(() => {
    if (!canSelectUnit && fixedUnit && (!selectedUnit || selectedUnit.length === 0)) {
      setValue("organizationalUnit", [fixedUnit], { shouldValidate: true });
    }
  }, [canSelectUnit, fixedUnit, setValue, selectedUnit]);

  // 🟢 تعبئة النموذج عند تحميل البيانات
  useEffect(() => {
    if (procurement?.data && projects?.data && companies?.data) {
      const data = procurement.data;


      // تحديد نوع التوريد الأساسي
      const mainType = data.mainprocurementType || data.procurementType;

      if (mainType === "متنوع") {
        // ✅ متنوع: اختر "متنوع" من القائمة
        setValue("procurementType", { value: "متنوع", label: "متنوع" });
        
        // ✅ نوع المادة المتنوعة = procurementType (القيمة الفعلية)
        setMiscellaneousType(data.procurementType || data.name);
        
        // ✅ اسم طلب التدبير = name (يمكن تعديله)
        setValue("name", data.name || data.procurementType);
      } else {
        // ✅ نوع عادي
        const typeOption = { value: data.procurementType, label: data.procurementType };
        setValue("procurementType", typeOption);
        setMiscellaneousType("");
        setValue("name", data.name || "");
      }

      // المشروع
      if (data.project) {
        const projectId = typeof data.project === 'object' ? data.project._id : data.project;
        const projectOption = projects.data.find(p => p._id === projectId);
        if (projectOption) {
          setValue("project", { value: projectOption._id, label: projectOption.name });
        }
      }

      // الشركة
      if (data.company) {
        const companyId = typeof data.company === 'object' ? data.company._id : data.company;
        const companyOption = companies.data.find(c => c._id === companyId);
        if (companyOption) {
          setValue("company", {
            value: companyOption._id,
            label: companyOption.securityApprovalNumber
              ? `${companyOption.companyName} (${companyOption.securityApprovalNumber})`
              : companyOption.companyName,
          });
        }
      }

      // الفئة والكمية والقيمة
      if (data.category) setValue("category", data.category);
      if (data.quantity !== undefined) setValue("quantity", data.quantity);
      if (data.value !== undefined) setValue("value", data.value);

      // الوحدات التابعة
      if (data.organizationalUnit && data.organizationalUnit.length > 0) {
        setValue("organizationalUnit", data.organizationalUnit);
      }
    }
  }, [procurement, projects, companies, setValue]);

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

  const updateMutation = useMutation({
    mutationFn: (data) => updateProcurement(id, data),
    onSuccess: () => {
      toast.success("تم تحديث طلب التوريد بنجاح!");
      clearStorage();
      queryClient.invalidateQueries({ queryKey: ["procurements"] });
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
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
      toast.success("تم إرسال طلب التوريد بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["procurements"] });
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const approveMutation = useMutation({
    mutationFn: (notes) => approveProcurement(id, { notes }),
    onSuccess: () => {
      toast.success("تم الموافقة على طلب التوريد بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["procurements"] });
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (reason) => rejectProcurement(id, { reason }),
    onSuccess: () => {
      toast.success("تم رفض طلب التوريد بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["procurements"] });
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const fulfillMutation = useMutation({
    mutationFn: () => fulfillProcurement(id),
    onSuccess: () => {
      toast.success("تم تنفيذ طلب التوريد بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["procurements"] });
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
      navigate("/procurements");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // تحديد ما إذا كان يجب إظهار حقل المادة المتنوعة
  const procurementTypeValue =
    typeof procurementType === "object" ? procurementType?.value : procurementType;

  const showMiscellaneousInput =
    procurementTypeValue === "متنوع" ||
    procurementTypeValue === "miscellaneous";

  // معالجة تقديم النموذج
  const onSubmit = async (data) => {
    setServerErrors([]);

    // التحقق من صحة الحقول
    if (showMiscellaneousInput && !miscellaneousType.trim()) {
      toast.error(VALIDATION_MESSAGES.miscellaneousRequired);
      return;
    }

    if ((!selectedUnit || selectedUnit.length === 0) && canSelectUnit) {
      toast.error(VALIDATION_MESSAGES.unitRequired);
      return;
    }

    const finalData = { ...data };
    finalData.value = computedValue;

    if (showMiscellaneousInput) {
      finalData.mainprocurementType = "متنوع";
      finalData.procurementType = miscellaneousType.trim(); // نوع المادة الفعلي
      finalData.name = data.name || miscellaneousType.trim(); // اسم الطلب (يمكن أن يكون مختلفاً)
    } else {
      finalData.mainprocurementType = procurementTypeValue;
      finalData.procurementType = procurementTypeValue;
    }

    // إنشاء نوع المادة إذا لم يكن موجودًا (للمتنوع)
    if (showMiscellaneousInput && miscellaneousType.trim()) {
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

    updateMutation.mutate(formData);
  };

  const handleSubmitForApproval = () => submitMutation.mutate();
  const handleApprove = () => {
    const notes = prompt("أدخل ملاحظات الموافقة:");
    if (notes !== null) approveMutation.mutate(notes);
  };
  const handleReject = () => {
    const reason = prompt("أدخل سبب الرفض:");
    if (reason !== null) rejectMutation.mutate(reason);
  };
  const handleFulfill = () => fulfillMutation.mutate();

  const handleReset = () => {
    reset();
    setMiscellaneousType("");
    setActiveTab("basic");
    clearStorage();
    toast.success("تم إعادة تعيين النموذج");
  };

  if (procurementLoading) return <Loading />;

  return (
    <section>
      <div className="mb-4">
        <PageTitle title="تعديل طلب التوريد" />
      </div>

      {updateMutation.isPending && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
          <svg className="animate-spin h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          جاري تحديث طلب التوريد...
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

      <form onSubmit={handleSubmit(onSubmit)}>
        {activeTab === "basic" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-6 mb-4">
              {/* نوع التوريد */}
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
                    isDisabled={materialTypesLoading}
                    isRequired
                    placeholder="اختر نوع التوريد"
                  />
                )}
              />

              {/* المشروع */}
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
                    isRequired
                    placeholder="اختر المشروع"
                  />
                )}
              />

              {/* الشركة */}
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
                    isRequired
                    placeholder="اختر الشركة"
                  />
                )}
              />

              {/* اسم طلب التدبير */}
              <Controller
                name="name"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.nameRequired }}
                render={({ field, fieldState }) => (
                  <ProcurementNameInput
                    label="اسم طلب التدبير"
                    value={field.value || ""}
                    onChange={field.onChange}
                    error={fieldState.error}
                    required
                  />
                )}
              />

              {/* الفئة */}
              <Input
                label="الفئة"
                type="number"
                step="any"
                {...register("category", {
                  required: VALIDATION_MESSAGES.categoryRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.category?.message}
                required
              />

              {/* الكمية */}
              <Input
                label="الكمية"
                type="number"
                step="any"
                {...register("quantity", {
                  required: VALIDATION_MESSAGES.quantityRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.quantity?.message}
                required
              />
            </div>

            {/* القيمة (محسوبة) */}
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

            {/* حقل نوع المادة المتنوعة (يظهر فقط عند اختيار "متنوع") */}
            {showMiscellaneousInput && (
              <div className="mb-4">
                <Input
                  label="نوع المادة المتنوعة"
                  value={miscellaneousType}
                  onChange={(e) => setMiscellaneousType(e.target.value)}
                  placeholder="ادخل اسم نوع المادة المتنوعة"
                  required
                  error={miscellaneousType.trim() === "" ? VALIDATION_MESSAGES.miscellaneousRequired : ""}
                />
                <p className="text-xs text-gray-500 mt-1">سيتم استخدام هذا الاسم كنوع التوريد الفعلي</p>
              </div>
            )}

            {/* الوحدة التابعة (اختياري حسب الصلاحيات) */}
            {(canSelectUnit || fixedUnit || selectedUnit?.length > 0) && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوحدة التابعة لها <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => canSelectUnit && setIsUnitModalOpen(true)}
                  className={`w-full p-2 border rounded-lg ${
                    canSelectUnit ? "cursor-pointer hover:border-gray-400" : "bg-gray-100 cursor-default"
                  } ${
                    selectedUnit && selectedUnit.length > 0
                      ? "border-green-300 bg-green-50"
                      : "border-gray-300"
                  } ${errors.organizationalUnit ? "border-red-500 bg-red-50" : ""}`}
                >
                  {selectedUnit && selectedUnit.length > 0
                    ? selectedUnit.map((u) => u.name).join("، ")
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
          </>
        )}

        {activeTab === "files" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b pb-6 mb-4">
          <div>
            <FileInput
              label="اعتماد الكميات pdf"
              id="quantityApprovalFile"
              required={false}
              existingFiles={
                procurement?.data?.quantityApprovalFile
                  ? [procurement.data.quantityApprovalFile]
                  : []
              }
              {...register("quantityApprovalFile", {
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

          <div>
            <FileInput
              label="ملف طلب التدبير pdf"
              id="procurementRequestPdf"
              required={false}
              existingFiles={
                procurement?.data?.procurementRequestPdf
                  ? [procurement.data.procurementRequestPdf]
                  : []
              }
              {...register("procurementRequestPdf", {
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

          <div>
            <FileInput
              label="ملف طلب التدبير excel"
              id="procurementRequestExcel"
              required={false}
              existingFiles={
                procurement?.data?.procurementRequestExcel
                  ? [procurement.data.procurementRequestExcel]
                  : []
              }
              {...register("procurementRequestExcel", {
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

          <div>
            <FileInput
              label="سكان قيمة الإدارة"
              id="managementValueFile"
              required={false}
              existingFiles={
                procurement?.data?.managementValueFile
                  ? [procurement.data.managementValueFile]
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

          <div>
            <FileInput
              label="سكان قيمة الهيئة"
              id="entityValueFile"
              required={false}
              existingFiles={
                procurement?.data?.entityValueFile
                  ? [procurement.data.entityValueFile]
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

        {/* أزرار الإجراءات */}
        <div className="mt-4 flex gap-2">
          <Button type="submit" disabled={updateMutation.isPending || isSubmitting} icon={<FaSave />}>
            تحديث طلب التوريد
          </Button>
        </div>

        {/* أزرار سير العمل (تظهر فقط في وضع التحديث) */}
        {procurement?.data && (
          <div className="flex justify-center gap-4 mt-8 p-4 bg-gray-50 rounded-lg">
            {procurement.data.status === 'draft' && (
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

            {(procurement.data.status.includes('review') || procurement.data.status === 'submitted') && (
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

            {procurement.data.status === 'approved' && (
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

      {/* نافذة اختيار الوحدات */}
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
