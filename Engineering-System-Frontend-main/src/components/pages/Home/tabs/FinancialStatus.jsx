import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import formatNumber from "../../../../utils/formatNumber";
import { getAllContracts } from "../../../../api/contractAPI";
import { getExtractAdvances } from "../../../../api/extractAdvancesApi";
import { getAllPaymentOrders } from "../../../../api/paymentOrder";
import { getProcurements } from "../../../../api/procurementsAPI";
import { useExport } from "../ExportContext";
import DataTable from "../../../common/DataTabel/DataTable";
import ColumnSelector from "../../../common/ColumnSelector/ColumnSelector";
import TableEnterSearch from "./TableEnterSearch";
import { rowMatchesSearch } from "./tableSearchUtils";
import { getVisibleColumnKeys, usePersistentColumnVisibility } from "./useTablePreferences";

const EMPTY_VALUE = "—";
const PAGE_OPTIONS = [5, 10, 25, 50];
const SETTLED_EXTRACT_STATUSES = ["fulfilled", "paid", "done"];
const TABLE_ONE_COLUMNS = [
  { key: "project", header: "المشروع" },
  { key: "consultantReviewValue", header: "قيمة مراجعة الاستشاري", numeric: true },
  { key: "contractValue", header: "قيمة التعاقد", numeric: true },
  { key: "paid", header: "المنصرف", numeric: true },
  { key: "deductedRawMaterials", header: "الخامات المخصمة", numeric: true },
  { key: "remainingRawMaterials", header: "الخامات المتبقية", numeric: true },
  { key: "paidExcludingRaw", header: "المنصرف غير شامل خامات", numeric: true },
  { key: "actualPaid", header: "المنصرف الفعلي", numeric: true },
  { key: "lastExtractNetUnpaid", header: "صافي آخر مستخلص غير منصرف", numeric: true },
  { key: "lastExtractDeductedRaw", header: "الخامات المخصمة على آخر مستخلص", numeric: true },
  { key: "lastExtractNetUnpaidNoRaw", header: "صافي آخر مستخلص بدون خامات", numeric: true },
  { key: "paymentNumberOrStatus", header: "رقم الدفعة / حالة التسوية" },
  { key: "mainUnit", header: "التمام الرئيسي" },
  { key: "subUnit", header: "التمام الفرعي" },
  { key: "mainCompletion", header: "اكتمال رئيسي" },
  { key: "subCompletion", header: "اكتمال فرعي" },
  { key: "notes", header: "الملاحظات" },
];

const TABLE_TWO_COLUMNS = [
  { key: "project", header: "المشروع" },
  { key: "estimateOrProcurementValue", header: "قيمة المقايسة / قيمة طلب التدبير", numeric: true },
  { key: "availableForContract", header: "قيمة المتاح للتعاقد", numeric: true },
  { key: "mainUnit", header: "التمام الرئيسي" },
  { key: "subUnit", header: "التمام الفرعي" },
  { key: "mainCompletion", header: "اكتمال رئيسي" },
  { key: "subCompletion", header: "اكتمال فرعي" },
  { key: "notes", header: "الملاحظات" },
];

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const toOption = (value) => ({ value, label: value });
const hasTruthySubCompletion = (value) => value === true || value === "نعم";
const formatCompletionFlag = (value) => {
  if (value === true || value === "نعم") return "نعم";
  if (value === false || value === "لا") return "لا";
  return EMPTY_VALUE;
};

const isBudgetLinkedPaymentOrder = (paymentOrder) => {
  return Boolean(
    paymentOrder?.isBudgetLinked
    || paymentOrder?.budgetLinked
    || paymentOrder?.linkedToBudget
    || paymentOrder?.managementLinked
    || paymentOrder?.isAdministrationLinked,
  );
};

const extractId = (entity) => entity?._id || entity?.id || entity;

const getProcurementNote = (procurement) => {
  if (procurement?.notes) return procurement.notes;

  const status = procurement?.status;
  if (status === "works_department_review") return "جاري المراجعة بقسم المقايسات";
  if (status === "under_consultant_review") return "جاري المراجعة بالمكتب الاستشاري";
  if (status === "pending_consultant_delivery") return "منتظر التسليم للاستشاري";

  return EMPTY_VALUE;
};

const MultiSelectFilter = ({ label, options, selectedValues, onChange }) => (
  <div className="min-w-48">
    <AppSelect
      isMulti
      closeMenuOnSelect={false}
      hideSelectedOptions={false}
      options={options.map(toOption)}
      value={selectedValues.map(toOption)}
      onChange={(items) => onChange((items || []).map((item) => item.value))}
      placeholder={label}
      label={label}
    />
  </div>
);

const NumberCell = ({ value }) => <span>{value === null || value === undefined ? EMPTY_VALUE : formatNumber(value)}</span>;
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

function DataTableSection({ title, columns, rows, filters, pageSize, setPageSize, isLoading, onFilteredDataChange }) {

  const [pageIndex, setPageIndex] = useState(0);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);

  const sourceData = useMemo(() => {
    return rows.filter((row) => {
      const mainMatch = filters.mainCompletion.length === 0 || filters.mainCompletion.includes(row.mainCompletion);
      const subMatch = filters.subCompletion.length === 0 || filters.subCompletion.includes(row.subCompletion);
      return mainMatch && subMatch;
    });
  }, [rows, filters]);

  const filteredData = useMemo(() => {
    if (!columnFilters.length) return sourceData;
    return sourceData.filter((row) =>
      columnFilters.every((f) => {
        const val = row[f.id];
        return matchesColumnFilter(val, f.value);
      }),
    );
  }, [sourceData, columnFilters]);

  const tableColumns = useMemo(() => columns.map((col) => ({
    accessorKey: col.key,
    header: col.header,
    meta: { filterType: col.numeric ? "number" : "text" },
    cell: ({ getValue }) => col.numeric ? <NumberCell value={getValue()} /> : (getValue() || EMPTY_VALUE),
  })), [columns]);

  const { columnVisibility, setColumnVisibility } = usePersistentColumnVisibility({
    tableId: title === "جدول المستخلصات والتعاقدات" ? "financial_status_extracts_contracts" : "financial_status_boqs_available",
    columns: tableColumns,
  });
  const visibleColumnKeys = useMemo(() => getVisibleColumnKeys(tableColumns, columnVisibility), [tableColumns, columnVisibility]);

  const searchedData = useMemo(
    () => filteredData.filter((row) => rowMatchesSearch(row, searchTerm, visibleColumnKeys)),
    [filteredData, searchTerm, visibleColumnKeys],
  );

  useEffect(() => {
    onFilteredDataChange(searchedData);
  }, [searchedData, onFilteredDataChange]);
  const pageCount = Math.max(1, Math.ceil(searchedData.length / pageSize));
  const pagedData = searchedData.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
      <h3 className="text-lg text-primary-500 font-bold mb-4">{title}</h3>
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

      <DataTable
        data={pagedData}
        columns={tableColumns}
        columnFilterMode="dropdown"
        disableServerSuggestions={true}
        filterOptionRows={sourceData}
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
    </div>
  );
}

export default function FinancialStatus() {
  const { registerTabData, unregisterTabData } = useExport();
  const [tableOneFilters] = useState({ mainCompletion: [], subCompletion: [] });
  const [tableTwoFilters] = useState({ mainCompletion: [], subCompletion: [] });
  const [tableOnePageSize, setTableOnePageSize] = useState(10);
  const [tableTwoPageSize, setTableTwoPageSize] = useState(10);
  const [tableOneFilteredRows, setTableOneFilteredRows] = useState([]);
  const [tableTwoFilteredRows, setTableTwoFilteredRows] = useState([]);

  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["financialStatusContracts"],
    queryFn: () => getAllContracts({ page: 1, limit: 1000, populate: "project,billOfQuantities,organizationalUnit" }),
  });

  const { data: extractsRes, isLoading: extractsLoading } = useQuery({
    queryKey: ["financialStatusExtracts"],
    queryFn: () => getExtractAdvances({ page: 1, limit: 3000, populate: "contract,project" }),
  });

  const { data: paymentOrdersRes, isLoading: paymentOrdersLoading } = useQuery({
    queryKey: ["financialStatusPaymentOrders"],
    queryFn: () => getAllPaymentOrders({ page: 1, limit: 3000 }),
  });

  const { data: procurementsRes, isLoading: procurementsLoading } = useQuery({
    queryKey: ["financialStatusProcurements"],
    queryFn: () => getProcurements({ page: 1, limit: 1000 }),
  });

  const contracts = useMemo(() => contractsRes?.data || [], [contractsRes]);
  const extracts = useMemo(() => extractsRes?.data || [], [extractsRes]);
  const paymentOrders = useMemo(() => paymentOrdersRes || [], [paymentOrdersRes]);
  const procurements = useMemo(() => procurementsRes?.data || [], [procurementsRes]);

  const tableOneRows = useMemo(() => {
    return contracts.map((contract) => {
      const contractId = contract._id;
      const contractExtracts = extracts.filter((extract) => extractId(extract.contract) === contractId);
      const contractPaymentOrders = paymentOrders.filter((paymentOrder) => extractId(paymentOrder.contract) === contractId);
      const budgetLinkedPaymentOrders = contractPaymentOrders.filter(isBudgetLinkedPaymentOrder);

      const totalExtractsValue = contractExtracts.reduce((sum, extract) => sum + toNumber(extract.extractValue), 0);
      const totalPaymentOrderValue = contractPaymentOrders.reduce((sum, paymentOrder) => sum + toNumber(paymentOrder.amount), 0);
      const totalPaid = totalExtractsValue + totalPaymentOrderValue;

      const deductedRawMaterials = contractExtracts.reduce((sum, extract) => sum + toNumber(extract.deductedMaterials), 0);
      const remainingRawMaterials = toNumber(contract.totalUnsettledMaterials);

      const sortedByDate = [...contractExtracts].sort((a, b) => {
        const dateA = new Date(a.createdAt || a.receiptDate || 0);
        const dateB = new Date(b.createdAt || b.receiptDate || 0);
        return dateB - dateA;
      });

      const latestUnpaidExtract = sortedByDate.find((extract) => !SETTLED_EXTRACT_STATUSES.includes(extract.status));
      const latestExtract = sortedByDate[0];

      const lastExtractNetUnpaid = toNumber(latestUnpaidExtract?.netExtract) || toNumber(latestUnpaidExtract?.extractValue);
      const lastExtractDeductedRaw = toNumber(latestUnpaidExtract?.deductedMaterials);

      const budgetLinkedFormsValue = budgetLinkedPaymentOrders.reduce((sum, paymentOrder) => sum + toNumber(paymentOrder.amount), 0);
      const budgetLinkedDeductedRaw = contractExtracts
        .filter((extract) => Boolean(extract.isBudgetLinked || extract.budgetLinked || extract.linkedToBudget))
        .reduce((sum, extract) => sum + toNumber(extract.deductedMaterials), 0);

      const mainUnit = contract.mainUnit || EMPTY_VALUE;
      const subUnit = contract.subUnit || EMPTY_VALUE;
      const mainCompletion = formatCompletionFlag(contract.mainCompletion);
      const rawSubCompletion = contract.subCompletion;
      const subCompletion = formatCompletionFlag(contract.subCompletion);
      const hasSubCompletion = hasTruthySubCompletion(rawSubCompletion);

      const paidExcludingRawNormal = totalPaid - deductedRawMaterials;
      const isAdministration = mainUnit === "إدارة";
      const calculatedPaidExcludingRaw = isAdministration ? budgetLinkedFormsValue || paidExcludingRawNormal : paidExcludingRawNormal;
      const paidExcludingRaw = hasSubCompletion ? calculatedPaidExcludingRaw : null;
      const actualPaid = hasSubCompletion ? calculatedPaidExcludingRaw : null;
      const finalLastExtractDeductedRaw = isAdministration ? budgetLinkedDeductedRaw || lastExtractDeductedRaw : lastExtractDeductedRaw;
      const guardedTotalPaid = hasSubCompletion ? totalPaid : null;
      const guardedLastExtractNetUnpaid = hasSubCompletion ? lastExtractNetUnpaid : null;
      const lastExtractNetUnpaidNoRaw = hasSubCompletion ? lastExtractNetUnpaid - finalLastExtractDeductedRaw : null;

      return {
        project: contract.project?.name || contract.projectName || EMPTY_VALUE,
        consultantReviewValue: toNumber(contract.consultantValue) || toNumber(contract.billOfQuantities?.consultantValue),
        contractValue: toNumber(contract.contractValue),
        paid: guardedTotalPaid,
        deductedRawMaterials,
        remainingRawMaterials,
        paidExcludingRaw,
        actualPaid,
        lastExtractNetUnpaid: guardedLastExtractNetUnpaid,
        lastExtractDeductedRaw: finalLastExtractDeductedRaw,
        lastExtractNetUnpaidNoRaw,
        paymentNumberOrStatus: latestExtract?.paymentNumber || latestExtract?.status || EMPTY_VALUE,
        mainUnit,
        subUnit,
        mainCompletion,
        subCompletion,
        notes: contract.notes || EMPTY_VALUE,
      };
    });
  }, [contracts, extracts, paymentOrders]);

  const tableTwoRows = useMemo(() => {
    return procurements.map((procurement) => ({
      project: procurement.project?.name || procurement.projectName || procurement.name || EMPTY_VALUE,
      estimateOrProcurementValue: procurement.value == null ? null : toNumber(procurement.value),
      availableForContract: procurement.availableForContractValue == null ? null : toNumber(procurement.availableForContractValue),
      mainUnit: procurement.mainUnit || EMPTY_VALUE,
      subUnit: procurement.subUnit || EMPTY_VALUE,
      mainCompletion: formatCompletionFlag(procurement.mainCompletion),
      subCompletion: formatCompletionFlag(procurement.subCompletion),
      notes: getProcurementNote(procurement),
    }));
  }, [procurements]);

  const isTableOneLoading = contractsLoading || extractsLoading || paymentOrdersLoading;
  const isTableTwoLoading = procurementsLoading;

  useEffect(() => {
    const firstSectionRows = tableOneFilteredRows.map((row) => ({ section: "جدول المستخلصات والتعاقدات", ...row }));
    const secondSectionRows = tableTwoFilteredRows.map((row) => ({ section: "جدول المقايسات والمتاح للتعاقد", ...row }));
    const exportColumns = [
      { accessorKey: "section", header: "الجدول" },
      ...TABLE_ONE_COLUMNS.map((column) => ({ accessorKey: column.key, header: column.header })),
      ...TABLE_TWO_COLUMNS
        .filter((column) => !TABLE_ONE_COLUMNS.some((tableOneColumn) => tableOneColumn.key === column.key))
        .map((column) => ({ accessorKey: column.key, header: column.header })),
    ];

    registerTabData("financial_status", [...firstSectionRows, ...secondSectionRows], exportColumns);
    return () => unregisterTabData("financial_status");
  }, [tableOneFilteredRows, tableTwoFilteredRows]);

  return (
    <section className="p-4" dir="rtl">
      <h2 className="text-xl text-primary-500 font-bold mb-4">الموقف المالي</h2>
      <DataTableSection
        title="جدول المستخلصات والتعاقدات"
        columns={TABLE_ONE_COLUMNS}
        rows={tableOneRows}
        filters={tableOneFilters}
        pageSize={tableOnePageSize}
        setPageSize={setTableOnePageSize}
        isLoading={isTableOneLoading}
        onFilteredDataChange={setTableOneFilteredRows}
      />
      <DataTableSection
        title="جدول المقايسات والمتاح للتعاقد"
        columns={TABLE_TWO_COLUMNS}
        rows={tableTwoRows}
        filters={tableTwoFilters}
        pageSize={tableTwoPageSize}
        setPageSize={setTableTwoPageSize}
        isLoading={isTableTwoLoading}
        onFilteredDataChange={setTableTwoFilteredRows}
      />
    </section>
  );
}

