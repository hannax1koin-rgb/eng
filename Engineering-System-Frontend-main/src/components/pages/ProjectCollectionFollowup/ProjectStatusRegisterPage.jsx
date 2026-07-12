// src/components/pages/ProjectCollectionFollowup/ProjectStatusRegisterPage.jsx
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import toast from "react-hot-toast";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import { 
  findOrCreatePurchasesOffice, 
  updatePurchasesOffice 
} from "../../../api/purchasesOfficeAPI";
import { TaskOfficeNav, hasTaskOfficeContext, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";

// No static mock projects needed

export default function ProjectStatusRegisterPage() {
  const [searchParams] = useSearchParams();
  // Entity Search Logic - Filter to only Procurement and Subprocurement
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();

  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [purchasesDocId, setPurchasesDocId] = useState(null);

  // React Hook Form for editable project details
  const {
    control,
    register,
    handleSubmit: handleProjectSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      projectNumber: "",
      projectType: "",
      fiscalYear: "",
      description: "",
      startDate: "",
      endDate: "",
      financialDecisionDate: "",
      disbursementValue: "",
      commitmentValue: "",
      estimatedCost: "",
      responsibleBranch: "",
      beneficiary: "",
      group: "",
      additionalEntry: "",
      financialAffairs: "",
      auditor: "",
      sharePercentage: "",
      notes: "",
      latestStatus: "",
      deductionCountry: "",
    },
  });

  // ---------- Audit Trail Table CRUD ----------
  const [auditRecords, setAuditRecords] = useState([]);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editFormData, setEditFormData] = useState({});



const surfaceClass = "rounded-2xl border border-slate-200 bg-white shadow-sm";
const sectionTitleClass = "text-lg font-semibold text-slate-900";
const inputClass = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200";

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

  // When a project is selected
  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const result = await handleSelect(option);
      const details = result?.details || {};

      try {
        const syncResponse = await findOrCreatePurchasesOffice({
          taskId: option.value,
          taskType: mapEntityTypeToTaskType(option.entityType),
          mainProject: details.project?._id || details.project || details.mainProject || null
        });

        const doc = syncResponse.data;
        setPurchasesDocId(doc._id);

        reset({
          projectNumber: doc.projectNumber || details.projectCode || details.code || details.project?.code || "-",
          projectType: doc.projectType || details.type || "-",
          fiscalYear: doc.fiscalYear || details.fiscalYear || "-",
          description: doc.projectName || details.projectName || details.name || details.description || details.project?.name || "-",
          startDate: (doc.startDate || details.startDate || details.createdAt || "").split("T")[0],
          endDate: (doc.endDate || details.endDate || "").split("T")[0],
          financialDecisionDate: (doc.financialDecisionDate || details.financialDecisionDate || "").split("T")[0],
          disbursementValue: (doc.exchangeValue || details.disbursementValue || details.totalDisbursed || 0).toString(),
          commitmentValue: (doc.commitmentValue || details.commitmentValue || details.totalAmount || 0).toString(),
          estimatedCost: (doc.estimatedCost || details.estimatedCost || details.cost || details.value || 0).toString(),
          responsibleBranch: doc.executingBranchName || details.branchName || details.project?.location || "-",
          beneficiary: doc.beneficiaryEntity || details.beneficiaryName || details.beneficiaryEntity || details.ownerEntity?.name || "-",
          group: details.groupName || "-",
          additionalEntry: details.additionalEntry || "",
          financialAffairs: details.financialAffairsRecord || "",
          auditor: details.auditorName || "",
          sharePercentage: details.sharePercentage || "",
          notes: doc.notes || details.notes || "",
          latestStatus: doc.lastStatus || details.latestStatus || details.status || "-",
          deductionCountry: doc.country || details.deductionCountry || "مصر",
        });

        const mappedEvents = (doc.projectEvents || []).map((ev, index) => ({
          id: index + 1,
          actionCode: ev.code || "",
          description: ev.eventDescription || "",
          eventDateTime: ev.eventDate ? ev.eventDate.split("T")[0] : "",
          department: ev.responsibleBranch || "",
          departmentCode: ev.userCode || "",
          userName: ev.userName || "",
          notes: ev.notes || "",
        }));
        setAuditRecords(mappedEvents);
      } catch (error) {
      toast.error("حدث خطأ أثناء جلب بيانات المكتب");
    }
    } else {
      setPurchasesDocId(null);
      reset({
        projectNumber: "",
        projectType: "",
        fiscalYear: "",
        description: "",
        startDate: "",
        endDate: "",
        financialDecisionDate: "",
        disbursementValue: "",
        commitmentValue: "",
        estimatedCost: "",
        responsibleBranch: "",
        beneficiary: "",
        group: "",
        additionalEntry: "",
        financialAffairs: "",
        auditor: "",
        sharePercentage: "",
        notes: "",
        latestStatus: "",
        deductionCountry: "",
      });
      setAuditRecords([]);
    }
  };

  // Handle Auto-fill from query params
  useEffect(() => {
    if (!hasTaskOfficeContext(searchParams) && options.length > 0 && !selectedProjectOption) {
      const projectId = searchParams.get("projectId");
      const boqId = searchParams.get("boqId");
      const contractId = searchParams.get("contractId");
      const procurementId = searchParams.get("procurementId");
      const subprocurementId = searchParams.get("subprocurementId");
      const extractId = searchParams.get("extractId");

      const targetId = boqId || contractId || procurementId || subprocurementId || extractId || projectId;
      if (targetId) {
        let targetType = "project";
        if (boqId) targetType = "boq";
        else if (contractId) targetType = "contract";
        else if (procurementId) targetType = "procurement";
        else if (subprocurementId) targetType = "subprocurement";
        else if (extractId) targetType = "extractAdvance";

        // Find in options
        for (const group of options) {
          const found = group.options.find(opt => opt.value === targetId && opt.entityType === targetType);
          if (found) {
            handleProjectSelect(found);
            break;
          }
        }
      }
    }
  }, [options, searchParams, selectedProjectOption]);

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  // Save edited project details
  const onSaveProject = async (data) => {
    if (!purchasesDocId) {
      toast.error("الرجاء اختيار مشروع أولاً");
      return;
    }

    try {
      await updatePurchasesOffice(purchasesDocId, {
        projectNumber: data.projectNumber,
        projectType: data.projectType,
        fiscalYear: data.fiscalYear,
        projectName: data.description,
        startDate: data.startDate,
        endDate: data.endDate,
        financialDecisionDate: data.financialDecisionDate,
        exchangeValue: parseFloat(data.disbursementValue),
        commitmentValue: parseFloat(data.commitmentValue),
        estimatedCost: parseFloat(data.estimatedCost),
        executingBranchName: data.responsibleBranch,
        beneficiaryEntity: data.beneficiary,
        notes: data.notes,
        lastStatus: data.latestStatus,
        country: data.deductionCountry,
      });
      toast.success("تم حفظ بيانات المشروع بنجاح");
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  // ---------- Audit Trail CRUD ----------
  const addNewRecord = () => {
    const newId = auditRecords.length + 1;
    const newRecord = {
      id: newId,
      actionCode: "",
      description: "",
      eventDateTime: "",
      department: "",
      departmentCode: "",
      userName: "",
      notes: "",
    };
    setAuditRecords([...auditRecords, newRecord]);
    setEditingRowId(newId);
    setEditFormData(newRecord);
  };

  const startEdit = (record) => {
    setEditingRowId(record.id || record._id);
    setEditFormData({ ...record });
  };

  const cancelEdit = () => {
    setEditingRowId(null);
    setEditFormData({});
  };

  const saveEdit = async () => {
    if (!purchasesDocId) return;

    const updatedRecords = auditRecords.map((rec) =>
      (rec.id || rec._id) === editingRowId ? { ...editFormData } : rec
    );

    // Map back to backend schema
    const projectEvents = updatedRecords.map(rec => ({
      code: rec.actionCode || "",
      eventDescription: rec.description || "",
      eventDate: rec.eventDateTime && rec.eventDateTime !== "" ? rec.eventDateTime : null,
      responsibleBranch: rec.department || "",
      userCode: rec.departmentCode || "",
      userName: rec.userName || "",
      notes: rec.notes || ""
    }));

    try {
      await updatePurchasesOffice(purchasesDocId, { projectEvents });
      setAuditRecords(updatedRecords);
      setEditingRowId(null);
      setEditFormData({});
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const deleteRecord = async (id) => {
    if (!purchasesDocId) return;
    if (window.confirm("هل تريد حذف هذا السجل؟")) {
      const updatedRecords = auditRecords.filter((rec) => (rec.id || rec._id) !== id);
      const projectEvents = updatedRecords.map(rec => ({
        code: rec.actionCode || "",
        eventDescription: rec.description || "",
        eventDate: rec.eventDateTime && rec.eventDateTime !== "" ? rec.eventDateTime : null,
        responsibleBranch: rec.department || "",
        userCode: rec.departmentCode || "",
        userName: rec.userName || "",
        notes: rec.notes || ""
      }));

      try {
        await updatePurchasesOffice(purchasesDocId, { projectEvents });
        setAuditRecords(updatedRecords);
      } catch (error) {
        toast.error("حدث خطأ أثناء الحذف");
      }
    }
  };

  const handleEditChange = (e, field) => {
    setEditFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  // Render table row (edit mode vs normal)
  const renderAuditRow = (record) => {
    if (editingRowId === record.id) {
      return (
        <tr key={record.id} className="bg-yellow-50">
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.actionCode || ""} onChange={(e) => handleEditChange(e, "actionCode")} className={inputClass} />
          </td>
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.description || ""} onChange={(e) => handleEditChange(e, "description")} className={inputClass} />
          </td>
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.eventDateTime || ""} onChange={(e) => handleEditChange(e, "eventDateTime")} className={inputClass} placeholder="2026/1/8 01:08" />
          </td>
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.department || ""} onChange={(e) => handleEditChange(e, "department")} className={inputClass} />
          </td>
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.departmentCode || ""} onChange={(e) => handleEditChange(e, "departmentCode")} className={inputClass} />
          </td>
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.userName || ""} onChange={(e) => handleEditChange(e, "userName")} className={inputClass} />
          </td>
          <td className="px-3 py-2 border">
            <input type="text" value={editFormData.notes || ""} onChange={(e) => handleEditChange(e, "notes")} className={inputClass} />
          </td>
          <td className="px-3 py-2 text-center border">
            <button onClick={saveEdit} className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-medium text-white transition hover:bg-slate-700" title="حفظ">حفظ</button>
            <button onClick={cancelEdit} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="إلغاء">إلغاء</button>
          </td>
        </tr>
      );
    }
    return (
      <tr key={record.id} className="hover:bg-gray-50">
        <td className="px-3 py-2 border">{record.actionCode || "—"}</td>
        <td className="px-3 py-2 border">{record.description || "—"}</td>
        <td className="px-3 py-2 border">{record.eventDateTime || "—"}</td>
        <td className="px-3 py-2 border">{record.department || "—"}</td>
        <td className="px-3 py-2 border">{record.departmentCode || "—"}</td>
        <td className="px-3 py-2 border">{record.userName || "—"}</td>
        <td className="px-3 py-2 border">{record.notes || "—"}</td>
        <td className="px-3 py-2 text-center border">
          <button onClick={() => startEdit(record)} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100" title="تعديل">تعديل</button>
          <button onClick={() => deleteRecord(record.id)} className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50" title="حذف">حذف</button>
        </td>
      </tr>
    );
  };


  return (
    <div dir="rtl" className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-6 md:px-6">
      <header className={`${surfaceClass} p-5 md:p-6`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-2 gap-2 text-xs md:text-sm">

          </div>

          <div className="text-center">
            <p className="text-sm text-slate-500"></p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">تسجيل الموقف الحالي للمشروع</h1>
          </div>

          <div className="space-y-2 text-xs md:text-sm">

          </div>
        </div>
      </header>

      <section className={`${surfaceClass} p-5 md:p-6`}>
        {taskContext.isTaskContext ? (
          <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
        ) : (
          <>
            <label className="mb-2 block text-sm font-semibold text-slate-700">اختر المشروع (عقد / مقايسة / مشتريات / مستخلص)</label>
            <AppSelect options={options} placeholder="-- اختر من القائمة --" value={selectedProjectOption} onChange={handleProjectSelect} isLoading={searchLoading} isClearable />
          </>
        )}
      </section>

      <form onSubmit={handleProjectSubmit(onSaveProject)} className={`${surfaceClass} p-5 md:p-6`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className={sectionTitleClass}>بيانات المشروع الأساسية</h2>
          <p className="text-sm text-slate-500"></p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Input label="رقم المشروع" {...register("projectNumber")} error={errors.projectNumber} />
          <Input label="نوع المشروع" {...register("projectType")} error={errors.projectType} />
          <Input label="العام المالي" {...register("fiscalYear")} error={errors.fiscalYear} />
          <Input label="وصف المشروع" {...register("description")} error={errors.description} />
          <Input type="date" label="تاريخ البداية" {...register("startDate")} error={errors.startDate} />
          <Input type="date" label="تاريخ النهاية" {...register("endDate")} error={errors.endDate} />
          <Input type="date" label="تاريخ البت المالي" {...register("financialDecisionDate")} error={errors.financialDecisionDate} />
          <Input label="قيمة الصرف" {...register("disbursementValue")} error={errors.disbursementValue} />
          <Input label="قيمة الارتباط" {...register("commitmentValue")} error={errors.commitmentValue} />
          <Input label="التكلفة التقديرية" {...register("estimatedCost")} error={errors.estimatedCost} />
          <Input label="الفرع المسؤول" {...register("responsibleBranch")} error={errors.responsibleBranch} />
          <Input label="الجهة المستفيدة" {...register("beneficiary")} error={errors.beneficiary} />
          <Input label="المجموعة" {...register("group")} error={errors.group} />
          <Input label="مدخل إضافية للمشاريع" {...register("additionalEntry")} error={errors.additionalEntry} />
          <Input label="تسجيل جهة الشؤون المالية" {...register("financialAffairs")} error={errors.financialAffairs} />
          <Input label="المدقق" {...register("auditor")} error={errors.auditor} />
          <Input label="نسبة الحصص" {...register("sharePercentage")} error={errors.sharePercentage} />
          <Input label="آخر موقف" {...register("latestStatus")} error={errors.latestStatus} />
          <Input label="بلد الخصم" {...register("deductionCountry")} error={errors.deductionCountry} />
        </div>

        <div className="mt-5">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">ملاحظات</label>
          <textarea rows={4} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200" {...register("notes")} />
        </div>

        <div className="mt-6">
          <Button type="submit" variant="primary">حفظ التعديلات</Button>
        </div>
      </form>

      <section className={`${surfaceClass} p-5 md:p-6`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className={sectionTitleClass}>سجل التتبع والمراجعة</h2>
          <Button onClick={addNewRecord} variant="secondary">إضافة سجل جديد</Button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full border-collapse text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">كود الحدث</th>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">وصف الحدث</th>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">تاريخ الحدث</th>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">الفرع/المكتب/القسم المسؤول</th>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">كود المستخدم</th>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">اسم المستخدم</th>
                <th className="border-b border-slate-200 px-3 py-3 text-right font-semibold">ملاحظات</th>
                <th className="border-b border-slate-200 px-3 py-3 text-center font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditRecords.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-500">لا توجد سجلات تتبع</td>
                </tr>
              ) : (
                auditRecords.map((record) => renderAuditRow(record))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
