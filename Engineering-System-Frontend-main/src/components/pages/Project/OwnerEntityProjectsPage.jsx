import React, { useState, useMemo, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getProjects } from "../../../api/projectApi";
import { getAllContracts } from "../../../api/contractAPI";
import { getExtractAdvances } from "../../../api/extractAdvancesApi";
import { getBillOfQuantities } from "../../../api/billOfQuantitieAPI";
import { getAllProjectFinancialTransfers } from "../../../api/projectFinancialTransferAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FiRefreshCcw, FiArrowRight } from "react-icons/fi";
import { BsEye, BsBuilding } from "react-icons/bs";
import DataTable from "../../common/DataTabel/DataTable";
import formatNumber from "../../../utils/formatNumber";
import { calculateDisbursedByStatus, collectExecutingCompanies, getProjectTransferTotals, sumBoqDisciplines, toNumber } from "../../../utils/projectFinancialMetrics";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

export default function OwnerEntityProjectsPage() {
  const { ownerEntityId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);

  const beneficiaryName = location.state?.beneficiaryName || 'الجهة المستفيدة';

  useEffect(() => {
    if (!ownerEntityId || ownerEntityId === 'unknown' || ownerEntityId === 'undefined') {
      toast.error('معرف الجهة غير صالح');
      navigate('/projects/civilian');
    }
  }, [ownerEntityId, navigate]);

  // Fetch ALL civilian projects first (without ownerEntity filter)
  const { data: allProjectsRes, isLoading: projectsLoading, refetch } = useQuery({
    queryKey: ["all-civilian-projects", columnFilters],
    queryFn: async () => {
      const response = await getProjects({
        page: 1,
        limit: 1000,
        filters: JSON.stringify({
          contractingParty: "CIVILIAN",
          ...serializeColumnFilters(columnFilters),
        }),
        populate: "ownerEntity",
      });
      return response;
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء جلب المشروعات");
    },
  });

  // Filter projects by ownerEntityId client-side
  const projects = useMemo(() => {
    const allProjects = allProjectsRes?.data || [];
    
    // Filter to get only projects belonging to this owner entity
    return allProjects.filter(project => {
      const projectOwnerId = project.ownerEntity?._id || project.ownerEntity;
      return projectOwnerId === ownerEntityId;
    });
  }, [allProjectsRes, ownerEntityId]);

  // Fetch contracts for these projects with proper population
  const { data: contracts = [], isLoading: contractsLoading } = useQuery({
    queryKey: ["owner-entity-contracts", projects.map(p => p._id).join(',')],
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
            populate: "billOfQuantities,company"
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

  // Fetch extracts for these contracts
  const { data: extracts = [], isLoading: extractsLoading } = useQuery({
    queryKey: ["owner-entity-extracts", contracts.map(c => c._id).join(',')],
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

  const { data: boqs = [], isLoading: boqsLoading } = useQuery({
    queryKey: ["owner-entity-boqs", projects.map(p => p._id).join(',')],
    queryFn: async () => {
      if (projects.length === 0) return [];
      const allBoqs = [];
      for (const project of projects) {
        const response = await getBillOfQuantities({ page: 1, limit: 200, filters: JSON.stringify({ project: project._id }) });
        allBoqs.push(...(response?.data || []));
      }
      return allBoqs;
    },
    enabled: projects.length > 0,
  });

  const { data: allTransfers = [], isLoading: transfersLoading } = useQuery({
    queryKey: ["project-transfers-all"],
    queryFn: async () => {
      const response = await getAllProjectFinancialTransfers({ page: 1, limit: 5000 });
      return response?.data || [];
    },
  });

  // Log data for debugging

  // Helper function to get numeric value safely
  const getNumericValue = (value, defaultValue = 0) => {
    if (value === null || value === undefined) return defaultValue;
    const num = Number(value);
    return isNaN(num) ? defaultValue : num;
  };

  // Get project value from estimatedCost
  const getProjectValue = (project) => {
    if (project.estimatedCost?.value != null) {
      return getNumericValue(project.estimatedCost.value);
    }
    
    if (Array.isArray(project.estimatedCosts) && project.estimatedCosts.length > 0) {
      return project.estimatedCosts.reduce((sum, cost) => sum + getNumericValue(cost.value), 0);
    }
    
    if (project.currentValue != null) {
      return getNumericValue(project.currentValue);
    }
    
    return 0;
  };

  // Get contracts for a specific project
  const getProjectContracts = (projectId) => {
    return contracts.filter(c => {
      const contractProjectId = c.project?._id || c.project;
      return contractProjectId === projectId;
    });
  };

  const getProjectBoqs = (projectId) => boqs.filter((b) => (b.project?._id || b.project) === projectId);

  const calculateIncoming = (projectId) => {
    const project = projects.find((p) => p._id === projectId);
    const incomingFromFinancialAllocations = (project?.financialAllocations || []).reduce((sum, item) => sum + toNumber(item.value), 0);
    return incomingFromFinancialAllocations;
  };

  const calculateTotalContractsValue = (projectId) => {
    const projectContracts = getProjectContracts(projectId);
    const projectBoqs = getProjectBoqs(projectId);
    const contractsTotal = projectContracts.reduce((sum, contract) => sum + toNumber(contract.contractValue), 0);
    const boqsTotal = projectBoqs.reduce((sum, boq) => sum + sumBoqDisciplines(boq), 0);
    return contractsTotal + boqsTotal;
  };

  // 3. إجمالي المنصرف (Total Disbursed) - Last extract + all advances
  const calculateTotalDisbursed = (projectId) => {
    const projectContracts = getProjectContracts(projectId);
    let total = 0;
    
    projectContracts.forEach(contract => {
      const contractExtracts = extracts.filter(e => {
        const extractContractId = e.contract?._id || e.contract;
        return extractContractId === contract._id;
      });
      
      if (contractExtracts.length > 0) {
        // Get the latest extract by date
        const sortedExtracts = [...contractExtracts].sort((a, b) => {
          const dateA = new Date(a.createdAt || a.receiptDate || 0);
          const dateB = new Date(b.createdAt || b.receiptDate || 0);
          return dateB - dateA;
        });
        
        // Add the latest extract value
        total += getNumericValue(sortedExtracts[0].extractValue);
        
        // Add all advance extracts (type "سلفة")
        contractExtracts.forEach(extract => {
          if (extract.extractType === 'سلفة') {
            total += getNumericValue(extract.extractValue);
          }
        });
      }
    });
    
    return total;
  };

  const calculateActualDisbursed = (projectId) => {
    const projectContracts = getProjectContracts(projectId);
    return calculateDisbursedByStatus({ contracts: projectContracts, extracts, statusPredicate: (ext) => ext.status === "SENT" });
  };

  const calculateDisbursementForms = (projectId) => {
    const projectContracts = getProjectContracts(projectId);
    return calculateDisbursedByStatus({ contracts: projectContracts, extracts, statusPredicate: (ext) => ext.status !== "SENT" });
  };

  const calculateProtocolDue = (project) => (project.protocols || []).reduce((sum, p) => sum + toNumber(p.value), 0);
  const calculateExecutionDue = (project) => {
    const projectValue = getProjectValue(project);
    return (projectValue * toNumber(project.currentPercentage)) / 100;
  };

  const getProjectTransfers = (projectId) => getProjectTransferTotals(projectId, allTransfers);

  // 6. عدد التعاقدات (Contracts Count)
  const calculateContractsCount = (projectId) => {
    return getProjectContracts(projectId).length + getProjectBoqs(projectId).length;
  };

  // Get delivery status
  const getDeliveryStatus = (project) => {
    if (project.finalDeliveryDate) return "تم التسليم النهائي";
    if (project.initialDeliveryDate) return "تم التسليم الابتدائي";
    return "لم يسلم بعد";
  };

  // Process projects with all calculations
  const processedProjects = useMemo(() => {
    return projects.map(project => {
      const protocolDue = calculateProtocolDue(project);
      const executionDue = calculateExecutionDue(project);
      const incoming = calculateIncoming(project._id);
      const transfers = getProjectTransfers(project._id);
      const withdrawalAllowed = (project.withdrawalPermissions || []).reduce((sum, item) => sum + toNumber(item.value), 0);
      const availableToSpend = withdrawalAllowed + transfers.to - transfers.from;
      const actualDisbursed = calculateActualDisbursed(project._id);
      const disbursementForms = calculateDisbursementForms(project._id);
      const disbursedTotal = actualDisbursed + disbursementForms;
      return {
        ...project,
        projectValue: getProjectValue(project),
        incoming,
        totalContracts: calculateTotalContractsValue(project._id),
        protocolDue,
        executionDue,
        protocolRemaining: protocolDue - incoming,
        availableToSpend,
        totalDisbursed: disbursedTotal,
        actualDisbursed,
        disbursementForms,
        remainingToContract: availableToSpend - disbursedTotal,
        remainingToSpend: availableToSpend - disbursedTotal,
        deliveryStatus: getDeliveryStatus(project),
        contractsCount: calculateContractsCount(project._id),
        executingCompanies: collectExecutingCompanies({ contracts: getProjectContracts(project._id), boqs: getProjectBoqs(project._id) }).join("، ") || "---",
      };
    });
  }, [projects, contracts, extracts, boqs, allTransfers]);

  // Define table columns
  const columns = [
    {
      id: "name",
      header: "اسم المشروع",
      accessorKey: "name",
      cell: ({ row }) => (
        <span 
          className="font-medium text-primary-600 hover:underline cursor-pointer"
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
          STUDY: { label: "دراسة", color: "bg-blue-400/20 text-blue-700" },
          ONGOING: { label: "جاري", color: "bg-yellow-400/20 text-yellow-700" },
          FINISHED: { label: "منتهي", color: "bg-green-400/20 text-green-700" },
        };
        const statusInfo = statusMap[status] || { label: status || "غير محدد", color: "bg-gray-400/20 text-gray-700" };
        
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        );
      },
    },
    {
      id: "deliveryStatus",
      header: "موقف التسليم",
      accessorKey: "deliveryStatus",
      cell: ({ row }) => {
        const status = row.original.deliveryStatus;
        const colorMap = {
          "تم التسليم النهائي": "bg-green-400/20 text-green-700",
          "تم التسليم الابتدائي": "bg-blue-400/20 text-blue-700",
          "لم يسلم بعد": "bg-orange-400/20 text-orange-700",
        };
        const color = colorMap[status] || "bg-gray-400/20 text-gray-700";
        
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>
            {status}
          </span>
        );
      },
    },
    {
      id: "incoming",
      header: "الوارد",
      accessorKey: "incoming",
      cell: ({ row }) => (
        <span className="font-medium text-green-600">
          {formatNumber(row.original.incoming)}
        </span>
      ),
    },
    {
      id: "totalContracts",
      header: "إجمالي التعاقدات",
      accessorKey: "totalContracts",
      cell: ({ row }) => (
        <span className="font-medium text-blue-600">
          {formatNumber(row.original.totalContracts)}
        </span>
      ),
    },
    {
      id: "protocolDue",
      header: "المستحق طبقا للبروتوكول",
      accessorKey: "protocolDue",
      cell: ({ row }) => (
        <span className="font-medium text-orange-600">
          {formatNumber(row.original.protocolDue)}
        </span>
      ),
    },
    {
      id: "executionDue",
      header: "المستحق طبقا لنسبة التنفيذ",
      accessorKey: "executionDue",
      cell: ({ row }) => (
        <span className="font-medium text-purple-600">
          {formatNumber(row.original.executionDue)}
        </span>
      ),
    },
    {
      id: "protocolRemaining",
      header: "المتبقي طبقا للبروتوكول",
      accessorKey: "protocolRemaining",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.protocolRemaining)}
        </span>
      ),
    },
    {
      id: "availableToSpend",
      header: "المتاح للصرف",
      accessorKey: "availableToSpend",
      cell: ({ row }) => (
        <span className="font-medium text-green-600">
          {formatNumber(row.original.availableToSpend)}
        </span>
      ),
    },
    {
      id: "actualDisbursed",
      header: "اجمالي المنصرف الفعلي",
      accessorKey: "actualDisbursed",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.actualDisbursed)}
        </span>
      ),
    },
    {
      id: "disbursementForms",
      header: "اجمالي استمارات الصرف",
      accessorKey: "disbursementForms",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.disbursementForms)}
        </span>
      ),
    },
    {
      id: "remainingToContract",
      header: "المتبقي للتعاقد",
      accessorKey: "remainingToContract",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.remainingToContract)}
        </span>
      ),
    },
    {
      id: "remainingToSpend",
      header: "المتبقي للصرف",
      accessorKey: "remainingToSpend",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.remainingToSpend)}
        </span>
      ),
    },
    {
      id: "executingCompanies",
      header: "الشركات المنفذة",
      accessorKey: "executingCompanies",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {row.original.executingCompanies}
        </span>
      ),
    },
    {
      id: "contractsCount",
      header: "عدد التعاقدات",
      accessorKey: "contractsCount",
      cell: ({ row }) => (
        <span className="font-medium text-gray-600">
          {row.original.contractsCount}
        </span>
      ),
    },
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
      totalIncoming: processedProjects.reduce((sum, p) => sum + p.incoming, 0),
      totalContractsValue: processedProjects.reduce((sum, p) => sum + p.totalContracts, 0),
      totalDisbursed: processedProjects.reduce((sum, p) => sum + p.totalDisbursed, 0),
      totalActualDisbursed: processedProjects.reduce((sum, p) => sum + p.actualDisbursed, 0),
      totalDisbursementForms: processedProjects.reduce((sum, p) => sum + p.disbursementForms, 0),
      totalContractsCount: processedProjects.reduce((sum, p) => sum + p.contractsCount, 0),
    };
  }, [processedProjects]);

  const isLoading = projectsLoading || contractsLoading || extractsLoading || boqsLoading || transfersLoading;

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent"></div>
        <p className="mt-2 text-gray-600">جاري التحميل...</p>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <section className="p-4">
        <div className="mb-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            icon={<FiArrowRight />}
            onClick={() => navigate("/projects/civilian")}
          >
            العودة
          </Button>
          <PageTitle title={`مشروعات: ${beneficiaryName}`} />
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
          <BsBuilding className="mx-auto text-yellow-500 mb-4" size={48} />
          <h3 className="text-xl font-bold text-yellow-700 mb-2">لا توجد مشروعات</h3>
          <p className="text-yellow-600">لا توجد مشروعات مسجلة لهذه الجهة</p>
        </div>
      </section>
    );
  }

  return (
    <section className="p-4">
      <div className="mb-4 flex justify-between items-center">
        <div className="flex items-center gap-4">

          <div className="flex items-center gap-2">
            <BsBuilding className="text-primary-500" size={24} />
            <PageTitle title={`مشروعات: ${beneficiaryName}`} />
          </div>
        </div>
      </div>


      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">عدد المشروعات</div>
          <div className="text-2xl font-bold">{summary.totalProjects}</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">قيمة المشروعات</div>
          <div className="text-2xl font-bold text-primary-600">
            {formatNumber(summary.totalProjectValue)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">الوارد</div>
          <div className="text-2xl font-bold text-green-600">
            {formatNumber(summary.totalIncoming)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">إجمالي التعاقدات</div>
          <div className="text-2xl font-bold text-blue-600">
            {formatNumber(summary.totalContractsValue)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">إجمالي المنصرف</div>
          <div className="text-2xl font-bold text-orange-600">
            {formatNumber(summary.totalDisbursed)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">المنصرف الفعلي</div>
          <div className="text-2xl font-bold text-purple-600">
            {formatNumber(summary.totalActualDisbursed)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">استمارات الصرف</div>
          <div className="text-2xl font-bold text-red-600">
            {formatNumber(summary.totalDisbursementForms)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="text-sm text-gray-500">عدد التعاقدات</div>
          <div className="text-2xl font-bold">{summary.totalContractsCount}</div>
        </div>
      </div>

      {/* Projects Table */}
      <div className="rounded-xl bg-base shadow mt-4 overflow-x-auto">
        <DataTable
          data={processedProjects}
          columns={columns}
          columnFilterMode="dropdown"
          loading={isLoading}
          pageCount={Math.ceil(processedProjects.length / pageSize)}
          totalRecords={processedProjects.length}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          columnFilters={columnFilters}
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
