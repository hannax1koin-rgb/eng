import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import useEntitySearch, { mapEntityToFields } from "../PublishingOffice/useEntitySearch";
import {
  findOrCreateAccountsOffice,
  updateAccountsOffice,
} from "../../../api/guaranteeLettersAPI";
import { getUsers } from "../../../api/userAPI";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import { translateError } from "../../../utils/errorTranslator";

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("ar-EG");
};

const resolveBranchData = (details) => {
  const units = details?.organizationalUnit || [];
  if (!Array.isArray(units) || units.length === 0) {
    return {
      branchCode: details?.mainUnit || "-",
      branchName: details?.subUnit || "-",
    };
  }

  // Usually the first unit is the primary one
  const unit = units[0];
  const parent = unit?.parent;

  // If it's a DEPARTMENT, its parent is the Branch (SUB_UNIT)
  if (unit?.type === "DEPARTMENT" && parent) {
    return {
      branchCode: parent.name || "-",
      branchName: unit.name || "-",
    };
  }

  // If it's a SUB_UNIT, its parent is the MAIN_UNIT
  if (unit?.type === "SUB_UNIT") {
    return {
      branchCode: unit.name || "-",
      branchName: unit.name || "-", // Or maybe "-" if no sub-branch
    };
  }

  // Fallback
  return {
    branchCode: unit?.name || details?.mainUnit || "-",
    branchName: unit?.name || details?.subUnit || "-",
  };
};

export default function ClaimsTrackingPage() {
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [claims, setClaims] = useState([]);
  const [currentId, setCurrentId] = useState(null);
  const [summary, setSummary] = useState({});

  const [editingClaim, setEditingClaim] = useState(null); // Used for row-based editing: { index, data }
  const [composedCode, setComposedCode] = useState("");
  const [financialDecisionDate, setFinancialDecisionDate] = useState("");
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await getUsers();
        if (res.success && res.data) {
          const userOptions = res.data.map(u => ({
            label: u.fullNameArabic || u.username,
            value: u.fullNameArabic || u.username
          }));
          setEmployees(userOptions);
        }
      } catch (err) {
        console.error("Failed to fetch employees:", err);
      }
    };
    fetchEmployees();
  }, []);

  const fetchOrSyncDocument = async (details) => {
    try {
      const res = await findOrCreateAccountsOffice({
        taskId: details._id,
        taskType: details.taskType || details.type || "عقد",
        mainProject: details.mainProject || details.project || null
      });
      
      if (res.success && res.data) {
        setCurrentId(res.data._id);
        setClaims(res.data.certificateTransactions || []);
        setComposedCode(res.data.companyCode || "");
        setFinancialDecisionDate(res.data.financialDecisionDate ? new Date(res.data.financialDecisionDate).toISOString().split('T')[0] : "");
      }
    } catch (err) {
      console.error("Failed to fetch accounts office record:", err);
    }
  };

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const selected = await handleSelect(option);
      const rawDetails = selected?.details || {};
      const mapped = mapEntityToFields(rawDetails, option.entityType);
      
      setSelectedProject(rawDetails);
      
      const { branchName } = resolveBranchData(rawDetails);
      
      setSummary({
        projectCode: mapped.projectCode || "-",
        companyCode: rawDetails.companyCode || rawDetails.company?.commercialRegister || rawDetails.company?.recordNumber || "-",
        projectDescription: mapped.projectName || "-",
        companyName: mapped.companyName || "-",
        projectValue: (() => {
          const val = mapped.estimatedCost || 0;
          return typeof val === 'number' ? val.toLocaleString() : val;
        })(),
        projectDuration: mapped.projectDuration || "-",
        projectType: mapped.projectTypeCode || "-",
        branchName: branchName || "-",
      });

      if (mapped.projectCode !== "-") {
        await fetchOrSyncDocument(rawDetails);
      } else {
        setClaims([]);
        setCurrentId(null);
        setComposedCode("");
        setFinancialDecisionDate("");
      }
    } else {
      setSelectedProject(null);
      setClaims([]);
      setSummary({});
      setComposedCode("");
      setFinancialDecisionDate("");
    }
  };

  const defaultClaimValues = {
    certificateNumber: "",
    archiveReceiptDate: "",
    fulfillmentFollowupDate: "",
    certificateType: "",
    code1: "",
    responsibleEmployee: "",
    code2: "",
    certificateDate: "",
    certificateValue: "",
    amountDue: "",
    exitDate: "",
    fulfillmentNotes: "",
  };

  const addNewRow = () => {
    if (!currentId) {
      toast.error("يرجى اختيار مشروع أولاً");
      return;
    }
    const newClaim = { ...defaultClaimValues, code2: summary.branchName || "", isNew: true };
    setClaims([...claims, newClaim]);
    setEditingClaim({ index: claims.length, data: newClaim });
  };

  const startEditRow = (claim, index) => {
    setEditingClaim({ index, data: { ...claim } });
  };

  const handleRowChange = (field, value) => {
    setEditingClaim(prev => ({
      ...prev,
      data: { ...prev.data, [field]: value }
    }));
  };

  const saveRow = async (index) => {
    if (!editingClaim || !currentId) return;
    
    const updatedClaim = { ...editingClaim.data };
    delete updatedClaim.isNew;

    try {
      const updatedClaims = [...claims];
      updatedClaims[index] = updatedClaim;

      await updateAccountsOffice(currentId, { certificateTransactions: updatedClaims });
      setClaims(updatedClaims);
      setEditingClaim(null);
      toast.success("تم حفظ المستخلص بنجاح");
    } catch (err) {
      toast.error(translateError(err) || err.message || "حدث خطأ أثناء الحفظ");
    }
  };

  const cancelEdit = (index) => {
    if (claims[index].isNew) {
      setClaims(claims.filter((_, i) => i !== index));
    }
    setEditingClaim(null);
  };

  const handleSaveSummary = async () => {
    if (!currentId) return;
    try {
      await updateAccountsOffice(currentId, { 
        companyCode: composedCode 
      });
      toast.success("تم حفظ البيانات الأساسية بنجاح");
    } catch {
      toast.error("فشل حفظ البيانات الأساسية");
    }
  };

  const totalCertificateValue = claims.reduce((sum, claim) => sum + Number(claim.certificateValue || 0), 0);
  const totalAmountDue = claims.reduce((sum, claim) => sum + Number(claim.amountDue || 0), 0);
  const openClaims = claims.filter((claim) => !claim.exitDate).length;

  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const tableInputClass = "w-full min-w-[8rem] rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm font-semibold text-slate-800 outline-none transition focus:border-primary-300 focus:bg-white focus:ring-2 focus:ring-primary-100";
  const tableCellClass = "border-b border-slate-100 px-3 py-3 align-middle text-sm text-slate-700";
  const tableHeadClass = "px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500";
  const actionButtonClass = "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:-translate-y-0.5 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700";
  const saveButtonClass = "rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800";
  const cancelButtonClass = "rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50";
  const emptyCellClass = "py-12 text-center text-sm font-medium text-slate-400";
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
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  مكتب الحسابات · خطابات الضمان
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">متابعة دخول وخروج المستخلصات</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[32rem]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">كود المشروع</p>
                  <p className="mt-1 truncate text-lg font-black text-slate-900">{summary.projectCode || "-"}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">عدد المستخلصات</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{claims.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">قيد المتابعة</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{openClaims}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">المستحق صرفه</p>
                  <p className="mt-1 truncate text-lg font-black text-slate-900">{totalAmountDue.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <AppSelect
                options={options}
                label="اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص)"
                placeholder="-- اختر من القائمة --"
                value={selectedProjectOption}
                onChange={handleProjectSelect}
                isLoading={searchLoading}
                isClearable
                />
              </div>
            )}
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-72">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {selectedProjectOption ? selectedProjectOption.label : "لم يتم اختيار مصدر"}
              </p>
            </div>
          </div>
        </Card>

        {selectedProject ? (
          <>
            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-950">بيانات المشروع الأساسية</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500"></p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={handleSaveSummary} variant="primary">حفظ البيانات الأساسية</Button>
                  <Button onClick={() => window.print()} variant="secondary">طباعة التقرير</Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-4">
                <Input label="رقم المشروع" value={summary.projectCode || ""} readOnly />
                <Input label="الكود المكون" value={composedCode} onChange={(e) => setComposedCode(e.target.value)} />
                <Input label="وصف المشروع" value={summary.projectDescription || ""} readOnly />
                <Input label="الشركة" value={summary.companyName || ""} readOnly />
                <Input label="القيمة الراسية" value={summary.projectValue || ""} readOnly />
                <Input label="مدة المشروع" value={summary.projectDuration || ""} readOnly />
                <Input label="تاريخ البث المالي" value={financialDecisionDate} readOnly />
                <Input label="الفرع المسئول" value={summary.branchName || ""} readOnly />
              </div>

              <div className="grid gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:grid-cols-3 sm:px-7">
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">إجمالي قيمة المستخلصات</p>
                  <p className="mt-1 text-xl font-black text-slate-900">{totalCertificateValue.toLocaleString()}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">إجمالي المستحق صرفه</p>
                  <p className="mt-1 text-xl font-black text-slate-900">{totalAmountDue.toLocaleString()}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">الفرع المسؤول</p>
                  <p className="mt-1 truncate text-xl font-black text-slate-900">{summary.branchName || "-"}</p>
                </div>
              </div>
            </Card>

            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-950">سجل المستخلصات</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500"></p>
                </div>
                <Button onClick={addNewRow} variant="secondary" className="w-full sm:w-auto">إضافة مستخلص جديد</Button>
              </div>

              <div className="px-5 py-5 sm:px-7 sm:py-7">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1320px] text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className={tableHeadClass}>رقم المستخلص</th>
                          <th className={tableHeadClass}>ورود الأرشيف</th>
                          <th className={tableHeadClass}>متابعة الاستيفاء</th>
                          <th className={tableHeadClass}>نوع المستخلص</th>
                          <th className={tableHeadClass}>الموظف المسؤول</th>
                          <th className={tableHeadClass}>الفرع المسؤول</th>
                          <th className={tableHeadClass}>تاريخ المستخلص</th>
                          <th className={tableHeadClass}>قيمة المستخلص</th>
                          <th className={tableHeadClass}>المستحق صرفه</th>
                          <th className={tableHeadClass}>تاريخ الخروج</th>
                          <th className={tableHeadClass}>ملاحظات الاستيفاء</th>
                          <th className={`${tableHeadClass} text-center`}>الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.length > 0 ? (
                          claims.map((claim, index) => {
                            const isEditing = editingClaim?.index === index;
                            const data = isEditing ? editingClaim.data : claim;

                            return (
                              <tr key={index} className="transition hover:bg-slate-50">
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input className={tableInputClass} value={data.certificateNumber} onChange={(e) => handleRowChange("certificateNumber", e.target.value)} placeholder="رقم المستخلص" />
                                  ) : <span className="font-bold text-slate-900">{claim.certificateNumber || "-"}</span>}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input type="date" className={tableInputClass} value={data.archiveReceiptDate ? data.archiveReceiptDate.split('T')[0] : ""} onChange={(e) => handleRowChange("archiveReceiptDate", e.target.value)} />
                                  ) : formatDate(claim.archiveReceiptDate)}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input type="date" className={tableInputClass} value={data.fulfillmentFollowupDate ? data.fulfillmentFollowupDate.split('T')[0] : ""} onChange={(e) => handleRowChange("fulfillmentFollowupDate", e.target.value)} />
                                  ) : formatDate(claim.fulfillmentFollowupDate)}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input className={tableInputClass} value={data.certificateType} onChange={(e) => handleRowChange("certificateType", e.target.value)} placeholder="نوع المستخلص" />
                                  ) : (claim.certificateType || "-")}
                                </td>
                                <td className={`${tableCellClass} min-w-[14rem]`}>
                                  {isEditing ? (
                                    <AppSelect
                                      options={employees}
                                      value={employees.find(opt => opt.value === data.responsibleEmployee)}
                                      onChange={(opt) => handleRowChange("responsibleEmployee", opt?.value || "")}
                                      placeholder="اختر الموظف"
                                    />
                                  ) : (claim.responsibleEmployee || "-")}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input className={tableInputClass} value={data.code2} onChange={(e) => handleRowChange("code2", e.target.value)} placeholder="الفرع" />
                                  ) : (claim.code2 || "-")}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input type="date" className={tableInputClass} value={data.certificateDate ? data.certificateDate.split('T')[0] : ""} onChange={(e) => handleRowChange("certificateDate", e.target.value)} />
                                  ) : formatDate(claim.certificateDate)}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input type="number" className={tableInputClass} value={data.certificateValue} onChange={(e) => handleRowChange("certificateValue", e.target.value)} placeholder="0" />
                                  ) : (claim.certificateValue || "-")}
                                </td>
                                <td className={`${tableCellClass} font-black text-slate-900`}>
                                  {isEditing ? (
                                    <input type="number" className={tableInputClass} value={data.amountDue} onChange={(e) => handleRowChange("amountDue", e.target.value)} placeholder="0" />
                                  ) : (claim.amountDue || "-")}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input type="date" className={tableInputClass} value={data.exitDate ? data.exitDate.split('T')[0] : ""} onChange={(e) => handleRowChange("exitDate", e.target.value)} />
                                  ) : formatDate(claim.exitDate)}
                                </td>
                                <td className={tableCellClass}>
                                  {isEditing ? (
                                    <input className={`${tableInputClass} min-w-[12rem]`} value={data.fulfillmentNotes} onChange={(e) => handleRowChange("fulfillmentNotes", e.target.value)} placeholder="ملاحظات" />
                                  ) : (claim.fulfillmentNotes || "-")}
                                </td>
                                <td className={`${tableCellClass} text-center`}>
                                  {isEditing ? (
                                    <div className="flex justify-center gap-2">
                                      <button type="button" onClick={() => saveRow(index)} className={saveButtonClass}>حفظ</button>
                                      <button type="button" onClick={() => cancelEdit(index)} className={cancelButtonClass}>إلغاء</button>
                                    </div>
                                  ) : (
                                    <button type="button" onClick={() => startEditRow(claim, index)} className={actionButtonClass}>تعديل</button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan="12" className={emptyCellClass}>لا توجد مستخلصات مسجلة لهذا المصدر</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Card>
          </>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}>
            <div className="mx-auto max-w-xl">
              <p className="text-lg font-black text-slate-900">ابدأ باختيار مصدر</p>
              <p className="mt-2 text-sm leading-7 text-slate-500">الرجاء اختيار عقد أو مقايسة أو مشتريات أو مستخلص من القائمة أعلاه لعرض سجل المتابعة داخل واجهة موحدة.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
