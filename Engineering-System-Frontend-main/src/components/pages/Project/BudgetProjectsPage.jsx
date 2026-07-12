import { useQuery } from "@tanstack/react-query";
import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { getProjects } from "../../../api/projectApi";
import { getAllContracts } from "../../../api/contractAPI";
import { getExtractAdvances } from "../../../api/extractAdvancesApi";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Can from "../../common/Can/Can";
import { FaPlus } from "react-icons/fa";
import { FiRefreshCcw } from "react-icons/fi";
import DataTable from "../../common/DataTabel/DataTable";
import { BsEye } from "react-icons/bs";
import { BiEdit } from "react-icons/bi";
import formatNumber from "../../../utils/formatNumber";
import { collectExecutingCompanies, getProjectTransferTotals, getLatestExtractByStatus, sumBoqDisciplines, sumExtractMaterials, toNumber } from "../../../utils/projectFinancialMetrics";
import { getBillOfQuantities } from "../../../api/billOfQuantitieAPI";
import { getAllProjectFinancialTransfers } from "../../../api/projectFinancialTransferAPI";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const CONTRACTING_PARTY = "BUDGET";
const PAGE_TITLE = "مشروعات موازنة";

export default function BudgetProjectsPage() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const navigate = useNavigate();

  // Fetch budget projects
  const { data: res, isLoading, refetch } = useQuery({
    queryKey: ["budget-projects", pageIndex, pageSize, sorting, columnFilters, globalFilter],
    queryFn: () =>
      getProjects({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify({ contractingParty: "BUDGET", ...serializeColumnFilters(columnFilters) }),
        populate: "contracts,contracts.billOfQuantities,financialAllocations,estimatedCost",
      }),
    onError: () => toast.error("حدث خطأ أثناء جلب المشروعات"),
  });

  const projects = res?.data || [];

  // Fetch all contracts for these projects
  const { data: contracts = [] } = useQuery({
    queryKey: ["budget-contracts", projects.map(p => p._id).join(',')],
    queryFn: async () => {
      if (projects.length === 0) return [];
      
      const allContracts = [];
      
      for (const project of projects) {
        try {
          const response = await getAllContracts({
            page: 1,
            limit: 100,
            filters: JSON.stringify({
              project: project._id
            }),
            populate: "billOfQuantities"
          });
          
          if (response?.data) {
            allContracts.push(...response.data);
          }
        } catch (error) {
          console.error(`Error fetching contracts for project ${project._id}:`, error);
        }
      }
      
      return allContracts;
    },
    enabled: projects.length > 0,
  });

  // Fetch all extracts for these contracts
  const { data: extracts = [] } = useQuery({
    queryKey: ["budget-extracts", contracts.map(c => c._id).join(',')],
    queryFn: async () => {
      if (contracts.length === 0) return [];
      
      const allExtracts = [];
      
      for (const contract of contracts) {
        try {
          const response = await getExtractAdvances({
            page: 1,
            limit: 100,
            filters: JSON.stringify({
              contract: contract._id
            })
          });
          
          if (response?.data) {
            allExtracts.push(...response.data);
          }
        } catch (error) {
          console.error(`Error fetching extracts for contract ${contract._id}:`, error);
        }
      }
      
      return allExtracts;
    },
    enabled: contracts.length > 0,
  });

  const { data: boqs = [] } = useQuery({
    queryKey: ["budget-boqs", projects.map(p => p._id).join(',')],
    enabled: projects.length > 0,
    queryFn: async () => {
      const rows = [];
      for (const project of projects) {
        const response = await getBillOfQuantities({ page: 1, limit: 200, filters: JSON.stringify({ project: project._id }) });
        rows.push(...(response?.data || []));
      }
      return rows;
    },
  });

  const { data: transfers = [] } = useQuery({
    queryKey: ["budget-transfers"],
    queryFn: async () => (await getAllProjectFinancialTransfers({ page: 1, limit: 5000 }))?.data || [],
  });

  // Helper function
  const getNumericValue = (value, defaultValue = 0) => {
    if (value === null || value === undefined) return defaultValue;
    const num = Number(value);
    return isNaN(num) ? defaultValue : num;
  };

  // Get contracts for a specific project
  const getProjectContracts = (projectId) => {
    return contracts.filter(c => {
      const contractProjectId = c.project?._id || c.project;
      return contractProjectId === projectId;
    });
  };


  const getProjectBoqs = (projectId) => boqs.filter((b) => (b.project?._id || b.project) === projectId);

  const getProjectExtracts = (projectId) => {
    const contractIds = getProjectContracts(projectId).map((c) => c._id);
    return extracts.filter((ext) => contractIds.includes(ext.contract?._id || ext.contract));
  };

  const calculateSupplyOrdersValue = (projectId) => {
    const projectContracts = getProjectContracts(projectId);
    return projectContracts.reduce(
      (sum, contract) => sum + (contract.materials || []).reduce((matSum, mat) => matSum + toNumber(mat.totalValue), 0),
      0
    );
  };

  // Calculate total contracts value
  const calculateTotalContracts = (projectId) => {
    const projectBoqs = getProjectBoqs(projectId);
    return projectBoqs.reduce((sum, b) => sum + sumBoqDisciplines(b), 0) + calculateSupplyOrdersValue(projectId);
  };

  const calculateExtractTotalsByStatus = (projectId, statusPredicate) => {
    const projectContracts = getProjectContracts(projectId);
    const projectExtracts = getProjectExtracts(projectId);

    const latestExtractsTotal = projectContracts.reduce((sum, contract) => {
      const contractExtracts = projectExtracts.filter((ext) => (ext.contract?._id || ext.contract) === contract._id);
      const latest = getLatestExtractByStatus(contractExtracts, statusPredicate);
      return sum + toNumber(latest?.extractValue);
    }, 0);

    const allMaterialsTotal = projectExtracts.reduce((sum, ext) => sum + sumExtractMaterials(ext), 0);
    return latestExtractsTotal - allMaterialsTotal;
  };

  const calculateActualDisbursed = (projectId) => calculateExtractTotalsByStatus(projectId, (ext) => ext.status === "SENT");

  const calculateDisbursementForms = (projectId) => calculateExtractTotalsByStatus(projectId, (ext) => ext.status !== "SENT");

  const calculateDeductedMaterials = (projectId) => {
    return getProjectExtracts(projectId)
      .reduce((sum, ext) => sum + sumExtractMaterials(ext), 0);
  };

  const calculateTotalWithdrawalPermissions = (project) =>
    (project.withdrawalPermissions || []).reduce((sum, permission) => sum + toNumber(permission.value), 0);

  // Calculate total financial allocation
  const calculateFinancialAllocation = (project) => {
    let total = 0;
    
    if (Array.isArray(project.financialAllocations)) {
      project.financialAllocations.forEach(allocation => {
        total += getNumericValue(allocation.value);
      });
    }
    
    return total;
  };

  // Process projects with calculated values
  const processedProjects = useMemo(() => {
    return projects.map(project => ({
      ...project,
      projectValue: getNumericValue(project.estimatedCost?.value),
      fiscalYear: project.fiscalYear || "-",
      financialAllocation: calculateFinancialAllocation(project),
      deliveryStatus: project.deliveryStatus || "لم يسلم",
      availableToSpend: calculateFinancialAllocation(project) + getProjectTransferTotals(project._id, transfers).to - getProjectTransferTotals(project._id, transfers).from,
      totalContract: calculateTotalContracts(project._id),
      actualDisbursed: calculateActualDisbursed(project._id),
      disbursementForms: calculateDisbursementForms(project._id),
      deductedMaterials: calculateDeductedMaterials(project._id),
      remainingToContract: (calculateTotalWithdrawalPermissions(project) + getProjectTransferTotals(project._id, transfers).to - getProjectTransferTotals(project._id, transfers).from) - (calculateActualDisbursed(project._id) + calculateDisbursementForms(project._id)),
      remainingToSpend: (calculateTotalWithdrawalPermissions(project) + getProjectTransferTotals(project._id, transfers).to - getProjectTransferTotals(project._id, transfers).from) - (calculateActualDisbursed(project._id) + calculateDisbursementForms(project._id)),
      executingCompanies: collectExecutingCompanies({ contracts: getProjectContracts(project._id), boqs: getProjectBoqs(project._id) }).join("، ") || "---",
    }));
  }, [projects, contracts, extracts, boqs, transfers]);

  const columns = [
    {
      id: "name",
      header: "اسم المشروع",
      accessorKey: "name",
      cell: ({ row }) => (
        <span 
          className="text-xs font-bold px-2 py-1 rounded-md cursor-pointer hover:text-primary-600"
          onClick={() => navigate(`/projects/read/${row.original._id}`)}
        >
          {row.original.name}
        </span>
      ),
    },
    {
      id: "code",
      header: "كود المشروع",
      accessorKey: "code",
      cell: ({ row }) => row.original.code || "-",
    },
    {
      id: "projectValue",
      header: "قيمة المشروع",
      accessorKey: "projectValue",
      cell: ({ row }) => (
        <span className="font-medium text-primary-600">
          {formatNumber(row.original.projectValue)}
        </span>
      ),
    },
    {
      id: "status",
      header: "حالة المشروع",
      accessorKey: "status",
      cell: ({ row }) => {
        const status = row.original.status;
        const statusMap = {
          STUDY: { label: "دراسة", color: "bg-blue-400/20 text-blue-700 border border-blue-400" },
          ONGOING: { label: "جاري", color: "bg-yellow-400/20 text-yellow-700 border border-yellow-400" },
          FINISHED: { label: "منهي", color: "bg-green-400/20 text-green-700 border border-green-400" },
        };
        const statusInfo = statusMap[status] || { label: status || "غير محدد", color: "bg-gray-400/20 text-gray-700 border border-gray-400" };
        
        return (
          <span className={`text-xs font-bold px-4 py-1 rounded-full ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        );
      },
      meta: {
        filterType: "select",
        options: [
          { value: "STUDY", label: "دراسة" },
          { value: "ONGOING", label: "جاري" },
          { value: "FINISHED", label: "منهي" },
        ],
      },
    },
    { id: "deliveryStatus", header: "موقف التسليم", accessorKey: "deliveryStatus" },
    {
      id: "fiscalYear",
      header: "العام المالي",
      accessorKey: "fiscalYear",
      cell: ({ row }) => (
        <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium">
          {row.original.fiscalYear}
        </span>
      ),
    },
    {
      id: "financialAllocation",
      header: "اجمالي المخصص المالي",
      accessorKey: "financialAllocation",
      cell: ({ row }) => (
        <span className="font-medium text-blue-600">
          {formatNumber(row.original.financialAllocation)}
        </span>
      ),
    },
    {
      id: "totalContract",
      header: "اجمالي التعاقد",
      accessorKey: "totalContract",
      cell: ({ row }) => (
        <span className="font-medium text-purple-600">
          {formatNumber(row.original.totalContract)}
        </span>
      ),
    },
    {
      id: "disbursementForms",
      header: "اجمالي استمارات الصرف",
      accessorKey: "disbursementForms",
      cell: ({ row }) => (
        <span className="font-medium text-orange-600">
          {formatNumber(row.original.disbursementForms)}
        </span>
      ),
    },
    {
      id: "actualDisbursed",
      header: "اجمالي الصرف الفعلي",
      accessorKey: "actualDisbursed",
      cell: ({ row }) => (
        <span className="font-medium text-green-600">
          {formatNumber(row.original.actualDisbursed)}
        </span>
      ),
    },
    {
      id: "deductedMaterials",
      header: "اجمالي الخامات المخصمة",
      accessorKey: "deductedMaterials",
      cell: ({ row }) => (<span className="font-medium text-red-600">{formatNumber(row.original.deductedMaterials)}</span>),
    },
    { id: "availableToSpend", header: "المتاح للصرف", accessorKey: "availableToSpend", cell: ({ row }) => <span className="font-medium text-green-600">{formatNumber(row.original.availableToSpend)}</span> },
    { id: "remainingToContract", header: "المتبقي للتعاقد", accessorKey: "remainingToContract", cell: ({ row }) => <span className="font-medium text-orange-600">{formatNumber(row.original.remainingToContract)}</span> },
    { id: "remainingToSpend", header: "المتبقي للصرف", accessorKey: "remainingToSpend", cell: ({ row }) => <span className="font-medium text-orange-600">{formatNumber(row.original.remainingToSpend)}</span> },
    { id: "executingCompanies", header: "الشركات المنفذة", accessorKey: "executingCompanies" },
  ].map((column) => ({
    ...column,
    meta: column.meta?.filterType
      ? column.meta
      : { ...column.meta, filterType: "text" },
  }));

  // Calculate summary statistics
  const summary = useMemo(() => {
    return {
      totalProjects: processedProjects.length,
      totalProjectValue: processedProjects.reduce((sum, p) => sum + p.projectValue, 0),
      totalFinancialAllocation: processedProjects.reduce((sum, p) => sum + p.financialAllocation, 0),
      totalContracts: processedProjects.reduce((sum, p) => sum + p.totalContract, 0),
      totalDisbursementForms: processedProjects.reduce((sum, p) => sum + p.disbursementForms, 0),
      totalActualDisbursed: processedProjects.reduce((sum, p) => sum + p.actualDisbursed, 0),
      totalDeductedMaterials: processedProjects.reduce((sum, p) => sum + p.deductedMaterials, 0),
    };
  }, [processedProjects]);

  return (
    <section>
      <div className="mb-4 flex justify-between items-center">
        <PageTitle title={PAGE_TITLE} />
      </div>
      

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">عدد المشروعات</div>
          <div className="text-2xl font-bold">{summary.totalProjects}</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">إجمالي قيمة المشروعات</div>
          <div className="text-2xl font-bold text-primary-600">
            {formatNumber(summary.totalProjectValue)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">إجمالي المخصص المالي</div>
          <div className="text-2xl font-bold text-blue-600">
            {formatNumber(summary.totalFinancialAllocation)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">إجمالي التعاقدات</div>
          <div className="text-2xl font-bold text-purple-600">
            {formatNumber(summary.totalContracts)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">إجمالي المنصرف</div>
          <div className="text-2xl font-bold text-orange-600">
            {formatNumber(summary.totalDisbursementForms)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">المنصرف الفعلي</div>
          <div className="text-2xl font-bold text-green-600">
            {formatNumber(summary.totalActualDisbursed)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">الخامات المخصمة</div>
          <div className="text-2xl font-bold text-red-600">
            {formatNumber(summary.totalDeductedMaterials)}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-base shadow mt-4 overflow-x-auto">
        <DataTable
          data={processedProjects}
          columns={columns}
          columnFilterMode="dropdown"
          loading={isLoading}
          pageCount={res?.totalPages || 1}
          totalRecords={res?.total || 0}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          columnFilters={columnFilters}
          globalFilter={globalFilter}
          onSearch={(value) => {
            setGlobalFilter(value);
            setPageIndex(0);
          }}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
        />
      </div>
    </section>
  );
}
