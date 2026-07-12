import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FaPlus, FaTrash, FaExclamationTriangle, FaInfoCircle, FaCalculator, FaFileUpload, FaBuilding, FaChartLine } from "react-icons/fa";
import { HiOutlineCurrencyDollar, HiOutlineChartBar } from "react-icons/hi";
import { MdWarning, MdCheckCircle } from "react-icons/md";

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
  { value: "GENERAL", label: "اعتيادي", icon: "🏗️", color: "bg-blue-100 text-blue-800" },
  { value: "PLUMBING", label: "صحي", icon: "🚰", color: "bg-cyan-100 text-cyan-800" },
  { value: "FIRE_FIGHTING", label: "حريق", icon: "🔥", color: "bg-red-100 text-red-800" },
  { value: "ELECTRICAL", label: "كهرباء", icon: "⚡", color: "bg-yellow-100 text-yellow-800" },
  { value: "HVAC", label: "تكييف", icon: "❄️", color: "bg-indigo-100 text-indigo-800" },
  { value: "MAINTENANCE", label: "صيانة", icon: "🔧", color: "bg-gray-100 text-gray-800" },
  { value: "LANDSCAPING", label: "زراعات", icon: "🌿", color: "bg-green-100 text-green-800" },
  { value: "INFRASTRUCTURE", label: "شبكة مرافق", icon: "🏭", color: "bg-purple-100 text-purple-800" },
  { value: "SWIMMING_POOLS", label: "حمامات سباحة", icon: "🏊", color: "bg-teal-100 text-teal-800" },
];

const FILE_UPLOADS = [
  { key: "boqExcel", label: "ملف BOQ Excel", required: true, accept: ".xlsx,.xls", icon: "📊" },
  { key: "boqPdf", label: "ملف BOQ PDF", required: true, accept: ".pdf", icon: "📄" },
  { key: "priceAnalysisPdf", label: "تحليل الأسعار PDF", required: true, accept: ".pdf", icon: "💰" },
  { key: "approvedDrawingsPdf", label: "الرسومات المعتمدة PDF", required: true, accept: ".pdf", icon: "📐" },
  { key: "approvedDrawingsDwg", label: "الرسومات المعتمدة DWG", required: true, accept: ".dwg,.dxf", icon: "🎨" },
  { key: "consultantApprovalPdf", label: "موافقة الاستشاري PDF", required: true, accept: ".pdf", icon: "✍️" },
  { key: "companyProfilePdf", label: "ملف الشركة PDF", required: true, accept: ".pdf", icon: "🏢" },
  { key: "managementScanPdf", label: "سكان الإدارة PDF", required: false, accept: ".pdf", icon: "🏢" },
  { key: "authorityScanPdf", label: "سكان الهيئة PDF", required: false, accept: ".pdf", icon: "🏛️" },
];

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
  const [expandedDisciplines, setExpandedDisciplines] = useState({});

  const isUpdate = mode === "update";

  const { data: boqData, isLoading } = useQuery({
    queryKey: ["billOfQuantitie", id],
    queryFn: () => getBillOfQuantitie(id),
    select: (res) => res.data,
    enabled: isUpdate,
  });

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
      managementScanPdf: null,
      authorityScanPdf: null,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const { clearStorage } = useFormPersistence("boq_form", watch, setValue, mode);
  const { fields, append, remove } = useFieldArray({
    control,
    name: "disciplines",
  });

  const selectedUnit = useWatch({ control, name: "organizationalUnit" });
  const watchArea = useWatch({ control, name: "area" });
  const disciplines = useWatch({ control, name: "disciplines" });
  const watchCompletionPercentage = useWatch({ control, name: "completionPercentage" });

  const disciplinesTotal = React.useMemo(() => {
    if (!disciplines || !Array.isArray(disciplines)) return 0;
    return disciplines.reduce((total, discipline) => {
      const amount = Number(discipline.amount) || 0;
      return total + amount;
    }, 0);
  }, [disciplines]);

  const averagePricePerMeter = disciplinesTotal && watchArea ? (disciplinesTotal / watchArea).toFixed(2) : 0;

  const canSelectUnit = user.role === "SUPER_ADMIN";
  const fixedUnit = canSelectUnit ? null : user.organizationalUnit;

  // Set fixed unit if user cannot select
  useEffect(() => {
    if (!canSelectUnit && fixedUnit) {
      setValue("organizationalUnit", fixedUnit, { shouldValidate: true });
    }
  }, [canSelectUnit, fixedUnit, setValue]);

  useEffect(() => {
    const errors_list = [];
    
    if (errors.project) {
      errors_list.push({ field: "project", message: errors.project.message || VALIDATION_MESSAGES.projectRequired, tab: "basic" });
    }
    if (errors.company) {
      errors_list.push({ field: "company", message: errors.company.message || VALIDATION_MESSAGES.companyRequired, tab: "basic" });
    }
    if (errors.name) {
      errors_list.push({ field: "name", message: errors.name.message || VALIDATION_MESSAGES.nameRequired, tab: "basic" });
    }
    if (errors.projectDuration) {
      errors_list.push({ field: "projectDuration", message: errors.projectDuration.message || VALIDATION_MESSAGES.durationRequired, tab: "basic" });
    }
    if (errors.area) {
      errors_list.push({ field: "area", message: errors.area.message || VALIDATION_MESSAGES.areaRequired, tab: "basic" });
    }
    if (errors.steelPrice) {
      errors_list.push({ field: "steelPrice", message: errors.steelPrice.message || VALIDATION_MESSAGES.steelPriceRequired, tab: "basic" });
    }
    if (errors.cementPrice) {
      errors_list.push({ field: "cementPrice", message: errors.cementPrice.message || VALIDATION_MESSAGES.cementPriceRequired, tab: "basic" });
    }
    if (errors.completionPercentage) {
      errors_list.push({ field: "completionPercentage", message: errors.completionPercentage.message || VALIDATION_MESSAGES.completionPercentageRequired, tab: "basic" });
    }
    if (errors.organizationalUnit && canSelectUnit) {
      errors_list.push({ field: "organizationalUnit", message: errors.organizationalUnit.message || VALIDATION_MESSAGES.unitRequired, tab: "basic" });
    }

    if (errors.disciplines) {
      if (Array.isArray(errors.disciplines)) {
        errors.disciplines.forEach((disciplineError, index) => {
          if (disciplineError?.type) {
            errors_list.push({ field: `disciplines[${index}].type`, message: disciplineError.type.message || VALIDATION_MESSAGES.disciplineTypeRequired, tab: "disciplines" });
          }
          if (disciplineError?.amount) {
            errors_list.push({ field: `disciplines[${index}].amount`, message: disciplineError.amount.message || VALIDATION_MESSAGES.disciplineAmountRequired, tab: "disciplines" });
          }
        });
      } else {
        errors_list.push({ field: "disciplines", message: errors.disciplines.message || VALIDATION_MESSAGES.atLeastOneDiscipline, tab: "disciplines" });
      }
    }

    FILE_UPLOADS.forEach(({ key }) => {
      if (errors[key]) {
        errors_list.push({ field: key, message: errors[key].message || VALIDATION_MESSAGES.fileRequired, tab: "documents" });
      }
    });

    setFormErrors(errors_list);
  }, [errors, canSelectUnit]);

  const mutation = useMutation({
    mutationFn: isUpdate ? updateBillOfQuantitie : createBillOfQuantitie,
    onSuccess: (res) => {
      toast.success(isUpdate ? "تم تحديث المقايسة بنجاح" : "تم إنشاء المقايسة بنجاح");
      setFormErrors([]);
      if (mode === "create") {
        clearStorage();
      }
    },
    onError: (err) => {
      if (err.response?.data?.errors) {
        const apiErrors = err.response.data.errors;
        apiErrors.forEach(error => {
          setError(error.field, { type: "manual", message: error.message || "خطأ في البيانات المدخلة" });
        });
      }
      toast.error(isUpdate ? "حدث خطأ في تحديث المقايسة" : "حدث خطأ في إنشاء المقايسة");
    },
  });

  const validateForm = async (data) => {
    const isValid = await trigger();
    if (!isValid) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const element = document.querySelector(`[name="${firstErrorField}"]`);
        if (element) element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return false;
    }
    if (!data.disciplines || data.disciplines.length === 0) {
      setError("disciplines", { type: "manual", message: VALIDATION_MESSAGES.atLeastOneDiscipline });
      setActiveTab("disciplines");
      return false;
    }
    return true;
  };

  const onSubmit = async (data) => {
    try {
      const isValid = await validateForm(data);
      if (!isValid) return;

      const formData = new FormData();

      const textFields = ["name", "projectDuration", "area", "steelPrice", "cementPrice", "completionPercentage"];
      textFields.forEach((field) => {
        const value = getNestedValue(data, field);
        if (value !== undefined && value !== null && value !== "") {
          formData.append(field, value);
        }
      });

      const disciplineTypes = data.disciplines.map(d => d.type?.value).filter(Boolean);
      const hasDuplicates = new Set(disciplineTypes).size !== disciplineTypes.length;
      if (hasDuplicates) {
        setError("disciplines", { type: "manual", message: VALIDATION_MESSAGES.duplicateDiscipline });
        setActiveTab("disciplines");
        return;
      }

      const selectedDisciplines = data.disciplines
        .filter((d) => d.type && d.amount)
        .map((d) => ({ type: d.type.value, amount: Number(d.amount) }));

      if (selectedDisciplines.length > 0) {
        formData.append("disciplines", JSON.stringify(selectedDisciplines));
      }

      for (const { key } of FILE_UPLOADS) {
        const value = getNestedValue(data, key);
        if (value instanceof FileList && value.length > 0) {
          formData.append(key, value[0]);
        }
      }

      if (data.project?.value) formData.append("project", data.project.value);
      if (data.company?.value) formData.append("company", data.company.value);
      const resolvedUnit = data.organizationalUnit || (!canSelectUnit ? fixedUnit : null);
      if (resolvedUnit) formData.append("organizationalUnit", resolvedUnit._id);

      mutation.mutate({ id: data._id, data: formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الإرسال");
    }
  };

  useEffect(() => {
    if (isUpdate && boqData) {
      reset({
        ...boqData,
        project: boqData.project ? { value: boqData.project._id, label: boqData.project.name } : null,
        company: boqData.company ? { value: boqData.company._id, label: boqData.company.companyName } : null,
        organizationalUnit: boqData.organizationalUnit?.[0] || null,
        disciplines: boqData.disciplines?.map((d) => ({
          type: DISCIPLINES.find((opt) => opt.value === d.type) || { value: d.type, label: d.type },
          amount: d.amount,
        })) || [],
      });
    }
  }, [isUpdate, boqData, reset]);

  useEffect(() => {
    if (!canSelectUnit) {
      setValue("organizationalUnit", user.organizationalUnit, { shouldValidate: true });
    }
  }, [canSelectUnit, user, setValue]);

  const normalizeFileValue = (val) => {
    if (!val) return null;
    if (typeof val === "string") return val;
    if (typeof val === "object") {
      return val.url || val.path || val.filename || val.originalname || val.name || null;
    }
    return null;
  };

  const getExistingAttachment = (key) => {
    const fromAttachments = normalizeFileValue(boqData?.attachments?.[key]);
    if (fromAttachments) return fromAttachments;
    return normalizeFileValue(boqData?.[key]);
  };

  const getProgressColor = (percentage) => {
    if (percentage >= 75) return "bg-green-500";
    if (percentage >= 50) return "bg-blue-500";
    if (percentage >= 25) return "bg-yellow-500";
    return "bg-red-500";
  };

  const renderErrorSummary = () => {
    if (formErrors.length === 0) return null;

    const basicErrors = formErrors.filter(e => e.tab === "basic");
    const disciplinesErrors = formErrors.filter(e => e.tab === "disciplines");
    const documentsErrors = formErrors.filter(e => e.tab === "documents");

    return (
      <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <div className="bg-red-100 rounded-full p-2">
              <FaExclamationTriangle className="h-5 w-5 text-red-600" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold text-red-800 mb-2">
              يوجد {formErrors.length} خطأ في البيانات
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
              {basicErrors.length > 0 && (
                <div className="bg-white/50 rounded-lg p-3">
                  <p className="font-medium text-red-700 text-sm mb-2">📋 المعلومات الأساسية</p>
                  <ul className="space-y-1">
                    {basicErrors.map((error, index) => (
                      <li key={`basic-${index}`} className="text-xs text-red-600 flex items-center gap-1">
                        <span>•</span> {error.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {disciplinesErrors.length > 0 && (
                <div className="bg-white/50 rounded-lg p-3">
                  <p className="font-medium text-red-700 text-sm mb-2">💰 التخصصات والتكاليف</p>
                  <ul className="space-y-1">
                    {disciplinesErrors.map((error, index) => (
                      <li key={`disc-${index}`} className="text-xs text-red-600 flex items-center gap-1">
                        <span>•</span> {error.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {documentsErrors.length > 0 && (
                <div className="bg-white/50 rounded-lg p-3">
                  <p className="font-medium text-red-700 text-sm mb-2">📎 المرفقات</p>
                  <ul className="space-y-1">
                    {documentsErrors.map((error, index) => (
                      <li key={`doc-${index}`} className="text-xs text-red-600 flex items-center gap-1">
                        <span>•</span> {error.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  if (basicErrors.length > 0) setActiveTab("basic");
                  else if (disciplinesErrors.length > 0) setActiveTab("disciplines");
                  else if (documentsErrors.length > 0) setActiveTab("documents");
                }}
                className="text-sm bg-red-100 hover:bg-red-200 text-red-700 px-4 py-1.5 rounded-lg transition-colors font-medium"
              >
                الذهاب للأخطاء
              </button>
              <button
                type="button"
                onClick={() => setFormErrors([])}
                className="text-sm text-gray-600 hover:text-gray-800 px-3 py-1.5"
              >
                إخفاء
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTabs = () => {
    const hasBasicErrors = formErrors.some(e => e.tab === "basic");
    const hasDisciplinesErrors = formErrors.some(e => e.tab === "disciplines");
    const hasDocumentsErrors = formErrors.some(e => e.tab === "documents");

    return (
      <div className="flex border-b border-gray-200 mb-6 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("basic")}
          className={`relative px-6 py-3 text-sm font-medium transition-all duration-200 rounded-t-lg ${
            activeTab === "basic"
              ? "bg-blue-50 text-blue-700 border-b-2 border-blue-600"
              : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
          }`}
        >
          <div className="flex items-center gap-2">
            <FaBuilding className="w-4 h-4" />
            <span>المعلومات الأساسية</span>
            {hasBasicErrors && (
              <span className="absolute top-1 right-1">
                <span className="flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              </span>
            )}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("disciplines")}
          className={`relative px-6 py-3 text-sm font-medium transition-all duration-200 rounded-t-lg ${
            activeTab === "disciplines"
              ? "bg-green-50 text-green-700 border-b-2 border-green-600"
              : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
          }`}
        >
          <div className="flex items-center gap-2">
            <FaChartLine className="w-4 h-4" />
            <span>التخصصات والتكاليف</span>
            {hasDisciplinesErrors && (
              <span className="absolute top-1 right-1">
                <span className="flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              </span>
            )}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("documents")}
          className={`relative px-6 py-3 text-sm font-medium transition-all duration-200 rounded-t-lg ${
            activeTab === "documents"
              ? "bg-purple-50 text-purple-700 border-b-2 border-purple-600"
              : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
          }`}
        >
          <div className="flex items-center gap-2">
            <FaFileUpload className="w-4 h-4" />
            <span>المرفقات</span>
            {hasDocumentsErrors && (
              <span className="absolute top-1 right-1">
                <span className="flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              </span>
            )}
          </div>
        </button>
      </div>
    );
  };

  const renderUnitSelection = () => (
    <div className="col-span-full mt-4">
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        الوحدة التابع لها <span className="text-red-500">*</span>
      </label>
      <div
        onClick={() => canSelectUnit && setIsUnitModalOpen(true)}
        className={`w-full p-3 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
          selectedUnit 
            ? `border-green-400 ${canSelectUnit ? 'bg-green-50 hover:bg-green-100' : 'bg-gray-100 cursor-default'}`
            : `border-gray-300 ${canSelectUnit ? 'bg-white hover:border-gray-400 hover:bg-gray-50' : 'bg-gray-100 cursor-default'}`
        } ${errors.organizationalUnit ? 'border-red-500 bg-red-50' : ''}`}
      >
        <div className="flex items-center gap-2">
          <FaBuilding className="w-5 h-5 text-gray-500" />
          <span className="font-medium">{selectedUnit?.name || "اختر الوحدة التابع لها"}</span>
        </div>
      </div>
      {errors.organizationalUnit && (
        <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
          <FaExclamationTriangle className="w-3 h-3" />
          {errors.organizationalUnit.message}
        </p>
      )}
    </div>
  );

  const renderDisciplines = () => (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-blue-600 font-medium">عدد التخصصات</p>
              <p className="text-2xl font-bold text-blue-800">{fields.length}</p>
            </div>
            <div className="bg-blue-200 rounded-full p-3">
              <FaChartLine className="w-6 h-6 text-blue-700" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-green-600 font-medium">إجمالي التكاليف</p>
              <p className="text-2xl font-bold text-green-800">{disciplinesTotal.toLocaleString()}</p>
            </div>
            <div className="bg-green-200 rounded-full p-3">
              <HiOutlineCurrencyDollar className="w-6 h-6 text-green-700" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-purple-600 font-medium">متوسط سعر المتر</p>
              <p className="text-2xl font-bold text-purple-800">{averagePricePerMeter}</p>
            </div>
            <div className="bg-purple-200 rounded-full p-3">
              <FaCalculator className="w-6 h-6 text-purple-700" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-orange-600 font-medium">نسبة التنفيذ</p>
              <p className="text-2xl font-bold text-orange-800">{watchCompletionPercentage || 0}%</p>
            </div>
            <div className="bg-orange-200 rounded-full p-3">
              <HiOutlineChartBar className="w-6 h-6 text-orange-700" />
            </div>
          </div>
          {watchCompletionPercentage && (
            <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className={`h-1.5 rounded-full transition-all duration-500 ${getProgressColor(watchCompletionPercentage)}`}
                style={{ width: `${Math.min(watchCompletionPercentage, 100)}%` }}
              ></div>
            </div>
          )}
        </div>
      </div>

      {/* Discipline Cards */}
      {fields.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
          <div className="text-6xl mb-3">📊</div>
          <h3 className="text-lg font-medium text-gray-700 mb-2">لا توجد تخصصات مضافة</h3>
          <p className="text-sm text-gray-500 mb-4">أضف التخصصات والتكاليف الخاصة بالمقايسة</p>
          <Button
            type="button"
            onClick={() => append({ type: null, amount: "" })}
            icon={<FaPlus />}
            className="mx-auto"
          >
            إضافة تخصص
          </Button>
        </div>
      )}

      {/* Disciplines Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {fields.map((field, index) => {
          const selectedTypes = fields
            .filter((f, i) => i !== index)
            .map((f) => f.type?.value)
            .filter(Boolean);

          const availableOptions = DISCIPLINES.filter(
            (opt) => !selectedTypes.includes(opt.value)
          );
          
          const disciplineType = disciplines[index]?.type;
          const disciplineInfo = DISCIPLINES.find(d => d.value === disciplineType?.value);
          const isExpanded = expandedDisciplines[field.id];

          return (
            <div
              key={field.id}
              className={`group relative bg-white rounded-xl border-2 transition-all duration-300 overflow-hidden ${
                errors.disciplines?.[index] 
                  ? 'border-red-300 shadow-red-100' 
                  : 'border-gray-200 hover:border-green-300 hover:shadow-lg'
              }`}
            >
              {/* Card Header */}
              <div className={`p-4 ${disciplineInfo?.color || 'bg-gray-50'} border-b`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{disciplineInfo?.icon || '📋'}</span>
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {disciplineInfo?.label || `تخصص ${index + 1}`}
                      </h3>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {disciplineType?.label || 'لم يتم اختيار التخصص بعد'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedDisciplines(prev => ({ ...prev, [field.id]: !isExpanded }))}
                      className="p-1.5 hover:bg-white/50 rounded-lg transition-colors"
                    >
                      <svg className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    <Button
                      type="button"
                      onClick={() => remove(index)}
                      variant="danger"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <FaTrash />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-4">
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
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        نوع التخصص <span className="text-red-500">*</span>
                      </label>
                      <AppSelect
                        options={availableOptions}
                        isCreatable={false}
                        value={controllerField.value}
                        onChange={(value) => {
                          controllerField.onChange(value);
                          if (fieldState.error) clearErrors(`disciplines.${index}.type`);
                        }}
                        isInvalid={!!fieldState.error}
                        error={fieldState.error?.message}
                        placeholder={availableOptions.length === 0 ? "تم اختيار جميع التخصصات" : "اختر التخصص"}
                      />
                    </div>
                  )}
                />

                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    التكلفة <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">ج.م</span>
                    <input
                      type="number"
                      {...register(`disciplines.${index}.amount`, {
                        required: VALIDATION_MESSAGES.disciplineAmountRequired,
                        min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                      })}
                      className={`w-full p-3 pr-16 border-2 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all ${
                        errors.disciplines?.[index]?.amount 
                          ? 'border-red-500 bg-red-50' 
                          : 'border-gray-300 hover:border-green-300'
                      }`}
                      placeholder="أدخل التكلفة"
                    />
                  </div>
                  {errors.disciplines?.[index]?.amount && (
                    <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                      <FaExclamationTriangle className="w-3 h-3" />
                      {errors.disciplines[index].amount.message}
                    </p>
                  )}
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-gray-200 animate-fadeIn">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600 mb-2 flex items-center gap-1">
                        <FaInfoCircle className="w-3 h-3" />
                        معلومات إضافية
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-500">القيمة:</span>
                          <span className="mr-2 font-semibold text-gray-800">
                            {Number(disciplines[index]?.amount || 0).toLocaleString()} ج.م
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">النسبة من الإجمالي:</span>
                          <span className="mr-2 font-semibold text-gray-800">
                            {disciplinesTotal > 0 ? ((Number(disciplines[index]?.amount || 0) / disciplinesTotal) * 100).toFixed(1) : 0}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Button */}
      {fields.length < DISCIPLINES.length && fields.length > 0 && (
        <div className="flex justify-center mt-6">
          <Button
            type="button"
            onClick={() => append({ type: null, amount: "" })}
            icon={<FaPlus />}
            variant="secondary"
          >
            إضافة تخصص آخر
          </Button>
        </div>
      )}

      {/* Completion Message */}
      {fields.length >= DISCIPLINES.length && (
        <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
          <MdCheckCircle className="w-6 h-6 text-green-600" />
          <div>
            <p className="font-medium text-green-800">تم إضافة جميع التخصصات المتاحة</p>
            <p className="text-sm text-green-600">لقد قمت بإضافة {DISCIPLINES.length} تخصص كامل</p>
          </div>
        </div>
      )}

      {/* Warning when no disciplines */}
      {fields.length === 0 && (
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
          <MdWarning className="w-6 h-6 text-yellow-600" />
          <div>
            <p className="font-medium text-yellow-800">تنبيه: لم يتم إضافة أي تخصصات</p>
            <p className="text-sm text-yellow-600">يرجى إضافة تخصص واحد على الأقل لإكمال المقايسة</p>
          </div>
        </div>
      )}
    </div>
  );

  if (isLoading) return <Loading />;

  return (
    <section className="max-w-10xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <PageTitle title={isUpdate ? "تعديل المقايسة" : "إضافة مقايسة جديدة"} />
      </div>

      {renderErrorSummary()}
      {renderTabs()}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6">
        {/* Basic Information Tab */}
        {activeTab === "basic" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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

              <Input
                label="اسم المقايسة"
                required
                {...register("name", { 
                  required: VALIDATION_MESSAGES.nameRequired,
                  minLength: { value: 3, message: VALIDATION_MESSAGES.nameMinLength }
                })}
                error={errors.name}
              />

              <Input
                type="number"
                label="مدة المشروع (بالشهور)"
                required
                {...register("projectDuration", {
                  required: VALIDATION_MESSAGES.durationRequired,
                  min: { value: 1, message: VALIDATION_MESSAGES.durationMin },
                })}
                error={errors.projectDuration}
              />

              <Input
                type="number"
                label="المسطح"
                required
                {...register("area", { 
                  required: VALIDATION_MESSAGES.areaRequired,
                  min: { value: 0.01, message: VALIDATION_MESSAGES.areaMin }
                })}
                error={errors.area}
              />

              <Input
                type="number"
                label="سعر الحديد"
                required
                {...register("steelPrice", { 
                  required: VALIDATION_MESSAGES.steelPriceRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber }
                })}
                error={errors.steelPrice}
              />

              <Input
                type="number"
                label="سعر الاسمنت"
                required
                {...register("cementPrice", { 
                  required: VALIDATION_MESSAGES.cementPriceRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber }
                })}
                error={errors.cementPrice}
              />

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

            {(canSelectUnit || selectedUnit || fixedUnit) && renderUnitSelection()}
          </div>
        )}

        {/* Disciplines Tab */}
        {activeTab === "disciplines" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            {renderDisciplines()}
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === "documents" && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {FILE_UPLOADS.map(({ key, label, required, accept, icon }) => (
                <div key={key} className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <FileInput
                    label={label}
                    id={key}
                    required={mode === "create" ? required : false}
                    accept={accept}
                    existingFiles={isUpdate && getExistingAttachment(key) ? [getExistingAttachment(key)] : []}
                    {...register(key, {
                      validate: {
                        requiredInCreate: (files) => {
                          if (mode === "create" && required) {
                            return (files && files.length > 0) || VALIDATION_MESSAGES.fileRequired;
                          }
                          return true;
                        },
                        fileSize: (files) => {
                          if (files && files[0]) {
                            return files[0].size <= 10 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge;
                          }
                          return true;
                        },
                      },
                    })}
                  />
                  {errors[key] && (
                    <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                      <FaExclamationTriangle className="w-3 h-3" />
                      {errors[key].message}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-100">
              <p className="text-sm text-blue-800 flex items-center gap-2">
                <FaInfoCircle className="w-4 h-4" />
                {isUpdate ? "اترك الحقل فارغاً إذا لم ترد تغيير الملف" : "جميع الملفات مطلوبة"}
              </p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-8 flex items-center justify-between">
          <Button 
            type="submit" 
            disabled={mutation.isPending || isSubmitting}
            className="min-w-[150px]"
            size="lg"
          >
            {mutation.isPending || isSubmitting ? "جاري الحفظ..." : (isUpdate ? "تحديث المقايسة" : "حفظ المقايسة")}
          </Button>
          
          {formErrors.length > 0 && (
            <div className="flex items-center gap-2 text-red-600">
              <FaExclamationTriangle className="w-4 h-4" />
              <p className="text-sm">يوجد {formErrors.length} خطأ في البيانات</p>
            </div>
          )}
        </div>
      </form>

      <OrganizationalTreeModal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSelect={(unit) => {
          setValue("organizationalUnit", unit[0], { shouldValidate: true });
          clearErrors("organizationalUnit");
        }}
        multiple={false}
      />
    </section>
  );
}
