import React, { useEffect, useMemo, useState } from "react";
import DataTable from "../../../common/DataTabel/DataTable";
import { useQuery } from "@tanstack/react-query";
import { getAllContracts } from "../../../../api/contractAPI";
import { getExtractAdvances } from "../../../../api/extractAdvancesApi";
import { getAllPaymentOrders } from "../../../../api/paymentOrder";
import { useExport } from "../ExportContext";
import formatNumber from "../../../../utils/formatNumber";
import { getLastOrganizationalUnitName } from "../../../../utils/organizationalUnitDisplay";

export default function CommitmentPayment() {
  const { registerTabData, unregisterTabData } = useExport();
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  
  // Fetch contracts
  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["allContractsCommitment"],
    queryFn: () => getAllContracts({ limit: 1000, populate: "company,project,organizationalUnit,billOfQuantities" }),
  });

  // Fetch extract advances
  const { data: extractsRes, isLoading: extractsLoading } = useQuery({
    queryKey: ["allExtractsCommitment"],
    queryFn: () => getExtractAdvances({ limit: 1000 }),
  });

  // Fetch payment orders
  const { data: _paymentOrdersRes, isLoading: _paymentOrdersLoading } = useQuery({
    queryKey: ["allPaymentOrdersCommitment"],
    queryFn: () => getAllPaymentOrders({ limit: 1000 }),
  });

  const contracts = contractsRes?.data || [];
  const extracts = extractsRes?.data || [];
  const isLoading = contractsLoading || extractsLoading || _paymentOrdersLoading;

  // Calculate aggregated data for each contract
  const enrichedContracts = useMemo(() => {
    return contracts.map(contract => {
      const contractId = contract._id;
      
      // Find all extracts for this contract
      const contractExtracts = extracts.filter(e => 
        (e.contract?._id === contractId || e.contract === contractId)
      );

      // Sort extracts by date to find the latest
      const sortedExtracts = [...contractExtracts].sort((a, b) => {
        const dateA = new Date(a.createdAt || a.receiptDate || 0);
        const dateB = new Date(b.createdAt || b.receiptDate || 0);
        return dateB - dateA;
      });
      
      // Get the latest extract
      const lastExtract = sortedExtracts[0];

      // Get payment number (رقم الدفعة)
      const paymentNumber = lastExtract?.paymentNumber || "-";

      // Calculate total extracts value (المنصرف - مستخلصات)
      const totalExtractsValue = contractExtracts.reduce((sum, e) => 
        sum + (e.extractValue || 0), 0
      );

      // Calculate net last extract not disbursed (صافي اخر مستخلص غير منصرف)
      const netLastExtractNotDisbursed = lastExtract?.extractValue || 0;

      // Calculate total deducted materials (اجمالي الخامات المخصمة)
      const totalDeductedMaterials = contractExtracts.reduce((sum, e) => 
        sum + (e.deductedMaterials || 0), 0
      );

      // Calculate undeducted materials (خامات غير مخصمة)
      const undeductedMaterials = (contract.totalUnsettledMaterials || 0) - totalDeductedMaterials;

      // Calculate total materials (اجمالي الخامات)
      const totalMaterials = (contract.totalSettledMaterials || 0) + (contract.totalUnsettledMaterials || 0);

      // Calculate cement and iron separately
      let cement = 0;
      let iron = 0;
      
      if (Array.isArray(contract.materials)) {
        contract.materials.forEach(material => {
          if (material.name?.toLowerCase().includes('اسمنت') || material.category === 'اسمنت') {
            cement += (material.settledQuantity || 0) * (material.unitPrice || 0);
          }
          if (material.name?.toLowerCase().includes('حديد') || material.category === 'حديد') {
            iron += (material.settledQuantity || 0) * (material.unitPrice || 0);
          }
        });
      }

      // Calculate net disbursed (صافي المنصرف)
      const netDisbursed = (contract.totalDisbursed || 0) - totalDeductedMaterials;

      // Calculate payment status (موقف الصرف)
      const paymentStatus = contract.totalDisbursed >= contract.contractValue ? "مكتمل" : "جاري";

      const subOrganizationalUnit = getLastOrganizationalUnitName(contract.organizationalUnit);

      // Get company name (الشركة)
      const companyName = contract.companyName || contract.company?.companyName || "-";

      // Get contract name (اسم العقد/امر التوريد)
      const contractName = contract.contractName || contract.name || "-";

      // Get committee number (رقم اللجنة)
      const committeeNumber = contract.committeeNumber || contract.securityApprovalCode || "-";

      // Get contract number (رقم العقد)
      const contractNumber = contract.contractNumber || "-";

      // Get project name (المشروع)
      const projectName = contract.projectName || contract.project?.name || "-";

      return {
        _id: contract._id,
        committeeNumber,
        contractNumber,
        contractName,
        companyName,
        subOrganizationalUnit,
        mainUnit: contract.mainUnit || lastExtract?.mainUnit || "-",
        subUnit: contract.subUnit || lastExtract?.subUnit || "-",
        projectName,
        totalExtractsValue,
        netLastExtractNotDisbursed,
        totalDeductedMaterials,
        undeductedMaterials,
        totalMaterials,
        cement,
        iron,
        netDisbursed,
        paymentStatus,
        paymentNumber,
      };
    });
  }, [contracts, extracts]);

  // Calculate totals for summary rows
  const totals = useMemo(() => {
    return {
      totalExtractsValue: enrichedContracts.reduce((sum, c) => sum + (c.totalExtractsValue || 0), 0),
      netLastExtractNotDisbursed: enrichedContracts.reduce((sum, c) => sum + (c.netLastExtractNotDisbursed || 0), 0),
      totalDeductedMaterials: enrichedContracts.reduce((sum, c) => sum + (c.totalDeductedMaterials || 0), 0),
      undeductedMaterials: enrichedContracts.reduce((sum, c) => sum + (c.undeductedMaterials || 0), 0),
      totalMaterials: enrichedContracts.reduce((sum, c) => sum + (c.totalMaterials || 0), 0),
      cement: enrichedContracts.reduce((sum, c) => sum + (c.cement || 0), 0),
      iron: enrichedContracts.reduce((sum, c) => sum + (c.iron || 0), 0),
      netDisbursed: enrichedContracts.reduce((sum, c) => sum + (c.netDisbursed || 0), 0),
    };
  }, [enrichedContracts]);

  const columns = useMemo(() => [
    {
      id: "committeeNumber",
      header: "رقم اللجنة",
      accessorKey: "committeeNumber",
      cell: ({ row }) => row.original.committeeNumber,
      footer: () => "الاجمالي",
    },
    {
      id: "contractNumber",
      header: "رقم العقد",
      accessorKey: "contractNumber",
      cell: ({ row }) => row.original.contractNumber,
      footer: () => "",
    },
    {
      id: "contractName",
      header: "اسم العقد/امر التوريد",
      accessorKey: "contractName",
      cell: ({ row }) => row.original.contractName,
      footer: () => "",
    },
    {
      id: "companyName",
      header: "الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => row.original.companyName,
      footer: () => "",
    },
    {
      id: "subOrganizationalUnit",
      header: "الوحدة الفرعية",
      accessorKey: "subOrganizationalUnit",
      cell: ({ row }) => row.original.subOrganizationalUnit,
      footer: () => "",
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || row.mainCompletion || "-",
      cell: ({ row }) => row.original.mainUnit || row.original.mainCompletion || "-",
      footer: () => "",
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || row.subCompletion || "-",
      cell: ({ row }) => row.original.subUnit || row.original.subCompletion || "-",
      footer: () => "",
    },
    {
      id: "projectName",
      header: "المشروع",
      accessorKey: "projectName",
      cell: ({ row }) => row.original.projectName,
      footer: () => "",
    },
    {
      id: "totalExtractsValue",
      header: "المنصرف(مستخلصات)",
      accessorKey: "totalExtractsValue",
      cell: ({ row }) => (
        <span className="font-medium text-orange-600">
          {formatNumber(row.original.totalExtractsValue)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-orange-600">
          {formatNumber(totals.totalExtractsValue)}
        </div>
      ),
    },
    {
      id: "iron",
      header: "حديد",
      accessorKey: "iron",
      cell: ({ row }) => (
        <span className="font-medium text-gray-600">
          {formatNumber(row.original.iron)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-gray-600">
          {formatNumber(totals.iron)}
        </div>
      ),
    },
    {
      id: "cement",
      header: "اسمنت",
      accessorKey: "cement",
      cell: ({ row }) => (
        <span className="font-medium text-gray-600">
          {formatNumber(row.original.cement)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-gray-600">
          {formatNumber(totals.cement)}
        </div>
      ),
    },
    {
      id: "totalMaterials",
      header: "اجمالي الخامات",
      accessorKey: "totalMaterials",
      cell: ({ row }) => (
        <span className="font-medium text-purple-600">
          {formatNumber(row.original.totalMaterials)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-purple-600">
          {formatNumber(totals.totalMaterials)}
        </div>
      ),
    },
    {
      id: "totalDeductedMaterials",
      header: "اجمالي الخامات المخصمة",
      accessorKey: "totalDeductedMaterials",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.totalDeductedMaterials)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-red-600">
          {formatNumber(totals.totalDeductedMaterials)}
        </div>
      ),
    },
    {
      id: "undeductedMaterials",
      header: "خامات غير مخصمة",
      accessorKey: "undeductedMaterials",
      cell: ({ row }) => (
        <span className="font-medium text-yellow-600">
          {formatNumber(row.original.undeductedMaterials)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-yellow-600">
          {formatNumber(totals.undeductedMaterials)}
        </div>
      ),
    },
    {
      id: "netDisbursed",
      header: "صافي المنصرف",
      accessorKey: "netDisbursed",
      cell: ({ row }) => (
        <span className="font-medium text-green-600">
          {formatNumber(row.original.netDisbursed)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-green-600">
          {formatNumber(totals.netDisbursed)}
        </div>
      ),
    },
    {
      id: "netLastExtractNotDisbursed",
      header: "صافي اخر مستخلص غير منصرف",
      accessorKey: "netLastExtractNotDisbursed",
      cell: ({ row }) => (
        <span className="font-medium text-blue-600">
          {formatNumber(row.original.netLastExtractNotDisbursed)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-blue-600">
          {formatNumber(totals.netLastExtractNotDisbursed)}
        </div>
      ),
    },
    {
      id: "paymentNumber",
      header: "رقم الدفعة",
      accessorKey: "paymentNumber",
      cell: ({ row }) => (
        <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium">
          {row.original.paymentNumber}
        </span>
      ),
      footer: () => "",
    },
    {
      id: "paymentStatus",
      header: "موقف الصرف",
      accessorKey: "paymentStatus",
      cell: ({ row }) => {
        const status = row.original.paymentStatus;
        return (
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              status === "مكتمل"
                ? "bg-green-400/20 text-green-700"
                : "bg-yellow-400/20 text-yellow-700"
            }`}
          >
            {status}
          </span>
        );
      },
            </span>
          );
        },
        footer: () => "",
      },
    ].map((column) => ({
      ...column,
      meta: ["totalExtractsValue", "iron", "cement", "totalMaterials", "totalDeductedMaterials", "undeductedMaterials", "netDisbursed", "netLastExtractNotDisbursed"].includes(column.id)
        ? { filterType: "number" }
        : { filterType: "text" },
    })), []);

  const sourceData = enrichedContracts;
  const filteredData = useMemo(() => {
    const query = globalFilter.trim().toLowerCase();
    const searchedRows = query
      ? sourceData.filter((row) => JSON.stringify(row ?? {}).toLowerCase().includes(query))
      : sourceData;

    if (!columnFilters.length) return searchedRows;
    return searchedRows.filter((row) =>
      columnFilters.every((f) => {
        const val = row[f.id];
        const filterVal = String(f.value ?? "").toLowerCase();
        return String(val ?? "").toLowerCase().includes(filterVal);
      }),
    );
  }, [sourceData, columnFilters, globalFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const pagedData = filteredData.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  useEffect(() => {
    // Register the data and columns when component mounts or data changes
    registerTabData("commitment_payment", filteredData, columns);
    
    // Cleanup function to unregister when component unmounts
    return () => {
      unregisterTabData("commitment_payment");
    };
  }, [filteredData, columns, registerTabData, unregisterTabData]);

  return (
    <section>
      <div className="p-4">
        <h2 className="text-xl text-primary-500 font-bold mb-4">الارتباط والصرف</h2>
      </div>
      <DataTable
        data={pagedData}
        columns={columns}
        loading={isLoading}
        enableFooter={true}
        totalRecords={filteredData.length}
        sorting={sorting}
        onSortingChange={setSorting}
        columnFilters={columnFilters}
        globalFilter={globalFilter}
        onSearch={(value) => { setGlobalFilter(value); setPageIndex(0); }}
        onColumnFiltersChange={(filters) => { setColumnFilters(filters); setPageIndex(0); }}
        pageCount={pageCount}
        pageIndex={pageIndex}
        pageSize={pageSize}
        onPageChange={setPageIndex}
        onPageSizeChange={(size) => { setPageSize(size); setPageIndex(0); }}
      />
    </section>
  );
}
