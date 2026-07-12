import React, { useMemo } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaArrowRight } from "react-icons/fa";
import Button from "../../ui/Button/Button";
import { getBillOfQuantities } from "../../../api/billOfQuantitieAPI";
import { formatMoney, getDaysBadgeClass } from "../../../constants/boqWorkflow";

function getBoqStage(boq) {
  return boq?.workflow?.currentStage || boq?.lifecycle?.currentStageKey || "BATTALION_REGISTRATION";
}

function getDaysInStage(boq) {
  const arrivedAt = boq?.workflow?.stageArrivedAt || boq?.updatedAt || boq?.createdAt;
  if (!arrivedAt) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(arrivedAt).getTime()) / 86400000));
}

export default function BattalionRegistrationWorkspace() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["battalion-registration-workspace"],
    queryFn: () => getBillOfQuantities({ page: 1, limit: 200, sortBy: "updatedAt", sortOrder: "desc" }),
  });

  const rows = useMemo(() => (data?.data || []).filter((boq) => getBoqStage(boq) === "BATTALION_REGISTRATION" || !boq?.workflow?.currentStage), [data]);

  return (
    <main dir="rtl" className="min-h-screen bg-[#F4F6F9] p-4 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-3xl bg-[#1B3A6B] p-6 text-white shadow-lg">
          <NavLink to="/boq-workflow/steps/BATTALION_REGISTRATION" className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold"><FaArrowRight /> العودة لمرحلة الكتيبة</NavLink>
          <h1 className="text-3xl font-black">شاشة تسجيل الكتيبة (شاملة)</h1>
        </header>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div><h2 className="text-xl font-black text-[#1B3A6B]">المقايسات داخل المرحلة</h2><p className="text-sm text-slate-500">عرض جدولي مثل صفحة المقايسات</p></div>
            <span className="rounded-full bg-[#1B3A6B] px-4 py-1 text-sm font-black text-white">{rows.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-right text-sm">
              <thead><tr className="border-b bg-slate-50"><th className="p-3">#</th><th className="p-3">المقايسة</th><th className="p-3">المشروع/الشركة</th><th className="p-3">القيمة</th><th className="p-3">أيام المرحلة</th><th className="p-3">الإجراء</th></tr></thead>
              <tbody>
                {isLoading && <tr><td className="p-4" colSpan={6}>جاري التحميل...</td></tr>}
                {!isLoading && rows.map((boq, idx) => {
                  const days = getDaysInStage(boq);
                  return (
                    <tr key={boq._id} className="border-b hover:bg-slate-50">
                      <td className="p-3">{idx + 1}</td>
                      <td className="p-3 font-bold text-[#1B3A6B]">{boq.boqNumber || boq.name}</td>
                      <td className="p-3">{boq.project?.name || "—"} / {boq.company?.companyName || boq.company?.name || "—"}</td>
                      <td className="p-3">{formatMoney(boq.totalValue || boq.managementValue || boq.consultantValue || 0)}</td>
                      <td className="p-3"><span className={`rounded-full border px-3 py-1 text-xs font-black ${getDaysBadgeClass(days)}`}>{days > 14 ? "⚠️ " : ""}{days} يوم</span></td>
                      <td className="p-3"><Button size="sm" onClick={() => navigate(`/boq-workflow/battalion-registration/edit/${boq._id}`)}>تعديل</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
