import React, { useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { CompanySelect } from "../../ui/AppSelect";
import toast from "react-hot-toast";

import { getOwnerEntity } from "../../../api/ownerEntityApi";
import { getUsers } from "../../../api/userAPI";
import { getAllUnits } from "../../../api/organizationUnitsAPI";
import { useQuery } from "@tanstack/react-query";

const reportButtons = [
  { key: "report", label: "طباعة التقرير" },
  { key: "late-settlements", label: "طباعة المتأخرات من التسويات" },
  { key: "settled-orders", label: "أوامر التوريد لها تسوية" },
  { key: "authority-orders", label: "أوامر التوريد التي تم خروجها للهيئة", isDashed: true },
];

const sectionTagStyle =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold tracking-wide text-slate-600 shadow-sm";

export default function ReportsPrintPage() {
  const { control, watch, setValue, getValues, reset } = useForm({
    defaultValues: {
      company: null,
      beneficiary: null,
      employee: null,
      branch: null,
      fromDate: "",
      toDate: "",
    },
  });

  const watchedValues = watch();

  const { data: beneficiariesRes, isLoading: beneficiariesLoading } = useQuery({
    queryKey: ["reports-beneficiaries"],
    queryFn: () => getOwnerEntity({ page: 1, limit: 1000 }),
  });

  const { data: usersRes, isLoading: usersLoading } = useQuery({
    queryKey: ["reports-users"],
    queryFn: () => getUsers({ page: 1, limit: 1000 }),
  });

  const { data: unitsRes, isLoading: unitsLoading } = useQuery({
    queryKey: ["reports-units"],
    queryFn: () => getAllUnits(),
  });

  const allBeneficiaries = useMemo(() => {
    const data = beneficiariesRes?.options || beneficiariesRes?.data || [];
    return data.map((beneficiary) => ({
      value: beneficiary.id || beneficiary._id,
      label: beneficiary.name || beneficiary.label,
      raw: beneficiary,
    }));
  }, [beneficiariesRes]);

  const allEmployees = useMemo(() => {
    const data = usersRes?.data || usersRes?.users || usersRes || [];
    return data
      .filter(
        (user) => user.type === "EMPLOYEE" || user.role === "Employee" || user.office === "supplies",
      )
      .map((employee) => ({
        value: employee._id || employee.id,
        label: employee.fullNameArabic || employee.name || "-",
        raw: employee,
      }));
  }, [usersRes]);

  const allBranches = useMemo(() => {
    const data = unitsRes?.data || unitsRes || [];
    return data.map((branch) => ({
      value: branch._id || branch.id,
      label: branch.name || "-",
      raw: branch,
    }));
  }, [unitsRes]);

  const handleCompanyChange = (option) => {
    setValue("company", option);
  };

  const handlePrint = (buttonLabel) => {
    const formData = getValues();
    toast.info(`جارٍ طباعة "${buttonLabel}" بناءً على الفلاتر المحددة`);
  };

  const clearFilters = () => {
    reset();
  };

  return (
    <div dir="rtl" className="space-y-6 px-2 pb-6 md:px-4">
      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">

          </div>

          <div className="text-center lg:flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">متابعة التقارير</h1>
            <p className="mt-1 text-sm text-slate-600"></p>
          </div>

          <div className="flex flex-wrap justify-start gap-2 lg:justify-end">

          </div>
        </div>
      </section>

      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 md:px-6">
        </div>

        <div className="grid grid-cols-1 gap-0 lg:grid-cols-12">
          <div className="space-y-5 px-5 py-5 md:px-6 md:py-6 lg:col-span-8 xl:col-span-9">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Controller
                name="company"
                control={control}
                render={({ field, fieldState }) => (
                  <CompanySelect
                    label="كود الشركة / اسم الشركة"
                    placeholder="-- اختر شركة --"
                    value={field.value}
                    onChange={handleCompanyChange}
                    isClearable
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                  />
                )}
              />

              <Controller
                name="beneficiary"
                control={control}
                render={({ field, fieldState }) => (
                  <AppSelect
                    label="الجهة المستفيدة"
                    placeholder="-- اختر جهة مستفيدة --"
                    options={allBeneficiaries}
                    value={field.value}
                    onChange={field.onChange}
                    isClearable
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isLoading={beneficiariesLoading}
                  />
                )}
              />

              <Controller
                name="employee"
                control={control}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={allEmployees}
                    label="الموظف"
                    placeholder="-- اختر موظف --"
                    value={field.value}
                    onChange={field.onChange}
                    isClearable
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isLoading={usersLoading}
                  />
                )}
              />

              <Controller
                name="branch"
                control={control}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={allBranches}
                    label="الفرع"
                    placeholder="-- اختر فرع --"
                    value={field.value}
                    onChange={field.onChange}
                    isClearable
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isLoading={unitsLoading}
                  />
                )}
              />

              <Input
                type="date"
                label="من تاريخ"
                value={watchedValues.fromDate}
                onChange={(event) => setValue("fromDate", event.target.value)}
              />
              <Input
                type="date"
                label="إلى تاريخ"
                value={watchedValues.toDate}
                onChange={(event) => setValue("toDate", event.target.value)}
              />
            </div>
          </div>

          <aside className="border-t border-slate-200 bg-slate-50 px-5 py-5 md:px-6 md:py-6 lg:col-span-4 lg:border-r lg:border-t-0 xl:col-span-3">
            <h3 className="mb-3 text-sm font-bold text-slate-700">إجراءات الطباعة</h3>
            <div className="space-y-2.5">
              {reportButtons.map((button) => (
                <Button
                  key={button.key}
                  variant="secondary"
                  fullWidth
                  onClick={() => handlePrint(button.label)}
                  className={button.isDashed ? "border-dashed" : ""}
                >
                  {button.label}
                </Button>
              ))}
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <Button
                variant="outline"
                fullWidth
                onClick={clearFilters}
                className="border-dashed border-slate-300 text-slate-600 hover:border-red-400 hover:bg-red-50 hover:text-red-600"
              >
                تفريغ الحقول
              </Button>
            </div>
          </aside>
        </div>
      </Card>
    </div>
  );
}
