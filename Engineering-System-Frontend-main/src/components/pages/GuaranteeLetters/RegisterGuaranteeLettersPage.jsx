import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import useEntitySearch, { mapEntityToFields } from "../PublishingOffice/useEntitySearch";
import { getOwnerEntity, createOwnerEntity } from "../../../api/ownerEntityApi";
import { getBanks, createBank } from "../../../api/bankAPI";
import {
  findOrCreateAccountsOffice,
  updateAccountsOffice,
} from "../../../api/guaranteeLettersAPI";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import { translateError } from "../../../utils/errorTranslator";

const actionButtons = [
  "تقرير الادارة المركزية",
  "تقرير الجهات الاخري",
  "تسجيل بنك جديد",
  "تجديد خطاب ضمان",
  "تقرير مشروع \\ شركة",
  "تجديد خطابات خلال فترة",
];

const initialGuaranteeRow = {
  guaranteeNumber: "",
  guaranteeDate: "",
  expiryDate: "",
  renewalDate: "",
  guaranteeValue: "",
  guaranteeType: "",
  item: "",
  discountItem: "",
  show: false,
  entity: "",
  notes: "",
  renewalPeriodFrom: "",
  renewalPeriodTo: "",
  itemDescription: "",
  bankName: "",
};

const sectionCardClass = "overflow-hidden border-slate-200/80 bg-white shadow-sm shadow-slate-900/5";
const sectionHeaderClass = "border-b border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-6";
const sectionBodyClass = "px-5 py-5 sm:px-6";
const inlineInputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-100";

function SectionTitle({ eyebrow, title, description, aside }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-1 text-right">
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600">{eyebrow}</p>}
        <h2 className="text-lg font-black text-slate-950">{title}</h2>
        {description && <p className="max-w-3xl text-sm font-semibold leading-6 text-slate-500">{description}</p>}
      </div>
      {aside && <div className="flex shrink-0 flex-wrap items-center gap-2">{aside}</div>}
    </div>
  );
}

function MetricCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
      <p className="text-xs font-bold text-slate-300">{label}</p>
      <p className="mt-1 truncate text-sm font-black text-white">{value || "غير محدد"}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed border-slate-300 bg-white/80 px-6 py-14 text-center shadow-sm">
      <div className="mx-auto max-w-lg space-y-3">
        <p className="text-sm font-bold text-primary-600">ابدأ من مصدر البيانات</p>
        <h2 className="text-2xl font-black text-slate-950">اختر مشروعاً لعرض وتسجيل خطابات الضمان</h2>
        <p className="text-sm font-semibold leading-7 text-slate-500">
          ستظهر بيانات المشروع، بنود الخصم، ونموذج الخطاب بعد اختيار عقد أو مقايسة أو مشتريات أو مستخلص من القائمة أعلاه.
        </p>
      </div>
    </Card>
  );
}

export default function GuaranteeLettersRegistration() {
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [currentLetterId, setCurrentLetterId] = useState(null);
  const [deductionItems, setDeductionItems] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newRowData, setNewRowData] = useState(initialGuaranteeRow);

  const resetNewRowData = () => {
    setNewRowData(initialGuaranteeRow);
  };

  const { register, handleSubmit, setValue, control } = useForm({
    defaultValues: {
      projectCode: "",
      projectType: "",
      projectValue: "",
      projectDescription: "",
      company: "",
      executionPeriod: "",
      guaranteeNumber: "",
      guaranteeDate: "",
      expiryDate: "",
      renewalDate: "",
      guaranteeValue: "",
      guaranteeType: "",
      bankName: "",
      entity: "",
      notes: "",
      isFinished: false,
      lettersCount: "1",
      renewalPeriodFrom: "",
      renewalPeriodTo: "",
    },
  });

  const resetFieldValues = () => {
    setValue("guaranteeNumber", "");
    setValue("guaranteeDate", "");
    setValue("expiryDate", "");
    setValue("renewalDate", "");
    setValue("guaranteeValue", "");
    setValue("guaranteeType", "");
    setValue("bankName", "");
    setValue("entity", "");
    setValue("notes", "");
    setValue("isFinished", false);
    setValue("lettersCount", "1");
    setValue("renewalPeriodFrom", "");
    setValue("renewalPeriodTo", "");
  };

  const watchedFields = useWatch({ control });
  const isFinished = !!watchedFields?.isFinished;
  const guaranteeType = watchedFields?.guaranteeType || "";
  const bankName = watchedFields?.bankName || "";
  const entity = watchedFields?.entity || "";

  const handleProjectSelect = async (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const selected = await handleSelect(option);
      const details = selected?.details || {};
      setSelectedProject(details);
      const mapped = mapEntityToFields(details, option.entityType);

      setValue("projectCode", mapped.projectCode);
      setValue("projectType", mapped.projectTypeCode);
      const rawValue = mapped.estimatedCost;
      setValue("projectValue", typeof rawValue === "number" ? rawValue.toLocaleString() : rawValue);
      setValue("projectDescription", mapped.projectName);
      setValue("company", mapped.companyName);

      if (mapped.projectCode) {
        try {
          const res = await findOrCreateAccountsOffice({
            taskId: details._id,
            taskType: details.taskType || details.type || option.entityType || "عقد",
            mainProject: details.mainProject || details.project || null,
          });

          if (res.success && res.data) {
            const doc = res.data;
            setCurrentLetterId(doc._id);
            setDeductionItems(doc.bankGuarantees || []);

            if (doc.projectTypeCode) {
              setValue("projectType", doc.projectTypeCode);
            }
            if (doc.estimatedCost) {
              setValue("projectValue", typeof doc.estimatedCost === "number" ? doc.estimatedCost.toLocaleString() : doc.estimatedCost);
            }
            if (doc.projectName) {
              setValue("projectDescription", doc.projectName);
            }
            if (doc.executionPeriod || doc.projectDuration) {
              setValue("executionPeriod", doc.executionPeriod || doc.projectDuration);
            }

            const nominatedCompany = doc.nominatedCompanies?.find((c) => c.isPurchased)?.companyName
              || doc.nominatedCompanies?.[0]?.companyName
              || doc.nominatedCompanies?.[0]?.company?.companyName;

            if (nominatedCompany && nominatedCompany !== "-") {
              setValue("company", nominatedCompany);
            } else if (doc.companyId?.companyName || doc.projectFinancialStatus?.companyName) {
              setValue("company", doc.companyId?.companyName || doc.projectFinancialStatus?.companyName);
            } else if (mapped.companyName && mapped.companyName !== "-") {
              setValue("company", mapped.companyName);
            }

            if (doc.bankGuarantees?.length > 0) {
              const lastG = doc.bankGuarantees[doc.bankGuarantees.length - 1];
              setValue("guaranteeNumber", lastG.guaranteeNumber || "");
              setValue("guaranteeDate", lastG.guaranteeDate ? new Date(lastG.guaranteeDate).toISOString().split("T")[0] : "");
              setValue("expiryDate", lastG.expiryDate ? new Date(lastG.expiryDate).toISOString().split("T")[0] : "");
              setValue("renewalDate", lastG.renewalDate ? new Date(lastG.renewalDate).toISOString().split("T")[0] : "");
              setValue("guaranteeValue", lastG.guaranteeValue || "");
              setValue("guaranteeType", lastG.guaranteeType || "");
              setValue("bankName", lastG.bankName || "");
              setValue("entity", lastG.entity || "");
              setValue("notes", lastG.notes || "");
              setValue("isFinished", !!lastG.isExpired);
              setValue("lettersCount", lastG.numberOfLetters || "1");
              setValue("renewalPeriodFrom", lastG.renewalPeriodFrom ? new Date(lastG.renewalPeriodFrom).toISOString().split("T")[0] : "");
              setValue("renewalPeriodTo", lastG.renewalPeriodTo ? new Date(lastG.renewalPeriodTo).toISOString().split("T")[0] : "");
            } else {
              resetFieldValues();
            }
          } else {
            setCurrentLetterId(null);
            setDeductionItems([]);
            resetFieldValues();
          }
        } catch (error) {
          console.error("Error fetching accounts office record:", error);
        }
      }
    } else {
      setSelectedProject(null);
      setCurrentLetterId(null);
      setDeductionItems([]);
      resetFieldValues();
      setValue("projectCode", "");
      setValue("projectType", "");
      setValue("projectValue", "");
      setValue("projectDescription", "");
      setValue("company", "");
    }
  };

  const deleteItem = async (index) => {
    if (window.confirm("هل تريد حذف هذا الخطاب؟")) {
      const newItems = [...deductionItems];
      newItems.splice(index, 1);

      try {
        await updateAccountsOffice(currentLetterId, { bankGuarantees: newItems });
        setDeductionItems(newItems);
        toast.success("تم حذف الخطاب بنجاح");
      } catch {
        toast.error("فشل في حذف الخطاب");
      }
    }
  };

  const handleCheckboxToggle = async (index) => {
    const newItems = [...deductionItems];
    newItems[index].show = !newItems[index].show;

    try {
      await updateAccountsOffice(currentLetterId, { bankGuarantees: newItems });
      setDeductionItems(newItems);
      toast.success("تم تحديث حالة الظهور");
    } catch {
      toast.error("فشل في تحديث الحالة");
    }
  };

  const handleSaveInline = async () => {
    if (!currentLetterId) {
      toast.error("يرجى اختيار مشروع أولاً من القائمة في الأعلى");
      return;
    }

    const newGuarantee = {
      ...newRowData,
      guaranteeValue: newRowData.guaranteeValue ? Number(newRowData.guaranteeValue) : 0,
    };

    try {
      const updatedGuarantees = [...deductionItems, newGuarantee];
      await updateAccountsOffice(currentLetterId, { bankGuarantees: updatedGuarantees });
      setDeductionItems(updatedGuarantees);
      toast.success("تم حفظ خطاب الضمان بنجاح");
      setIsAdding(false);
      resetNewRowData();
    } catch (err) {
      toast.error(translateError(err) || err.message || "حدث خطأ أثناء الحفظ");
    }
  };

  const handleActionButtonClick = (label) => {
    toast.info(`جاري تنفيذ: ${label}`);
  };

  const saveForm = (data) => {
    if (!currentLetterId) {
      toast.error("يرجى اختيار مشروع أولاً");
      return;
    }

    const updatedGuarantees = [...deductionItems];

    if (updatedGuarantees.length > 0) {
      const lastIndex = updatedGuarantees.length - 1;
      updatedGuarantees[lastIndex] = {
        ...updatedGuarantees[lastIndex],
        guaranteeNumber: data.guaranteeNumber,
        guaranteeDate: data.guaranteeDate,
        expiryDate: data.expiryDate,
        renewalDate: data.renewalDate,
        guaranteeValue: data.guaranteeValue,
        guaranteeType: data.guaranteeType,
        bankName: data.bankName,
        entity: data.entity,
        notes: data.notes,
        isExpired: data.isFinished,
        numberOfLetters: data.lettersCount,
        renewalPeriodFrom: data.renewalPeriodFrom,
        renewalPeriodTo: data.renewalPeriodTo,
      };
    } else if (data.guaranteeNumber || data.guaranteeValue) {
      updatedGuarantees.push({
        guaranteeNumber: data.guaranteeNumber,
        guaranteeDate: data.guaranteeDate,
        expiryDate: data.expiryDate,
        renewalDate: data.renewalDate,
        guaranteeValue: data.guaranteeValue,
        guaranteeType: data.guaranteeType,
        bankName: data.bankName,
        entity: data.entity,
        notes: data.notes,
        isExpired: data.isFinished,
        numberOfLetters: data.lettersCount,
        renewalPeriodFrom: data.renewalPeriodFrom,
        renewalPeriodTo: data.renewalPeriodTo,
      });
    }

    const payload = {
      ...data,
      projectTypeCode: data.projectType,
      projectName: data.projectDescription,
      projectDuration: data.executionPeriod,
      estimatedCost: typeof data.projectValue === "string" ? Number(data.projectValue.replace(/,/g, "")) : data.projectValue,
      bankGuarantees: updatedGuarantees,
    };

    toast.promise(
      updateAccountsOffice(currentLetterId, payload).then((res) => {
        setDeductionItems(updatedGuarantees);
        return res;
      }),
      {
        loading: "جاري الحفظ...",
        success: "تم حفظ البيانات بنجاح",
        error: "حدث خطأ أثناء الحفظ",
      },
    );
  };

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedProjectOption,
    onSelect: handleProjectSelect,
  });

  return (
    <div dir="rtl" className="min-h-screen space-y-6 bg-slate-50/60 pb-8 text-slate-900">
      <Card className="overflow-hidden border-0 bg-slate-950 text-white shadow-xl shadow-slate-900/10">
        <div className="relative px-5 py-6 sm:px-7 lg:px-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255, 255, 255, 0.26),transparent_35%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(30,41,59,1))]" />
          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="space-y-4">
              <div className="max-w-3xl space-y-2">
                <p className="text-sm font-bold text-primary-200"></p>
                <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">تسجيل خطابات الضمان</h1>
                <p className="text-sm font-semibold leading-7 text-slate-300">
                  
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className={sectionCardClass}>
        <div className={sectionHeaderClass}>
          <SectionTitle
            eyebrow="مصدر البيانات"
            title=""
            description=""
          />
        </div>
        <div className={sectionBodyClass}>
          {taskContext.isTaskContext ? (
            <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
          ) : (
            <AppSelect
            options={options}
            label="اختر مصدر البيانات (عقد / مقايسة / مشتريات / مستخلص)"
            placeholder="-- اختر من القائمة --"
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
          <Card className={sectionCardClass}>
            <div className={sectionHeaderClass}>
              <SectionTitle
                eyebrow="بيانات المشروع"
                title="ملخص المشروع"
                description=""
              />
            </div>
            <div className={sectionBodyClass}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                <Input label="رقم المشروع" {...register("projectCode")} readOnly />
                <Input label="نوع المشروع" {...register("projectType")} readOnly />
                <Input label="قيمة المشروع" {...register("projectValue")} readOnly />
                <Input label="الشركة" {...register("company")} readOnly />
                <Input label="مدة التنفيذ" {...register("executionPeriod")} />
                <div className="md:col-span-2 xl:col-span-3">
                  <Input label="وصف المشروع" {...register("projectDescription")} readOnly />
                </div>
              </div>
            </div>
          </Card>

          <Card className={sectionCardClass}>
            <div className={sectionHeaderClass}>
              <SectionTitle
                eyebrow="بنود الخصم"
                title="إدارة البنود المرتبطة بالخطاب"
                description=""
                aside={(
                  <Button
                    onClick={() => setIsAdding(true)}
                    variant="primary"
                    size="sm"
                    disabled={isAdding}
                  >
                    إضافة بند خصم
                  </Button>
                )}
              />
            </div>
            <div className={sectionBodyClass}>
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="max-h-72 overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700">
                      <tr>
                        <th className="px-4 py-3 text-right text-xs font-black uppercase tracking-wide">بند الخصم</th>
                        <th className="px-4 py-3 text-right text-xs font-black uppercase tracking-wide">وصف البند</th>
                        <th className="w-28 px-4 py-3 text-center text-xs font-black uppercase tracking-wide">إظهار</th>
                        <th className="w-40 px-4 py-3 text-center text-xs font-black uppercase tracking-wide">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {deductionItems.map((item, index) => (
                        <tr key={index} className="transition hover:bg-slate-50">
                          <td className="px-4 py-3 font-bold text-slate-900">{item.discountItem || "-"}</td>
                          <td className="px-4 py-3 font-semibold text-slate-500">{item.itemDescription || "-"}</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={!!item.show}
                              onChange={() => handleCheckboxToggle(index)}
                              className="h-5 w-5 cursor-pointer rounded border-slate-300 accent-slate-950"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => deleteItem(index)}
                              className="rounded-lg border border-red-100 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:border-red-200 hover:bg-red-100"
                            >
                              حذف
                            </button>
                          </td>
                        </tr>
                      ))}
                      {isAdding && (
                        <tr className="bg-primary-50/60">
                          <td className="px-3 py-3">
                            <input type="text" className={inlineInputClass} value={newRowData.discountItem} onChange={(e) => setNewRowData({ ...newRowData, discountItem: e.target.value })} placeholder="بند الخصم" autoFocus />
                          </td>
                          <td className="px-3 py-3">
                            <input type="text" className={inlineInputClass} value={newRowData.itemDescription} onChange={(e) => setNewRowData({ ...newRowData, itemDescription: e.target.value })} placeholder="وصف البند" />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <input type="checkbox" className="h-5 w-5 rounded border-slate-300 accent-slate-950" checked={newRowData.show} onChange={(e) => setNewRowData({ ...newRowData, show: e.target.checked })} />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <button type="button" onClick={handleSaveInline} className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800">حفظ</button>
                              <button type="button" onClick={() => { setIsAdding(false); resetNewRowData(); }} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50">إلغاء</button>
                            </div>
                          </td>
                        </tr>
                      )}
                      {deductionItems.length === 0 && !isAdding && (
                        <tr>
                          <td colSpan="4" className="px-4 py-10 text-center text-sm font-bold text-slate-400">
                            لا توجد بنود مسجلة حتى الآن
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </Card>

          <form onSubmit={handleSubmit(saveForm)} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Card className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <SectionTitle
                  eyebrow="بيانات الخطاب"
                  title="تفاصيل خطاب الضمان"
                  description=""
                />
              </div>
              <div className={sectionBodyClass}>
                <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
                  <Input label="رقم خطاب الضمان" {...register("guaranteeNumber")} />
                  <Input label="تاريخ خطاب الضمان" type="date" {...register("guaranteeDate")} />
                  <Input label="تاريخ انتهاء الخطاب" type="date" {...register("expiryDate")} />
                  <Input label="تاريخ التجديد" type="date" {...register("renewalDate")} />
                  <Input label="قيمة خطاب الضمان" type="number" {...register("guaranteeValue")} />
                  <AppSelect
                    label="نوع الخطاب"
                    options={[
                      { value: "final", label: "خطاب ضمان نهائي" },
                      { value: "initial", label: "خطاب ضمان ابتدائي" },
                      { value: "advance", label: "خطاب ضمان دفعة مقدمة" },
                    ]}
                    value={{ label: guaranteeType || "اختر النوع", value: guaranteeType }}
                    onChange={(opt) => setValue("guaranteeType", opt.label)}
                  />
                  <AppSelect
                    label="البنك"
                    value={bankName ? { label: bankName, value: bankName } : null}
                    onChange={(opt) => setValue("bankName", opt?.label || "")}
                    loadOptionsFn={getBanks}
                    createOptionsFn={createBank}
                    isCreatable
                  />
                  <AppSelect
                    label="الجهة المستفيدة"
                    value={entity ? { label: entity, value: entity } : null}
                    onChange={(opt) => setValue("entity", opt?.label || "")}
                    loadOptionsFn={getOwnerEntity}
                    createOptionsFn={createOwnerEntity}
                    isCreatable
                  />
                  <div className="md:col-span-2">
                    <Input label="ملاحظات" {...register("notes")} />
                  </div>

                  <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-black text-slate-900">مؤشر الانتهاء أو التغيير</p>
                        <p className="mt-1 text-xs font-semibold text-slate-500">فعّل هذا الخيار لإدخال فترة التجديد وعدد الخطابات.</p>
                      </div>
                      <label htmlFor="isFinished" className="inline-flex cursor-pointer items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-primary-200 hover:bg-primary-50">
                        <input type="checkbox" id="isFinished" {...register("isFinished")} className="h-5 w-5 cursor-pointer rounded border-slate-300 accent-slate-950" />
                        تفعيل
                      </label>
                    </div>

                    {isFinished && (
                      <div className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-primary-100 bg-white p-4 shadow-sm md:grid-cols-3">
                        <Input label="فترة التجديد من" type="date" {...register("renewalPeriodFrom")} />
                        <Input label="الي" type="date" {...register("renewalPeriodTo")} />
                        <Input label="عدد الخطابات" type="number" {...register("lettersCount")} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            <Card className={`${sectionCardClass} h-fit`}>
              <div className={sectionHeaderClass}>
                <SectionTitle
                  eyebrow="الإجراءات"
                  title="عمليات سريعة"
                  description=""
                />
              </div>
              <div className="space-y-3 px-5 py-5 sm:px-6">
                {actionButtons.map((btn) => (
                  <Button
                    key={btn}
                    type="button"
                    variant={btn === "تجديد خطابات خلال فترة" && isFinished ? "primary" : "secondary"}
                    fullWidth
                    className="justify-start text-right"
                    onClick={() => handleActionButtonClick(btn)}
                  >
                    {btn}
                  </Button>
                ))}
                <div className="border-t border-slate-100 pt-4">
                  <Button type="submit" variant="primary" fullWidth className="min-h-12">
                    حفظ التعديلات
                  </Button>
                </div>
              </div>
            </Card>
          </form>
        </>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}
