import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAllContracts } from "../../../../api/contractAPI";
import { getProcurements } from "../../../../api/procurementsAPI";
import { ThreeDot } from "react-loading-indicators";
import DataTable from "../../../common/DataTabel/DataTable";
import {
  getFirstOrganizationalUnitName,
  getLastOrganizationalUnitName,
} from "../../../../utils/organizationalUnitDisplay";

export default function ContractsSupplyOrders() {
  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["contractsHome"],
    queryFn: () => getAllContracts({ page: 1, limit: 1000 }),
  });

  const { data: procurementsRes, isLoading: procurementsLoading } = useQuery({
    queryKey: ["procurementsHome"],
    queryFn: () => getProcurements({ page: 1, limit: 1000 }),
  });

  const contracts = contractsRes?.data || [];
  const procurements = procurementsRes?.data || [];

  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");

  // Combine contracts and procurements into a single data array
  const combinedData = useMemo(() => {
    const contractData = contracts.map((contract) => ({
      ...contract,
      type: "contract",
      approvalCode: contract.contractNumber,
      value: contract.contractValue,
      mainOrganizationalUnit: getFirstOrganizationalUnitName(contract.organizationalUnit),
      subOrganizationalUnit: getLastOrganizationalUnitName(contract.organizationalUnit),
    }));

    const procurementData = procurements.map((procurement) => ({
      ...procurement,
      type: "procurement",
      mainOrganizationalUnit: getFirstOrganizationalUnitName(procurement.organizationalUnit),
      subOrganizationalUnit: getLastOrganizationalUnitName(procurement.organizationalUnit),
    }));

    return [...contractData, ...procurementData];
  }, [contracts, procurements]);

  const columns = useMemo(() => [
    {
      id: "committeeNumber",
      header: "رقم اللجنة",
      accessorKey: "committeeNumber",
      cell: ({ row }) => row.original.committeeNumber || '-'
    },
    {
      id: "approvalCode",
      header: "رقم العقد",
      accessorKey: "approvalCode",
      cell: ({ row }) => row.original.approvalCode || '-'
    },
    {
      id: "name",
      header: "اسم العقد / أمر التوريد",
      accessorKey: "name",
      cell: ({ row }) => {
        const item = row.original;
        if (item.type === 'contract') {
          return item.contractName || item.contractNumber || '-';
        } else {
          return item.name || item.approvalCode || '-';
        }
      }
    },
    {
      id: "companyName",
      header: "الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => row.original.companyName || '-'
    },
    {
      id: "companyNumber",
      header: "رقم السجل",
      accessorKey: "companyNumber",
      cell: ({ row }) => row.original.companyNumber || '-'
    },
    {
      id: "mainOrganizationalUnit",
      header: "الوحدة الرئيسية",
      accessorKey: "mainOrganizationalUnit",
      cell: ({ row }) => row.original.mainOrganizationalUnit || '-'
    },
    {
      id: "subOrganizationalUnit",
      header: "الوحدة الفرعية",
      accessorKey: "subOrganizationalUnit",
      cell: ({ row }) => row.original.subOrganizationalUnit || '-'
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || row.mainCompletion || "-",
      cell: ({ row }) => row.original.mainUnit || row.original.mainCompletion || '-'
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || row.subCompletion || "-",
      cell: ({ row }) => row.original.subUnit || row.original.subCompletion || '-'
    },
    {
      id: "projectName",
      header: "المشروع",
      accessorKey: "projectName",
      cell: ({ row }) => row.original.projectName || '-'
    },
    {
      id: "value",
      header: "قيمة التعاقد",
      accessorKey: "value",
      cell: ({ row }) => (row.original.value || 0).toLocaleString(),
      meta: { filterType: "number" },
    }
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

  if (contractsLoading || procurementsLoading) {
    return (
      <div className="h-64 flex justify-center items-center">
        <ThreeDot
          variant="brick-stack"
          color="var(--color-primary-600)"
          size="small"
          text="جاري التحميل ..."
          textColor="var(--color-primary-600)"
        />
      </div>
    );
  }

  return (
    <section>
      <div className="p-4">
        <h2 className="text-xl text-primary-500 font-bold mb-4">العقود / أوامر التوريد</h2>
      </div>
      <DataTable
        data={pagedData}
        columns={columns}
        loading={contractsLoading || procurementsLoading}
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
