import React, { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import { createFinancialDeduction, updateFinancialDeduction, getFinancialDeductions } from "../../../api/financialDeductionAPI";
import { normalizeFinancialDeductionPayload } from "../../../api/financialDeductionPayload";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getOwnerEntity, createOwnerEntity } from "../../../api/ownerEntityApi";
import { translateError } from "../../../utils/errorTranslator";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";

// List of available project types (local options)
const projectTypes = [
  { value: "construction", label: "إنشائي" },
  { value: "supply", label: "توريدات" },
  { value: "service", label: "خدمات" },
];



const beneficiaries = [
  { value: "ben1", label: "المقاول العام" },
  { value: "ben2", label: "شركة الكهرباء" },
  { value: "ben3", label: "جهاز المدينة" },
];

// Mock allocations are now handled dynamically via entity selection

// All fields for the form matching the legacy Oracle UI layout
const formFields = [
  { key: "supplyBranch", label: "فرع التموين" },
  { key: "budget", label: "الميزانية" },
  { key: "subItem", label: "البند الفرعي" },
  { key: "letter", label: "الحرف" },
  { key: "budgetCode", label: "كود الموازنة" },
  { key: "itemCode", label: "كود البند" },
  { key: "letterCode", label: "كود الحرف" },
  { key: "fiscalYear", label: "العام المالي" },
  { key: "letterTotal", label: "اجمالي الحرف", className: "bg-red-500 text-white font-bold" },
  { key: "budgetAllocationValue", label: "قيمة مخصص الميزانية", type: "number" },
  { key: "entity", label: "الجهة المستفيدة" }, // From AppSelect
  { key: "beneficiary", label: "الجهة المستفيدة (إضافي)" },
  { key: "deductionItem", label: "بند الخصم", type: "textarea" },
  { key: "allocationValue", label: "قيمة المخصص", type: "number" },
  { key: "internalTransfer", label: "محول داخلي", type: "number" },
  { key: "externalTransfer", label: "محول خارجي", type: "number" },
  { key: "remainingAllocation", label: "المتبقي من المخصص", type: "number" },
  { key: "incomingEntity", label: "جهة الورود" },
  { key: "incomingLinkDate", label: "تاريخ ورود الارتباط", type: "date" }
];

export default function FinancialAllocationRegistration() {
  // Entity Search Logic
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();

  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedEntityDetails, setSelectedEntityDetails] = useState(null);
  const [selectedAllocation, setSelectedAllocation] = useState(null);
  const queryClient = useQueryClient();

  // Fetch existing deductions for selected project
  const { data: existingDeductions, isLoading: loadingDeductions, refetch: refetchDeductions } = useQuery({
    queryKey: ["financial-deductions", selectedProjectOption?.value, selectedProjectOption?.entityType],
    queryFn: () => getFinancialDeductions({ 
      projectId: selectedProjectOption?.entityType === "project" ? selectedProjectOption.value : undefined,
      contractId: selectedProjectOption?.entityType !== "project" ? selectedProjectOption.value : undefined,
    }),
    enabled: !!selectedProjectOption?.value,
  });

  const deductionsList = useMemo(() => {
    return existingDeductions?.data || [];
  }, [existingDeductions]);

  // Form hook
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    defaultValues: useMemo(() => {
      const empty = { entityName: "" };
      formFields.forEach(f => empty[f.key] = "");
      return empty;
    }, []),
  });

  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      if (firstError) toast.error(`خطأ في الإدخال: ${firstError.message || "بيانات غير صالحة"}`);
    }
  }, [errors]);

  // Mutation for saving (Create)
  const saveMutation = useMutation({
    mutationFn: createFinancialDeduction,
    onSuccess: () => {
      toast.success("تم حفظ المخصص المالي بنجاح");
      reset();
      setSelectedAllocation(null);
      refetchDeductions();
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء حفظ المخصص");
    }
  });

  // Mutation for updating (Edit)
  const updateMutation = useMutation({
    mutationFn: updateFinancialDeduction,
    onSuccess: () => {
      toast.success("تم تحديث المخصص المالي بنجاح");
      reset();
      setSelectedAllocation(null);
      refetchDeductions();
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء التحديث");
    }
  });

  // Mutation for proposing priority
  const proposePriorityMutation = useMutation({
    mutationFn: (payload) => submitBattalionProposal(payload),
    onSuccess: () => {
      toast.success("تم اقتراح المخصص كأولوية بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء اقتراح الأولوية");
    },
  });

  useEffect(() => {
  }, [saveMutation.status, updateMutation.status]);

  // Handle project selection
  const handleProjectSelect = (option) => {
    setSelectedProjectOption(option);
    setSelectedAllocation(null);
    if (option) {
      handleSelect(option, (details) => {
        setSelectedEntityDetails(details);
      });
    } else {
      setSelectedEntityDetails(null);
      reset({});
    }
  };

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  // When a row is clicked, fill the form for editing
  const handleRowClick = (alloc) => {
    setSelectedAllocation(alloc);
    setValue("budgetCode", alloc.budgetCode || "");
    setValue("itemCode", alloc.itemCode || "");
    setValue("letterCode", alloc.letterCode || "");
    setValue("fiscalYear", alloc.fiscalYear || "");
    setValue("entity", alloc.beneficiaryEntity?._id || alloc.beneficiaryEntity || "");
    setValue("entityName", alloc.beneficiaryEntity?.name || alloc.beneficiaryEntityName || "");
    setValue("beneficiary", alloc.beneficiaryEntitySecondary || "");
    setValue("deductionItem", alloc.deductionItem || "");
    setValue("allocationValue", alloc.originalAmount?.toString() || "0");
    // New fields
    setValue("supplyBranch", alloc.supplyBranch || "");
    setValue("budget", alloc.budget || "");
    setValue("subItem", alloc.subItem || "");
    setValue("letter", alloc.letter || "");
    setValue("letterTotal", alloc.letterTotal || "");
    setValue("budgetAllocationValue", alloc.budgetAllocationValue || "");
    setValue("internalTransfer", alloc.internalTransfer || "");
    setValue("externalTransfer", alloc.externalTransfer || "");
    setValue("remainingAllocation", alloc.remainingAllocation || "");
    setValue("incomingEntity", alloc.incomingEntity || "");
    setValue("incomingLinkDate", alloc.incomingLinkDate ? new Date(alloc.incomingLinkDate).toISOString().split("T")[0] : "");
  };

  // Auto-resolve entity name if only ID is present
  const entityId = watch("entity");
  const entityName = watch("entityName");

  useEffect(() => {
    if (entityId && (!entityName || entityName === "..." || entityId === entityName)) {
      const fetchName = async () => {
        try {
          const res = await getOwnerEntity(entityId);
          // Try to find the exact match by ID in the search results
          const match = res.options?.find(opt => opt.value === entityId);
          if (match) {
            setValue("entityName", match.label);
          }
        } catch (err) {
          console.error("Failed to auto-resolve entity name:", err);
        }
      };
      fetchName();
    }
  }, [entityId, entityName]);

  const onSubmit = (data) => {
    if (!selectedProjectOption?.value) {
      toast.error("يرجى اختيار المشروع أولاً");
      return;
    }

    const allocationVal = parseFloat(data.allocationValue) || 0;
    const isProject = selectedProjectOption.entityType === "project";

    // Prepare payload with defaults for required backend fields
    const rawPayload = {
      ...data,
      beneficiaryEntity: data.entity,
      beneficiaryEntityName: data.entityName,
      beneficiaryEntitySecondary: data.beneficiary,
      projectId: isProject ? selectedProjectOption.value : (selectedEntityDetails?.project?._id || selectedEntityDetails?.project || undefined),
      contractId: !isProject ? selectedProjectOption.value : (selectedEntityDetails?.project ? selectedProjectOption.value : undefined),
      project: isProject ? selectedProjectOption.value : (selectedEntityDetails?.project?._id || selectedEntityDetails?.project || undefined),
      contract: !isProject ? selectedProjectOption.value : undefined,
      
      deductionNumber: data.deductionNumber || selectedAllocation?.deductionNumber || `ALLOC-${Date.now()}`,
      deductionDate: data.deductionDate || selectedAllocation?.deductionDate || new Date().toISOString(),
      contractorName: data.entityName || selectedEntityDetails?.companyName || selectedEntityDetails?.name || "N/A",
      deductionType: data.deductionType || "Allocation",
      originalAmount: allocationVal,
      deductionAmount: 0,
      netAmount: allocationVal,
      // Pass the extra new fields so they are stored with the entity
      supplyBranch: data.supplyBranch,
      budget: data.budget,
      subItem: data.subItem,
      letter: data.letter,
      letterCode: data.letterCode,
      letterTotal: data.letterTotal,
      budgetAllocationValue: parseFloat(data.budgetAllocationValue) || 0,
      internalTransfer: parseFloat(data.internalTransfer) || 0,
      externalTransfer: parseFloat(data.externalTransfer) || 0,
      remainingAllocation: parseFloat(data.remainingAllocation) || 0,
      incomingEntity: data.incomingEntity,
      incomingLinkDate: data.incomingLinkDate || null,
    };

    try {
      const normalized = normalizeFinancialDeductionPayload(rawPayload);
      
      if (selectedAllocation?._id) {
        // Edit Mode
        updateMutation.mutate({ id: selectedAllocation._id, data: normalized });
      } else {
        // Create Mode
        saveMutation.mutate(normalized);
      }
    } catch (err) {
      toast.error("خطأ في معالجة البيانات: " + err.message);
    }
  };


  const panelClass = "border border-slate-200 bg-white/95 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const tableHeadClass = "px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500";
  const tableCellClass = "border-b border-slate-100 px-4 py-3 text-sm text-slate-700";

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">قسم الميزانية</span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">تسجيل الخصومات المالية</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500"></p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[28rem]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"><p className="text-xs font-semibold text-slate-500">عدد السجلات</p><p className="mt-1 text-2xl font-black text-slate-900">{deductionsList.length}</p></div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"><p className="text-xs font-semibold text-slate-500">المصدر</p><p className="mt-1 text-sm font-bold text-slate-900">{selectedProjectOption ? 'تم الاختيار' : 'غير محدد'}</p></div>
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <AppSelect options={options} label="اختر المشروع (عقد / مقايسة / مشتريات / مستخلص)" placeholder="-- اختر من القائمة --" value={selectedProjectOption} onChange={handleProjectSelect} isLoading={searchLoading} isClearable />
              </div>
            )}
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p><p className="mt-1 text-sm font-bold text-slate-800">{selectedProjectOption ? selectedProjectOption.label : 'لم يتم اختيار مصدر'}</p></div>
          </div>
        </Card>

        {selectedProjectOption ? (
          <>
            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <div><h2 className="text-xl font-black text-slate-950">المخصصات المالية المسجلة</h2><p className="mt-1 text-sm text-slate-500"></p></div>
                <Button variant="secondary" onClick={() => { setSelectedAllocation({}); reset({}); }} className="rounded-xl">إضافة مخصص جديد</Button>
              </div>

              <div className="px-5 pb-5 pt-4 sm:px-7 sm:pb-7">
                {loadingDeductions ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">جاري تحميل البيانات...</div>
                ) : deductionsList.length > 0 ? (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[900px]">
                        <thead className="bg-slate-50"><tr><th className={tableHeadClass}>رقم الخصم</th><th className={tableHeadClass}>كود الموازنة</th><th className={tableHeadClass}>كود البند</th><th className={tableHeadClass}>العام المالي</th><th className={tableHeadClass}>الصرف</th><th className={tableHeadClass}>إجمالي الصرف</th><th className={tableHeadClass}>المبلغ الأصلي</th><th className={tableHeadClass}>الحالة</th><th className={tableHeadClass}>الإجراءات</th></tr></thead>
                        <tbody>
                          {deductionsList.map((alloc) => (
                            <tr key={alloc._id} className={`cursor-pointer transition hover:bg-slate-50 ${selectedAllocation?._id === alloc._id ? 'bg-primary-50/60' : ''}`} onClick={() => handleRowClick(alloc)}>
                              <td className={`${tableCellClass} font-semibold text-slate-900`}>{alloc.deductionNumber}</td><td className={tableCellClass}>{alloc.budgetCode || '-'}</td><td className={tableCellClass}>{alloc.itemCode || '-'}</td><td className={tableCellClass}>{alloc.fiscalYear || '-'}</td><td className={tableCellClass}>{alloc.disbursement?.toLocaleString() || '-'}</td><td className={tableCellClass}>{alloc.totalDisbursement?.toLocaleString() || '-'}</td><td className={`${tableCellClass} font-black text-slate-900`}>{alloc.originalAmount?.toLocaleString() || '-'}</td><td className={tableCellClass}>{alloc.status || '-'}</td>
                              <td className={tableCellClass}>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    proposePriorityMutation.mutate({ itemId: alloc._id, itemType: "financialDeduction" });
                                  }}
                                  disabled={proposePriorityMutation.isPending}
                                  className="px-3 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold hover:bg-amber-100 transition-colors disabled:opacity-50"
                                >
                                  طرح أولوية
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">لا توجد مخصصات مسجلة حالياً</div>
                )}
              </div>
            </Card>

            {selectedAllocation && (
              <form onSubmit={handleSubmit(onSubmit)}>
                <Card className={`${panelClass} overflow-hidden`}>
                  <div className="border-b border-slate-100 px-5 py-5 sm:px-7"><h2 className="text-xl font-black text-slate-950">{selectedAllocation?._id ? 'تعديل مخصص مالي' : 'إضافة مخصص مالي جديد'}</h2><p className="mt-1 text-sm text-slate-500">أدخل بيانات الخصم المالية مع الالتزام بالحقول الأساسية.</p></div>
                  <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12 sm:p-7">
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:col-span-4">
                      <AppSelect options={[{ value: '2024', label: '2024' }, { value: '2025', label: '2025' }]} label="العام المالي" value={watch('fiscalYear') ? { value: watch('fiscalYear'), label: watch('fiscalYear') } : null} onChange={(opt) => setValue('fiscalYear', opt?.value || '')} isClearable />
                      <Input label="الميزانية" {...register('budget')} /><Input label="البند الفرعي" {...register('subItem')} /><Input label="الحرف" {...register('letter')} />
                      <AppSelect label="الجهة المستفيدة" placeholder="-- اختر الجهة --" isCreatable loadOptionsFn={getOwnerEntity} createOptionsFn={createOwnerEntity} value={watch('entity') ? { value: watch('entity'), label: watch('entityName') || '...' } : null} onChange={(opt) => { setValue('entity', opt?.value || ''); setValue('entityName', opt?.label || ''); }} isClearable />
                    </div>
                    <div className="space-y-4 lg:col-span-8">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2"><Input label="كود الموازنة" {...register('budgetCode')} /><Input label="كود البند" {...register('itemCode')} /></div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2"><Input label="كود الحرف" {...register('letterCode')} /><Input label="إجمالي الحرف" {...register('letterTotal')} /></div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2"><Input label="قيمة مخصص الميزانية" type="number" {...register('budgetAllocationValue')} /><AppSelect options={beneficiaries} label="الجهة المستفيدة (إضافي)" value={beneficiaries.find(opt => opt.label === watch('beneficiary')) || null} onChange={(opt) => setValue('beneficiary', opt?.label || '')} isClearable /></div>
                      <div><label className="mb-1 block text-sm font-semibold text-slate-700">بند الخصم</label><textarea {...register('deductionItem')} className="h-24 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm transition focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" /></div>
                      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 xl:grid-cols-4"><Input label="قيمة المخصص" type="number" {...register('allocationValue')} /><Input label="محول داخلي" type="number" {...register('internalTransfer')} /><Input label="محول خارجي" type="number" {...register('externalTransfer')} /><Input label="المتبقي من المخصص" type="number" {...register('remainingAllocation')} /></div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2"><Input label="جهة الورود" {...register('incomingEntity')} /><Input label="تاريخ ورود الارتباط" type="date" {...register('incomingLinkDate')} /></div>
                    </div>
                  </div>
                  <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7"><Button type="submit" variant="primary" loading={saveMutation.isPending || updateMutation.isPending}>{selectedAllocation?._id ? 'حفظ التعديلات' : 'حفظ المخصص الجديد'}</Button></div>
                </Card>
              </form>
            )}
          </>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}><div className="mx-auto max-w-xl"><p className="text-lg font-black text-slate-900">ابدأ باختيار مصدر</p><p className="mt-2 text-sm leading-7 text-slate-500">الرجاء اختيار مصدر من القائمة أعلاه لعرض المخصصات وإدارتها.</p></div></Card>
        )}
      </div>
    </div>
  );
}
