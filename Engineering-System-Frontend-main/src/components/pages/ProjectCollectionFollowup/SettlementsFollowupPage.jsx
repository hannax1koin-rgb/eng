import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import {
  findOrCreatePurchasesOffice,
  updatePurchasesOffice,
} from "../../../api/purchasesOfficeAPI";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import toast from "react-hot-toast";

const initialSettlementRecords = [];

const pageClasses = {
  shell: "min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8",
  container: "mx-auto max-w-10xl space-y-6",
  panel:
    "rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md",
  sectionHeader: "flex flex-wrap items-center justify-between gap-3",
  title: "text-2xl font-semibold tracking-tight text-slate-900",
  subtitle: "text-sm text-slate-500",
  badge: "rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600",
  fieldGrid: "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4",
  tableWrap: "overflow-x-auto rounded-xl border border-slate-200",
  table: "min-w-full divide-y divide-slate-200 text-sm",
  th: "whitespace-nowrap bg-slate-100 px-4 py-3 text-right text-xs font-semibold text-slate-700",
  td: "align-top whitespace-nowrap border-t border-slate-100 px-4 py-3 text-slate-700",
  actionButton: "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100",
  input: "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none ring-primary-500 transition focus:ring-2",
};

export default function SettlementsFollowupPage() {
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();

  const [selectedOrderOption, setSelectedOrderOption] = useState(null);
  const [purchasesDocId, setPurchasesDocId] = useState(null);

  const {
    register,
    handleSubmit: handleSupplySubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      projectCode: "",
      description: "",
      orderNumber: "",
      orderDate: "",
      orderValue: "",
      discountRate: "",
      discountValue: "",
      actualValue: "",
      companyCode: "",
      companyName: "",
    },
  });

  const orderValueWatch = watch("orderValue");
  const discountRateWatch = watch("discountRate");

  useEffect(() => {
    if (orderValueWatch && discountRateWatch) {
      const discount = (parseFloat(orderValueWatch) * parseFloat(discountRateWatch)) / 100;
      setValue("discountValue", discount.toFixed(2));
      setValue("actualValue", (parseFloat(orderValueWatch) - discount).toFixed(2));
    } else if (orderValueWatch && !discountRateWatch) {
      setValue("discountValue", "0");
      setValue("actualValue", orderValueWatch);
    }
  }, [orderValueWatch, discountRateWatch, setValue]);

  const mapEntityTypeToTaskType = (type) => {
    const map = {
      contract: "عقد",
      boq: "مقايسة",
      procurement: "امر توريد",
      subprocurement: "طلب تدبير",
      extractAdvance: "مستخلص",
    };
    return map[type] || type;
  };

  const [settlementRecords, setSettlementRecords] = useState(initialSettlementRecords);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editFormData, setEditFormData] = useState({});

  const handleOrderSelect = async (selectedOption) => {
    setSelectedOrderOption(selectedOption);
    if (!selectedOption) {
      setPurchasesDocId(null);
      reset({ projectCode: "", description: "", orderNumber: "", orderDate: "", orderValue: "", discountRate: "", discountValue: "", actualValue: "", companyCode: "", companyName: "" });
      setSettlementRecords([]);
      return;
    }

    const result = await handleSelect(selectedOption);
    const details = result?.details || {};

    try {
      const syncResponse = await findOrCreatePurchasesOffice({
        taskId: selectedOption.value,
        taskType: mapEntityTypeToTaskType(selectedOption.entityType),
        mainProject: details.project?._id || details.project || details.mainProject || null,
      });

      const doc = syncResponse.data;
      setPurchasesDocId(doc._id);

      reset({
        projectCode: doc.projectCode || details.projectCode || details.code || details.project?.code || "-",
        description: doc.projectName || details.projectName || details.name || details.description || details.project?.name || "-",
        orderNumber: doc.supplyOrderNumber || details.supplyOrderNumber || details.battalionPurchaseOrderNumber || details.battalion?.purchaseOrderNumber || details.purchaseOrderNumber || details.orderNumber || details.procurementNumber || "-",
        orderDate: (doc.supplyOrderDate || details.supplyOrderDate || details.orderDate || details.createdAt || "").split("T")[0],
        orderValue: (doc.supplyOrderValue || details.supplyOrderValue || details.value || details.totalValue || 0).toString(),
        discountRate: (doc.discountPercentage || details.discountPercentage || details.discountRate || 0).toString(),
        discountValue: (doc.discountValue || details.discountValue || 0).toString(),
        actualValue: (doc.actualOrderValue || details.actualOrderValue || details.valueAfterDiscount || details.actualValue || 0).toString(),
        companyCode: doc.companyId?.code || details.company?.code || details.companyCode || "-",
        companyName: doc.companyId?.companyName || details.company?.companyName || details.companyName || "-",
      });

      setSettlementRecords((doc.settlements || []).map((s) => ({
        ...s,
        purchasesReceiptDate: s.purchasesReceiptDate || s.procurementReceiptDate || "",
        sendToAuthorityDate: s.sendToAuthorityDate || s.authoritySendDate || "",
      })));
    } catch (error) {
      toast.error("حدث خطأ أثناء جلب بيانات المكتب");
    }
  };

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedOrderOption,
    onSelect: handleOrderSelect,
  });

  const onSaveSupplyOrder = async (data) => {
    if (!purchasesDocId) return toast.error("الرجاء اختيار أمر توريد أولاً");
    try {
      await updatePurchasesOffice(purchasesDocId, {
        projectCode: data.projectCode,
        projectName: data.description,
        supplyOrderNumber: data.orderNumber,
        supplyOrderDate: data.orderDate,
        supplyOrderValue: parseFloat(data.orderValue),
        discountPercentage: parseFloat(data.discountRate),
        actualOrderValue: parseFloat(data.actualValue),
      });
      toast.success("تم حفظ بيانات أمر التوريد بنجاح");
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const formatDateForDisplay = (v) => (v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toLocaleDateString("ar-EG") : "—");
  const formatDateForInput = (v) => (v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toISOString().split("T")[0] : "");
  const handleEditChange = (e, field) => setEditFormData((prev) => ({ ...prev, [field]: e.target.value }));

  const sanitizeSettlements = (records) => records.map((rec) => {
    const clean = { ...rec };
    clean.purchasesReceiptDate = clean.purchasesReceiptDate || clean.procurementReceiptDate;
    clean.sendToAuthorityDate = clean.sendToAuthorityDate || clean.authoritySendDate;
    delete clean.id;
    delete clean.procurementReceiptDate;
    delete clean.authoritySendDate;
    ["purchasesReceiptDate", "settlementReceiptDate", "procedureStartDate", "sendToAuthorityDate"].forEach((field) => {
      if (!clean[field] || clean[field] === "" || clean[field] === "—") clean[field] = null;
    });
    return clean;
  });

  const saveRecords = async (records) => {
    if (!purchasesDocId) return;
    await updatePurchasesOffice(purchasesDocId, { settlements: sanitizeSettlements(records) });
    setSettlementRecords(records);
  };

  const addNewRecord = () => {
    const record = { id: Date.now(), purchasesReceiptDate: "", settlementReceiptDate: "", procedureStartDate: "", reviewerName: "", sendToAuthorityDate: "", settlementValue: "", notes: "" };
    setSettlementRecords((prev) => [...prev, record]);
    setEditingRowId(record.id);
    setEditFormData(record);
  };

  const saveEdit = async () => {
    try {
      const records = settlementRecords.map((rec) => ((rec.id || rec._id) === editingRowId ? { ...editFormData } : rec));
      await saveRecords(records);
      setEditingRowId(null);
      setEditFormData({});
    } catch (error) {
      toast.error("حدث خطأ أثناء حفظ التسوية");
    }
  };

  const deleteRecord = async (id) => {
    if (!purchasesDocId || !window.confirm("هل تريد حذف هذا السجل؟")) return;
    try {
      await saveRecords(settlementRecords.filter((rec) => (rec.id || rec._id) !== id));
    } catch (error) {
      toast.error("حدث خطأ أثناء الحذف");
    }
  };

  return (
    <div className={pageClasses.shell} dir="rtl">
      <div className={pageClasses.container}>
        <Card className={`${pageClasses.panel} p-5 md:p-6`}>
          <div className={pageClasses.sectionHeader}>
            <div className="flex flex-wrap gap-2">
            </div>
            <div>
              <h1 className={pageClasses.title}>متابعة التسويات</h1>
              <p className={pageClasses.subtitle}></p>
            </div>
            <div className="flex flex-wrap gap-2">
            </div>
          </div>
        </Card>

        <Card className={`${pageClasses.panel} p-5 md:p-6`}>
          {taskContext.isTaskContext ? (
            <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedOrderOption?.label} />
          ) : (
            <AppSelect options={options} label="اختر المشروع" placeholder="ابحث عن عقد / مقايسة / أمر توريد / مستخلص" value={selectedOrderOption} onChange={handleOrderSelect} isLoading={searchLoading} isClearable />
          )}
        </Card>

        <form onSubmit={handleSupplySubmit(onSaveSupplyOrder)} className={`${pageClasses.panel} p-5 md:p-6 space-y-5`}>
          <div className={pageClasses.sectionHeader}>
            <h2 className="text-lg font-semibold text-slate-900">بيانات أمر التوريد</h2>
            <Button type="submit" variant="primary">حفظ التعديلات</Button>
          </div>
          <div className={pageClasses.fieldGrid}>
            <Input label="كود المشروع" {...register("projectCode")} error={errors.projectCode} />
            <Input label="الوصف" {...register("description")} error={errors.description} />
            <Input label="رقم أمر التوريد" {...register("orderNumber")} error={errors.orderNumber} />
            <Input type="date" label="تاريخ أمر التوريد" {...register("orderDate")} error={errors.orderDate} />
            <Input type="number" label="قيمة الأمر" {...register("orderValue", { valueAsNumber: true })} error={errors.orderValue} />
            <Input type="number" label="نسبة الخصم (%)" {...register("discountRate", { valueAsNumber: true })} error={errors.discountRate} />
            <Input type="number" label="قيمة الخصم" {...register("discountValue")} error={errors.discountValue} readOnly />
            <Input type="number" label="القيمة الفعلية" {...register("actualValue")} error={errors.actualValue} readOnly />
            <Input label="كود الشركة" {...register("companyCode")} error={errors.companyCode} />
            <Input label="اسم الشركة" {...register("companyName")} error={errors.companyName} />
          </div>
        </form>

        <Card className={`${pageClasses.panel} p-5 md:p-6`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">سجل متابعة التسوية</h2>
            <Button onClick={addNewRecord} variant="secondary">إضافة سجل جديد</Button>
          </div>
          <div className={pageClasses.tableWrap}>
            <table className={pageClasses.table}>
              <thead>
                <tr>
                  {["م","تاريخ الورود من المشتريات","تاريخ الورود من التسوية","تاريخ بداية الإجراء","اسم المراجع","تاريخ الإرسال للهيئة","قيمة التسوية","الملاحظات","الإجراءات"].map((header) => <th key={header} className={pageClasses.th}>{header}</th>)}
                </tr>
              </thead>
              <tbody>
                {settlementRecords.length === 0 ? (
                  <tr><td colSpan="9" className="px-4 py-10 text-center text-slate-500">لا توجد سجلات متابعة حالياً.</td></tr>
                ) : settlementRecords.map((record, index) => {
                  const isEditing = editingRowId === record.id || editingRowId === record._id;
                  return (
                    <tr key={record.id || record._id} className={isEditing ? "bg-amber-50" : "bg-white"}>
                      <td className={pageClasses.td}>{index + 1}</td>
                      {isEditing ? (
                        <>
                          {["purchasesReceiptDate", "settlementReceiptDate", "procedureStartDate"].map((f) => <td key={f} className={pageClasses.td}><input type="date" className={pageClasses.input} value={formatDateForInput(editFormData[f])} onChange={(e) => handleEditChange(e, f)} /></td>)}
                          <td className={pageClasses.td}><input type="text" className={pageClasses.input} value={editFormData.reviewerName || ""} onChange={(e) => handleEditChange(e, "reviewerName")} /></td>
                          <td className={pageClasses.td}><input type="date" className={pageClasses.input} value={formatDateForInput(editFormData.sendToAuthorityDate)} onChange={(e) => handleEditChange(e, "sendToAuthorityDate")} /></td>
                          <td className={pageClasses.td}><input type="number" className={pageClasses.input} value={editFormData.settlementValue || ""} onChange={(e) => handleEditChange(e, "settlementValue")} /></td>
                          <td className={pageClasses.td}><input type="text" className={pageClasses.input} value={editFormData.notes || ""} onChange={(e) => handleEditChange(e, "notes")} /></td>
                          <td className={pageClasses.td}><div className="flex gap-2"><button type="button" className={pageClasses.actionButton} onClick={saveEdit}>حفظ</button><button type="button" className={pageClasses.actionButton} onClick={() => { setEditingRowId(null); setEditFormData({}); }}>إلغاء</button></div></td>
                        </>
                      ) : (
                        <>
                          <td className={pageClasses.td}>{formatDateForDisplay(record.purchasesReceiptDate)}</td>
                          <td className={pageClasses.td}>{formatDateForDisplay(record.settlementReceiptDate)}</td>
                          <td className={pageClasses.td}>{formatDateForDisplay(record.procedureStartDate)}</td>
                          <td className={pageClasses.td}>{record.reviewerName || "—"}</td>
                          <td className={pageClasses.td}>{formatDateForDisplay(record.sendToAuthorityDate)}</td>
                          <td className={pageClasses.td}>{record.settlementValue ? `${Number(record.settlementValue).toLocaleString("ar-EG")} ج.م` : "—"}</td>
                          <td className={pageClasses.td}>{record.notes || "—"}</td>
                          <td className={pageClasses.td}><div className="flex gap-2"><button type="button" className={pageClasses.actionButton} onClick={() => { setEditingRowId(record.id || record._id); setEditFormData({ ...record }); }}>تعديل</button><button type="button" className={pageClasses.actionButton} onClick={() => deleteRecord(record.id || record._id)}>حذف</button></div></td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
