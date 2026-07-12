import React, { useMemo, useState } from "react";
import DataTable from "../../../common/DataTabel/DataTable";
import { useQuery } from "@tanstack/react-query";
import { getExtractAdvances } from "../../../../api/extractAdvancesApi";
import { getAllContracts } from "../../../../api/contractAPI";
import { getBillOfQuantities } from "../../../../api/billOfQuantitieAPI";
import { ThreeDot } from "react-loading-indicators";
import formatNumber from "../../../../utils/formatNumber";
import { getLastOrganizationalUnitName } from "../../../../utils/organizationalUnitDisplay";

export default function Settlements() {
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  // Fetch extract advances
  const { data: extractsRes, isLoading: extractsLoading } = useQuery({
    queryKey: ["extractAdvancesHome"],
    queryFn: () => getExtractAdvances({ page: 1, limit: 1000, populate: "contract,project,company" }),
  });

  // Fetch contracts for additional data
  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["settlementsContracts"],
    queryFn: () => getAllContracts({ 
      page: 1, 
      limit: 1000,
      populate: "billOfQuantities,project,company,organizationalUnit"
    }),
  });

  // Fetch BOQs for completion status
  const { data: boqsRes, isLoading: boqsLoading } = useQuery({
    queryKey: ["settlementsBOQs"],
    queryFn: () => getBillOfQuantities({ page: 1, limit: 1000 }),
  });

  const isLoading = extractsLoading || contractsLoading || boqsLoading;

  const extractAdvances = extractsRes?.data || [];
  const contracts = contractsRes?.data || [];
  const boqs = boqsRes?.data || [];

  // Group extracts by contract to find the latest for each contract
  const processedData = useMemo(() => {
    // Group extracts by contract
    const extractsByContract = {};
    
    extractAdvances.forEach(extract => {
      const contractId = extract.contract?._id || extract.contract;
      if (!contractId) return;
      
      if (!extractsByContract[contractId]) {
        extractsByContract[contractId] = [];
      }
      extractsByContract[contractId].push(extract);
    });

    // For each contract, get the latest extract and calculate values
    const result = [];
    
    Object.keys(extractsByContract).forEach(contractId => {
      const contractExtracts = extractsByContract[contractId];
      
      // Sort extracts by date to find the latest
      const sortedExtracts = [...contractExtracts].sort((a, b) => {
        const dateA = new Date(a.createdAt || a.receiptDate || 0);
        const dateB = new Date(b.createdAt || b.receiptDate || 0);
        return dateB - dateA;
      });
      
      const latestExtract = sortedExtracts[0];
      
      // Find the associated contract
      const contract = contracts.find(c => c._id === contractId);
      
      // Get BOQ for completion status
      const boq = boqs.find(
        (b) =>
          (b._id === contract?.billOfQuantities?._id ||
            b._id === contract?.billOfQuantities) &&
          !b.isDeleted
      );

      // Calculate net last extract not disbursed (صافي اخر مستخلص غير منصرف)
      const netLastExtractNotDisbursed = latestExtract?.extractValue || 0;

      // Calculate materials allocated on last extract (الخامات المخصصة علي اخر مستخلص)
      const materialsAllocatedOnLastExtract = latestExtract?.deductedMaterials || 0;

      // Calculate net last extract without materials (صافي اخر مستخلص غير منصرف بدون خامات)
      const netLastExtractWithoutMaterials = netLastExtractNotDisbursed - materialsAllocatedOnLastExtract;

      // Calculate available for disbursement (قيمة المتاح للصرف بالمشروع)
      const contractValue = contract?.contractValue || latestExtract?.contractValue || 0;
      const totalDisbursed = contract?.totalDisbursed || 0;
      const availableForDisbursement = contractValue - totalDisbursed;

      // Get payment number and settlement status (رقم الدفعة / حالة التسوية)
      const paymentNumber = latestExtract?.paymentNumber || "-";
      
      // Determine settlement status based on extract status
      let settlementStatus = "لم يتم التسوية";
      if (latestExtract?.status === "fulfilled" || latestExtract?.status === "paid") {
        settlementStatus = "تم التسوية";
      } else if (latestExtract?.status === "approved" || latestExtract?.status === "sent_to_brigade") {
        settlementStatus = "جاري التسوية";
      }
      
      const paymentInfo = paymentNumber !== "-" ? `${paymentNumber} / ${settlementStatus}` : settlementStatus;

      const subOrganizationalUnit = getLastOrganizationalUnitName(contract?.organizationalUnit);

      // Get contract/order name (اسم العقد/ امر التوريد)
      const contractName = contract?.contractName || 
                           latestExtract?.contractName || 
                           contract?.name || 
                           "-";

      // Get company name (الشركة)
      const companyName = contract?.company?.companyName || 
                          latestExtract?.companyName || 
                          contract?.companyName || 
                          "-";

      // Get project name (المشروع)
      const projectName = contract?.project?.name || 
                          latestExtract?.projectName || 
                          contract?.projectName || 
                          "-";

      // Get notes (الملاحظات)
      const notes = latestExtract?.notes || contract?.notes || "-";

      result.push({
        _id: latestExtract?._id || contractId,
        committeeNumber: latestExtract?.committeeNumber || contract?.committeeNumber || "-",
        contractName: contractName,
        companyName: companyName,
        subOrganizationalUnit,
        mainUnit: contract?.mainUnit || latestExtract?.mainUnit || "-",
        subUnit: contract?.subUnit || latestExtract?.subUnit || "-",
        projectName: projectName,
        contractValue: contractValue,
        netLastExtractNotDisbursed: netLastExtractNotDisbursed,
        materialsAllocatedOnLastExtract: materialsAllocatedOnLastExtract,
        netLastExtractWithoutMaterials: netLastExtractWithoutMaterials,
        availableForDisbursement: availableForDisbursement,
        paymentInfo: paymentInfo,
        mainCompletion: boq?.mainCompletion || false,
        subCompletion: boq?.subCompletion || false,
        notes: notes,
      });
    });

    return result;
  }, [extractAdvances, contracts, boqs]);

  // Calculate totals
  const totals = useMemo(() => {
    return {
      contractValue: processedData.reduce((sum, item) => sum + (item.contractValue || 0), 0),
      netLastExtractNotDisbursed: processedData.reduce((sum, item) => sum + (item.netLastExtractNotDisbursed || 0), 0),
      materialsAllocatedOnLastExtract: processedData.reduce((sum, item) => sum + (item.materialsAllocatedOnLastExtract || 0), 0),
      netLastExtractWithoutMaterials: processedData.reduce((sum, item) => sum + (item.netLastExtractWithoutMaterials || 0), 0),
      availableForDisbursement: processedData.reduce((sum, item) => sum + (item.availableForDisbursement || 0), 0),
    };
  }, [processedData]);

  const columns = useMemo(() => [
    {
      id: "committeeNumber",
      header: "رقم اللجنة",
      accessorKey: "committeeNumber",
      cell: ({ row }) => row.original.committeeNumber,
      footer: () => "الاجمالي",
    },
    {
      id: "contractName",
      header: "اسم العقد/ امر التوريد",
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
      id: "contractValue",
      header: "قيمة التعاقد",
      accessorKey: "contractValue",
      cell: ({ row }) => (
        <span className="font-medium text-primary-600">
          {formatNumber(row.original.contractValue)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-primary-600">
          {formatNumber(totals.contractValue)}
        </div>
      ),
    },
    {
      id: "netLastExtractNotDisbursed",
      header: "صافي اخر مستخلص غير منصرف",
      accessorKey: "netLastExtractNotDisbursed",
      cell: ({ row }) => (
        <span className="font-medium text-orange-600">
          {formatNumber(row.original.netLastExtractNotDisbursed)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-orange-600">
          {formatNumber(totals.netLastExtractNotDisbursed)}
        </div>
      ),
    },
    {
      id: "materialsAllocatedOnLastExtract",
      header: "الخامات المخصصة علي اخر مستخلص",
      accessorKey: "materialsAllocatedOnLastExtract",
      cell: ({ row }) => (
        <span className="font-medium text-red-600">
          {formatNumber(row.original.materialsAllocatedOnLastExtract)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-red-600">
          {formatNumber(totals.materialsAllocatedOnLastExtract)}
        </div>
      ),
    },
    {
      id: "netLastExtractWithoutMaterials",
      header: "صافي اخر مستخلص غير منصرف بدون خامات",
      accessorKey: "netLastExtractWithoutMaterials",
      cell: ({ row }) => (
        <span className="font-medium text-green-600">
          {formatNumber(row.original.netLastExtractWithoutMaterials)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-green-600">
          {formatNumber(totals.netLastExtractWithoutMaterials)}
        </div>
      ),
    },
    {
      id: "availableForDisbursement",
      header: "قيمة المتاح للصرف بالمشروع",
      accessorKey: "availableForDisbursement",
      cell: ({ row }) => (
        <span className="font-medium text-blue-600">
          {formatNumber(row.original.availableForDisbursement)}
        </span>
      ),
      footer: () => (
        <div className="font-bold text-blue-600">
          {formatNumber(totals.availableForDisbursement)}
        </div>
      ),
    },
    {
      id: "paymentInfo",
      header: "رقم الدفعة / حالة التسوية",
      accessorKey: "paymentInfo",
      cell: ({ row }) => {
        const paymentInfo = row.original.paymentInfo;
        
        // Check if it contains a slash (has payment number and status)
        if (paymentInfo.includes(" / ")) {
          const [paymentNumber, status] = paymentInfo.split(" / ");
          return (
            <div className="flex flex-col items-start gap-1">
              {paymentNumber !== "-" && paymentNumber !== "لم يتم التسوية" && (
                <span className="px-2 py-0.5 bg-gray-100 rounded-full text-xs font-medium">
                  {paymentNumber}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  status === "تم التسوية"
                    ? "bg-green-400/20 text-green-700"
                    : status === "جاري التسوية"
                    ? "bg-blue-400/20 text-blue-700"
                    : "bg-yellow-400/20 text-yellow-700"
                }`}
              >
                {status}
              </span>
            </div>
          );
        } else {
          // Just status without payment number
          return (
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                paymentInfo === "تم التسوية"
                  ? "bg-green-400/20 text-green-700"
                  : paymentInfo === "جاري التسوية"
                  ? "bg-blue-400/20 text-blue-700"
                  : "bg-yellow-400/20 text-yellow-700"
              }`}
            >
              {paymentInfo}
            </span>
          );
        }
      },
      footer: () => "",
    },
    {
      id: "mainCompletion",
      header: "اكتمال رئيسي",
      accessorFn: (row) => row.mainCompletion || row.mainUnit || "-",
      cell: ({ row }) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            row.original.mainCompletion
              ? "bg-green-400/20 text-green-700"
              : "bg-yellow-400/20 text-yellow-700"
          }`}
        >
          {row.original.mainCompletion ? "نعم" : "لا"}
        </span>
      ),
      footer: () => "",
    },
    {
      id: "subCompletion",
      header: "اكتمال فرعي",
      accessorFn: (row) => row.subCompletion || row.subUnit || "-",
      cell: ({ row }) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            row.original.subCompletion
              ? "bg-green-400/20 text-green-700"
              : "bg-yellow-400/20 text-yellow-700"
          }`}
        >
          {row.original.subCompletion ? "نعم" : "لا"}
        </span>
      ),
      footer: () => "",
    },
    {
      id: "notes",
      header: "الملاحظات",
      accessorKey: "notes",
      cell: ({ row }) => (
        <span className="text-gray-600 text-sm max-w-xs truncate" title={row.original.notes}>
          {row.original.notes !== "-" ? row.original.notes : ""}
        </span>
      ),
      footer: () => "",
    },
  ].map((column) => ({
    ...column,
    meta: ["contractValue", "netLastExtractNotDisbursed", "materialsAllocatedOnLastExtract", "netLastExtractWithoutMaterials", "availableForDisbursement"].includes(column.id)
      ? { filterType: "number" }
      : { filterType: "text" },
  })), [totals]);

  const sourceData = processedData;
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

  return (
    <section>
      <div className="p-4">
        <h2 className="text-xl text-primary-500 font-bold mb-4">المستخلصات والتسويات</h2>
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
