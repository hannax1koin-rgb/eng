import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FaPlus } from "react-icons/fa";
import { BiSolidTrash } from "react-icons/bi";

import PageTitle from "../../ui/PageTitle/PageTitle";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";
import Loading from "../../common/Loading/Loading";

import { getProjectsOptions } from "../../../api/projectApi";
import { getCompaniesOptions } from "../../../api/companyAPI";
import {
  createBillOfQuantitie,
  getBillOfQuantitie,
  updateBillOfQuantitie,
} from "../../../api/billOfQuantitieAPI";
import { useAuth } from "../../../hooks/useAuth";
import useFormPersistence from "../../../hooks/useFormPersistence";

// Constants
const DISCIPLINES = [
  { value: "GENERAL", label: "اعتيادي" },
  { value: "PLUMBING", label: "صحي" },
  { value: "FIRE_FIGHTING", label: "حريق" },
  { value: "ELECTRICAL", label: "كهرباء" },
  { value: "HVAC", label: "تكييف" },
  { value: "MAINTENANCE", label: "صيانة" },
  { value: "LANDSCAPING", label: "زراعات" },
  { value: "INFRASTRUCTURE", label: "شبكة مرافق" },
  { value: "SWIMMING_POOLS", label: "حمامات سباحة" },
];

const FILE_UPLOADS = [
  { key: "boqExcel", label: "ملف BOQ Excel", required: true },
  { key: "boqPdf", label: "ملف BOQ PDF", required: true },
  { key: "priceAnalysisPdf", label: "تحليل الأسعار PDF", required: true },
  { key: "approvedDrawingsPdf", label: "الرسومات المعتمدة PDF", required: true },
  { key: "approvedDrawingsDwg", label: "الرسومات المعتمدة DWG", required: true },
  { key: "consultantApprovalPdf", label: "موافقة الاستشاري PDF", required: true },
  { key: "companyProfilePdf", label: "ملف الشركة PDF", required: true },
];

// Validation messages in Arabic
const VALIDATION_MESSAGES = {
  required: "هذا الحقل مطلوب",
  projectRequired: "يجب اختيار المشروع",
  companyRequired: "يجب اختيار الشركة",
  nameRequired: "اسم المقايسة مطلوب",
  nameMinLength: "الاسم يجب أن يكون 3 أحرف على الأقل",
  durationRequired: "مدة المشروع مطلوبة",
  durationMin: "مدة المشروع يجب أن تكون شهر على الأقل",
  areaRequired: "المسطح مطلوب",
  areaMin: "المسطح يجب أن يكون أكبر من صفر",
  steelPriceRequired: "سعر الحديد مطلوب",
  cementPriceRequired: "سعر الاسمنت مطلوب",
  completionPercentageRequired: "نسبة التنفيذ مطلوبة",
  unitRequired: "الوحدة التابع لها مطلوبة",
  disciplineTypeRequired: "نوع التخصص مطلوب",
  disciplineAmountRequired: "التكلفة مطلوبة",
  positiveNumber: "القيمة يجب أن تكون موجبة",
  percentageRange: "نسبة التنفيذ يجب أن تكون بين 0 و 100",
  fileRequired: "الملف مطلوب",
  fileTooLarge: "حجم الملف كبير جداً (الحد الأقصى 10 ميجابايت)",
  duplicateDiscipline: "هذا التخصص تم اختياره مسبقاً",
  atLeastOneDiscipline: "يجب إضافة تخصص واحد على الأقل",
};

// Utility function to get nested values
const getNestedValue = (obj, path) =>
  path
    .replace(/\[(\w+)\]/g, ".$1")
    .split(".")
    .reduce((acc, key) => acc?.[key], obj);

export default function BillOfQuantitieForm({ mode = "create" }) {
  const { user } = useAuth();
  const { id } = useParams();
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [formErrors, setFormErrors] = useState([]);

  const isUpdate = mode === "update";

  // Fetch BOQ data for update mode
  const { data: boqData, isLoading } = useQuery({
    queryKey: ["billOfQuantitie", id],
    queryFn: () => getBillOfQuantitie(id),
    select: (res) => res.data,
    enabled: isUpdate,
  });

  // Form initialization with validation
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    trigger,
    clearErrors,
    setError,
  } = useForm({
    defaultValues: {
      project: null,
      company: null,
      name: "",
      projectDuration: "",
      area: "",
      steelPrice: "",
      cementPrice: "",
      completionPercentage: "",
      disciplines: [],
      organizationalUnit: null,
      boqExcel: null,
      boqPdf: null,
      priceAnalysisPdf: null,
      approvedDrawingsPdf: null,
      approvedDrawingsDwg: null,
      consultantApprovalPdf: null,
      companyProfilePdf: null,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const { clearStorage } = useFormPersistence("boq_form", watch, setValue, mode);
  const { fields, append, remove } = useFieldArray({
    control,
    name: "disciplines",
  });

  // Watched values
  const selectedUnit = useWatch({ control, name: "organizationalUnit" });
  const watchArea = useWatch({ control, name: "area" });
  const disciplines = useWatch({ control, name: "disciplines" });

  // Calculate total of all discipline amounts
  const disciplinesTotal = React.useMemo(() => {
    if (!disciplines || !Array.isArray(disciplines)) return 0;
    return disciplines.reduce((total, discipline) => {
      const amount = Number(discipline.amount) || 0;
      return total + amount;
    }, 0);
  }, [disciplines]);

  // Permission checks
  const canSelectUnit =
    user.permissions.some(
      (p) =>
        p.action === "BillOfQuantitie:create:BillOfQuantitie" &&
        (p.scope === "ALL" || p.scope === "CUSTOM_UNIT")
    ) || user.role === "SUPER_ADMIN";

  const fixedUnit = user.permissions.some(
    (p) => p.action === "BillOfQuantitie:create:BillOfQuantitie" && p.scope === "OWN_UNIT"
  )
    ? user.organizationalUnit
    : null;

  // Collect all validation errors
  useEffect(() => {
    const errors_list = [];
    
    // Basic information errors
    if (errors.project) {
      errors_list.push({
        field: "project",
        message: errors.project.message || VALIDATION_MESSAGES.projectRequired,
        tab: "basic"
      });
    }
    if (errors.company) {
      errors_list.push({
        field: "company",
        message: errors.company.message || VALIDATION_MESSAGES.companyRequired,
        tab: "basic"
      });
    }
    if (errors.name) {
      errors_list.push({
        field: "name",
        message: errors.name.message || VALIDATION_MESSAGES.nameRequired,
        tab: "basic"
      });
    }
    if (errors.projectDuration) {
      errors_list.push({
        field: "projectDuration",
        message: errors.projectDuration.message || VALIDATION_MESSAGES.durationRequired,
        tab: "basic"
      });
    }
    if (errors.area) {
      errors_list.push({
        field: "area",
        message: errors.area.message || VALIDATION_MESSAGES.areaRequired,
        tab: "basic"
      });
    }
    if (errors.steelPrice) {
      errors_list.push({
        field: "steelPrice",
        message: errors.steelPrice.message || VALIDATION_MESSAGES.steelPriceRequired,
        tab: "basic"
      });
    }
    if (errors.cementPrice) {
      errors_list.push({
        field: "cementPrice",
        message: errors.cementPrice.message || VALIDATION_MESSAGES.cementPriceRequired,
        tab: "basic"
      });
    }
    if (errors.completionPercentage) {
      errors_list.push({
        field: "completionPercentage",
        message: errors.completionPercentage.message || VALIDATION_MESSAGES.completionPercentageRequired,
        tab: "basic"
      });
    }
    if (errors.organizationalUnit && canSelectUnit) {
      errors_list.push({
        field: "organizationalUnit",
        message: errors.organizationalUnit.message || VALIDATION_MESSAGES.unitRequired,
        tab: "basic"
      });
    }

    // Disciplines errors
    if (errors.disciplines) {
      if (Array.isArray(errors.disciplines)) {
        errors.disciplines.forEach((disciplineError, index) => {
          if (disciplineError?.type) {
            errors_list.push({
              field: `disciplines[${index}].type`,
              message: disciplineError.type.message || VALIDATION_MESSAGES.disciplineTypeRequired,
              tab: "disciplines"
            });
          }
          if (disciplineError?.amount) {
            errors_list.push({
              field: `disciplines[${index}].amount`,
              message: disciplineError.amount.message || VALIDATION_MESSAGES.disciplineAmountRequired,
              tab: "disciplines"
            });
          }
        });
      } else {
        errors_list.push({
          field: "disciplines",
          message: errors.disciplines.message || VALIDATION_MESSAGES.atLeastOneDiscipline,
          tab: "disciplines"
        });
      }
    }

    // File upload errors
    FILE_UPLOADS.forEach(({ key }) => {
      if (errors[key]) {
        errors_list.push({
          field: key,
          message: errors[key].message || VALIDATION_MESSAGES.fileRequired,
          tab: "documents"
        });
      }
    });

    setFormErrors(errors_list);
  }, [errors, canSelectUnit]);

  // Mutation
  const mutation = useMutation({
    mutationFn: isUpdate ? updateBillOfQuantitie : createBillOfQuantitie,
    onSuccess: (res) => {
      toast.success(
        isUpdate
          ? "تم تحديث المقايسة بنجاح"
          : "تم إنشاء المقايسة بنجاح"
      );
      setFormErrors([]);
      if (mode === "create") {
        clearStorage();
      }
    },
    onError: (err) => {
      
      // Handle API validation errors
      if (err.response?.data?.errors) {
        const apiErrors = err.response.data.errors;
        apiErrors.forEach(error => {
          setError(error.field, {
            type: "manual",
            message: error.message || "خطأ في البيانات المدخلة",
          });
        });
      }
      
      toast.error(
        isUpdate
          ? "حدث خطأ في تحديث المقايسة"
          : "حدث خطأ في إنشاء المقايسة"
      );
    },
  });

  // Validate before submission
  const validateForm = async (data) => {
    const isValid = await trigger();
    
    if (!isValid) {
      // Scroll to first error
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const element = document.querySelector(`[name="${firstErrorField}"]`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
      return false;
    }
    
    // Check if at least one discipline is added
    if (!data.disciplines || data.disciplines.length === 0) {
      setError("disciplines", {
        type: "manual",
        message: VALIDATION_MESSAGES.atLeastOneDiscipline
      });
      setActiveTab("disciplines");
      return false;
    }
    
    return true;
  };

  // Form submission
  const onSubmit = async (data) => {
    try {
      // Validate form
      const isValid = await validateForm(data);
      if (!isValid) return;

      const formData = new FormData();

      // Text fields
      const textFields = [
        "name",
        "projectDuration",
        "area",
        "steelPrice",
        "cementPrice",
        "completionPercentage",
      ];

      textFields.forEach((field) => {
        const value = getNestedValue(data, field);
        if (value !== undefined && value !== null && value !== "") {
          formData.append(field, value);
        }
      });

      // Disciplines - check for duplicates
      const disciplineTypes = data.disciplines.map(d => d.type?.value).filter(Boolean);
      const hasDuplicates = new Set(disciplineTypes).size !== disciplineTypes.length;
      
      if (hasDuplicates) {
        setError("disciplines", {
          type: "manual",
          message: VALIDATION_MESSAGES.duplicateDiscipline
        });
        setActiveTab("disciplines");
        return;
      }

      const selectedDisciplines = data.disciplines
        .filter((d) => d.type && d.amount)
        .map((d) => ({
          type: d.type.value,
          amount: Number(d.amount),
        }));

      if (selectedDisciplines.length > 0) {
        formData.append("disciplines", JSON.stringify(selectedDisciplines));
      }

      // File fields with validation
      for (const { key } of FILE_UPLOADS) {
        const value = getNestedValue(data, key);
        if (value instanceof FileList && value.length > 0) {
          const file = value[0];
          
          // Validate file size (10MB max)
          if (file.size > 10 * 1024 * 1024) {
            setError(key, {
              type: "manual",
              message: VALIDATION_MESSAGES.fileTooLarge
            });
            setActiveTab("documents");
            return;
          }
          
          formData.append(key, file);
        } else if (mode === "create" && !isUpdate) {
          // Required files for create mode
          setError(key, {
            type: "manual",
            message: VALIDATION_MESSAGES.fileRequired
          });
          setActiveTab("documents");
          return;
        }
      }

      // Select fields
      if (data.project?.value) {
        formData.append("project", data.project.value);
      }
      if (data.company?.value) {
        formData.append("company", data.company.value);
      }
      if (data.organizationalUnit) {
        formData.append("organizationalUnit", data.organizationalUnit._id);
      }

      mutation.mutate({
        id: data._id,
        data: formData,
      });
    } catch (error) {
      toast.error("حدث خطأ أثناء الإرسال");
    }
  };

  // Reset form with BOQ data
  useEffect(() => {
    if (isUpdate && boqData) {
      reset({
        ...boqData,
        project: boqData.project
          ? { value: boqData.project._id, label: boqData.project.name }
          : null,
        company: boqData.company
          ? { value: boqData.company._id, label: boqData.company.companyName }
          : null,
        organizationalUnit: boqData.organizationalUnit?.[0] || null,
        disciplines:
          boqData.disciplines?.map((d) => ({
            type: DISCIPLINES.find((opt) => opt.value === d.type) || {
              value: d.type,
              label: d.type,
            },
            amount: d.amount,
          })) || [],
      });
    }
  }, [isUpdate, boqData, reset]);

  // Set fixed unit
  useEffect(() => {
    if (!canSelectUnit) {
      setValue("organizationalUnit", user.organizationalUnit, {
        shouldValidate: true,
      });
    }
  }, [canSelectUnit, user, setValue]);

  // Render error summary
  const renderErrorSummary = () => {
    if (formErrors.length === 0) return null;

    // Group errors by tab
    const basicErrors = formErrors.filter(e => e.tab === "basic");
    const disciplinesErrors = formErrors.filter(e => e.tab === "disciplines");
    const documentsErrors = formErrors.filter(e => e.tab === "documents");

    return (
      <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="mr-3 flex-1">
            <h3 className="text-sm font-medium text-red-800">
              يوجد {formErrors.length} خطأ في البيانات
            </h3>
            <div className="mt-2 text-sm text-red-700">
              <ul className="list-disc pr-5 space-y-1">
                {basicErrors.length > 0 && (
                  <li>
                    <span className="font-medium">المعلومات الأساسية:</span>
                    <ul className="list-circle pr-5 mt-1">
                      {basicErrors.map((error, index) => (
                        <li key={`basic-${index}`}>{error.message}</li>
                      ))}
                    </ul>
                  </li>
                )}
                {disciplinesErrors.length > 0 && (
                  <li className="mt-2">
                    <span className="font-medium">التخصصات والتكاليف:</span>
                    <ul className="list-circle pr-5 mt-1">
                      {disciplinesErrors.map((error, index) => (
                        <li key={`disc-${index}`}>{error.message}</li>
                      ))}
                    </ul>
                  </li>
                )}
                {documentsErrors.length > 0 && (
                  <li className="mt-2">
                    <span className="font-medium">المرفقات:</span>
                    <ul className="list-circle pr-5 mt-1">
                      {documentsErrors.map((error, index) => (
                        <li key={`doc-${index}`}>{error.message}</li>
                      ))}
                    </ul>
                  </li>
                )}
              </ul>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (basicErrors.length > 0) setActiveTab("basic");
                  else if (disciplinesErrors.length > 0) setActiveTab("disciplines");
                  else if (documentsErrors.length > 0) setActiveTab("documents");
                }}
                className="text-xs bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded-full transition-colors"
              >
                الذهاب للأخطاء
              </button>
              <button
                type="button"
                onClick={() => setFormErrors([])}
                className="text-xs text-red-600 hover:text-red-800 px-3 py-1"
              >
                إخفاء
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render tabs
  const renderTabs = () => {
    const hasBasicErrors = formErrors.some(e => e.tab === "basic");
    const hasDisciplinesErrors = formErrors.some(e => e.tab === "disciplines");
    const hasDocumentsErrors = formErrors.some(e => e.tab === "documents");

    return (
      <div className="flex border-b border-gray-200 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("basic")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center ${
            activeTab === "basic"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          المعلومات الأساسية
          {hasBasicErrors && (
            <span className="mr-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("disciplines")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center ${
            activeTab === "disciplines"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          التخصصات والتكاليف
          {hasDisciplinesErrors && (
            <span className="mr-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("documents")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center ${
            activeTab === "documents"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          المرفقات
          {hasDocumentsErrors && (
            <span className="mr-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          )}
        </button>
      </div>
    );
  };

  // Render unit selection
  const renderUnitSelection = () => (
    <div className="col-span-full">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        الوحدة التابع لها <span className="text-red-500">*</span>
      </label>
      <div
        onClick={() => setIsUnitModalOpen(true)}
        className={`w-full p-2 border rounded-lg cursor-pointer ${
          selectedUnit ? 'border-green-300 bg-green-50' : 'border-gray-300 bg-white hover:border-gray-400'
        } ${errors.organizationalUnit ? 'border-red-500 bg-red-50' : ''}`}
      >
        {selectedUnit?.name || "اختر الوحدة التابع لها"}
      </div>
      {errors.organizationalUnit && (
        <p className="text-red-500 text-xs mt-1 flex items-center">
          <span className="ml-1">⚠️</span>
          {errors.organizationalUnit.message}
        </p>
      )}
    </div>
  );

  // Render disciplines section
  const renderDisciplines = () => (
    <div className="space-y-4">
      {/* Show discipline-level error summary */}
      {errors.disciplines && !Array.isArray(errors.disciplines) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-600 text-sm flex items-center">
            <span className="ml-2">⚠️</span>
            {errors.disciplines.message}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fields.map((field, index) => {
          // Get all currently selected types (except the current row)
          const selectedTypes = fields
            .filter((f, i) => i !== index)
            .map((f) => f.type?.value)
            .filter(Boolean);

          // Filter available options
          const availableOptions = DISCIPLINES.filter(
            (opt) => !selectedTypes.includes(opt.value)
          );

          return (
            <div
              key={field.id}
              className={`border rounded-lg p-4 bg-gray-50 hover:bg-gray-100 transition-colors ${
                errors.disciplines?.[index] ? 'border-red-300 bg-red-50' : 'border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-3">
                  {/* Discipline Type */}
                  <Controller
                    name={`disciplines.${index}.type`}
                    control={control}
                    rules={{ 
                      required: VALIDATION_MESSAGES.disciplineTypeRequired,
                      validate: (value) => {
                        if (!value) return true;
                        const duplicate = fields.some((f, i) => 
                          i !== index && f.type?.value === value.value
                        );
                        return !duplicate || VALIDATION_MESSAGES.duplicateDiscipline;
                      }
                    }}
                    render={({ field: controllerField, fieldState }) => (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          نوع التخصص <span className="text-red-500">*</span>
                        </label>
                        <AppSelect
                          options={availableOptions}
                          isCreatable={false}
                          value={controllerField.value}
                          onChange={controllerField.onChange}
                          isInvalid={!!fieldState.error}
                          error={fieldState.error?.message}
                          placeholder={
                            availableOptions.length === 0
                              ? "تم اختيار جميع التخصصات"
                              : "اختر التخصص"
                          }
                        />
                        {fieldState.error && (
                          <p className="text-red-500 text-xs mt-1 flex items-center">
                            <span className="ml-1">⚠️</span>
                            {fieldState.error.message}
                          </p>
                        )}
                      </div>
                    )}
                  />

                  {/* Amount */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      التكلفة <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      {...register(`disciplines.${index}.amount`, {
                        required: VALIDATION_MESSAGES.disciplineAmountRequired,
                        min: {
                          value: 0,
                          message: VALIDATION_MESSAGES.positiveNumber,
                        },
                      })}
                      className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.disciplines?.[index]?.amount ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.disciplines?.[index]?.amount && (
                      <p className="text-red-500 text-xs mt-1 flex items-center">
                        <span className="ml-1">⚠️</span>
                        {errors.disciplines[index].amount.message}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => remove(index)}
                  variant="danger"
                  size="icon"
                  className="mt-6"
                >
                  <BiSolidTrash />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Button
        type="button"
        onClick={() => append({ type: null, amount: "" })}
        icon={<FaPlus />}
        className="mt-4"
        disabled={fields.length >= DISCIPLINES.length}
      >
        إضافة تخصص
      </Button>

      {/* Total Disciplines Value */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-blue-700">إجمالي قيمة التخصصات</span>
          <span className="text-lg font-bold text-blue-800">{disciplinesTotal.toLocaleString()}</span>
        </div>
      </div>

      {/* Show message when all disciplines are selected */}
      {fields.length >= DISCIPLINES.length && (
        <p className="text-sm text-amber-600 mt-2 flex items-center">
          <span className="ml-1">ℹ️</span>
          تم إضافة جميع التخصصات المتاحة
        </p>
      )}
    </div>
  );

  if (isLoading) return <Loading />;

  return (
    <section>
      {/* Header */}
      <div className="mb-6">
        <PageTitle
          title={isUpdate ? "تعديل المقايسة" : "إضافة مقايسة جديدة"}
        />
      </div>

      {/* Error Summary */}
      {renderErrorSummary()}

      {/* Tabs */}
      {renderTabs()}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* Basic Information Tab */}
        {activeTab === "basic" && (
          <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Project */}
              <div>
                <Controller
                  name="project"
                  control={control}
                  rules={{ required: VALIDATION_MESSAGES.projectRequired }}
                  render={({ field, fieldState }) => (
                    <AppSelect
                      loadOptionsFn={getProjectsOptions}
                      isCreatable={false}
                      label="المشروع"
                      value={field.value}
                      onChange={field.onChange}
                      isInvalid={!!fieldState.error}
                      error={fieldState.error?.message}
                      isRequired
                      placeholder="اختر المشروع"
                    />
                  )}
                />
              </div>

              {/* Company */}
              <div>
                <Controller
                  name="company"
                  control={control}
                  rules={{ required: VALIDATION_MESSAGES.companyRequired }}
                  render={({ field, fieldState }) => (
                    <AppSelect
                      loadOptionsFn={getCompaniesOptions}
                      isCreatable={false}
                      label="الشركة"
                      value={field.value}
                      onChange={field.onChange}
                      isInvalid={!!fieldState.error}
                      error={fieldState.error?.message}
                      isRequired
                      placeholder="اختر الشركة"
                    />
                  )}
                />
              </div>

              {/* BOQ Name */}
              <div>
                <Input
                  label="اسم المقايسة"
                  required
                  {...register("name", { 
                    required: VALIDATION_MESSAGES.nameRequired,
                    minLength: {
                      value: 3,
                      message: VALIDATION_MESSAGES.nameMinLength
                    }
                  })}
                  error={errors.name}
                />
              </div>

              {/* Project Duration */}
              <div>
                <Input
                  type="number"
                  label="مدة المشروع (بالشهور)"
                  required
                  {...register("projectDuration", {
                    required: VALIDATION_MESSAGES.durationRequired,
                    min: {
                      value: 1,
                      message: VALIDATION_MESSAGES.durationMin
                    },
                  })}
                  error={errors.projectDuration}
                />
              </div>

              {/* Area */}
              <div>
                <Input
                  type="number"
                  label="المسطح"
                  required
                  {...register("area", { 
                    required: VALIDATION_MESSAGES.areaRequired,
                    min: {
                      value: 0.01,
                      message: VALIDATION_MESSAGES.areaMin
                    }
                  })}
                  error={errors.area}
                />
              </div>

              {/* Price Per Meter (Calculated) */}
              <div>
                <Input
                  type="number"
                  label="سعر المتر المسطح"
                  name="pricePerMeter"
                  id="pricePerMeter"
                  value={disciplinesTotal && (boqData?.area || watchArea) 
                    ? (disciplinesTotal / (boqData?.area || watchArea)).toFixed(2) 
                    : ""}
                  readOnly
                  placeholder="يحسب تلقائياً"
                />
              </div>

              {/* Steel Price */}
              <div>
                <Input
                  type="number"
                  label="سعر الحديد"
                  required
                  {...register("steelPrice", { 
                    required: VALIDATION_MESSAGES.steelPriceRequired,
                    min: {
                      value: 0,
                      message: VALIDATION_MESSAGES.positiveNumber
                    }
                  })}
                  error={errors.steelPrice}
                />
              </div>

              {/* Cement Price */}
              <div>
                <Input
                  type="number"
                  label="سعر الاسمنت"
                  required
                  {...register("cementPrice", { 
                    required: VALIDATION_MESSAGES.cementPriceRequired,
                    min: {
                      value: 0,
                      message: VALIDATION_MESSAGES.positiveNumber
                    }
                  })}
                  error={errors.cementPrice}
                />
              </div>

              {/* Completion Percentage */}
              <div>
                <Input
                  type="number"
                  label="نسبة التنفيذ"
                  required
                  min="0"
                  max="100"
                  step="0.01"
                  {...register("completionPercentage", {
                    required: VALIDATION_MESSAGES.completionPercentageRequired,
                    min: { value: 0, message: VALIDATION_MESSAGES.percentageRange },
                    max: { value: 100, message: VALIDATION_MESSAGES.percentageRange },
                  })}
                  error={errors.completionPercentage}
                  placeholder="0 - 100"
                />
              </div>
            </div>

            {/* Unit Selection */}
            {canSelectUnit && renderUnitSelection()}
          </div>
        )}

        {/* Disciplines Tab */}
        {activeTab === "disciplines" && (
          <div className="border-b border-gray-200 pb-6 mb-4">
            {renderDisciplines()}
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === "documents" && (
          <div className="border-b border-gray-200 pb-6 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FILE_UPLOADS.map(({ key, label, required }) => (
                <div key={key}>
                  <FileInput
                    label={label}
                    id={key}
                    required={mode === "create" ? required : false}
                    existingFiles={isUpdate && boqData?.[key] ? [boqData[key]] : []}
                    {...register(key, {
                      required: mode === "create" ? VALIDATION_MESSAGES.fileRequired : false,
                      validate: {
                        fileSize: (files) => {
                          if (files && files[0]) {
                            return files[0].size <= 10 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                          }
                          return true;
                        }
                      }
                    })}
                  />
                  {errors[key] && (
                    <p className="text-red-500 text-xs mt-1 flex items-center">
                      <span className="ml-1">⚠️</span>
                      {errors[key].message}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-4">
              {isUpdate ? "اترك الحقل فارغاً إذا لم ترد تغيير الملف" : "جميع الملفات مطلوبة"}
            </p>
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-6 flex items-center gap-4">
          <Button 
            type="submit" 
            disabled={mutation.isPending || isSubmitting}
            className="min-w-[120px]"
          >
            {mutation.isPending || isSubmitting ? "جاري الحفظ..." : (isUpdate ? "تحديث" : "حفظ")}
          </Button>
          
          {/* Show validation status */}
          {formErrors.length > 0 && (
            <p className="text-sm text-red-600 flex items-center">
              <span className="ml-1">⚠️</span>
              يوجد {formErrors.length} خطأ في البيانات
            </p>
          )}
        </div>
      </form>

      {/* Unit Selection Modal */}
      <OrganizationalTreeModal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSelect={(unit) => {
          setValue("organizationalUnit", unit[0], {
            shouldValidate: true,
          });
          clearErrors("organizationalUnit");
        }}
        multiple={false}
      />
    </section>
  );
}
