import React, { useMemo, useState } from "react";
import DataTable from "../../../common/DataTabel/DataTable";
import { useQuery } from "@tanstack/react-query";
import { getProcurements } from "../../../../api/procurementsAPI";
import { getBillOfQuantities } from "../../../../api/billOfQuantitieAPI";
import formatNumber from "../../../../utils/formatNumber";
import {
  getFirstOrganizationalUnitName,
  getLastOrganizationalUnitName,
} from "../../../../utils/organizationalUnitDisplay";

export default function ProcurementRequests() {
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  // Fetch Procurements
  const { data: procurementsRes, isLoading: procurementsLoading } = useQuery({
    queryKey: ["procurementRequestsTab"],
    queryFn: () => getProcurements({ 
      limit: 1000,
      populate: "company,project,organizationalUnit"
    }),
  });

  // Fetch BOQs
  const { data: boqsRes, isLoading: boqsLoading } = useQuery({
    queryKey: ["boqRequestsTab"],
    queryFn: () => getBillOfQuantities({ 
      limit: 1000,
      populate: "company,project,organizationalUnit"
    }),
  });

  const isLoading = procurementsLoading || boqsLoading;

  // Combine and format both data sources
  const combinedData = useMemo(() => {
    const procurements = procurementsRes?.data || [];
    const boqs = boqsRes?.data || [];

    // Format procurements
    const formattedProcurements = procurements.map((proc) => ({
      _id: proc._id,
      type: "procurement",
      committeeNumber: proc.committeeNumber || "-",
      contractNumber: proc.approvalCode || proc.contractNumber || "-",
      name: proc.name || "-",
      companyName: proc.company?.companyName || proc.companyName || "-",
      projectName: proc.project?.name || proc.projectName || "-",
      value: proc.value || 0,
      mainOrganizationalUnit: getFirstOrganizationalUnitName(proc.organizationalUnit),
      subOrganizationalUnit: getLastOrganizationalUnitName(proc.organizationalUnit),
      mainUnit: proc.mainUnit || "-",
      subUnit: proc.subUnit || "-",
      mainCompletion: null, // Procurements don't have completion status
      subCompletion: null, // Procurements don't have completion status
    }));

    // Format BOQs
    const formattedBOQs = boqs.map((boq) => {
      // Calculate total BOQ value from disciplines
      const totalValue = (boq.disciplines || []).reduce((sum, disc) => sum + (disc.amount || 0), 0);
      
      return {
        _id: boq._id,
        type: "boq",
        committeeNumber: boq.committeeNumber || "-",
        contractNumber: boq.contractNumber || "-",
        name: boq.name || "-",
        companyName: boq.company?.companyName || "-",
        projectName: boq.project?.name || "-",
        value: totalValue,
        mainOrganizationalUnit: getFirstOrganizationalUnitName(boq.organizationalUnit),
        subOrganizationalUnit: getLastOrganizationalUnitName(boq.organizationalUnit),
        mainUnit: boq.mainUnit || "-",
        subUnit: boq.subUnit || "-",
        mainCompletion: boq.mainCompletion || false,
        subCompletion: boq.subCompletion || false,
      };
    });

    // Combine both arrays
    return [...formattedProcurements, ...formattedBOQs];
  }, [procurementsRes, boqsRes]);

  const columns = useMemo(() => [
    {
      id: "committeeNumber",
      header: "رقم اللجنة",
      accessorKey: "committeeNumber",
      cell: ({ row }) => row.original.committeeNumber,
    },
    {
      id: "contractNumber",
      header: "رقم العقد",
      accessorKey: "contractNumber",
      cell: ({ row }) => row.original.contractNumber,
    },
    {
      id: "name",
      header: "اسم المقايسة",
      accessorKey: "name",
      cell: ({ row }) => row.original.name,
    },
    {
      id: "companyName",
      header: "الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => row.original.companyName,
    },
    {
      id: "projectName",
      header: "المشروع",
      accessorKey: "projectName",
      cell: ({ row }) => row.original.projectName,
    },
    {
      id: "value",
      header: "قيمة المقايسة",
      accessorKey: "value",
      cell: ({ row }) => (
        <span className="font-medium text-primary-600">
          {formatNumber(row.original.value)}
        </span>
      ),
      meta: { filterType: "number" },
    },
    {
      id: "mainOrganizationalUnit",
      header: "الوحدة الرئيسية",
      accessorKey: "mainOrganizationalUnit",
      cell: ({ row }) => row.original.mainOrganizationalUnit,
    },
    {
      id: "subOrganizationalUnit",
      header: "الوحدة الفرعية",
      accessorKey: "subOrganizationalUnit",
      cell: ({ row }) => row.original.subOrganizationalUnit,
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || row.mainCompletion || "-",
      cell: ({ row }) => row.original.mainUnit || row.original.mainCompletion || "-",
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || row.subCompletion || "-",
      cell: ({ row }) => row.original.subUnit || row.original.subCompletion || "-",
    },
    {
      id: "mainCompletion",
      header: "اكتمال رئيسي",
      accessorFn: (row) => row.mainCompletion || row.mainUnit || "-",
      cell: ({ row }) => {
        // For procurements, show "-" since they don't have completion status
        if (row.original.type === "procurement") {
          return <span className="text-gray-400">-</span>;
        }
        
        return (
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              row.original.mainCompletion
                ? "bg-green-400/20 text-green-700"
                : "bg-yellow-400/20 text-yellow-700"
            }`}
          >
            {row.original.mainCompletion ? "نعم" : "لا"}
          </span>
        );
      },
    },
    {
      id: "subCompletion",
      header: "اكتمال فرعي",
      accessorFn: (row) => row.subCompletion || row.subUnit || "-",
      cell: ({ row }) => {
        // For procurements, show "-" since they don't have completion status
        if (row.original.type === "procurement") {
          return <span className="text-gray-400">-</span>;
        }
        
        return (
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              row.original.subCompletion
                ? "bg-green-400/20 text-green-700"
                : "bg-yellow-400/20 text-yellow-700"
            }`}
          >
            {row.original.subCompletion ? "نعم" : "لا"}
          </span>
        );
      },
    },
  ].map((column) => ({
    ...column,
    meta: column.meta?.filterType ? column.meta : { filterType: "text" },
  })), []);

  const sourceData = combinedData;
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
        <h2 className="text-xl text-primary-500 font-bold mb-4">المقايسات / طلبات التدبير</h2>
      </div>
      <DataTable
        data={pagedData}
        columns={columns}
        loading={isLoading}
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
