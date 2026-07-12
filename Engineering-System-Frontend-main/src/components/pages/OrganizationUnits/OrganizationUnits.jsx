import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { useQuery } from "@tanstack/react-query";
import {
  createOrganizationUnit,
  deleteOrganizationUnit,
  getUnitsTree,
  updateOrganizationUnit,
} from "../../../api/organizationUnitsAPI";
import { getUsers } from "../../../api/userAPI";
import { getManagerTasks } from "../../../api/taskWorkflowAPI";
import Loading from "../../common/Loading/Loading";
import SimpleOrganizationalTree from "../../ui/SimpleTreeNode/SimpleOrganizationalTree";
import formatDate from "../../../utils/formatDate";
import Button from "../../ui/Button/Button";
import { BiPlus, BiBuilding, BiUser, BiBriefcase, BiTime, BiTrendingUp, BiGroup, BiCalendar, BiCheckCircle, BiLoader, BiEdit, BiTrash, BiChevronDown, BiChevronUp, BiRefresh } from "react-icons/bi";
import { MdOutlineAccountTree, MdOutlineBusinessCenter, MdWorkspaces } from "react-icons/md";
import { HiOutlineOfficeBuilding } from "react-icons/hi";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

// ─── Helpers ────────────────────────────────────────────────────────────────
const TYPE_META = {
  MAIN_UNIT:  { label: "وحدة رئيسية", color: "from-violet-500 to-purple-600",  light: "bg-violet-50 text-violet-700 border-violet-200",  icon: MdOutlineAccountTree },
  SUB_UNIT:   { label: "وحدة فرعية",  color: "from-blue-500 to-cyan-600",     light: "bg-blue-50 text-blue-700 border-blue-200",        icon: HiOutlineOfficeBuilding },
  DEPARTMENT: { label: "قسم",          color: "from-emerald-500 to-teal-600",  light: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: MdOutlineBusinessCenter },
};

const flattenTree = (nodes = [], result = []) => {
  nodes.forEach((n) => {
    result.push(n);
    if (n.children?.length) flattenTree(n.children, result);
  });
  return result;
};

const countDescendants = (node) => {
  if (!node?.children?.length) return 0;
  return node.children.reduce((acc, c) => acc + 1 + countDescendants(c), 0);
};

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, gradient, pulse }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-5 text-white shadow-lg`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium opacity-80">{label}</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">{value ?? "—"}</p>
          {sub && <p className="mt-0.5 text-xs opacity-70">{sub}</p>}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 ${pulse ? "animate-pulse" : ""}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <div className="absolute -bottom-4 -right-4 h-20 w-20 rounded-full bg-white/10" />
    </div>
  );
}

// ─── Employee Row ────────────────────────────────────────────────────────────
function EmployeeRow({ emp, index }) {
  const officeLabel = emp.office?.replace(/_/g, " ") || "—";
  return (
    <tr className="group border-b border-gray-100 transition-colors hover:bg-primary-50/40 dark:border-gray-700">
      <td className="py-3 ps-4 text-sm text-gray-500">{index + 1}</td>
      <td className="py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-primary-600 text-white text-sm font-bold shadow">
            {(emp.fullNameArabic || emp.fullNameEnglish || "؟")[0]}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{emp.fullNameArabic || emp.fullNameEnglish}</p>
            <p className="text-xs text-gray-400">@{emp.username}</p>
          </div>
        </div>
      </td>
      <td className="py-3 pe-4 text-center">
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
          emp.role === "Admin" ? "border-violet-200 bg-violet-50 text-violet-700" :
          emp.role === "Manager" ? "border-blue-200 bg-blue-50 text-blue-700" :
          "border-gray-200 bg-gray-50 text-gray-700"
        }`}>
          {emp.role === "Admin" ? "أدمن" : emp.role === "Manager" ? "مدير" : "موظف"}
        </span>
      </td>
      <td className="py-3 pe-4 text-center">
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300">{officeLabel}</span>
      </td>
    </tr>
  );
}

// ─── Unit Detail Panel ───────────────────────────────────────────────────────
function UnitDetailPanel({ unit, onClose, onEdit, onDelete, onAddChild, allUnits }) {
  const [showEmployees, setShowEmployees] = useState(true);

  const typeMeta = TYPE_META[unit.type] || TYPE_META.DEPARTMENT;
  const IconComp = typeMeta.icon;

  // Collect all descendant unit IDs (including the selected unit)
  const getAllDescendantIds = (node) => {
    const ids = [node._id];
    if (node.children && node.children.length > 0) {
      node.children.forEach(child => {
        ids.push(...getAllDescendantIds(child));
      });
    }
    return ids;
  };

  const unitIds = useMemo(() => getAllDescendantIds(unit), [unit]);
  const unitIdsKey = useMemo(() => [...unitIds].sort().join(","), [unitIds]);

  // Employees in this unit and all descendant units
  const { data: empRes, isLoading: empLoading } = useQuery({
    queryKey: ["unit-employees", unit._id, unitIdsKey],
    queryFn: () => {
      const ids = unitIds.length > 0 ? unitIds : [unit._id];
      const filters = { organizationalUnit: { mode: "in", value: ids } };
      return getUsers({ filters: JSON.stringify(filters), limit: 200 });
    },
    select: (res) => res?.data || [],
  });
  const employees = empRes || [];

  const descendants = countDescendants(unit);
  const directChildren = unit?.children?.length || 0;

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto rounded-2xl bg-white shadow-xl ring-1 ring-gray-100 dark:bg-gray-800 dark:ring-gray-700">
      {/* Header */}
      <div className={`relative overflow-hidden rounded-t-2xl bg-gradient-to-br ${typeMeta.color} p-6 text-white`}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
              <IconComp className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold">{unit.name}</h2>
              <span className="mt-1 inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold">
                {typeMeta.label}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/20 p-1.5 text-white hover:bg-white/30 transition">✕</button>
        </div>
        <div className="absolute -bottom-6 -right-6 h-24 w-24 rounded-full bg-white/10" />
        <div className="absolute -top-4 -left-4 h-16 w-16 rounded-full bg-white/10" />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-5">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-gray-50 dark:bg-gray-700 p-3 text-center">
            <p className="text-2xl font-extrabold text-primary-600 dark:text-primary-400">
              {empLoading ? <span className="animate-pulse">…</span> : employees.length}
            </p>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">موظف</p>
          </div>
          <div className="rounded-xl bg-gray-50 dark:bg-gray-700 p-3 text-center">
            <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{directChildren}</p>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">وحدة مباشرة</p>
          </div>
          <div className="rounded-xl bg-gray-50 dark:bg-gray-700 p-3 text-center">
            <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{descendants}</p>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">إجمالي الفروع</p>
          </div>
        </div>

        {/* Details */}
        <div className="rounded-xl border border-gray-100 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
          {[
            { label: "اسم الوحدة", value: unit.name },
            { label: "نوع الوحدة", value: typeMeta.label },
            { label: "تاريخ الإنشاء", value: formatDate(unit.createdAt) },
            { label: "آخر تعديل", value: formatDate(unit.updatedAt) },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between px-4 py-3">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</span>
              <span className="text-sm font-medium text-gray-800 dark:text-gray-100">{value}</span>
            </div>
          ))}
        </div>

        {/* Employees */}
        <div className="rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <button
            className="flex w-full items-center justify-between bg-gray-50 dark:bg-gray-700 px-4 py-3"
            onClick={() => setShowEmployees((v) => !v)}
          >
            <span className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
              <BiGroup className="text-primary-500" />
              الموظفون ({employees.length})
            </span>
            {showEmployees ? <BiChevronUp /> : <BiChevronDown />}
          </button>
          {showEmployees && (
            <div className="max-h-64 overflow-y-auto">
              {empLoading ? (
                <div className="flex justify-center py-6"><BiRefresh className="animate-spin text-3xl text-primary-400" /></div>
              ) : employees.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">لا يوجد موظفون مسجلون في هذه الوحدة</p>
              ) : (
                <table className="w-full text-right">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-xs text-gray-500">
                    <tr>
                      <th className="py-2 ps-4">#</th>
                      <th className="py-2">الاسم</th>
                      <th className="py-2 pe-4 text-center">الدور</th>
                      <th className="py-2 pe-4 text-center">المكتب</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp, i) => (
                      <EmployeeRow key={emp._id} emp={emp} index={i} />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 gap-2">
          <Button className="w-full" onClick={onAddChild}>
            <BiPlus className="me-1" /> إضافة وحدة تابعة
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button className="w-full" variant="success" onClick={onEdit}>
              <BiEdit className="me-1" /> تعديل
            </Button>
            <Button variant="danger" className="w-full" onClick={onDelete}>
              <BiTrash className="me-1" /> حذف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function OrganizationUnits() {
  const navigate = useNavigate();
  const [selectedUnit, setSelectedUnit] = useState(null);

  const { data: tree, isLoading, refetch } = useQuery({
    queryKey: ["organizationUnits"],
    queryFn: getUnitsTree,
    select: (res) => res.data,
  });

  // Global employees count
  const { data: allEmpRes } = useQuery({
    queryKey: ["all-users-count"],
    queryFn: () => getUsers({ limit: 1 }),
    select: (res) => res?.totalDocs || res?.data?.length || 0,
  });

  const allUnits = useMemo(() => flattenTree(tree || []), [tree]);

  const totalMain = allUnits.filter((u) => u.type === "MAIN_UNIT").length;
  const totalSub = allUnits.filter((u) => u.type === "SUB_UNIT").length;
  const totalDept = allUnits.filter((u) => u.type === "DEPARTMENT").length;

  if (isLoading) return <Loading />;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleCreateUnit = async (parent = null) => {
    try {
      const { value: formValues } = await Swal.fire({
        title: "إضافة وحدة جديدة",
        html: `
        <div class="relative mt-2">
            <input type="text" id="name" class="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 focus:border-brand peer" placeholder=" " />
            <label for="name" class="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-left bg-white px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1">اسم الوحدة</label>
        </div>
        <div class="mt-4">
          <label for="type" class="block mb-2.5 text-sm font-medium text-start">نوع الوحدة</label>
          <select ${!parent ? "disabled" : ""} id="type" class="block w-full px-3 py-2.5 bg-white border text-sm rounded-lg">
            <option value="">اختر النوع</option>
            ${!parent ? '<option value="MAIN_UNIT" selected>وحدة رئيسية</option>' : '<option value="SUB_UNIT" selected>وحدة فرعية</option>'}
            <option value="DEPARTMENT">قسم</option>
          </select>
        </div>`,
        showCancelButton: true,
        confirmButtonText: "حفظ",
        confirmButtonColor: "#0a87f4",
        cancelButtonText: "إلغاء",
        preConfirm: () => {
          const name = document.getElementById("name").value.trim();
          const type = document.getElementById("type").value;
          if (!name || !type) { Swal.showValidationMessage("جميع الحقول مطلوبة"); return false; }
          return { name, type, parent };
        },
      });
      if (!formValues) return;
      await createOrganizationUnit(formValues);
      toast.success("تمت إضافة الوحدة بنجاح");
      refetch();
    } catch (error) {
      toast.error(error?.response?.data?.message || "حدث خطأ أثناء الإضافة");
    }
  };

  const handleUpdateUnit = async () => {
    if (!selectedUnit) return;
    try {
      const { value: formValues } = await Swal.fire({
        title: "تعديل وحدة",
        html: `
        <div class="relative mt-2">
            <input type="text" id="name" value="${selectedUnit.name}" class="block px-2.5 pb-2.5 pt-4 w-full text-sm bg-transparent rounded-lg border appearance-none focus:outline-none peer" placeholder=" " />
            <label for="name" class="absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-left bg-white px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1">اسم الوحدة</label>
        </div>`,
        showCancelButton: true,
        confirmButtonText: "حفظ التعديلات",
        confirmButtonColor: "#0a87f4",
        cancelButtonText: "إلغاء",
        preConfirm: () => {
          const name = document.getElementById("name").value.trim();
          if (!name) { Swal.showValidationMessage("الاسم مطلوب"); return false; }
          return { name, type: selectedUnit.type };
        },
      });
      if (!formValues) return;
      await updateOrganizationUnit(selectedUnit._id, formValues);
      toast.success("تم تعديل الوحدة بنجاح");
      refetch();
      setSelectedUnit(null);
    } catch (error) {
      toast.error(error?.response?.data?.message || "حدث خطأ أثناء التعديل");
    }
  };

  const handleDeleteUnit = async () => {
    if (!selectedUnit) return;
    Swal.fire({
      title: `هل أنت متأكد من حذف "${selectedUnit.name}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "حذف",
      confirmButtonColor: "#d33",
      cancelButtonText: "إلغاء",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteOrganizationUnit(selectedUnit._id);
          toast.success("تم حذف الوحدة بنجاح");
          refetch();
          setSelectedUnit(null);
        } catch (error) {
          toast.error(error?.response?.data?.message || "حدث خطأ");
        }
      }
    });
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <section dir="rtl" className="min-h-screen space-y-6 p-4">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageTitle
            title="موقف الأفرع والأقسام"
            subTitle="متابعة شاملة للهيكل التنظيمي والموظفين والكفاءة"
          />
        </div>
        <Button onClick={() => handleCreateUnit()} className="gap-2">
          <BiPlus className="text-lg" />
          إضافة وحدة رئيسية
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={MdWorkspaces}
          label="إجمالي الوحدات"
          value={allUnits.length}
          sub={`${totalMain} رئيسية`}
          gradient="from-violet-500 to-purple-700"
        />
        <StatCard
          icon={HiOutlineOfficeBuilding}
          label="وحدات فرعية"
          value={totalSub}
          gradient="from-blue-500 to-cyan-600"
        />
        <StatCard
          icon={MdOutlineBusinessCenter}
          label="أقسام"
          value={totalDept}
          gradient="from-emerald-500 to-teal-600"
        />
        <button onClick={() => navigate("/employee-task-stats")} className="text-left">
          <StatCard
            icon={BiGroup}
            label="إجمالي الموظفين"
            value={allEmpRes ?? "…"}
            gradient="from-orange-500 to-amber-600"
            pulse={!allEmpRes}
          />
        </button>
      </div>

      {/* Units Type Summary Bar */}
      <div className="rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-100 dark:ring-gray-700 p-4">
        <div className="flex flex-wrap gap-3">
          {Object.entries(TYPE_META).map(([key, meta]) => {
            const count = allUnits.filter((u) => u.type === key).length;
            const pct = allUnits.length ? Math.round((count / allUnits.length) * 100) : 0;
            return (
              <div key={key} className={`flex items-center gap-2 rounded-xl border px-4 py-2 ${meta.light}`}>
                <meta.icon className="h-4 w-4" />
                <span className="text-sm font-bold">{meta.label}</span>
                <span className="rounded-full bg-white/60 px-2 py-0.5 text-xs font-extrabold">{count}</span>
                <span className="text-xs opacity-70">({pct}%)</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className={`grid gap-6 transition-all ${selectedUnit ? "grid-cols-1 lg:grid-cols-5" : "grid-cols-1"}`}>
        {/* Tree Panel */}
        <div className={`${selectedUnit ? "lg:col-span-2" : ""} rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-100 dark:ring-gray-700 overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 px-5 py-4">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-gray-800 dark:text-gray-100">
              <MdOutlineAccountTree className="text-primary-500 text-xl" />
              الهيكل التنظيمي
              <span className="ms-1 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300 px-2 py-0.5 text-xs font-bold">
                {allUnits.length}
              </span>
            </h3>
            <Button size="sm" onClick={() => handleCreateUnit()}>
              <BiPlus />
            </Button>
          </div>
          <div className="p-4">
            <SimpleOrganizationalTree data={tree} onSelect={setSelectedUnit} />
          </div>
        </div>

        {/* Detail Panel */}
        {selectedUnit && (
          <div className="lg:col-span-3">
            <UnitDetailPanel
              unit={selectedUnit}
              onClose={() => setSelectedUnit(null)}
              onEdit={handleUpdateUnit}
              onDelete={handleDeleteUnit}
              onAddChild={() => handleCreateUnit(selectedUnit._id)}
              allUnits={allUnits}
            />
          </div>
        )}

        {/* Empty State when nothing selected */}
        {!selectedUnit && (
          <div className="hidden lg:flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 py-16 text-gray-300 dark:text-gray-600 flex-col gap-3">
            <MdOutlineAccountTree className="text-6xl" />
            <p className="text-sm font-medium">اختر وحدة من الشجرة لعرض تفاصيلها</p>
          </div>
        )}
      </div>
    </section>
  );
}
