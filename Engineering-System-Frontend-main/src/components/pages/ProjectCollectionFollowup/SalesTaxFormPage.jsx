import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import {
  findOrCreatePurchasesOffice,
  updatePurchasesOffice,
} from "../../../api/purchasesOfficeAPI";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import toast from "react-hot-toast";

const formFields = [
  { key: "supplyOrderValue", label: "قيمة أمر التوريد" },
  { key: "taxRate", label: "نسبة الضريبة" },
  { key: "taxValue", label: "قيمة الضريبة" },
  { key: "orderContractNumber", label: "رقم الأمر/العقد" },
  { key: "orderContractDate", label: "تاريخ الأمر/العقد", type: "date" },
  { key: "roundingValue", label: "قيمة التقريب" },
  { key: "partValue", label: "قيمة جزء" },
  { key: "contractDate", label: "تاريخ التعاقد", type: "date" },
  { key: "advancePaymentRate", label: "نسبة الدفعة المقدمة" },
  { key: "advancePaymentValue", label: "قيمة الدفعة المقدمة" },
  { key: "proofCalculatedValue", label: "القيمة المحسوبة الإثبات" },
  { key: "proofRatio", label: "النسبة" },
  { key: "proofPercentValue", label: "القيمة %" },
  { key: "proofNumbers", label: "الأرقام" },
  { key: "industryCalculatedValue", label: "القيمة المحسوبة الصناعة" },
  { key: "industryRatio", label: "النسبة (الصناعة)" },
  { key: "industryPercentValue", label: "القيمة % (الصناعة)" },
  { key: "industryNumbers", label: "الأرقام (الصناعة)" },
  { key: "company", label: "الشركة" },
  { key: "companyAddress", label: "عنوان الشركة" },
  { key: "responsibleManagerName", label: "اسم المدير المسؤول" },
  { key: "advanceStatement", label: "بيان السلفة" },
  { key: "taxValueSecond", label: "قيمة الضريبة (2)" },
  { key: "salesTaxRegistrationNumber", label: "رقم التسجيل بضريبة المبيعات" },
  { key: "relatedTaxAuthority", label: "المأمورية التابعة لها" },
  { key: "taxFileNumber", label: "رقم الملف الضريبي" },
  { key: "generalTaxCardNumber", label: "رقم البطاقة الضريبية العامة" },
  { key: "taxFileNumberSecond", label: "رقم الملف الضريبي (2)" },
  { key: "commercialRegisterNumber", label: "رقم السجل التجاري" },
];

const actionButtons = [
  "طباعة نموذج 1 ضريبة مبيعات",
  "طباعة 50 ع.ج",
  "طباعة مذكرة العرض",
  "تحميل إعداد المستندات",
  "طباعة العقد / قانون 204",
  "العقد / كمية إضافية",
  "طباعة نموذج 41 معدل / دفعة",
  "طباعة العقد / سفر",
  "طباعة العقد القديم",
  "طباعة العقد الجديد / سفر",
  "العقد / بدون سفر",
  "العقد بدون قديم",
  "طباعة نموذج 41 معدل ضرائب",
  "طباعة الإقرار",
  "طباعة الشهادة",
];

export default function SalesTaxFormPage() {
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [purchasesDocId, setPurchasesDocId] = useState(null);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: useMemo(() => Object.fromEntries(formFields.map((f) => [f.key, ""])), []),
  });

  const toNumberOrZero = (value) => {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const mapEntityTypeToTaskType = (type) => ({ contract: "عقد", boq: "مقايسة", procurement: "امر توريد", subprocurement: "طلب تدبير", extractAdvance: "مستخلص" }[type] || type);

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (!option) {
      setPurchasesDocId(null);
      setTableData([]);
      setSelectedRecord(null);
      reset();
      return;
    }

    const result = await handleSelect(option);
    const details = result?.details || {};

    try {
      const syncResponse = await findOrCreatePurchasesOffice({
        taskId: option.value,
        taskType: mapEntityTypeToTaskType(option.entityType),
        mainProject: details.project?._id || details.project || details.mainProject || null,
      });

      const doc = syncResponse.data;
      setPurchasesDocId(doc._id);

      const record = {
        id: doc._id,
        orderNumber: doc.supplyOrderNumber || details.supplyOrderNumber || details.purchaseOrderNumber || details.orderNumber || details.procurementNumber || "-",
        amount: (doc.supplyOrderValue || details.supplyOrderValue || details.value || details.totalValue || 0).toString(),
        taxRate: (doc.taxPercentage || details.taxPercentage || details.taxRate || 0).toString(),
        taxValue: (doc.taxValue || 0).toString(),
        company: doc.companyId?.companyName || details.company?.companyName || details.companyName || "-",
        date: (doc.supplyOrderDate || details.supplyOrderDate || details.orderDate || details.createdAt || "").split("T")[0],
        projectCode: doc.projectCode || details.projectCode || details.code || details.project?.code || "-",
        projectName: doc.projectName || details.projectName || details.name || details.description || details.project?.name || "-",
        projectCost: (doc.supplyOrderValue || details.supplyOrderValue || details.value || details.totalValue || 0).toString(),
        branchCode: doc.executingBranchCode || details.executingBranchCode || details.branchCode || details.battalionCode || "-",
        branchName: doc.executingBranchName || details.executingBranchName || details.branchName || details.battalionName || "-",
        rawDoc: doc,
      };

      setTableData([record]);
      setSelectedRecord(null);
      reset();
    } catch (error) {
      toast.error("حدث خطأ أثناء جلب بيانات المكتب");
    }
  };

  const handleRowClick = (record) => {
    setSelectedRecord(record);
    const doc = record.rawDoc;
    reset({
      supplyOrderValue: record.amount,
      taxRate: record.taxRate,
      taxValue: record.taxValue,
      orderContractNumber: record.orderNumber,
      orderContractDate: record.date,
      company: record.company,
      roundingValue: doc.approximationValue || "",
      contractDate: (doc.contractDate || "").split("T")[0],
      advancePaymentRate: doc.advancePaymentPercentage || "",
      advancePaymentValue: doc.advancePaymentValue || "",
      proofCalculatedValue: doc.calculatedValue || "",
      companyAddress: doc.companyAddress || "",
      responsibleManagerName: doc.responsibleManager || "",
      salesTaxRegistrationNumber: doc.taxRegistrationNumber || "",
      relatedTaxAuthority: doc.taxOffice || "",
      taxFileNumber: doc.taxFileNumber || "",
      generalTaxCardNumber: doc.taxCardNumber || "",
      commercialRegisterNumber: doc.commercialRegisterNumber || "",
    });
  };

  const onSubmit = async (data) => {
    if (!purchasesDocId) return;
    try {
      await updatePurchasesOffice(purchasesDocId, {
        supplyOrderValue: toNumberOrZero(data.supplyOrderValue),
        taxPercentage: toNumberOrZero(data.taxRate),
        taxValue: toNumberOrZero(data.taxValue),
        supplyOrderNumber: data.orderContractNumber,
        supplyOrderDate: data.orderContractDate,
        approximationValue: toNumberOrZero(data.roundingValue),
        contractDate: data.contractDate,
        advancePaymentPercentage: toNumberOrZero(data.advancePaymentRate),
        advancePaymentValue: toNumberOrZero(data.advancePaymentValue),
        calculatedValue: toNumberOrZero(data.proofCalculatedValue),
        companyAddress: data.companyAddress,
        responsibleManager: data.responsibleManagerName,
        taxRegistrationNumber: data.salesTaxRegistrationNumber,
        taxOffice: data.relatedTaxAuthority,
        taxFileNumber: data.taxFileNumber,
        taxCardNumber: data.generalTaxCardNumber,
        commercialRegisterNumber: data.commercialRegisterNumber,
      });
      toast.success("تم حفظ البيانات بنجاح");
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">متابعة التحصيل</span>
               <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:min-w-[26rem]">
              </div>               
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">نموذج ضريبة المبيعات - التوريدات</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500"></p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[26rem]">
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
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p>
              <p className="mt-1 text-sm font-bold text-slate-800">{selectedProjectOption ? selectedProjectOption.label : "لم يتم اختيار مشروع"}</p>
            </div>
          </div>
        </Card>

        {selectedProjectOption && tableData.length > 0 && (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7"><h2 className="text-xl font-black text-slate-950">بيانات المشروع المرتبطة</h2></div>
            <div className="px-5 pb-5 sm:px-7 sm:pb-7"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[880px] text-sm"><thead className="bg-slate-50"><tr><th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">رقم المشروع</th><th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">اسم المشروع</th><th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">تكلفة المشروع</th><th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">كود الفرع</th><th className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">اسم الفرع</th><th className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-500">الإجراء</th></tr></thead><tbody>{tableData.map((record) => (<tr key={record.id} className={`cursor-pointer border-b border-slate-100 transition hover:bg-slate-50 ${selectedRecord?.id === record.id ? "bg-primary-50/60" : ""}`} onClick={() => handleRowClick(record)}><td className="px-3 py-3">{record.projectCode}</td><td className="px-3 py-3 font-semibold text-slate-800">{record.projectName}</td><td className="px-3 py-3">{record.projectCost}</td><td className="px-3 py-3">{record.branchCode}</td><td className="px-3 py-3">{record.branchName}</td><td className="px-3 py-3 text-center"><Button size="sm" variant="secondary" onClick={(e) => e.stopPropagation()}>تحميل البيان</Button></td></tr>))}</tbody></table></div></div></div>
          </Card>
        )}

        {selectedRecord && (
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7"><h2 className="text-xl font-black text-slate-950">تفاصيل ضريبة المبيعات</h2></div>
              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-3 sm:p-7">
                {formFields.map((field) => (
                  <div key={field.key}>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">{field.label}</label>
                    <input type={field.type || "text"} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100" {...register(field.key)} />
                  </div>
                ))}
              </div>
              <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7"><Button type="submit" variant="primary">حفظ البيانات</Button></div>
            </Card>

            <Card className={`${panelClass} h-fit overflow-hidden`}>
              <div className="border-b border-slate-100 px-5 py-5"><h3 className="text-lg font-black text-slate-950">الإجراءات السريعة</h3></div>
              <div className="grid grid-cols-1 gap-2 p-4">{actionButtons.map((title) => <Button key={title} variant="secondary" className="min-h-11 w-full justify-start rounded-xl border border-slate-200 bg-white text-sm text-slate-700 shadow-sm hover:border-primary-200 hover:text-primary-700">{title}</Button>)}</div>
            </Card>
          </form>
        )}
      </div>
    </div>
  );
}
