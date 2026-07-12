import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getUsers } from "../../../api/userAPI";

import { getProjectCode } from "./boqDistributionUtils";

const SPECIALTY_BRANCH_OPTIONS = [
  "فرع الاعتيادي",
  "فرع الصحي",
  "فرع الكهرباء",
  "فرع الزراعات",
  "فرع التكييف",
  "فرع الحريق",
  "فرع الغازات",
  "فرع الصيانة",
  "فرع الميكانيكا",
];

function BoqInfoValue({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-black text-[#1B3A6B]">{value || "—"}</p>
      {hint && <p className="mt-1 text-xs leading-6 text-slate-500">{hint}</p>}
    </div>
  );
}

export default function BoqDistributionStageFields({ boq, rows, formState, onChange }) {
  const assignments = useMemo(() => formState.assignments || [], [formState.assignments]);
  const selectedSubStatus = formState.subStatus || "مراجعة";
  const isBoqNumberLocked = Boolean(boq?.boqNumber);

  // Fetch users for dropdowns
  const { data: usersResponse } = useQuery({
    queryKey: ["boq-distribution-users"],
    queryFn: () => getUsers({
      limit: 200,
      filters: JSON.stringify({
        workflowRoles: { mode: "in", value: ["BOQ_DEPT_HEAD", "BRANCH_REVIEWER", "BRANCH_HEAD", "BOQ_OFFICER"] },
      }),
    }),
  });

  const allUsers = useMemo(() => usersResponse?.data || [], [usersResponse]);
  
  // Filter users by role for specific fields
  const departmentOfficers = useMemo(() => 
    allUsers.filter(u => u.workflowRoles?.includes("BOQ_DEPT_HEAD") || u.workflowRoles?.includes("BOQ_OFFICER")),
    [allUsers]
  );
  
  const branchReviewers = useMemo(() => 
    allUsers.filter(u => u.workflowRoles?.includes("BRANCH_REVIEWER") || u.workflowRoles?.includes("BRANCH_HEAD")),
    [allUsers]
  );
  const branchOptions = useMemo(() => {
    const savedBranches = (assignments || []).map((assignment) => assignment.branchName).filter(Boolean);
    return [...new Set([...SPECIALTY_BRANCH_OPTIONS, ...savedBranches])];
  }, [assignments]);

  const getReviewerValue = (row, assignment) => {
    return assignment?.assignedToName || "";
  };

  const updateBranchName = (specializationKey, branchName) => {
    const nextAssignments = rows.map((row) => {
      const current = assignments.find((item) => item.specialization === row.specializationKey) || {};
      if (row.specializationKey === specializationKey) {
        return {
          specialization: row.specializationKey,
          specializationLabel: row.specialization,
          reviewerType: row.reviewerType,
          branchName: branchName,
          assignedToName: current.assignedToName || "",
        };
      }
      return current;
    });
    onChange("assignments", nextAssignments);
  };

  const updateReviewerName = (specializationKey, reviewerName) => {
    const nextAssignments = rows.map((row) => {
      const current = assignments.find((item) => item.specialization === row.specializationKey) || {};
      if (row.specializationKey === specializationKey) {
        return {
          specialization: row.specializationKey,
          specializationLabel: row.specialization,
          reviewerType: row.reviewerType,
          branchName: current.branchName || "",
          assignedToName: reviewerName,
        };
      }
      return current;
    });
    onChange("assignments", nextAssignments);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-amber-100 bg-amber-50 p-5 text-amber-950">
        <h3 className="text-lg font-black">الإضافات في هذه المرحلة</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <BoqInfoValue label="كود المشروع" value={getProjectCode(boq)} hint="Display — مسجل مسبقاً" />
          <BoqInfoValue
            label="رقم المقايسة"
            value={boq?.boqNumber || "سيُولَّد تلقائياً عند الإرسال"}
            hint={isBoqNumberLocked ? "غير قابل للتعديل بعد الحفظ." : "يُولَّد بناءً على كود المشروع وتسلسل المقايسة عند الإرسال."}
          />
          <label className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-bold text-slate-500">التمام الفرعي</span>
            <select
              value={selectedSubStatus}
              onChange={(event) => onChange("subStatus", event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-black text-[#1B3A6B] outline-none focus:border-[#1B3A6B]"
            >
              <option value="مراجعة">مراجعة</option>
              <option value="استيفاء">استيفاء</option>
            </select>
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200">
        <div className="bg-[#1B3A6B] px-5 py-4 text-white">
          <h3 className="text-lg font-black">شاشة توزيع التخصصات</h3>
          <p className="mt-1 text-sm text-blue-50">اعتيادي لضابط من القسم، وباقي التخصصات للأفرع مع اختيار الفرع والمراجع.</p>
          <p className="mt-1 text-xs text-blue-100">التخصصات المعروضة هي التخصصات والتكاليف المسجلة داخل المقايسة فقط.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-3 text-right font-black">التخصص</th>
                <th className="p-3 text-right font-black">من يراجع</th>
                <th className="p-3 text-right font-black">الفرع</th>
                <th className="p-3 text-right font-black">المراجع / الضابط</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {!rows.length && (
                <tr>
                  <td colSpan="4" className="p-6 text-center font-bold text-slate-500">
                    لا توجد تخصصات مسجلة في تبويب التخصصات والتكاليف داخل المقايسة.
                  </td>
                </tr>
              )}
              {rows.map((row) => {
                const assignment = assignments.find((item) => item.specialization === row.specializationKey);
                const isGeneralSpecialty = row.specializationKey === "GENERAL";
                const reviewerOptions = isGeneralSpecialty ? departmentOfficers : branchReviewers;
                
                return (
                  <tr key={row.specializationKey}>
                    <td className="p-3 font-black text-[#1B3A6B]">{row.specialization}</td>
                    <td className="p-3 text-slate-700">{row.reviewerType}</td>
                    <td className="p-3">
                      {isGeneralSpecialty ? (
                        <span className="text-slate-500">—</span>
                      ) : (
                        <select
                          value={assignment?.branchName || ""}
                          onChange={(event) => updateBranchName(row.specializationKey, event.target.value)}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]"
                        >
                          <option value="">-- اختر الفرع --</option>
                          {branchOptions.map((branchName) => (
                            <option key={branchName} value={branchName}>
                              {branchName}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="p-3">
                      <select
                        value={getReviewerValue(row, assignment)}
                        onChange={(event) => updateReviewerName(row.specializationKey, event.target.value)}
                        className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]"
                      >
                        <option value="">-- اختر {isGeneralSpecialty ? "الضابط" : "المراجع"} --</option>
                        {reviewerOptions.map((user) => (
                          <option key={user._id} value={user.fullNameArabic}>
                            {user.fullNameArabic}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
