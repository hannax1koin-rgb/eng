import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import * as publicationOfficeAPI from "../../../api/publicationOfficeAPI";
import * as contractsOfficeAPI from "../../../api/contractsOfficeAPI";
import { useLocation } from "react-router-dom";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";

const paymentMethodOptions = [
  { value: "", label: "-- اختر --" },
  { value: "تحويل بنكي", label: "تحويل بنكي" },
  { value: "شيك مصرفي", label: "شيك مصرفي" },
  { value: "خطاب ضمان", label: "خطاب ضمان" },
  { value: "نقدي", label: "نقدي" },
];

export default function BookletSalesPage() {
  const location = useLocation();
  const isContractsOffice = location.pathname.startsWith("/contracts-office");
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedEntityOption, setSelectedEntityOption] = useState(null);
  const [publicationDoc, setPublicationDoc] = useState(null);
  const [projectRow, setProjectRow] = useState(null);

  const resolveBranchData = (details) => {
    const units = details?.organizationalUnit || [];
    if (!Array.isArray(units) || units.length === 0) {
      return {
        branchCode: details?.mainUnit || "-",
        branchName: details?.subUnit || "-",
      };
    }

    const unit = units[0];
    const parent = unit?.parent;

    if (unit?.type === "DEPARTMENT" && parent) {
      return {
        branchCode: parent.name || "-",
        branchName: unit.name || "-",
      };
    }

    if (unit?.type === "SUB_UNIT") {
      return {
        branchCode: unit.name || "-",
        branchName: unit.name || "-",
      };
    }

    return {
      branchCode: unit?.name || details?.mainUnit || "-",
      branchName: unit?.name || details?.subUnit || "-",
    };
  };

  const onEntityChange = async (option) => {
    setSelectedEntityOption(option);
    setPublicationDoc(null);
    setProjectRow(null);
    if (!option) return;

    const selected = await handleSelect(option);
    const details = selected?.details || {};
    const { branchCode, branchName } = resolveBranchData(details);

    const row = {
      id: details._id || details.id,
      projectCode: details.projectCode || details.code || details.contractNumber || "-",
      projectName: details.projectName || details.name || details.title || "-",
      projectCost: (
        details.contractValue ||
        details.value ||
        details.managementValue ||
        details.consultantValue ||
        details.extractValue ||
        details.advanceValue ||
        details.estimatedCost?.value ||
        details.estimatedCost ||
        (Array.isArray(details.disciplines) ? details.disciplines.reduce((sum, d) => sum + (d.amount || 0), 0) : 0) ||
        0
      ).toLocaleString(),
      branchCode,
      branchName,
    };
    setProjectRow(row);

    const taskTypeMapAr = {
      contract: "عقد",
      boq: "مقايسة",
      procurement: "امر توريد",
      extractAdvance: "مستخلص",
    };
    const taskType = taskTypeMapAr[option.entityType] || "عقد";

    try {
      const result = isContractsOffice
        ? await contractsOfficeAPI.findOrCreateContractsOffice({
            taskId: option.value,
            taskType: taskType,
            mainProject: details?.project?._id || details?.project,
          })
        : await publicationOfficeAPI.findOrCreatePublicationOffice({
            taskId: option.value,
            taskType: taskType,
            mainProject: details?.project?._id || details?.project,
          });
      const pub = result?.data || result;

      if ((!pub.nominatedCompanies || pub.nominatedCompanies.length === 0) && details.candidateCompanies) {
        pub.nominatedCompanies = details.candidateCompanies.map((c) => ({
          company: c.company?._id || c.company || c._id,
          companyName: c.companyName || c.name || "-",
          isPurchased: false,
          paymentMethod: null,
        }));
      }

      setPublicationDoc({ ...pub, nominatedCompanies: pub.nominatedCompanies || [] });
    } catch (err) {
      toast.error("فشل تحميل بيانات الشركات المرشحة");
    }
  };

  const updatePaymentMethod = (index, method) => {
    const updated = { ...publicationDoc };
    updated.nominatedCompanies[index].paymentMethod = method;
    setPublicationDoc(updated);
  };

  const togglePurchased = (index) => {
    const updated = { ...publicationDoc };
    updated.nominatedCompanies[index].isPurchased = !updated.nominatedCompanies[index].isPurchased;
    setPublicationDoc(updated);
  };

  const handleSave = async () => {
    if (!publicationDoc?._id) return;
    try {
      const dataToSave = {
        nominatedCompanies: publicationDoc.nominatedCompanies,
        bookletCommitteeData: publicationDoc.bookletCommitteeData || [],
        bookletCommitteeMembers: publicationDoc.bookletCommitteeMembers || [],
      };

      if (isContractsOffice) {
        await contractsOfficeAPI.updateContractsOffice(publicationDoc._id, dataToSave);
      } else {
        await publicationOfficeAPI.updatePublicationOffice(publicationDoc._id, dataToSave);
      }
      toast.success("تم حفظ التغييرات بنجاح");
    } catch (err) {
      toast.error("فشل حفظ التغييرات");
    }
  };

  const nominatedCompanies = publicationDoc?.nominatedCompanies || [];
  const purchasedCount = nominatedCompanies.filter((company) => company.isPurchased).length;
  const paymentCompletedCount = nominatedCompanies.filter((company) => company.paymentMethod).length;
  const completionRate = nominatedCompanies.length ? Math.round((purchasedCount / nominatedCompanies.length) * 100) : 0;

  const summaryCards = useMemo(
    () => [
      { label: "الشركات المرشحة", value: nominatedCompanies.length.toLocaleString() },
      { label: "تم الشراء", value: purchasedCount.toLocaleString() },
      { label: "طرق دفع مسجلة", value: paymentCompletedCount.toLocaleString() },
      { label: "نسبة الإنجاز", value: `${completionRate}%` },
    ],
    [completionRate, nominatedCompanies.length, paymentCompletedCount, purchasedCount],
  );

  const projectDetails = projectRow
    ? [
        { label: "رقم المشروع", value: projectRow.projectCode },
        { label: "اسم المشروع", value: projectRow.projectName, wide: true },
        { label: "تكلفة المشروع", value: projectRow.projectCost },
        { label: "كود الفرع", value: projectRow.branchCode },
        { label: "اسم الفرع المنفذ", value: projectRow.branchName },
      ]
    : [];

  const tableHeadClass = "px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500";
  const tableCellClass = "border-b border-slate-100 px-4 py-4 align-middle text-sm text-slate-700";
  const tableInputClass = "w-full min-w-[11rem] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100";
  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const softButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:text-primary-700 hover:shadow-md disabled:translate-y-0 disabled:opacity-50";
  const tableEmptyClass = "py-12 text-center text-sm font-medium text-slate-400";
  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedEntityOption,
    onSelect: onEntityChange,
  });

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  {isContractsOffice ? "إدارة العقود" : "مكتب النشر"}
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">بيع كراسات</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[30rem]">
                {summaryCards.map((card) => (
                  <div key={card.label} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                    <p className="mt-1 text-2xl font-black text-slate-900">{card.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedEntityOption?.label} />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <AppSelect
                options={options}
                label="اختر المشروع (اسم المشروع / كود المشروع)"
                placeholder="اختر مشروعاً لعرض بيانات الشركات"
                value={selectedEntityOption}
                onChange={onEntityChange}
                isLoading={searchLoading}
                isClearable
                />
              </div>
            )}
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {selectedEntityOption ? `تم اختيار: ${selectedEntityOption.label}` : "بانتظار اختيار مصدر"}
              </p>
            </div>
          </div>
        </Card>

        {projectRow ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-2">
            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
                <h2 className="text-xl font-black text-slate-950">بيانات المشروع</h2>
                <p className="text-sm text-slate-500"></p>
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5 sm:p-7">
                {projectDetails.map((item) => (
                  <div key={item.label} className={`${item.wide ? "lg:col-span-2" : ""} rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4`}>
                    <p className="text-xs font-bold text-slate-500">{item.label}</p>
                    <p className="mt-2 text-sm font-black leading-7 text-slate-900">{item.value}</p>
                  </div>
                ))}
              </div>
            </Card>

            {publicationDoc && (
              <Card className={`${panelClass} overflow-hidden animate-in fade-in slide-in-from-bottom-2`}>
                <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-xl font-black text-slate-950">الشركات المرشحة</h2>
                    <p className="mt-1 text-sm text-slate-500"></p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700">تكلفة المشروع: {projectRow.projectCost}</span>
                    <span className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700">الفرع: {projectRow.branchName}</span>
                    <Button onClick={handleSave} variant="primary">حفظ التغييرات</Button>
                  </div>
                </div>

                <div className="px-5 py-5 sm:px-7 sm:py-7">
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-sm">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className={tableHeadClass}>اسم الشركة المرشحة</th>
                            <th className={`${tableHeadClass} text-center`}>حالة الشراء</th>
                            <th className={tableHeadClass}>طريقة دفع التأمين</th>
                            <th className={`${tableHeadClass} text-center`}>الإجراء</th>
                          </tr>
                        </thead>
                        <tbody>
                          {nominatedCompanies.length ? nominatedCompanies.map((row, index) => (
                            <tr key={row._id || row.company?._id || row.company || index} className="transition hover:bg-slate-50">
                              <td className={`${tableCellClass} font-bold text-slate-900`}>
                                {row.companyName || row.company?.companyName || row.company?.name || "-"}
                              </td>
                              <td className={`${tableCellClass} text-center`}>
                                <label className="inline-flex cursor-pointer items-center justify-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-primary-200 hover:bg-primary-50">
                                  <input
                                    type="checkbox"
                                    checked={row.isPurchased || false}
                                    onChange={() => togglePurchased(index)}
                                    className="h-4 w-4 cursor-pointer accent-slate-950"
                                  />
                                  {row.isPurchased ? "تم الشراء" : "لم يتم"}
                                </label>
                              </td>
                              <td className={tableCellClass}>
                                <select
                                  value={row.paymentMethod || ""}
                                  onChange={(e) => updatePaymentMethod(index, e.target.value)}
                                  className={tableInputClass}
                                >
                                  {paymentMethodOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                  ))}
                                </select>
                              </td>
                              <td className={`${tableCellClass} text-center`}>
                                <button type="button" className={softButtonClass} onClick={() => toast.info(`تعديل البيان للشركة: ${row.companyName || row.company?.companyName || row.company?.name || "-"}`)}>
                                  تعديل البيان
                                </button>
                              </td>
                            </tr>
                          )) : (
                            <tr>
                              <td colSpan="4" className={tableEmptyClass}>لا توجد شركات مرشحة لهذا المشروع</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                  <p className="text-sm font-medium text-slate-500"></p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => toast.info(`تعديل البيان للمشروع: ${projectRow.projectName}`)}>تعديل البيان</Button>
                    <Button onClick={handleSave} variant="primary">حفظ الشركات المرشحة</Button>
                  </div>
                </div>
              </Card>
            )}
          </div>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}>
            <div className="mx-auto max-w-xl">
              <p className="text-lg font-black text-slate-900">ابدأ باختيار مشروع</p>
              <p className="mt-2 text-sm leading-7 text-slate-500">اختر مشروعاً من القائمة أعلاه لعرض بياناته والشركات المرشحة داخل واجهة منظمة.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
