import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import DataTable from "../../common/DataTabel/DataTable";
import { findOrCreatePublicationOffice, updatePublicationOffice, getPublicationOfficeList } from "../../../api/publicationOfficeAPI";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import Loading from "../../common/Loading/Loading";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import { translateError } from "../../../utils/errorTranslator";

export default function CollectionsPage() {
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedEntityOption, setSelectedEntityOption] = useState(null);
  const [publicationDoc, setPublicationDoc] = useState(null);
  const [coreDetails, setCoreDetails] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});

  const { data: listRes, isLoading: listLoading } = useQuery({
    queryKey: ["publication-office-list", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () => getPublicationOfficeList({
      page: pageIndex + 1,
      limit: pageSize,
      search: globalFilter,
      sortBy: sorting[0]?.id || "createdAt",
      sortOrder: sorting[0]?.desc ? "desc" : "asc",
    }),
  });

  const proposePriorityMutation = useMutation({
    mutationFn: (payload) => submitBattalionProposal(payload),
    onSuccess: () => {
      toast.success("تم طرح الأولوية بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const resolveBranchData = (details) => {
    const units = details?.organizationalUnit || [];
    if (!Array.isArray(units) || units.length === 0) {
      return {
        branch: details?.mainUnit || details?.branchName || details?.responsibleBranch || "-",
      };
    }

    const unit = units[0];
    return {
      branch: unit?.name || details?.mainUnit || "-",
    };
  };

  const resolveOfficerName = (details) => {
    if (details?.createdBy?.fullNameArabic) return details.createdBy.fullNameArabic;
    if (details?.createdBy?.name) return details.createdBy.name;
    if (details?.createdBy?.fullName) return details.createdBy.fullName;
    if (details?.responsibleEmployee?.fullNameArabic) return details.responsibleEmployee.fullNameArabic;
    if (details?.responsibleEmployee?.name) return details.responsibleEmployee.name;
    if (typeof details?.createdBy === "string" && !/^[0-9a-fA-F]{24}$/.test(details.createdBy)) return details.createdBy;
    if (typeof details?.responsibleEmployee === "string" && !/^[0-9a-fA-F]{24}$/.test(details.responsibleEmployee)) return details.responsibleEmployee;
    return "-";
  };

  const onEntityChange = async (option) => {
    setSelectedEntityOption(option);
    setPublicationDoc(null);
    setCoreDetails(null);
    if (!option) return;

    const selected = await handleSelect(option);
    const details = selected?.details || {};

    const { branch } = resolveBranchData(details);
    const officerName = resolveOfficerName(details);
    setCoreDetails({ ...details, branch, officerName });

    const taskTypeMapAr = {
      contract: "عقد",
      boq: "مقايسة",
      procurement: "امر توريد",
      extractAdvance: "مستخلص",
    };
    const taskType = taskTypeMapAr[option.entityType] || "عقد";

    try {
      const result = await findOrCreatePublicationOffice({
        taskId: option.value,
        taskType: taskType,
        mainProject: details?.project?._id || details?.project,
      });
      setPublicationDoc(result?.data || result);
    } catch (err) {
      toast.error("فشل تحميل بيانات التحصيلات");
    }
  };

  const handleUpdateField = async (field, value) => {
    if (!publicationDoc?._id) return;
    try {
      const updated = await updatePublicationOffice(publicationDoc._id, { [field]: value });
      setPublicationDoc(updated.data || updated);
      toast.success("تم التحديث");
    } catch (err) {
      toast.error("فشل التحديث");
    }
  };

  const projectInfo = useMemo(() => {
    const estimatedCost = publicationDoc?.estimatedCost
      || coreDetails?.estimatedCost?.value
      || coreDetails?.estimatedCost
      || coreDetails?.value
      || 0;

    return {
      code: publicationDoc?.projectCode || coreDetails?.projectCode || coreDetails?.code || coreDetails?.contractNumber || "-",
      name: publicationDoc?.projectName || coreDetails?.projectName || coreDetails?.name || coreDetails?.title || "-",
      estimatedCost,
      branch: coreDetails?.branch || "-",
      officerName: coreDetails?.officerName || "-",
      printedCount: publicationDoc?.printedCount || "",
      soldCount: publicationDoc?.soldCount || "",
    };
  }, [coreDetails, publicationDoc]);

  const formatNumber = (value) => Number(value || 0).toLocaleString("ar-EG");
  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const softButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:text-primary-700 hover:shadow-md disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60";
  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedEntityOption,
    onSelect: onEntityChange,
  });

  const tableColumns = useMemo(
    () => [
      {
        id: "code",
        header: "رقم المشروع",
        accessorKey: "code",
        meta: { filterType: "text" },
      },
      {
        id: "name",
        header: "اسم المشروع",
        accessorKey: "name",
        meta: { filterType: "text" },
      },
      {
        id: "estimatedCost",
        header: "تكلفة المشروع",
        accessorKey: "estimatedCost",
        cell: ({ row }) => <span className="font-mono font-semibold">{formatNumber(row.original.estimatedCost || 0)}</span>,
        meta: { filterType: "number" },
      },
      {
        id: "branch",
        header: "الفرع",
        accessorKey: "branch",
        meta: { filterType: "text" },
      },
      {
        id: "officerName",
        header: "الضابط المسؤول",
        accessorKey: "officerName",
        meta: { filterType: "text" },
      },
      {
        id: "printedCount",
        header: "المطبوع",
        accessorKey: "printedCount",
        meta: { filterType: "text" },
      },
      {
        id: "soldCount",
        header: "المباع",
        accessorKey: "soldCount",
        meta: { filterType: "text" },
      },
    ],
    []
  );

  const tableData = useMemo(
    () => (publicationDoc ? [projectInfo] : (listRes?.data || [])),
    [publicationDoc, projectInfo, listRes]
  );

  if (listLoading) return <Loading />;

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  قسم التحصيل
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">التحصيلات</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">

                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[30rem]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">رقم المشروع</p>
                  <p className="mt-1 truncate text-lg font-black text-slate-900">{publicationDoc ? projectInfo.code : "-"}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">تكلفة المشروع</p>
                  <p className="mt-1 text-lg font-black text-slate-900">{publicationDoc ? formatNumber(projectInfo.estimatedCost) : "-"}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">المطبوع</p>
                  <p className="mt-1 text-lg font-black text-slate-900">{publicationDoc?.printedCount || "-"}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">المباع</p>
                  <p className="mt-1 text-lg font-black text-slate-900">{publicationDoc?.soldCount || "-"}</p>
                </div>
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
                placeholder="-- اختر مشروع --"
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
                {selectedEntityOption ? selectedEntityOption.label : "لم يتم اختيار مشروع"}
              </p>
            </div>
          </div>
        </Card>

        {publicationDoc ? (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-black text-slate-950">بيانات التحصيل</h2>
                <p className="mt-1 text-sm text-slate-500">

                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
                  الفرع: {projectInfo.branch}
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
                  الضابط: {projectInfo.officerName}
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <DataTable
                showTableToolbar
                routeSlug="collections"
                tableName="main"
                data={[{
                  code: projectInfo.code,
                  name: projectInfo.name,
                  estimatedCost: projectInfo.estimatedCost,
                  branch: projectInfo.branch,
                  officerName: projectInfo.officerName,
                  printedCount: projectInfo.printedCount,
                  soldCount: projectInfo.soldCount,
                }]}
                columns={tableColumns}
                columnFilterMode="dropdown"
                filterOptionRows={[{
                  code: projectInfo.code,
                  name: projectInfo.name,
                  estimatedCost: Number(projectInfo.estimatedCost || 0),
                  branch: projectInfo.branch,
                  officerName: projectInfo.officerName,
                  printedCount: projectInfo.printedCount,
                  soldCount: projectInfo.soldCount,
                }]}
                pageCount={1}
                totalRecords={1}
                pageIndex={pageIndex}
                pageSize={pageSize}
                sorting={sorting}
                onPageChange={setPageIndex}
                onPageSizeChange={setPageSize}
                onSortingChange={setSorting}
                onSearch={setGlobalFilter}
                columnVisibility={columnVisibility}
                onColumnVisibilityChange={setColumnVisibility}
                columnFilters={columnFilters}
                onColumnFiltersChange={(updater) => {
                  setColumnFilters(updater);
                  setPageIndex(0);
                }}
              />
            </div>

            <div className="px-5 pb-5 sm:px-7">
              <div className="flex flex-wrap justify-center gap-3 pt-4 border-t border-slate-200">
                <Button variant="secondary" size="sm" onClick={() => toast.info("طباعة البيان")} className={softButtonClass}>
                  طباعة البيان
                </Button>
                <Button variant="secondary" size="sm" onClick={() => toast.info("طباعة الأمر")} className={softButtonClass}>
                  طباعة الأمر
                </Button>
                <Button 
                  variant="secondary" 
                  size="sm" 
                  onClick={() => publicationDoc && proposePriorityMutation.mutate({ itemId: publicationDoc._id, itemType: "extract" })}
                  disabled={proposePriorityMutation.isPending}
                  className={softButtonClass}
                >
                  {proposePriorityMutation.isPending ? "جاري..." : "طرح أولوية"}
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <Card className={`${panelClass} p-10 text-center sm:p-16`}>
            <div className="mx-auto max-w-xl">
              <p className="text-lg font-black text-slate-900">ابدأ باختيار مشروع</p>
              <p className="mt-2 text-sm leading-7 text-slate-500">
                الرجاء اختيار مشروع من القائمة أعلاه لعرض بيانات التحصيل وتحديث أعداد المطبوع والمباع داخل واجهة منظمة.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}