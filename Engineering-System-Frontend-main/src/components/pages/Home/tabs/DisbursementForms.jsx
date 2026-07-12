import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Loading from "../../../common/Loading/Loading";
import formatNumber from "../../../../utils/formatNumber";
import { getAllContracts } from "../../../../api/contractAPI";
import { getExtractAdvances } from "../../../../api/extractAdvancesApi";
import { useExport } from "../ExportContext";
import DataTable from "../../../common/DataTabel/DataTable";
import ColumnSelector from "../../../common/ColumnSelector/ColumnSelector";
import TableEnterSearch from "./TableEnterSearch";
import { rowMatchesSearch } from "./tableSearchUtils";
import { getVisibleColumnKeys, usePersistentColumnVisibility } from "./useTablePreferences";
import {
  getFirstOrganizationalUnitName,
  getLastOrganizationalUnitName,
} from "../../../../utils/organizationalUnitDisplay";

const EMPTY = "—";

/**
 * @typedef {Object} DisbursementFormRow
 * @property {string} mainOrganizationalUnit
 * @property {string} subOrganizationalUnit
 * @property {string} project
 * @property {number|null} contractValue
 * @property {number|null} lastExtractValue
 * @property {number|null} previousExtractValue
 * @property {number|null} lastExtractNetUnpaid
 * @property {number|null} lastExtractDeductedRaw
 * @property {number|null} lastExtractNetUnpaidNoRaw
 * @property {number|null} availableForDisbursement
 * @property {string} paymentNumberOrStatus
 * @property {string} mainUnit
 * @property {string} subUnit
 * @property {string} notes
 */

/** @type {DisbursementFormRow[]} */
const seedRows = [
  {
    mainOrganizationalUnit: "اللواء 150",
    subOrganizationalUnit: "الكتيبة 577",
    project: "ضاحية ديما",
    contractValue: 12015266,
    lastExtractValue: 12015266,
    previousExtractValue: 10003312,
    lastExtractNetUnpaid: 2011954,
    lastExtractDeductedRaw: 0,
    lastExtractNetUnpaidNoRaw: 2011954,
    availableForDisbursement: 500000000,
    paymentNumberOrStatus: "ختامي",
    mainUnit: "إدارة",
    subUnit: "تامينات",
    notes: "ختم",
  },
  {
    mainOrganizationalUnit: "اللواء 151",
    subOrganizationalUnit: "الكتيبة 578",
    project: "رافيل",
    contractValue: 30000000,
    lastExtractValue: 27000000,
    previousExtractValue: 0,
    lastExtractNetUnpaid: 27000000,
    lastExtractDeductedRaw: 10000000,
    lastExtractNetUnpaidNoRaw: 17000000,
    availableForDisbursement: 500000000,
    paymentNumberOrStatus: "جاري 1",
    mainUnit: "إدارة",
    subUnit: "تامينات",
    notes: "شهادة المركزية\nتكويد",
  },
];

const columns = [
  { key: "mainOrganizationalUnit", header: "الوحدة الرئيسية", filterable: true },
  { key: "subOrganizationalUnit", header: "الوحدة الفرعية", filterable: true },
  { key: "project", header: "المشروع", filterable: true },
  { key: "contractValue", header: "قيمة التعاقد", numeric: true },
  { key: "lastExtractValue", header: "قيمة آخر مستخلص", numeric: true },
  { key: "previousExtractValue", header: "قيمة المستخلص السابق", numeric: true },
  { key: "lastExtractNetUnpaid", header: "صافي آخر مستخلص غير منصرف", numeric: true },
  { key: "lastExtractDeductedRaw", header: "الخامات المخصمة على آخر مستخلص", numeric: true },
  { key: "lastExtractNetUnpaidNoRaw", header: "صافي آخر مستخلص غير منصرف بدون خامات", numeric: true },
  { key: "availableForDisbursement", header: "قيمة المتاح للصرف بالمشروع", numeric: true },
  { key: "paymentNumberOrStatus", header: "رقم الدفعة / حالة التسوية" },
  { key: "mainUnit", header: "التمام الرئيسي", filterable: true },
  { key: "subUnit", header: "التمام الفرعي", filterable: true },
  { key: "notes", header: "الملاحظات", filterable: true, multiline: true },
];

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toNullableNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const extractId = (entity) => entity?._id || entity?.id || entity;
const matchesColumnFilter = (cellValue, filterValue) => {
  const normalizedCell = String(cellValue ?? "").toLowerCase();
  if (Array.isArray(filterValue)) {
    if (filterValue.length === 0) return true;
    return filterValue.some((value) => normalizedCell === String(value ?? "").toLowerCase());
  }
  const normalizedFilter = String(filterValue ?? "").trim().toLowerCase();
  if (!normalizedFilter) return true;
  return normalizedCell.includes(normalizedFilter);
};
export default function DisbursementForms() {
  const { registerTabData, unregisterTabData } = useExport();
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["disbursementFormsContracts"],
    queryFn: () => getAllContracts({ page: 1, limit: 2000 }),
  });

  const { data: extractsRes, isLoading: extractsLoading } = useQuery({
    queryKey: ["disbursementFormsExtracts"],
    queryFn: () => getExtractAdvances({ page: 1, limit: 3000 }),
  });

  const rows = useMemo(() => {
    const contracts = contractsRes?.data || [];
    const extracts = extractsRes?.data || [];

    if (!contracts.length) return seedRows;

    return contracts.map((contract) => {
      const contractId = contract._id;
      const contractExtracts = extracts
        .filter((extract) => extractId(extract.contract) === contractId)
        .sort((a, b) => new Date(b.createdAt || b.receiptDate || 0) - new Date(a.createdAt || a.receiptDate || 0));

      const latestExtract = contractExtracts[0];
      const hasSubCompletion = contract.subCompletion === true;
      const previousExtractValue = toNullableNumber(latestExtract?.previousDisbursed);
      const calculatedLastExtractNetUnpaid = toNullableNumber(latestExtract?.netExtract ?? latestExtract?.extractValue);
      const calculatedLastExtractDeductedRaw = toNullableNumber(latestExtract?.totalDeductedMaterials ?? latestExtract?.deductedMaterials);
      const calculatedLastExtractNetUnpaidNoRaw = latestExtract?.netExtractWithoutMaterials !== undefined
        ? toNullableNumber(latestExtract.netExtractWithoutMaterials)
        : toNullableNumber((calculatedLastExtractNetUnpaid ?? 0) - (calculatedLastExtractDeductedRaw ?? 0));

      return {
        mainOrganizationalUnit: getFirstOrganizationalUnitName(contract.organizationalUnit, ""),
        subOrganizationalUnit: getLastOrganizationalUnitName(contract.organizationalUnit, ""),
        project: contract.project?.name || contract.projectName || latestExtract?.project?.name || "",
        contractValue: toNullableNumber(contract.contractValue),
        lastExtractValue: hasSubCompletion ? toNullableNumber(latestExtract?.extractValue) : null,
        previousExtractValue,
        lastExtractNetUnpaid: hasSubCompletion ? calculatedLastExtractNetUnpaid : null,
        lastExtractDeductedRaw: hasSubCompletion ? calculatedLastExtractDeductedRaw : null,
        lastExtractNetUnpaidNoRaw: hasSubCompletion ? calculatedLastExtractNetUnpaidNoRaw : null,
        availableForDisbursement: hasSubCompletion
          ? toNullableNumber(contract.remainingValue ?? (toNumber(contract.contractValue) - toNumber(contract.totalDisbursed)))
          : null,
        paymentNumberOrStatus: latestExtract?.paymentNumber || latestExtract?.extractType || latestExtract?.status || "",
        mainUnit: contract.mainUnit || latestExtract?.mainUnit || "",
        subUnit: contract.subUnit || latestExtract?.subUnit || "",
        notes: latestExtract?.notes || contract.notes || "",
      };
    });
  }, [contractsRes, extractsRes]);
  const isLoading = contractsLoading || extractsLoading;

  const sourceData = rows;
  const filteredData = useMemo(() => {
    if (!columnFilters.length) return sourceData;
    return sourceData.filter((row) =>
      columnFilters.every((f) => {
        const val = row[f.id];
        return matchesColumnFilter(val, f.value);
      }),
    );
  }, [sourceData, columnFilters]);
  const tableColumns = useMemo(() => columns.map((column) => ({
    accessorKey: column.key,
    header: column.header,
    enableSorting: true,
    meta: { filterType: column.numeric ? "number" : "text" },
    cell: ({ getValue }) => {
      const value = getValue();
      if (column.numeric) return value === null ? EMPTY : formatNumber(value);
      if (column.multiline) return <span className="whitespace-pre-line">{value || EMPTY}</span>;
      return value || EMPTY;
    },
  })), []);

  const { columnVisibility, setColumnVisibility } = usePersistentColumnVisibility({
    tableId: "disbursement_forms",
    columns: tableColumns,
  });

  const visibleColumnKeys = useMemo(() => getVisibleColumnKeys(tableColumns, columnVisibility), [tableColumns, columnVisibility]);

  const searchedData = useMemo(
    () => filteredData.filter((row) => rowMatchesSearch(row, searchTerm, visibleColumnKeys)),
    [filteredData, searchTerm, visibleColumnKeys],
  );

  const pageCount = Math.max(1, Math.ceil(searchedData.length / pageSize));
  const pagedData = searchedData.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  useEffect(() => {
    registerTabData("disbursement_forms", searchedData, columns);
    return () => unregisterTabData("disbursement_forms");
  }, [searchedData]);

  return (
    <section className="p-4" dir="rtl">
      <h2 className="text-xl text-primary-500 font-bold mb-4">استمارات الصرف</h2>
      <TableEnterSearch
        value={searchTerm}
        onChange={(value) => { setSearchTerm(value); setPageIndex(0); }}
        placeholder="بحث..."
      />
      <div className="mb-3 flex justify-end">
        <ColumnSelector
          columns={tableColumns}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          isOpen={isColumnSelectorOpen}
          setIsOpen={setIsColumnSelectorOpen}
          buttonLabel="الاعمدة"
        />
      </div>

      {isLoading ? (
        <Loading />
      ) : (
        <DataTable
          data={pagedData}
          columnFilterMode="dropdown"
        disableServerSuggestions={true}
          filterOptionRows={sourceData}
          columns={tableColumns}
          loading={isLoading}
          pageCount={pageCount}
          totalRecords={searchedData.length}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          onPageChange={setPageIndex}
          onPageSizeChange={(size) => { setPageSize(size); setPageIndex(0); }}
          onSortingChange={setSorting}
          columnFilters={columnFilters}
          onColumnFiltersChange={(filters) => { setColumnFilters(filters); setPageIndex(0); }}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          highlightFirstRow={Boolean(searchTerm)}
          showTableToolbar={false}
        />
      )}
    </section>
  );
}

