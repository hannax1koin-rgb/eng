import React, { useState } from "react";
import toast from "react-hot-toast";
import useEntitySearch, { mapEntityToFields } from "../PublishingOffice/useEntitySearch";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import { getProjectFinancialStatus, updateProjectFinancialStatus } from "../../../api/financialStatusAPI";
import * as contractsOfficeAPI from "../../../api/contractsOfficeAPI";
import { useLocation } from "react-router-dom";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";

const emptyFinancialForm = {
  projectNumber: "",
  projectType: "",
  fiscalYear: "",
  description: "",
  startDate: "",
  endDate: "",
  cardReceiptDate: "",
  technicalDecisionDate: "",
  financialDecisionDate: "",
  estimatedCost: "",
  commitmentValue: "",
  exchangeValue: "",
  responsibleBranch: "",
  employeeName: "",
  beneficiaryEntity: "",
  companyName: "",
  gateway: "",
  actualOpeningDate: "",
  responsibleEmployee: "",
  letter: "",
  discountItem: "",
  lastStatus: "",
  notes: "",
};

const emptyEvent = {
  code: "",
  eventDescription: "",
  eventDate: "",
  responsibleParty: "",
  userName: "",
  notes: "",
};

const fieldSections = [
  {
    title: "البيانات الأساسية",
    description: "",
    fields: [
      { key: "projectNumber", label: "رقم المشروع" },
      { key: "projectType", label: "نوع المشروع" },
      { key: "fiscalYear", label: "العام المالي" },
      { key: "description", label: "وصف المشروع", className: "lg:col-span-2" },
      { key: "startDate", label: "تاريخ البداية", type: "date" },
      { key: "endDate", label: "تاريخ النهاية", type: "date" },
      { key: "cardReceiptDate", label: "تاريخ ورود الكارت", type: "date" },
      { key: "technicalDecisionDate", label: "تاريخ البت الفني", type: "date" },
      { key: "financialDecisionDate", label: "تاريخ البت المالي", type: "date" },
    ],
  },
  {
    title: "الموقف المالي",
    description: "",
    fields: [
      { key: "estimatedCost", label: "التكلفة التقديرية" },
      { key: "commitmentValue", label: "قيمة الارتباط" },
      { key: "exchangeValue", label: "قيمة الصرف" },
      { key: "responsibleBranch", label: "الفرع المسؤول" },
      { key: "employeeName", label: "اسم الموظف" },
      { key: "beneficiaryEntity", label: "الجهة المستفيدة" },
    ],
  },
  {
    title: "بيانات المتابعة",
    description: "",
    fields: [
      { key: "companyName", label: "اسم الشركة" },
      { key: "gateway", label: "البوابة" },
      { key: "actualOpeningDate", label: "تاريخ الفتح الفعلي", type: "date" },
      { key: "responsibleEmployee", label: "الموظف المسؤول" },
      { key: "letter", label: "الحرف" },
      { key: "discountItem", label: "بند الخصم" },
      { key: "lastStatus", label: "آخر موقف", className: "lg:col-span-2" },
      { key: "notes", label: "ملاحظات", className: "lg:col-span-3" },
    ],
  },
];

const eventFields = [
  { key: "code", label: "الكود" },
  { key: "eventDescription", label: "وصف الحدث" },
  { key: "eventDate", label: "تاريخ الحدث", type: "date" },
  { key: "responsibleParty", label: "الجهة المسؤولة" },
  { key: "userName", label: "اسم المستخدم" },
  { key: "notes", label: "ملاحظات" },
];

const formatMyDate = (d) => {
  if (!d) return "";
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
};

const formatCurrency = (value) => {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toLocaleString("ar-EG") : "0";
};

export default function ProjectFinancialStatus() {
  const location = useLocation();
  const isContractsOffice = location.pathname.startsWith("/contracts-office");
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [publicationId, setPublicationId] = useState(null);

  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();

  const [formData, setFormData] = useState(emptyFinancialForm);
  const [events, setEvents] = useState([]);
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [editingEventIndex, setEditingEventIndex] = useState(-1);
  const [newEvent, setNewEvent] = useState(emptyEvent);

  const fetchFinancialStatus = async (projectCode, pubIdOverride) => {
    setIsLoading(true);
    const pubId = pubIdOverride || publicationId;
    try {
      if (isContractsOffice) {
        if (!pubId) return;
        const result = await contractsOfficeAPI.getContractsOfficeById(pubId);
        const doc = result?.data || result;
        const status = doc.projectFinancialStatus || {};

        setFormData((prev) => ({
          ...prev,
          projectNumber: doc.projectCode || prev.projectNumber,
          projectType: doc.projectTypeCode || prev.projectType,
          fiscalYear: doc.fiscalYear || prev.fiscalYear,
          description: doc.projectName || prev.description,
          startDate: doc.actualStartDate ? doc.actualStartDate.slice(0, 10) : prev.startDate,
          endDate: doc.actualEndDate ? doc.actualEndDate.slice(0, 10) : prev.endDate,
          cardReceiptDate: doc.cardReceiptDate ? doc.cardReceiptDate.slice(0, 10) : prev.cardReceiptDate,
          financialDecisionDate: doc.financialDecisionDate ? doc.financialDecisionDate.slice(0, 10) : prev.financialDecisionDate,
          estimatedCost: doc.estimatedCost || prev.estimatedCost,
          beneficiaryEntity: doc.beneficiaryEntity || prev.beneficiaryEntity,
          actualOpeningDate: doc.actualOpeningDate ? doc.actualOpeningDate.slice(0, 10) : prev.actualOpeningDate,
          responsibleEmployee: doc.responsibleEmployee || prev.responsibleEmployee,
          technicalDecisionDate: status.technicalAwardDate ? status.technicalAwardDate.slice(0, 10) : prev.technicalDecisionDate,
          commitmentValue: status.linkValue || prev.commitmentValue,
          exchangeValue: status.disbursedValue || prev.exchangeValue,
          responsibleBranch: status.responsibleBranch || prev.responsibleBranch,
          employeeName: status.employeeName || prev.employeeName,
          companyName: status.companyName || prev.companyName,
          gateway: status.gateway || prev.gateway,
          letter: status.letter || prev.letter,
          discountItem: status.discountItem || prev.discountItem,
          lastStatus: status.lastStatus || prev.lastStatus,
          notes: status.notes || prev.notes,
        }));
        setEvents(status.latestEvents || []);
      } else {
        const res = await getProjectFinancialStatus(projectCode);
        if (res.data?.data) {
          const savedFields = res.data.data.fields || {};
          const formattedSaved = { ...savedFields };
          ["startDate", "endDate", "cardReceiptDate", "technicalDecisionDate", "financialDecisionDate", "actualOpeningDate"].forEach((key) => {
            if (formattedSaved[key]) formattedSaved[key] = formattedSaved[key].split("T")[0];
          });

          setFormData((prev) => {
            const next = { ...prev };
            Object.keys(formattedSaved).forEach((key) => {
              if (formattedSaved[key] !== "" && formattedSaved[key] !== null && formattedSaved[key] !== undefined) {
                next[key] = formattedSaved[key];
              }
            });
            return next;
          });
          setEvents(res.data.data.events || []);
        }
      }
    } catch (err) {
      console.error("Failed to load financial status:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const saveAll = async () => {
    const projectCode = formData.projectNumber || selectedProject?.projectCode || selectedProject?.code;
    if (!projectCode) return toast.error("لا يوجد كود مشروع");
    if (isContractsOffice && !publicationId) return toast.error("لا يوجد سجل مرتبط – يرجى اختيار مصدر أولاً");

    setIsLoading(true);
    try {
      if (isContractsOffice) {
        const payload = {
          projectCode: formData.projectNumber,
          projectTypeCode: formData.projectType,
          fiscalYear: formData.fiscalYear,
          projectName: formData.description,
          actualStartDate: formData.startDate,
          actualEndDate: formData.endDate,
          cardReceiptDate: formData.cardReceiptDate,
          financialDecisionDate: formData.financialDecisionDate,
          estimatedCost: formData.estimatedCost,
          beneficiaryEntity: formData.beneficiaryEntity,
          actualOpeningDate: formData.actualOpeningDate,
          responsibleEmployee: formData.responsibleEmployee,
          projectFinancialStatus: {
            projectNumber: formData.projectNumber,
            projectType: formData.projectType,
            fiscalYear: formData.fiscalYear,
            projectDescription: formData.description,
            startDate: formData.startDate,
            endDate: formData.endDate,
            cardReceiptDate: formData.cardReceiptDate,
            technicalAwardDate: formData.technicalDecisionDate,
            financialAwardDate: formData.financialDecisionDate,
            estimatedCost: formData.estimatedCost,
            linkValue: formData.commitmentValue,
            disbursedValue: formData.exchangeValue,
            responsibleBranch: formData.responsibleBranch,
            employeeName: formData.employeeName,
            beneficiaryEntity: formData.beneficiaryEntity,
            companyName: formData.companyName,
            gateway: formData.gateway,
            actualOpeningDate: formData.actualOpeningDate,
            responsibleEmployee: formData.responsibleEmployee,
            letter: formData.letter,
            discountItem: formData.discountItem,
            lastStatus: formData.lastStatus,
            notes: formData.notes,
            latestEvents: events,
          },
        };
        await contractsOfficeAPI.updateContractsOffice(publicationId, payload);
      } else {
        await updateProjectFinancialStatus({ projectCode, fields: formData, events });
      }
      toast.success("تم الحفظ بنجاح");
    } catch (err) {
      toast.error("فشل الحفظ");
    } finally {
      setIsLoading(false);
    }
  };

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const selected = await handleSelect(option);
      const details = selected?.details || {};
      setSelectedProject(details);

      const fields = mapEntityToFields(details, option.entityType);
      const newFormData = {
        projectNumber: fields.projectCode || "-",
        projectType: fields.projectTypeCode || "-",
        fiscalYear: fields.fiscalYear || "-",
        description: fields.projectName || "-",
        startDate: fields.actualStartDate ? fields.actualStartDate.slice(0, 10) : "",
        endDate: fields.actualEndDate ? fields.actualEndDate.slice(0, 10) : "",
        cardReceiptDate: fields.cardReceiptDate ? fields.cardReceiptDate.slice(0, 10) : "",
        technicalDecisionDate: details.technicalDecisionDate ? details.technicalDecisionDate.slice(0, 10) : "",
        financialDecisionDate: fields.financialDecisionDate ? fields.financialDecisionDate.slice(0, 10) : (details.financialDecisionDate ? details.financialDecisionDate.slice(0, 10) : ""),
        estimatedCost: fields.estimatedCost || "0",
        commitmentValue: fields.commitmentValue || "0",
        exchangeValue: fields.exchangeValue || "0",
        responsibleBranch: fields.responsibleBranch || "-",
        employeeName: details.employeeName || "-",
        beneficiaryEntity: fields.beneficiaryEntity || "-",
        companyName: fields.companyName || "-",
        gateway: details.gateway || "-",
        actualOpeningDate: fields.actualOpeningDate ? fields.actualOpeningDate.slice(0, 10) : "",
        responsibleEmployee: fields.responsibleEmployee || "-",
        letter: details.letter || "-",
        discountItem: details.discountItem || "-",
        lastStatus: fields.lastStatus || "-",
        notes: details.notes || "",
      };
      setFormData(newFormData);
      setEvents([]);
      setIsAddingEvent(false);
      setEditingEventIndex(-1);
      const projectCode = details.projectCode || details.code || details.contractNumber;

      let pubId = publicationId;
      if (isContractsOffice) {
        const taskTypeMapAr = { contract: "عقد", boq: "مقايسة", procurement: "امر توريد", extractAdvance: "مستخلص" };
        const result = await contractsOfficeAPI.findOrCreateContractsOffice({
          taskId: option.value,
          taskType: taskTypeMapAr[option.entityType] || "عقد",
          mainProject: details?.project?._id || details?.project,
        });
        const doc = result?.data || result;
        pubId = doc._id;
        setPublicationId(pubId);
      }

      if (projectCode) await fetchFinancialStatus(projectCode, pubId);
    } else {
      setSelectedProject(null);
      setPublicationId(null);
      setFormData(emptyFinancialForm);
      setEvents([]);
      setIsAddingEvent(false);
      setEditingEventIndex(-1);
    }
  };

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateEvent = (index, field, value) => {
    setEvents((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleEventDelete = (index) => {
    if (!window.confirm("هل تريد حذف هذا الحدث؟")) return;
    setEvents((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddEvent = () => {
    setEvents((prev) => [...prev, newEvent]);
    setNewEvent(emptyEvent);
    setIsAddingEvent(false);
  };

  const metricCards = [
    { label: "التكلفة التقديرية", value: formatCurrency(formData.estimatedCost) },
    { label: "قيمة الارتباط", value: formatCurrency(formData.commitmentValue) },
    { label: "قيمة الصرف", value: formatCurrency(formData.exchangeValue) },
    { label: "الأحداث المسجلة", value: events.length.toLocaleString("ar-EG") },
  ];

  const tableHeadClass = "px-4 py-3 text-right text-xs font-black uppercase tracking-wide text-slate-500";
  const tableCellClass = "border-b border-slate-100 px-4 py-3 align-middle text-sm text-slate-700";
  const tableInputClass = "w-full min-w-[8rem] rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm font-semibold text-slate-800 outline-none transition focus:border-primary-300 focus:bg-white focus:ring-2 focus:ring-primary-100";
  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const actionButtonClass = "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700";
  const dangerButtonClass = "rounded-lg border border-transparent px-3 py-1.5 text-sm font-bold text-red-600 transition hover:border-red-100 hover:bg-red-50";

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-black tracking-wide text-primary-700">
                  {isContractsOffice ? "إدارة العقود" : "مكتب النشر"}
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">تسجيل الموقف المالي للمشروعات</h1>
                  <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
                  {selectedProject ? formData.projectNumber || "مشروع محدد" : "لم يتم اختيار مشروع"}
                </span>
                <Button onClick={saveAll} disabled={!selectedProject || isLoading} loading={isLoading}>
                  حفظ الموقف المالي
                </Button>
              </div>
            </div>
          </div>

          <div className="bg-slate-50/60 px-5 py-5 sm:px-7 lg:px-8">
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
            ) : (
              <AppSelect
              options={options}
              label="اختر المشروع (عقد / مقايسة / مشتريات / مستخلص)"
              placeholder="ابحث واختر مصدر البيانات"
              value={selectedProjectOption}
              onChange={handleProjectSelect}
              isLoading={searchLoading}
              isClearable
              />
            )}
          </div>
        </Card>

        {selectedProject ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metricCards.map((item) => (
                <Card key={item.label} className={`${panelClass} p-5`}>
                  <p className="text-xs font-black uppercase tracking-wide text-slate-400">{item.label}</p>
                  <p className="mt-3 text-2xl font-black text-slate-950">{item.value}</p>
                </Card>
              ))}
            </div>

            {fieldSections.map((section) => (
              <Card key={section.title} className={`${panelClass} overflow-hidden`}>
                <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                  <h2 className="text-xl font-black text-slate-950">{section.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{section.description}</p>
                </div>
                <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-3 sm:p-7">
                  {section.fields.map((field) => (
                    <div key={field.key} className={field.className || ""}>
                      <Input
                        label={field.label}
                        type={field.type || "text"}
                        value={formData[field.key]}
                        onChange={(e) => handleInputChange(field.key, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            ))}

            <Card className={`${panelClass} overflow-hidden`}>
              <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-950">سجل الأحداث</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500"></p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setIsAddingEvent(true);
                    setNewEvent(emptyEvent);
                  }}
                  disabled={isAddingEvent}
                >
                  إضافة حدث
                </Button>
              </div>

              <div className="px-5 py-5 sm:px-7">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1120px] text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          {eventFields.map((field) => (
                            <th key={field.key} className={tableHeadClass}>{field.label}</th>
                          ))}
                          <th className={`${tableHeadClass} text-center`}>الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {isAddingEvent && (
                          <tr className="bg-primary-50/40">
                            {eventFields.map((field) => (
                              <td key={field.key} className={tableCellClass}>
                                <input
                                  className={tableInputClass}
                                  type={field.type || "text"}
                                  value={newEvent[field.key]}
                                  onChange={(e) => setNewEvent((prev) => ({ ...prev, [field.key]: e.target.value }))}
                                  placeholder={field.label}
                                />
                              </td>
                            ))}
                            <td className={`${tableCellClass} text-center`}>
                              <div className="flex justify-center gap-2">
                                <button type="button" onClick={handleAddEvent} className={actionButtonClass}>حفظ</button>
                                <button type="button" onClick={() => setIsAddingEvent(false)} className={dangerButtonClass}>إلغاء</button>
                              </div>
                            </td>
                          </tr>
                        )}

                        {events.length > 0 ? events.map((ev, idx) => (
                          <tr key={idx} className="transition hover:bg-slate-50">
                            {editingEventIndex === idx ? (
                              <>
                                {eventFields.map((field) => (
                                  <td key={field.key} className={tableCellClass}>
                                    <input
                                      className={tableInputClass}
                                      type={field.type || "text"}
                                      value={field.type === "date" ? formatMyDate(ev[field.key]) : (ev[field.key] || "")}
                                      onChange={(e) => updateEvent(idx, field.key, e.target.value)}
                                      placeholder={field.label}
                                    />
                                  </td>
                                ))}
                                <td className={`${tableCellClass} text-center`}>
                                  <div className="flex justify-center gap-2">
                                    <button type="button" onClick={() => setEditingEventIndex(-1)} className={actionButtonClass}>حفظ</button>
                                    <button type="button" onClick={() => setEditingEventIndex(-1)} className={dangerButtonClass}>إلغاء</button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className={tableCellClass}>{ev.code || "-"}</td>
                                <td className={tableCellClass}>{ev.eventDescription || "-"}</td>
                                <td className={tableCellClass}>{formatMyDate(ev.eventDate) || "-"}</td>
                                <td className={tableCellClass}>{ev.responsibleParty || "-"}</td>
                                <td className={tableCellClass}>{ev.userName || "-"}</td>
                                <td className={tableCellClass}>{ev.notes || "-"}</td>
                                <td className={`${tableCellClass} text-center`}>
                                  <div className="flex justify-center gap-2">
                                    <button type="button" onClick={() => setEditingEventIndex(idx)} className={actionButtonClass}>تعديل</button>
                                    <button type="button" onClick={() => handleEventDelete(idx)} className={dangerButtonClass}>حذف</button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        )) : !isAddingEvent && (
                          <tr>
                            <td colSpan={eventFields.length + 1} className="py-12 text-center text-sm font-bold text-slate-400">
                              لا توجد أحداث مسجلة حتى الآن
                            </td>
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
              <p className="mt-2 text-sm leading-7 text-slate-500">
                اختر مشروعاً أو عقداً أو مستخلصاً من القائمة أعلاه لعرض بيانات الموقف المالي في واجهة منظمة وقابلة للتحديث.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
