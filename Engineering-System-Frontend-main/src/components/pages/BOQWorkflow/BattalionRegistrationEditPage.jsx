import React, { useEffect, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FaArrowRight } from "react-icons/fa";
import toast from "react-hot-toast";
import BillOfQuantitieForm from "../BillOfQuantitie/BillOfQuantitieForm";
import {
  addConsultantValue,
  addManagementValue,
  addNumbers,
  addUnits,
  getBillOfQuantitie,
} from "../../../api/billOfQuantitieAPI";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import Button from "../../ui/Button/Button";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { BiEdit, BiSave } from "react-icons/bi";
import { FiFileText, FiHash, FiDollarSign, FiTrendingUp } from "react-icons/fi";

export default function BattalionRegistrationEditPage() {
  const { id } = useParams();
  const [unitsForm, setUnitsForm] = useState({ mainUnit: "", subUnit: "" });
  const [numbersForm, setNumbersForm] = useState({ committeeNumber: "", contractNumber: "" });
  const [consultantValue, setConsultantValue] = useState("");
  const [consultantFile, setConsultantFile] = useState(null);
  const [managementValue, setManagementValue] = useState("");
  const [managementFile, setManagementFile] = useState(null);

  const { data, refetch } = useQuery({
    queryKey: ["boq-battalion-edit", id],
    queryFn: () => getBillOfQuantitie(id),
    enabled: !!id,
  });

  useEffect(() => {
    const boq = data?.data;
    if (!boq) return;
    setUnitsForm({
      mainUnit: boq.mainUnit?.toString() || "",
      subUnit: boq.subUnit?.toString() || "",
    });
    setNumbersForm({
      committeeNumber: boq.committeeNumber || "",
      contractNumber: boq.contractNumber || "",
    });
    setConsultantValue(boq.consultantValue?.toString() || "");
    setManagementValue(boq.managementValue?.toString() || "");
    setConsultantFile(null);
    setManagementFile(null);
  }, [data?.data?._id]);

  const unitsMutation = useMutation({
    mutationFn: ({ formData }) => addUnits(id, formData),
    onSuccess: () => {
      toast.success("تم حفظ التمام");
      refetch();
    },
  });

  const numbersMutation = useMutation({
    mutationFn: ({ formData }) => addNumbers(id, formData),
    onSuccess: () => {
      toast.success("تم حفظ الأرقام");
      refetch();
    },
  });

  const consultantMutation = useMutation({
    mutationFn: ({ formData }) => addConsultantValue(id, formData),
    onSuccess: () => {
      toast.success("تم حفظ قيمة الاستشاري");
      setConsultantFile(null);
      refetch();
    },
  });

  const managementMutation = useMutation({
    mutationFn: ({ formData }) => addManagementValue(id, formData),
    onSuccess: () => {
      toast.success("تم حفظ قيمة الإدارة");
      setManagementFile(null);
      refetch();
    },
  });

  return (
    <main dir="rtl" className="min-h-screen bg-[#F4F6F9] p-4 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header section with back link and page title */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <NavLink
              to="/boq-workflow/battalion-registration"
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#1B3A6B] shadow-sm transition-all hover:bg-gray-50"
            >
              <FaArrowRight /> الرجوع لشاشة تسجيل الكتيبة
            </NavLink>
          </div>
          <PageTitle
            title="تعديل المقايسة + بيانات التمام"
            subTitle="يمكنك تعديل بيانات المقايسة وإضافة التمام والأرقام والقيم في صفحة واحدة"
          />
        </div>

        {/* Bill of Quantities Form Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-bold text-slate-800">بيانات المقايسة الأساسية</h2>
            <NavLink
              to={`/bill-of-quantitie/update/${id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B3A6B] px-4 py-2 text-sm font-bold text-white transition-all hover:bg-[#0f2a4f]"
            >
              <BiEdit /> فتح تعديل المقايسة الكامل
            </NavLink>
          </div>
          <BillOfQuantitieForm mode="update" />
        </div>

        {/* Additional Forms Grid: Units, Numbers, Consultant, Management */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Units Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="rounded-lg bg-blue-100 p-2 text-blue-700">
                <FiTrendingUp className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">التمام الرئيسي والفرعي</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                unitsMutation.mutate({ formData: unitsForm });
              }}
              className="space-y-4"
            >
              <Input
                label="التمام الرئيسي"
                value={unitsForm.mainUnit}
                onChange={(e) => setUnitsForm((p) => ({ ...p, mainUnit: e.target.value }))}
                required
                placeholder="أدخل التمام الرئيسي"
              />
              <Input
                label="التمام الفرعي"
                value={unitsForm.subUnit}
                onChange={(e) => setUnitsForm((p) => ({ ...p, subUnit: e.target.value }))}
                required
                placeholder="أدخل التمام الفرعي"
              />
              <Button
                type="submit"
                disabled={unitsMutation.isPending}
                icon={<BiSave />}
                className="w-full sm:w-auto"
              >
                {unitsMutation.isPending ? "جاري الحفظ..." : "حفظ التمام"}
              </Button>
            </form>
          </div>

          {/* Numbers Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <FiHash className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">الأرقام</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                numbersMutation.mutate({ formData: numbersForm });
              }}
              className="space-y-4"
            >
              <Input
                label="رقم اللجنة"
                value={numbersForm.committeeNumber}
                onChange={(e) => setNumbersForm((p) => ({ ...p, committeeNumber: e.target.value }))}
                required
                placeholder="أدخل رقم اللجنة"
              />
              <Input
                label="رقم العقد"
                value={numbersForm.contractNumber}
                onChange={(e) => setNumbersForm((p) => ({ ...p, contractNumber: e.target.value }))}
                required
                placeholder="أدخل رقم العقد"
              />
              <Button
                type="submit"
                disabled={numbersMutation.isPending}
                icon={<BiSave />}
                className="w-full sm:w-auto"
              >
                {numbersMutation.isPending ? "جاري الحفظ..." : "حفظ الأرقام"}
              </Button>
            </form>
          </div>

          {/* Consultant Value Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <FiDollarSign className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">قيمة الاستشاري</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData();
                fd.append("consultantValue", consultantValue);
                if (consultantFile) fd.append("consultantValueFile", consultantFile);
                consultantMutation.mutate({ formData: fd });
              }}
              className="space-y-4"
            >
              <Input
                type="number"
                label="قيمة الاستشاري"
                value={consultantValue}
                onChange={(e) => setConsultantValue(e.target.value)}
                required
                placeholder="أدخل القيمة"
              />
              <FileInput
                label="ملف قيمة الاستشاري"
                id="consultant-value-file"
                accept=".pdf"
                required
                onChange={(e) => setConsultantFile(e.target.files?.[0] || null)}
              />
              <Button
                type="submit"
                disabled={consultantMutation.isPending || !consultantFile}
                icon={<BiSave />}
                className="w-full sm:w-auto"
              >
                {consultantMutation.isPending ? "جاري الحفظ..." : "حفظ قيمة الاستشاري"}
              </Button>
            </form>
          </div>

          {/* Management Value Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="rounded-lg bg-purple-100 p-2 text-purple-700">
                <FiFileText className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">قيمة الإدارة</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData();
                fd.append("managementValue", managementValue);
                if (managementFile) fd.append("managementValueFile", managementFile);
                managementMutation.mutate({ formData: fd });
              }}
              className="space-y-4"
            >
              <Input
                type="number"
                label="قيمة الإدارة"
                value={managementValue}
                onChange={(e) => setManagementValue(e.target.value)}
                required
                placeholder="أدخل القيمة"
              />
              <FileInput
                label="ملف قيمة الإدارة"
                id="management-value-file"
                accept=".pdf"
                required
                onChange={(e) => setManagementFile(e.target.files?.[0] || null)}
              />
              <Button
                type="submit"
                disabled={managementMutation.isPending || !managementFile}
                icon={<BiSave />}
                className="w-full sm:w-auto"
              >
                {managementMutation.isPending ? "جاري الحفظ..." : "حفظ قيمة الإدارة"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}