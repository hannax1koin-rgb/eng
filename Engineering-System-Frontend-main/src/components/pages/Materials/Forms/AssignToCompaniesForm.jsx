import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { translateError } from "../../../../utils/errorTranslator";
import { FaPlus } from "react-icons/fa";
import { BiSolidTrash } from "react-icons/bi";

import PageTitle from "../../../ui/PageTitle/PageTitle";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import Input from "../../../ui/Input/Input";
import Button from "../../../ui/Button/Button";
import Loading from "../../../common/Loading/Loading";

import { createMaterialTransaction } from "../../../../api/materialsAPI";
import { getProjects } from "../../../../api/projectApi";
import { getCompanies } from "../../../../api/companyAPI";
import { getContractsByProject } from "../../../../api/contractAPI";
import { getUsers } from "../../../../api/userAPI";
import { getOngoingAuthorizations } from "../../../../api/authorizationAPI";
import { getProcurements } from "../../../../api/procurementsAPI";
import { IRON_DIAMETERS, CEMENT_TYPES, CEMENT_GRADES } from "../../../../constants/materialConstants";

// Material tabs configuration
const MATERIAL_TABS = [
  { id: "حديد", label: "حديد" },
  { id: "اسمنت", label: "اسمنت" },
  { id: "طوب", label: "طوب" },
  { id: "سيراميك", label: "سيراميك" },
  { id: "خرسانة", label: "خرسانة" },
  { id: "اخشاب", label: "اخشاب" },
  { id: "صحي", label: "صحي" },
  { id: "متنوع", label: "متنوع" },
];

const getProcurementRemainingQuantity = (procurement) => (
  procurement?.remainingQuantity ?? Math.max((procurement?.quantity || 0) - (procurement?.disbursedQuantity || 0), 0)
);

const getProcurementOrderLabel = (procurement) => {
  const orderName = procurement?.name || procurement?.purchaseOrderNumber || procurement?.orderNumber || `رقم ${procurement?._id?.substring(0, 6) || ""}`;
  const remaining = getProcurementRemainingQuantity(procurement);
  return `${orderName} (${procurement?.procurementType || ""}) - متبقي: ${remaining.toLocaleString()}`;
};

// Custom FileInput component with label inside
const CustomFileInput = React.forwardRef(({ label, error, required, onChange, ...props }, ref) => {
  const [fileName, setFileName] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileName(file?.name || "");
    if (onChange) {
      onChange(e);
    }
  };

  return (
    <div className="w-full">
      <div className="relative">
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          onChange={handleFileChange}
          ref={ref}
          {...props}
        />
        <div className={`w-full h-12 px-3 py-2 border rounded-lg bg-white flex items-center text-sm ${
          error ? 'border-red-500' : 'border-gray-300 hover:border-gray-400'
        }`}>
          <span className="text-gray-700 ml-2">{label}{required && <span className="text-red-500 mr-1">*</span>}:</span>
          <span className="text-gray-900 truncate flex-1">
            {fileName || "اختر ملف"}
          </span>
        </div>
      </div>
      {error && (
        <p className="text-red-500 text-xs mt-1">{error}</p>
      )}
    </div>
  );
});

CustomFileInput.displayName = "CustomFileInput";

export default function AssignToCompaniesForm() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("حديد");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [authorizationOptions, setAuthorizationOptions] = useState([]);

  // Form initialization
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useForm({
    defaultValues: {
      transactionType: 'تسكين علي الشركات',
      materialType: activeTab,
      project: null,
      authorizationRef: null,
      policyNumber: "",
      policyDate: "",
      indicativeValue: "",
      assignmentNumber: "",
      receivingOfficer: null,
      cementType: null,
      cementGrade: null,
      isPacked: { value: "false", label: "سائب" },
      file: null,
      procurementOrder: null,
      companyAllocations: [{
        company: null,
        quantity: "",
        diameter: null,
        value: "",
        recipient: "",
        companyReceiptFile: null
      }]
    }
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "companyAllocations"
  });

  // Watchers
  const selectedProject = watch("project");
  const projectId = typeof selectedProject === 'object' ? selectedProject?.value : selectedProject;
  const selectedAuthorization = watch("authorizationRef");
  const selectedProcurementOrder = watch("procurementOrder");
  const isPacked = watch("isPacked")?.value || watch("isPacked");
  const selectedProcurementOrderId = typeof selectedProcurementOrder === "object"
    ? selectedProcurementOrder?.value
    : selectedProcurementOrder;

  // دالة لحساب المجموع الكلي
  const calculateTotal = () => {
    const allocations = getValues("companyAllocations");
    
    if (!allocations || allocations.length === 0) {
      setTotalQuantity(0);
      return 0;
    }
    
    const sum = allocations.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      return sum + qty;
    }, 0);
    
    setTotalQuantity(sum);
    return sum;
  };

  // حساب المجموع عند تحميل الصفحة وعند أي تغيير
  useEffect(() => {
    calculateTotal();
  }, [fields.length]); // إعادة الحساب عند تغيير عدد الحقول

  // Update material type when tab changes
  useEffect(() => {
    setValue("materialType", activeTab);
    // Reset company allocations to single
    replace([{
      company: null,
      quantity: "",
      diameter: null,
      value: "",
      recipient: "",
      companyReceiptFile: null
    }]);
    // Reset other dependent fields
    setValue("project", null);
    setValue("authorizationRef", null);
    setValue("procurementOrder", null);
    setValue("receivingOfficer", null);
    setValue("cementType", null);
    setValue("cementGrade", null);
    setTotalQuantity(0);
  }, [activeTab, setValue, replace]);

  // Check if multiple companies are allowed
  const allowMultipleCompanies = React.useMemo(() => {
    if (!activeTab) return false;
    
    if ([
      'حديد',
      'طوب',
      'سيراميك',
      'خرسانة',
      'اخشاب',
      'صحي'
    ].includes(activeTab)) {
      return true;
    }
    
    if (activeTab === 'اسمنت') {
      return isPacked === 'true';
    }
    
    return false;
  }, [activeTab, isPacked]);

  // Data queries
  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: companiesRes } = useQuery({
    queryKey: ["companies"],
    queryFn: () => getCompanies({ page: 1, limit: 1000 }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: projectContractsRes } = useQuery({
    queryKey: ["projectContractsForCompanies", projectId],
    queryFn: () => getContractsByProject(projectId, { page: 1, limit: 1000 }),
    enabled: !!projectId,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const projectCompanyOptions = React.useMemo(() => {
    const contracts = projectContractsRes?.data || [];
    const companyMap = new Map();

    contracts.forEach((contract) => {
      const company = contract.company;
      const companyId = typeof company === "object" ? company?._id : company;
      if (!companyId) return;

      const companyName =
        contract.companyName ||
        (typeof company === "object" ? company.companyName : "") ||
        "شركة";

      if (!companyMap.has(String(companyId))) {
        companyMap.set(String(companyId), {
          value: companyId,
          label: company?.commercialRegister
            ? `${companyName} - سجل ${company.commercialRegister}`
            : companyName,
        });
      }
    });

    return Array.from(companyMap.values());
  }, [projectContractsRes?.data]);

  const { data: usersRes } = useQuery({
    queryKey: ["usersForMaterials"],
    queryFn: () => getUsers({ page: 1, limit: 1000 }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: procurementOrdersRes, isLoading: procurementOrdersLoading } = useQuery({
    queryKey: ["procurementOrders", activeTab],
    queryFn: () => getProcurements({ page: 1, limit: 1000 }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Filter procurement orders based on active tab's procurement type
  const filteredProcurementOrders = React.useMemo(() => {
    if (!procurementOrdersRes?.data) return [];
    
    // For tabs that use procurement orders (not حديد and اسمنت)
    if (['متنوع'].includes(activeTab)) {
      return procurementOrdersRes.data.filter(po => 
        !['طوب', 'سيراميك', 'خرسانة', 'اخشاب', 'صحي', 'اسمنت', 'حديد'].includes(po.procurementType)
      );
    }
    if (['طوب', 'سيراميك', 'خرسانة', 'اخشاب', 'صحي'].includes(activeTab)) {
      return procurementOrdersRes.data.filter(po => po.procurementType === activeTab);
    }
    
    return procurementOrdersRes.data;
  }, [procurementOrdersRes?.data, activeTab]);

  const selectedProcurementRemaining = React.useMemo(() => {
    const selectedOrder = filteredProcurementOrders.find((po) => po._id === selectedProcurementOrderId);
    return selectedOrder ? getProcurementRemainingQuantity(selectedOrder) : null;
  }, [filteredProcurementOrders, selectedProcurementOrderId]);

  // Fetch ongoing authorizations for iron
  const { data: authorizationsRes } = useQuery({
    queryKey: ["ongoingAuthorizations", projectId],
    queryFn: () => getOngoingAuthorizations({ 
      project: projectId,
      materialType: 'حديد',
      status: 'active'
    }),
    enabled: !!projectId && activeTab === 'حديد',
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Officer options for iron - populated from selected authorization
  const officerOptions = React.useMemo(() => {
    // If an authorization is selected, get officers from it
    if (selectedAuthorization && authorizationsRes?.data) {
      const authId = typeof selectedAuthorization === 'object' ? selectedAuthorization.value : selectedAuthorization;
      const selectedAuth = authorizationsRes.data.find(auth => auth._id === authId);
      
      if (selectedAuth && selectedAuth.responsibleOfficer && selectedAuth.responsibleOfficer.length > 0) {
        return selectedAuth.responsibleOfficer.map((officerName, index) => ({
          value: officerName,
          label: officerName
        }));
      }
    }
    
    // Fallback to all officers if no authorization selected or no officers in authorization
    if (!usersRes?.data) return [];
    return usersRes.data
      .filter(u => u.role?.includes("OFFICER") || u.fullNameArabic?.includes("ضابط"))
      .map(u => ({
        value: u.fullNameArabic || u.fullNameEnglish || u.name || u._id,
        label: u.fullNameArabic || u.name || `مستخدم ${u._id?.substring(0, 8)}`
      }));
  }, [selectedAuthorization, authorizationsRes, usersRes]);

  // Auto-populate receiving officer when authorization is selected
  useEffect(() => {
    if (activeTab === 'حديد' && selectedAuthorization && authorizationsRes?.data) {
      const authId = typeof selectedAuthorization === 'object' ? selectedAuthorization.value : selectedAuthorization;
      const selectedAuth = authorizationsRes.data.find(auth => auth._id === authId);
      
      if (selectedAuth && selectedAuth.responsibleOfficer && selectedAuth.responsibleOfficer.length > 0) {
        // Set the first officer as default, or clear if user wants to select different one
        const firstOfficer = selectedAuth.responsibleOfficer[0];
        setValue("receivingOfficer", { value: firstOfficer, label: firstOfficer });
      }
    }
  }, [selectedAuthorization, authorizationsRes, activeTab, setValue]);


  useEffect(() => {
  if (!authorizationsRes?.data) return;

  const selectedAuthId = watch("authorizationRef")?.value || watch("authorizationRef");
  const allocations = watch("companyAllocations") || [];
  const totalCurrent = allocations.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0);

  const newOptions = authorizationsRes.data.map(auth => {
    // Original remaining from server (already considers previous transactions)
    const originalRemaining = (auth.authorizedValue && auth.authorizedValue > 0)
      ? (auth.remainingValue || 0)
      : (auth.remainingQuantity || 0);

    // If this auth is the currently selected one, subtract the current form total
    let effectiveRemaining = originalRemaining;
    if (selectedAuthId === auth._id) {
      effectiveRemaining = Math.max(originalRemaining - totalCurrent, 0);
    }

    return {
      value: auth._id,
      label: `${auth.authorizationNumber} - متبقي: ${effectiveRemaining.toLocaleString()}`
    };
  });

  setAuthorizationOptions(newOptions);
}, [authorizationsRes?.data, watch("authorizationRef"), watch("companyAllocations")]);

  // Get current diameters with companies for iron
  const currentDiametersWithCompanies = watch("companyAllocations", []).map(item => ({
    diameter: typeof item.diameter === 'object' ? item.diameter?.value : item.diameter,
    company: typeof item.company === 'object' ? item.company?.value : item.company
  }));

  const createMutation = useMutation({
    mutationFn: createMaterialTransaction,
    onSuccess: () => {
      toast.success("تم تسكين المعاملة على الشركات بنجاح");
      setIsSubmitting(false);
      reset();
      setTotalQuantity(0);
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء الإضافة");
      setIsSubmitting(false);
    }
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    // Always compute total from submitted data (not stale state)
    const actualTotal = (data.companyAllocations || []).reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0);

    if (activeTab === 'حديد') {
      const hasInvalidDiameter = data.companyAllocations?.some((item, index) => {
        if (!item.diameter || item.diameter === '') {
          toast.error(`القطر مطلوب للشركة ${index + 1}`);
          return true;
        }
        return false;
      });
      
      if (hasInvalidDiameter) {
        setIsSubmitting(false);
        return;
      }

      // Validate total quantity against authorization remaining value
      if (data.authorizationRef && authorizationsRes?.data) {
        const authId = typeof data.authorizationRef === 'object' ? data.authorizationRef.value : data.authorizationRef;
        const selectedAuth = authorizationsRes.data.find(auth => auth._id === authId);
        
        if (selectedAuth) {
          const originalRemaining = (selectedAuth.authorizedValue && selectedAuth.authorizedValue > 0)
            ? (selectedAuth.remainingValue || 0)
            : (selectedAuth.remainingQuantity || 0);
          
          if (actualTotal > originalRemaining) {
            toast.error(`إجمالي كمية البوليصة (${actualTotal.toLocaleString()}) يتجاوز المتبقي في رقم التفويض (${originalRemaining.toLocaleString()})`);
            setIsSubmitting(false);
            return;
          }
        }
      }
    }

    if (
      activeTab !== 'حديد' &&
      activeTab !== 'اسمنت' &&
      data.procurementOrder &&
      selectedProcurementRemaining !== null &&
      actualTotal > selectedProcurementRemaining
    ) {
      toast.error(`إجمالي الكمية (${actualTotal.toLocaleString()}) أكبر من المتبقي في أمر التوريد (${selectedProcurementRemaining.toLocaleString()})`);
      setIsSubmitting(false);
      return;
    }

    if (Object.keys(errors).length > 0) {
      toast.error("يوجد أخطاء في البيانات المدخلة");
      setIsSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();

      if (data.file?.[0]) {
        formData.append("policyFile", data.file[0]);
      }

      const processedAllocations = data.companyAllocations?.map((item, index) => {
        if (item.companyReceiptFile?.[0] && fields.length > 1) {
          formData.append(`companyReceiptFile_${index}`, item.companyReceiptFile[0]);
        }
        
        return {
          company: typeof item.company === 'object' ? item.company.value : item.company,
          quantity: parseFloat(item.quantity) || 0,
          value: parseFloat(item.value) || 0,
          diameter: typeof item.diameter === 'object' ? item.diameter?.value : item.diameter,
          recipient: item.recipient || ""
        };
      });

      // Always compute actual total from submitted data to avoid stale state
      const actualTotal = (data.companyAllocations || []).reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0);

      formData.append("companyAllocations", JSON.stringify(processedAllocations));
      formData.append("totalPolicyQuantity", actualTotal);
      formData.append("quantity", actualTotal);

      const commonFields = [
        'transactionType', 'policyNumber', 'policyDate', 'indicativeValue', 
        'assignmentNumber', 'materialType', 'indicativeCategory'
      ];
      commonFields.forEach(key => {
        if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
          formData.append(key, data[key]);
        }
      });

      ['project', 'cementType', 'cementGrade', 'receivingOfficer', 'isPacked'].forEach(key => {
        const val = data[key];
        if (val !== undefined && val !== null) {
          formData.append(key, typeof val === 'object' ? val.value : val);
        }
      });

      if (data.authorizationRef && activeTab === 'حديد') {
        const authVal = typeof data.authorizationRef === 'object' ? data.authorizationRef.value : data.authorizationRef;
        formData.append("authorizationNumber", authVal);
        formData.append("authorizationId", authVal);
      }

      if (data.procurementOrder) {
        const procurementVal = typeof data.procurementOrder === 'object' ? data.procurementOrder.value : data.procurementOrder;
        formData.append("procurementOrder", procurementVal);
      }

      if (activeTab === 'متنوع') {
        formData.append("value", data.indicativeValue || 0);
      }

      createMutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الإرسال");
      setIsSubmitting(false);
    }
  };

  // Render tabs
  const renderTabs = () => (
    <div className="flex border-b border-gray-200 mb-6">
      {MATERIAL_TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setActiveTab(tab.id)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === tab.id
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );

  // Render iron form
  const renderIronForm = () => (
    <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Project */}
        <div>
          <Controller
            name="project"
            control={control}
            rules={{ required: "المشروع مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                loadOptionsFn={async () => projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
                label="المشروع"
                value={field.value}
                onChange={(val) => {
                  field.onChange(val);
                  setValue('authorizationRef', null);
                }}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isRequired
                placeholder="اختر المشروع"
              />
            )}
          />
        </div>

        {/* Authorization Number */}
        <div>
          <Controller
            name="authorizationRef"
            control={control}
            rules={{ required: "رقم التفويض مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={authorizationOptions}
                label="رقم التفويض"
                value={field.value}
                onChange={(val) => {
                  field.onChange(val);
                  // Clear receiving officer when authorization changes
                  setValue("receivingOfficer", null);
                }}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isDisabled={!projectId}
                isRequired
                placeholder={projectId ? "اختر رقم التفويض" : "اختر المشروع أولاً"}
              />
            )}
          />
        </div>

        {/* Policy Number */}
        <div>
          <Input
            label="رقم البوليصة"
            {...register("policyNumber", { required: "رقم البوليصة مطلوب" })}
            error={errors.policyNumber}
            isRequired
          />
        </div>

        {/* Policy Date */}
        <div>
          <Input
            label="تاريخ البوليصة"
            type="date"
            {...register("policyDate", { required: "تاريخ البوليصة مطلوب" })}
            error={errors.policyDate}
            isRequired
          />
        </div>

        {/* Indicative Category - NEW FIELD FOR TASK 2 */}
        <div>
          <Input
            label="الفئة الاسترشادية"
            type="number"
            step="0.01"
            {...register("indicativeCategory")}
            error={errors.indicativeCategory}
          />
        </div>

        {/* Receiving Officer */}
        <div>
          <Controller
            name="receivingOfficer"
            control={control}
            render={({ field }) => (
              <AppSelect
                options={officerOptions}
                label="اسم الضابط المستلم"
                value={field.value}
                onChange={field.onChange}
                isClearable
                isDisabled={!selectedAuthorization}
                placeholder={selectedAuthorization ? "اختر الضابط المستلم" : "اختر رقم التفويض أولاً"}
              />
            )}
          />
        </div>

        {/* Policy File - Label inside */}
        <div>
          <CustomFileInput
            label="ملف البوليصة"
            required={true}
            {...register("file")}
            error={errors.file?.message}
          />
        </div>
      </div>
    </div>
  );

  // Render cement form
  const renderCementForm = () => (
    <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Project */}
        <div>
          <Controller
            name="project"
            control={control}
            rules={{ required: "المشروع مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                loadOptionsFn={async () => projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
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
        {/* Policy Number */}
        <div>
          <Input
            label="رقم البوليصة"
            {...register("policyNumber", { required: "رقم البوليصة مطلوب" })}
            error={errors.policyNumber}
            isRequired
          />
        </div>

        {/* Policy Date */}
        <div>
          <Input
            label="تاريخ البوليصة"
            type="date"
            {...register("policyDate", { required: "تاريخ البوليصة مطلوب" })}
            error={errors.policyDate}
            isRequired
          />
        </div>

        {/* Cement Status */}
        <div>
          <Controller
            name="isPacked"
            control={control}
            render={({ field }) => (
              <AppSelect
                options={[
                  { value: "true", label: "معبا" },
                  { value: "false", label: "سائب" }
                ]}
                label="حالة الاسمنت"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>

        {/* Cement Type */}
        <div>
          <Controller
            name="cementType"
            control={control}
            rules={{ required: "نوع الاسمنت مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={CEMENT_TYPES}
                label="نوع الاسمنت"
                value={field.value}
                onChange={field.onChange}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isRequired
                placeholder="اختر نوع الاسمنت"
              />
            )}
          />
        </div>

        {/* Cement Grade */}
        <div>
          <Controller
            name="cementGrade"
            control={control}
            rules={{ required: "رتبة الاسمنت مطلوبة" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={CEMENT_GRADES}
                label="رتبة الاسمنت"
                value={field.value}
                onChange={field.onChange}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isRequired
                placeholder="اختر رتبة الاسمنت"
              />
            )}
          />
        </div>

        {/* Policy File - Label inside */}
        <div>
          <CustomFileInput
            label="ملف البوليصة"
            required={true}
            {...register("file")}
            error={errors.file?.message}
          />
        </div>
      </div>
    </div>
  );

  // Render building materials form - 4 columns
  const renderBuildingMaterialsForm = () => {
    return (
      <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Project */}
          <div>
            <Controller
              name="project"
              control={control}
              rules={{ required: "المشروع مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  loadOptionsFn={async () => projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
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
          {/* Procurement Order */}
          <div>
            <Controller
              name="procurementOrder"
              control={control}
              rules={{ required: "رقم امر التوريد مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={filteredProcurementOrders.map(po => ({
                    value: po._id,
                    label: getProcurementOrderLabel(po)
                  })) || []}
                  label="رقم امر التوريد"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  placeholder="اختر امر التوريد"
                />
              )}
            />
          </div>

          {/* Policy Number */}
          <div>
            <Input
              label="رقم البوليصة"
              {...register("policyNumber", { required: "رقم البوليصة مطلوب" })}
              error={errors.policyNumber}
              isRequired
            />
          </div>

          {/* Policy Date */}
          <div>
            <Input
              label="تاريخ البوليصة"
              type="date"
              {...register("policyDate", { required: "تاريخ البوليصة مطلوب" })}
              error={errors.policyDate}
              isRequired
            />
          </div>

          {/* Policy File - Label inside */}
          <div>
            <CustomFileInput
              label="ملف البوليصة"
              required={true}
              {...register("file")}
              error={errors.file?.message}
            />
          </div>
        </div>
      </div>
    );
  };

  // Render miscellaneous form
  const renderMiscellaneousForm = () => {
    return (
      <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Project */}
          <div>
            <Controller
              name="project"
              control={control}
              rules={{ required: "المشروع مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  loadOptionsFn={async () => projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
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
          {/* Procurement Order */}
          <div>
            <Controller
              name="procurementOrder"
              control={control}
              rules={{ required: "رقم امر التوريد مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={filteredProcurementOrders.map(po => ({
                    value: po._id,
                    label: getProcurementOrderLabel(po)
                  })) || []}
                  label="رقم امر التوريد"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  placeholder="اختر امر التوريد"
                />
              )}
            />
          </div>

          {/* Assignment Number */}
          <div>
            <Input
              label="رقم التسكين"
              {...register("assignmentNumber", { required: "رقم التسكين مطلوب" })}
              error={errors.assignmentNumber}
              isRequired
            />
          </div>

          {/* Assignment Date */}
          <div>
            <Input
              label="تاريخ التسكين"
              type="date"
              {...register("policyDate", { required: "تاريخ التسكين مطلوب" })}
              error={errors.policyDate}
              isRequired
            />
          </div>

          {/* Company */}
          <div>
            <Controller
              name="companyAllocations.0.company"
              control={control}
              rules={{ required: "الشركة مطلوبة" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={projectCompanyOptions}
                  label="اسم الشركة"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  isDisabled={!projectId}
                  placeholder={projectId ? "اختر الشركة" : "اختر المشروع أولاً"}
                />
              )}
            />
          </div>

          {/* Total Value */}
          <div>
            <Input
              label="اجمالي قيمة الخامات المنصرفة"
              type="number"
              step="0.01"
              {...register("indicativeValue", { required: "القيمة مطلوبة" })}
              error={errors.indicativeValue}
              isRequired
            />
          </div>

          {/* Company Receipt File - Label inside */}
          <div>
            <CustomFileInput
              label="ملف استلام الشركة"
              required={false}
              {...register("companyAllocations.0.companyReceiptFile")}
              error={errors.companyAllocations?.[0]?.companyReceiptFile?.message}
            />
          </div>
        </div>
      </div>
    );
  };

  // Render company allocations
  const renderCompanyAllocations = ({ showDiameter, showValue, showRecipient }) => {
    // Calculate how many elements per row based on what's shown
    let elementsCount = 1; // Company is always shown
    if (showDiameter) elementsCount++;
    elementsCount++; // Quantity is always shown
    if (showValue) elementsCount++;
    if (showRecipient) elementsCount++;
    if (fields.length > 1) elementsCount++; // File input for multiple companies

    // Determine grid columns based on number of elements
    const getGridClass = () => {
      if (elementsCount <= 3) return "lg:grid-cols-3";
      if (elementsCount === 4) return "lg:grid-cols-4";
      return "lg:grid-cols-5";
    };

    return (
      <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800">توزيع الشركات</h3>
          {allowMultipleCompanies && (
            <Button
              type="button"
              onClick={() => {
                append({ 
                  company: null, 
                  quantity: "", 
                  diameter: null, 
                  value: "",
                  recipient: "", 
                  companyReceiptFile: null 
                });
                // حساب المجموع بعد الإضافة
                setTimeout(calculateTotal, 50);
              }}
              variant="outline"
              size="sm"
              icon={<FaPlus />}
            >
              إضافة شركة
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="border border-gray-200 rounded-lg p-5 bg-white hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div className={`flex-1 grid grid-cols-1 md:grid-cols-2 ${getGridClass()} gap-4`}>
                  {/* Company - Always shown */}
                  <div>
                    <Controller
                      name={`companyAllocations.${index}.company`}
                      control={control}
                      rules={{ required: "الشركة مطلوبة" }}
                      render={({ field, fieldState }) => (
                        <AppSelect
                          options={projectCompanyOptions}
                          label="اسم الشركة"
                          value={field.value}
                          onChange={field.onChange}
                          isInvalid={!!fieldState.error}
                          error={fieldState.error?.message}
                          isRequired
                          isDisabled={!projectId}
                          placeholder={projectId ? "اختر الشركة" : "اختر المشروع أولاً"}
                        />
                      )}
                    />
                  </div>

                  {/* Diameter for Iron */}
                  {showDiameter && activeTab === 'حديد' && (
                    <div>
                      <Controller
                        name={`companyAllocations.${index}.diameter`}
                        control={control}
                        rules={{ required: "القطر مطلوب" }}
                        render={({ field, fieldState }) => {
                          const currentCompany = watch(`companyAllocations.${index}.company`);
                          const currentCompanyId = typeof currentCompany === 'object' ? currentCompany?.value : currentCompany;
                          
                          const availableDiameters = IRON_DIAMETERS.filter(d => {
                            const isUsedBySameCompany = currentDiametersWithCompanies?.some((cd, ci) => 
                              cd.diameter === d.value && 
                              cd.company === currentCompanyId && 
                              ci !== index
                            );
                            return !isUsedBySameCompany;
                          });

                          return (
                            <AppSelect
                              options={availableDiameters}
                              label="القطر"
                              value={field.value}
                              onChange={field.onChange}
                              isInvalid={!!fieldState.error}
                              error={fieldState.error?.message}
                              isRequired
                              placeholder="اختر القطر"
                            />
                          );
                        }}
                      />
                    </div>
                  )}

                  {/* Quantity - Always shown مع onChange مباشر */}
                  <div>
                    <Input
                      type="number"
                      step="0.01"
                      label="الكمية"
                      {...register(`companyAllocations.${index}.quantity`, { 
                        required: "الكمية مطلوبة",
                        min: { value: 0.01, message: "الكمية يجب أن تكون أكبر من 0" },
                        onChange: (e) => {
                          // حساب المجموع بعد تغيير القيمة
                          setTimeout(calculateTotal, 10);
                        }
                      })}
                      error={errors.companyAllocations?.[index]?.quantity}
                      isRequired
                    />
                  </div>

                  {/* Value */}
                  {showValue && (
                    <div>
                      <Input
                        type="number"
                        step="0.01"
                        label="اجمالي قيمة الخامات المنصرفة"
                        {...register(`companyAllocations.${index}.value`, { 
                          required: "القيمة مطلوبة",
                          min: { value: 0.01, message: "القيمة يجب أن تكون أكبر من 0" }
                        })}
                        error={errors.companyAllocations?.[index]?.value}
                        isRequired
                      />
                    </div>
                  )}

                  {/* Recipient */}
                  {showRecipient && (
                    <div key={`recipient-${field.id}`}>
                      <Input
                        label="اسم المستلم من الشركة"
                        {...register(`companyAllocations.${index}.recipient`)}
                        key={`recipient-input-${field.id}`}
                      />
                    </div>
                  )}

                  {/* Company Receipt File - Only for multiple companies */}
                  {fields.length > 1 && (
                    <div>
                      <CustomFileInput
                        label="ملف استلام الشركة"
                        required={false}
                        {...register(`companyAllocations.${index}.companyReceiptFile`)}
                        error={errors.companyAllocations?.[index]?.companyReceiptFile?.message}
                      />
                    </div>
                  )}
                </div>

                {/* Delete button */}
                {fields.length > 1 && (
                  <Button
                    type="button"
                    onClick={() => {
                      remove(index);
                      // حساب المجموع بعد الحذف
                      setTimeout(calculateTotal, 50);
                    }}
                    variant="danger"
                    size="icon"
                    className="mt-8"
                  >
                    <BiSolidTrash />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Total Quantity Display */}
        {fields.length > 0 && (
          <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-blue-700">إجمالي كمية البوليصة</span>
              <span className="text-xl font-bold text-blue-800">{totalQuantity.toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (projectsLoading || procurementOrdersLoading) return <Loading />;

  return (
    <section className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <PageTitle title="تسكين علي الشركات" />
      </div>

      {/* Tabs */}
      {renderTabs()}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Material Type Forms */}
        {activeTab === 'حديد' && (
          <>
            {renderIronForm()}
            {renderCompanyAllocations({
              showDiameter: true,
              showValue: false,
              showRecipient: true
            })}
          </>
        )}

        {activeTab === 'اسمنت' && (
          <>
            {renderCementForm()}
            {renderCompanyAllocations({
              showDiameter: false,
              showValue: false,
              showRecipient: true
            })}
          </>
        )}

        {['طوب', 'سيراميك', 'خرسانة', 'اخشاب', 'صحي'].includes(activeTab) && (
          <>
            {renderBuildingMaterialsForm()}
            {renderCompanyAllocations({
              showDiameter: false,
              showValue: true,
              showRecipient: true
            })}
          </>
        )}

        {activeTab === 'متنوع' && renderMiscellaneousForm()}

        {/* Submit Button */}
        <div className="flex justify-end mt-8">
          <Button 
            type="submit" 
            disabled={isSubmitting}
            className="min-w-[140px] h-10 text-base"
          >
            {isSubmitting ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </section>
  );
}
