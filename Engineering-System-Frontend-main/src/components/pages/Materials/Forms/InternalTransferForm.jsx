import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { translateError } from "../../../../utils/errorTranslator";
import { FaPlus, FaSave, FaTimes } from "react-icons/fa";
import { BiSolidTrash } from "react-icons/bi";

import PageTitle from "../../../ui/PageTitle/PageTitle";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import Input from "../../../ui/Input/Input";
import Button from "../../../ui/Button/Button";
import Loading from "../../../common/Loading/Loading";

import { createMaterialTransaction, getMaterialTransactions } from "../../../../api/materialsAPI";
import { getCompanies } from "../../../../api/companyAPI";
import { getProcurements } from "../../../../api/procurementsAPI";
import { getProjects } from "../../../../api/projectApi";
import { IRON_DIAMETERS } from "../../../../constants/materialConstants";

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

export default function InternalTransferForm() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("حديد");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fromCompanyBalance, setFromCompanyBalance] = useState(0);
  const [diameterBalances, setDiameterBalances] = useState({});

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
      transactionType: 'تحويل داخلي',
      materialType: activeTab,
      project: null,
      fromCompany: null,
      toCompany: null,
      internalTransferPermitNumber: "",
      transferDate: "",
      indicativeValue: "",
      recipientName: "",
      procurementOrder: null,
      file: null,
      companyAllocations: [{
        diameter: null,
        quantity: "",
        toCompany: null,
        companyReceiptFile: null
      }]
    }
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "companyAllocations"
  });

  // Watchers
  const selectedFromCompany = watch("fromCompany");
  const selectedToCompany = watch("toCompany");
  const selectedProcurementOrder = watch("procurementOrder");
  
  // Extract values
  const fromCompanyValue = typeof selectedFromCompany === 'object' ? selectedFromCompany?.value : selectedFromCompany;
  const toCompanyValue = typeof selectedToCompany === 'object' ? selectedToCompany?.value : selectedToCompany;
  const procurementOrderValue = typeof selectedProcurementOrder === 'object' ? selectedProcurementOrder?.value : selectedProcurementOrder;

  // Get current diameters for iron
  const currentDiameters = watch("companyAllocations", []).map(item => 
    typeof item.diameter === 'object' ? item.diameter?.value : item.diameter
  ).filter(Boolean);

  // Update material type when tab changes
  useEffect(() => {
    setValue("materialType", activeTab);
    // Reset allocations
    replace([{ 
      diameter: null, 
      quantity: "",
      toCompany: null,
      companyReceiptFile: null 
    }]);
    // Reset other fields
    setValue("fromCompany", null);
    setValue("toCompany", null);
    setValue("procurementOrder", null);
    setValue("internalTransferPermitNumber", "");
    setValue("transferDate", "");
    setValue("indicativeValue", "");
    setValue("recipientName", "");
    setFromCompanyBalance(0);
    setDiameterBalances({});
  }, [activeTab, setValue, replace]);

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

  const { data: procurementOrdersRes, isLoading: procurementOrdersLoading } = useQuery({
    queryKey: ["procurementOrders"],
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

  // Fetch from company materials (incoming allocations)
  const { data: fromCompanyMaterialsRes, isLoading: balancesLoading } = useQuery({
    queryKey: ["fromCompanyMaterials", fromCompanyValue, activeTab],
    queryFn: () => getMaterialTransactions({ 
      company: fromCompanyValue,
      materialType: activeTab,
      page: 1, 
      limit: 1000 
    }),
    enabled: !!fromCompanyValue,
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Fetch outgoing internal transfers from this company (to subtract from balance)
  const { data: outgoingTransfersRes } = useQuery({
    queryKey: ["outgoingTransfers", fromCompanyValue, activeTab],
    queryFn: () => getMaterialTransactions({ 
      fromCompany: fromCompanyValue,
      materialType: activeTab,
      transactionType: 'تحويل داخلي',
      page: 1, 
      limit: 1000 
    }),
    enabled: !!fromCompanyValue,
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Calculate balances based on material type
  useEffect(() => {
    if (!fromCompanyMaterialsRes?.data || !fromCompanyValue) {
      setFromCompanyBalance(0);
      setDiameterBalances({});
      return;
    }

    // Calculate outgoing transfer quantities for iron (per diameter)
    const outgoingIron = {};
    let outgoingTotal = 0;
    if (outgoingTransfersRes?.data) {
      outgoingTransfersRes.data.forEach(transaction => {
        // For iron: subtract transferAllocations quantities
        if (activeTab === 'حديد' && transaction.transferAllocations) {
          transaction.transferAllocations.forEach(alloc => {
            if (alloc.diameter) {
              outgoingIron[alloc.diameter] = (outgoingIron[alloc.diameter] || 0) + (parseFloat(alloc.quantity) || 0);
            }
          });
        }
        // For non-iron: subtract transaction quantity
        if (activeTab !== 'حديد') {
          outgoingTotal += parseFloat(transaction.quantity || transaction.transferQuantity || 0);
        }
      });
    }

    if (activeTab === 'حديد') {
      const balances = {};
      fromCompanyMaterialsRes.data.forEach(transaction => {
        if (transaction.companyAllocations) {
          transaction.companyAllocations.forEach(alloc => {
            if (alloc.diameter) {
              balances[alloc.diameter] = (balances[alloc.diameter] || 0) + (parseFloat(alloc.quantity) || 0);
            }
          });
        }
      });
      // Subtract outgoing quantities per diameter
      Object.keys(outgoingIron).forEach(diameter => {
        balances[diameter] = (balances[diameter] || 0) - outgoingIron[diameter];
        if (balances[diameter] < 0) balances[diameter] = 0;
      });
      setDiameterBalances(balances);
      setFromCompanyBalance(Object.values(balances).reduce((sum, qty) => sum + qty, 0));
    } else {
      const total = fromCompanyMaterialsRes.data.reduce((sum, transaction) => {
        if (transaction.quantity) {
          return sum + parseFloat(transaction.quantity);
        }
        if (transaction.companyAllocations) {
          return sum + transaction.companyAllocations.reduce((s, alloc) => s + (parseFloat(alloc.quantity) || 0), 0);
        }
        return sum;
      }, 0);
      setFromCompanyBalance(Math.max(0, total - outgoingTotal));
    }
  }, [fromCompanyMaterialsRes, outgoingTransfersRes, fromCompanyValue, activeTab]);

  // Calculate total transfer quantity (watch-based for UI display)
  const watchedAllocations = watch("companyAllocations");
  const totalTransferQuantity = useMemo(() => {
    const allocations = watchedAllocations || [];
    return allocations.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);
  }, [watchedAllocations]);


  const createMutation = useMutation({
    mutationFn: createMaterialTransaction,
    onSuccess: () => {
      toast.success("تم حفظ التحويل الداخلي بنجاح");
      setIsSubmitting(false);
      navigate("/materials/internal-transfer-page");
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء الحفظ");
      setIsSubmitting(false);
    }
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    // Calculate the actual quantity from the submitted data (not stale state)
    const totalQtyToSend = (data.companyAllocations || []).reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);

    // Validate total quantity doesn't exceed balance
    if (totalQtyToSend > fromCompanyBalance) {
      toast.error("إجمالي كمية التحويل أكبر من الكمية المنصرفة");
      setIsSubmitting(false);
      return;
    }

    // Validate each allocation for iron
    if (activeTab === 'حديد') {
      const hasInvalidQuantity = data.companyAllocations?.some((item, index) => {
        const qty = parseFloat(item.quantity) || 0;
        const diameter = typeof item.diameter === 'object' ? item.diameter?.value : item.diameter;
        const maxAllowed = diameterBalances[diameter] || 0;
        
        if (qty > maxAllowed) {
          toast.error(`الكمية في القطر ${diameter} أكبر من المتاح (${maxAllowed})`);
          return true;
        }
        return false;
      });
      
      if (hasInvalidQuantity) {
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const formData = new FormData();

      // Handle main file (global company receipt file)
      if (data.file?.[0]) {
        formData.append("file", data.file[0]);
      }

      // Process allocations based on material type
      const baseAllocations = data.companyAllocations?.map(item => ({
        quantity: parseFloat(item.quantity) || 0,
        diameter: typeof item.diameter === 'object' ? item.diameter?.value : item.diameter,
      })) || [];

      // For iron: send both companyAllocations (for validation) and transferAllocations (for model)
      if (activeTab === 'حديد') {
        // companyAllocations must NOT include company field
        formData.append("companyAllocations", JSON.stringify(baseAllocations));

        // transferAllocations must include the receiving company
        const transferAllocations = baseAllocations.map(alloc => ({
          ...alloc,
          company: toCompanyValue
        }));
        formData.append("transferAllocations", JSON.stringify(transferAllocations));
      } 
      // For other materials: send only transferAllocations (with company)
      else {
        // For cement and building materials, there is only one allocation row
        const transferAllocations = [{
          quantity: parseFloat(data.companyAllocations?.[0]?.quantity) || 0,
          company: toCompanyValue
          // Note: diameter is not included for non-iron
        }];
        formData.append("transferAllocations", JSON.stringify(transferAllocations));

        // Handle per‑row file if present (only for non‑iron, because iron rows have no file input)
        if (data.companyAllocations?.[0]?.companyReceiptFile?.[0]) {
          formData.append(`companyReceiptFile_0`, data.companyAllocations[0].companyReceiptFile[0]);
        }
      }

      // Add common fields
      formData.append("quantity", totalQtyToSend);
      formData.append("transferQuantity", totalQtyToSend);

      const commonFields = [
        'transactionType', 'materialType', 'internalTransferPermitNumber', 
        'transferDate', 'indicativeValue', 'recipientName'
      ];
      commonFields.forEach(key => {
        if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
          formData.append(key, data[key]);
        }
      });

      // Add relational fields
      ['project', 'fromCompany', 'toCompany', 'procurementOrder'].forEach(key => {
        const val = data[key];
        if (val !== undefined && val !== null) {
          formData.append(key, typeof val === 'object' ? val.value : val);
        }
      });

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

        {/* From Company */}
        <div>
          <Controller
            name="fromCompany"
            control={control}
            rules={{ required: "الشركة المخصم منها مطلوبة" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={companiesRes?.data
                  ?.filter(c => c._id !== toCompanyValue)
                  ?.map(c => ({ value: c._id, label: c.companyName })) || []}
                label="الشركة المخصم منها"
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

        {/* Disbursed Quantity (Display Only) */}
        <div>
          <Input
            label="الكمية المنصرفة"
            value={fromCompanyBalance.toLocaleString()}
            readOnly
          />
        </div>

        {/* Internal Transfer Permit Number */}
        <div>
          <Input
            label="رقم اذن التحويل الداخلي"
            {...register("internalTransferPermitNumber", { required: "رقم اذن التحويل مطلوب" })}
            error={errors.internalTransferPermitNumber}
            isRequired
          />
        </div>

        {/* Transfer Date */}
        <div>
          <Input
            label="تاريخ التحويل"
            type="date"
            {...register("transferDate", { required: "تاريخ التحويل مطلوب" })}
            error={errors.transferDate}
            isRequired
          />
        </div>

        {/* Indicative Value */}
        <div>
          <Input
            label="الفئة الاسترشادية"
            type="number"
            step="0.01"
            {...register("indicativeValue")}
            error={errors.indicativeValue}
          />
        </div>

        {/* Recipient Name */}
        <div>
          <Input
            label="اسم المستلم من الشركة"
            {...register("recipientName")}
            error={errors.recipientName}
          />
        </div>

        <div>
            <Controller
            name="toCompany"
            control={control}
            rules={{ required: "اسم الشركة المحول اليها مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={companiesRes?.data
                              ?.filter(c => c._id !== fromCompanyValue)
                              ?.map(c => ({ value: c._id, label: c.companyName })) || []}
                label="اسم الشركة المحول اليها"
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

        {/* File */}
        <div>
          <CustomFileInput
            label="ملف استلام الشركة"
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

        {/* From Company */}
        <div>
          <Controller
            name="fromCompany"
            control={control}
            rules={{ required: "الشركة المخصم منها مطلوبة" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={companiesRes?.data
                  ?.filter(c => c._id !== toCompanyValue)
                  ?.map(c => ({ value: c._id, label: c.companyName })) || []}
                label="الشركة المخصم منها"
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

        {/* Disbursed Quantity (Display Only) */}
        <div>
          <Input
            label="الكمية المنصرفة"
            value={fromCompanyBalance.toLocaleString()}
            readOnly
          />
        </div>

        {/* Internal Transfer Permit Number */}
        <div>
          <Input
            label="رقم اذن التحويل الداخلي"
            {...register("internalTransferPermitNumber", { required: "رقم اذن التحويل مطلوب" })}
            error={errors.internalTransferPermitNumber}
            isRequired
          />
        </div>

        {/* Transfer Date */}
        <div>
          <Input
            label="تاريخ التحويل"
            type="date"
            {...register("transferDate", { required: "تاريخ التحويل مطلوب" })}
            error={errors.transferDate}
            isRequired
          />
        </div>

        {/* To Company */}
        <div>
          <Controller
            name="toCompany"
            control={control}
            rules={{ required: "اسم الشركة مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={companiesRes?.data
                  ?.filter(c => c._id !== fromCompanyValue)
                  ?.map(c => ({ value: c._id, label: c.companyName })) || []}
                label="اسم الشركة"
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

        {/* Quantity */}
        <div>
          <Input
            type="number"
            step="0.01"
            label="الكمية"
            {...register("companyAllocations.0.quantity", { 
              required: "الكمية مطلوبة",
              validate: (val) => {
                const qty = parseFloat(val) || 0;
                return qty <= fromCompanyBalance || `الكمية أكبر من المنصرف (${fromCompanyBalance})`;
              }
            })}
            error={errors.companyAllocations?.[0]?.quantity}
            isRequired
          />
        </div>

        {/* Company Receipt File */}
        <div>
          <CustomFileInput
            label="ملف استلام الشركة"
            {...register("companyAllocations.0.companyReceiptFile")}
            error={errors.companyAllocations?.[0]?.companyReceiptFile?.message}
          />
        </div>

        {/* Recipient Name */}
        <div>
          <Input
            label="اسم المستلم من الشركة"
            {...register("recipientName")}
            error={errors.recipientName}
          />
        </div>
      </div>
    </div>
  );

  // Render building materials form (for طوب, سيراميك, خرسانة, اخشاب, صحي, متنوع)
  const renderBuildingMaterialsForm = () => (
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

        {/* From Company */}
        <div>
          <Controller
            name="fromCompany"
            control={control}
            rules={{ required: "الشركة المخصم منها مطلوبة" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={companiesRes?.data
                  ?.filter(c => c._id !== toCompanyValue)
                  ?.map(c => ({ value: c._id, label: c.companyName })) || []}
                label="الشركة المخصم منها"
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
                    label: `${po.name || po.orderNumber || `رقم ${po._id.substring(0, 6)}`} (${po.procurementType || ''})`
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

        {/* Total Disbursed Value (Display Only) */}
        <div>
          <Input
            label="اجمالي قيمة الخامات المنصرفة"
            value={fromCompanyBalance.toLocaleString()}
            readOnly
          />
        </div>

        {/* Internal Transfer Permit Number */}
        <div>
          <Input
            label="رقم اذن التحويل الداخلي"
            {...register("internalTransferPermitNumber", { required: "رقم اذن التحويل مطلوب" })}
            error={errors.internalTransferPermitNumber}
            isRequired
          />
        </div>

        {/* Transfer Date */}
        <div>
          <Input
            label="تاريخ التحويل"
            type="date"
            {...register("transferDate", { required: "تاريخ التحويل مطلوب" })}
            error={errors.transferDate}
            isRequired
          />
        </div>

        {/* To Company */}
        <div>
          <Controller
            name="toCompany"
            control={control}
            rules={{ required: "اسم الشركة مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                options={companiesRes?.data
                  ?.filter(c => c._id !== fromCompanyValue)
                  ?.map(c => ({ value: c._id, label: c.companyName })) || []}
                label="اسم الشركة"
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

        {/* Transfer Value */}
        <div>
          <Input
            type="number"
            step="0.01"
            label="اجمالي قيمة الخامات المحولة"
            {...register("companyAllocations.0.quantity", { 
              required: "القيمة مطلوبة",
              validate: (val) => {
                const qty = parseFloat(val) || 0;
                return qty <= fromCompanyBalance || `القيمة أكبر من المنصرف (${fromCompanyBalance})`;
              }
            })}
            error={errors.companyAllocations?.[0]?.quantity}
            isRequired
          />
        </div>

        {/* Company Receipt File */}
        <div>
          <CustomFileInput
            label="ملف استلام الشركة"
            {...register("companyAllocations.0.companyReceiptFile")}
            error={errors.companyAllocations?.[0]?.companyReceiptFile?.message}
          />
        </div>

        {/* Recipient Name */}
        <div>
          <Input
            label="اسم المستلم من الشركة"
            {...register("recipientName")}
            error={errors.recipientName}
          />
        </div>
      </div>
    </div>
  );

  // Render iron diameters table
  const renderIronDiametersTable = () => {
    // Check if we can add more diameters
    const availableDiameters = IRON_DIAMETERS.filter(d => {
      const hasBalance = (diameterBalances[d.value] || 0) > 0;
      const notSelected = !currentDiameters.includes(d.value);
      return hasBalance && notSelected;
    });

    return (
      <div className="space-y-4 mb-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800">الأقطار والكميات</h3>
          <Button
            type="button"
          onClick={() => {
            append({ 
              diameter: null, 
              quantity: "",
              toCompany: null,
              companyReceiptFile: null 
            });
          }}
            variant="outline"
            size="sm"
            icon={<FaPlus />}
            disabled={availableDiameters.length === 0}
          >
            إضافة قطر
          </Button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 border-b">القطر</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 border-b">الكمية</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 border-b">المتاح للقطر</th>
                {fields.length > 1 && (
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-700 border-b">إجراءات</th>
                )}
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => {
                const selectedDiameter = watch(`companyAllocations.${index}.diameter`);
                const selectedDiameterValue = typeof selectedDiameter === 'object' 
                  ? selectedDiameter?.value 
                  : selectedDiameter;
                const maxAllowed = diameterBalances[selectedDiameterValue] || 0;

                return (
                  <tr key={field.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 border-b">
                      <Controller
                        name={`companyAllocations.${index}.diameter`}
                        label="القطر"
                        control={control}
                        rules={{ required: "القطر مطلوب" }}
                        render={({ field, fieldState }) => (
                          <AppSelect
                            label="القطر"
                            options={IRON_DIAMETERS.filter(d => {
                              const hasBalance = (diameterBalances[d.value] || 0) > 0;
                              const notSelected = !currentDiameters.includes(d.value) || currentDiameters[index] === d.value;
                              return hasBalance && notSelected;
                            })}
                            value={field.value}
                            onChange={field.onChange}
                            isInvalid={!!fieldState.error}
                            error={fieldState.error?.message}
                            placeholder="اختر القطر"
                            size="sm"
                          />
                        )}
                      />
                    </td>
                    <td className="px-4 py-2 border-b">
                      <Input
                        type="number"
                        step="0.01"
                        label="الكمية"
                        {...register(`companyAllocations.${index}.quantity`, { 
                          required: "الكمية مطلوبة",
                          validate: (val) => {
                            const qty = parseFloat(val) || 0;
                            return qty <= maxAllowed || `الكمية أكبر من المتاح (${maxAllowed})`;
                          }
                        })}
                        error={errors.companyAllocations?.[index]?.quantity}
                        size="sm"
                      />
                    </td>
                    <td className="px-4 py-2 border-b font-bold text-blue-600">
                      {maxAllowed.toLocaleString()}
                    </td>
                    {fields.length > 1 && (
                      <td className="px-4 py-2 border-b text-center">
                        <Button
                          type="button"
                          onClick={() => remove(index)}
                          variant="danger"
                          size="icon"
                          className="h-8 w-8"
                        >
                          <BiSolidTrash />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Total Transfer Quantity */}
        <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-blue-700">اجمالي كمية التحويل</span>
            <span className="text-xl font-bold text-blue-800">{totalTransferQuantity.toLocaleString()}</span>
          </div>
        </div>
      </div>
    );
  };

  if (projectsLoading || procurementOrdersLoading || balancesLoading) return <Loading />;

  return (
    <section className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <PageTitle title="تحويل داخلي" />
      </div>

      {/* Tabs */}
      {renderTabs()}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Material Type Forms */}
        {activeTab === 'حديد' && (
          <>
            {renderIronForm()}
            {renderIronDiametersTable()}
          </>
        )}

        {activeTab === 'اسمنت' && (
          renderCementForm()
        )}

        {['طوب', 'سيراميك', 'خرسانة', 'اخشاب', 'صحي', 'متنوع'].includes(activeTab) && (
          renderBuildingMaterialsForm()
        )}

        {/* Submit Button */}
        <div className="flex justify-end gap-4 mt-8 border-t pt-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/materials/internal-transfer-page")}
            className="flex items-center gap-2"
          >
            <FaTimes /> إلغاء
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting}
            className="flex items-center gap-2 min-w-[140px]"
          >
            <FaSave /> {isSubmitting ? "جاري الحجز..." : "حفظ التحويل"}
          </Button>
        </div>
      </form>
    </section>
  );
}