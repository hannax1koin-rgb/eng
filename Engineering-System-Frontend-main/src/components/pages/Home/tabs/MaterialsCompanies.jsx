import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMaterialTransactions } from "../../../../api/materialsAPI";
import { getAllContracts } from "../../../../api/contractAPI";
import { getExtractAdvances } from "../../../../api/extractAdvancesApi";
import Modal from "../../../ui/Modal/Modal";
import Button from "../../../ui/Button/Button";
import { FaTimes } from "react-icons/fa";
import { ThreeDot } from "react-loading-indicators";
import formatNumber from "../../../../utils/formatNumber";
import DataTable from "../../../common/DataTabel/DataTable";
import ColumnSelector from "../../../common/ColumnSelector/ColumnSelector";
import { useExport } from "../ExportContext";
import TableEnterSearch from "./TableEnterSearch";
import { rowMatchesSearch } from "./tableSearchUtils";
import { getVisibleColumnKeys, usePersistentColumnVisibility } from "./useTablePreferences";

const SETTLED_EXTRACT_STATUSES = ["fulfilled", "paid", "sentToAdmin", "SENT"];

const resolveContractNumber = (...sources) => {
  for (const source of sources) {
    if (!source) continue;
    if (typeof source === "string") continue;
    if (source.contractNumber) return source.contractNumber;
    if (source.number) return source.number;
    if (source.code) return source.code;
  }
  return "-";
};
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

export default function MaterialsProjects() {
  const { registerTabData, unregisterTabData } = useExport();
  const [selectedContract, setSelectedContract] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  // ??? ????? ???????
  const { data: transactionsRes, isLoading: transactionsLoading } = useQuery({
    queryKey: ["materialsTransactions"],
    queryFn: () =>
      getMaterialTransactions({
        limit: 10000,
        populate: "company,project,contractAllocations.contract",
      }),
  });

  // ??? ??????
  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ["allContractsMaterials"],
    queryFn: () =>
      getAllContracts({
        limit: 5000,
        populate: "company,project",
      }),
  });

  // ??? ??????????
  const { data: extractsRes, isLoading: extractsLoading } = useQuery({
    queryKey: ["allExtractsMaterials"],
    queryFn: () =>
      getExtractAdvances({
        limit: 5000,
        populate: "contract,materials",
      }),
  });

  const isLoading = transactionsLoading || contractsLoading || extractsLoading;

  // ?????? ??? ???????? ??????? (?? ?????)
  const detailedData = useMemo(() => {
    const transactions = transactionsRes?.data || [];
    const contracts = contractsRes?.data || [];
    const extracts = extractsRes?.data || [];

    if (!transactions.length) return [];

    // ????? ?????? ??????
    const contractsMap = {};
    contracts.forEach((c) => {
      contractsMap[c._id] = c;
      if (c.contractNumber) contractsMap[c.contractNumber] = c;
    });

    // ????? ?????????? ??????? ??? ?????
    const extractsByContract = {};
    extracts.forEach((ex) => {
      const isDisbursed = SETTLED_EXTRACT_STATUSES.includes(ex.status);
      if (!isDisbursed) return;
      const contractId = ex.contract?._id || ex.contract;
      if (!contractId) return;
      if (!extractsByContract[contractId]) extractsByContract[contractId] = [];
      extractsByContract[contractId].push(ex);
    });

    const groups = [];

    transactions.forEach((trans) => {
      const projectName = trans.project?.name || trans.projectName || "??? ????";
      const materialType = trans.materialType || "----";
      const allocations = trans.contractAllocations || [];

      if (!allocations.length) {
        // ???? ?????? ???? ???????
        return;
      }

      allocations.forEach((alloc) => {
        const contract = alloc.contract || {};
        const contractId = contract._id || alloc.contract;
        const fallbackContract = contractId ? contractsMap[contractId] : null;
        const contractNumber = resolveContractNumber(contract, fallbackContract);

        let companyName = "??? ????";
        if (contract.company?.companyName) {
          companyName = contract.company.companyName;
        } else if (contractId && contractsMap[contractId]?.company?.companyName) {
          companyName = contractsMap[contractId].company.companyName;
        } else if (trans.company?.companyName) {
          companyName = trans.company.companyName;
        } else if (trans.companyName) {
          companyName = trans.companyName;
        }

        // ????? ?????? ???? ??? ??? ???? ?????
        if (companyName === "??? ????") return;

        const allocatedQty = alloc.allocatedQuantity || alloc.quantity || 0;
        const allocatedValue = alloc.value || allocatedQty * (alloc.unitPrice || 0) || 0;

        // ???? ??????? ???????? ?? ??????????
        let deductedQty = 0;
        let deductedValue = 0;

        if (contractId && extractsByContract[contractId]) {
          extractsByContract[contractId].forEach((extract) => {
            if (Array.isArray(extract.materials)) {
              extract.materials.forEach((mat) => {
                const materialMatches =
                  (mat.materialId && mat.materialId === trans.materialId) ||
                  mat.materialName?.includes(materialType) ||
                  mat.category === materialType;

                if (materialMatches) {
                  const qty = mat.currentDeductionQuantity || 0;
                  const price = mat.contractAllocation || 0;
                  deductedQty += qty;
                  deductedValue += qty * price;
                }
              });
            }
          });
        }

        const remainingQty = allocatedQty - deductedQty;
        const remainingValue = allocatedValue - deductedValue;

        let totalUnpaid = 0;
        if (contractId && contractsMap[contractId]) {
          const fullContract = contractsMap[contractId];
          const contractValue = fullContract.contractValue || 0;
          const contractExtracts = extractsByContract[contractId] || [];
          const paidAmount = contractExtracts.reduce(
            (sum, ex) => sum + (ex.extractValue || 0),
            0
          );
          totalUnpaid = contractValue - paidAmount;
        }

        const contractValue =
          fallbackContract?.contractValue ||
          contract?.contractValue ||
          contract?.managementValue ||
          contract?.consultantValue ||
          allocatedValue;
        const paidAmount = (extractsByContract[contractId] || []).reduce(
          (sum, ex) => sum + (ex.extractValue || 0),
          0
        );

        groups.push({
          companyName,
          projectName,
          materialType,
          contractNumber,
          contractId,
          disbursedQuantity: allocatedQty,
          totalDisbursed: allocatedValue,
          deductedQuantity: deductedQty,
          totalDeducted: deductedValue,
          remainingQuantity: remainingQty,
          totalRemaining: remainingValue,
          totalUnpaidContracts: totalUnpaid,
          contractDetails: [
            {
              contractNumber,
              contractName:
                contract?.contractName ||
                contract?.name ||
                fallbackContract?.contractName ||
                fallbackContract?.name ||
                "-",
              contractValue,
              paidAmount,
              deductedMaterials: deductedValue,
              remainingAmount: contractValue - paidAmount,
            },
          ],
        });
      });
    });

    // ????? ???????? ??? ?????? ?? ??????? ?? ?????? ?? ?????
    groups.sort((a, b) => {
      if (a.companyName !== b.companyName) return a.companyName.localeCompare(b.companyName, "ar");
      if (a.projectName !== b.projectName) return a.projectName.localeCompare(b.projectName, "ar");
      if (a.materialType !== b.materialType) return a.materialType.localeCompare(b.materialType, "ar");
      return (a.contractNumber || "").localeCompare(b.contractNumber || "", "ar");
    });

    return groups;
  }, [transactionsRes, contractsRes, extractsRes]);

  const sourceData = detailedData;
  const filteredData = useMemo(() => {
    if (!columnFilters.length) return sourceData;
    return sourceData.filter((row) => columnFilters.every((f) => {
      const val = row[f.id];
      return matchesColumnFilter(val, f.value);
    }));
  }, [sourceData, columnFilters]);

  const handleCellClick = (item, columnId) => {
    if (["totalDeducted", "totalUnpaidContracts"].includes(columnId)) {
      setSelectedContract(item);
      setShowModal(true);
    }
  };

  const tableColumns = useMemo(() => ([
    { accessorKey: "companyName", header: "??????", meta: { filterType: "text" } },
    { accessorKey: "projectName", header: "???????", meta: { filterType: "text" } },
    { accessorKey: "materialType", header: "??? ?????", meta: { filterType: "text" } },
    { accessorKey: "contractNumber", header: "??? ?????", meta: { filterType: "text" } },
    { accessorKey: "disbursedQuantity", header: "???? ??????? ?????", meta: { filterType: "number" }, cell: ({ getValue }) => formatNumber(getValue()) },
    { accessorKey: "totalDisbursed", header: "?????? ??????? ?????", meta: { filterType: "number" }, cell: ({ getValue }) => formatNumber(getValue()) },
    { accessorKey: "deductedQuantity", header: "???? ?????? ?????", meta: { filterType: "number" }, cell: ({ getValue }) => formatNumber(getValue()) },
    { accessorKey: "totalDeducted", header: "?????? ?????? ?????", meta: { filterType: "number" }, cell: ({ row, getValue }) => <span className="cursor-pointer hover:underline" onClick={() => handleCellClick(row.original, "totalDeducted")}>{formatNumber(getValue())}</span> },
    { accessorKey: "remainingQuantity", header: "?????? ???????? ?????", meta: { filterType: "number" }, cell: ({ getValue }) => formatNumber(getValue()) },
    { accessorKey: "totalRemaining", header: "?????? ??????? ?????", meta: { filterType: "number" }, cell: ({ getValue }) => formatNumber(getValue()) },
    { accessorKey: "totalUnpaidContracts", header: "?????? ??????? ??? ?????? ??????", meta: { filterType: "number" }, cell: ({ row, getValue }) => <span className="cursor-pointer hover:underline" onClick={() => handleCellClick(row.original, "totalUnpaidContracts")}>{formatNumber(getValue())}</span> },
  ]), []);

  const { columnVisibility, setColumnVisibility } = usePersistentColumnVisibility({
    tableId: "materials_companies",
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
    registerTabData("materials_companies", searchedData, tableColumns);
    return () => unregisterTabData("materials_companies");
  }, [searchedData]);

  if (detailedData.length === 0 && !isLoading) {
    return (
      <section>
        <div className="p-4">
          <h2 className="text-xl text-primary-500 font-bold mb-4">
            ???? ??????? ?????
          </h2>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center m-4">
          <p className="text-yellow-700 mb-2">?? ???? ?????? ?????</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="p-4">
        <h2 className="text-xl text-primary-500 font-bold mb-4">
          ???? ??????? ?????
        </h2>
        <TableEnterSearch
          value={searchTerm}
          onChange={(value) => { setSearchTerm(value); setPageIndex(0); }}
          placeholder="???..."
        />
      </div>
      <div className="px-4 pb-2 flex justify-end">
        <ColumnSelector
          columns={tableColumns}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          isOpen={isColumnSelectorOpen}
          setIsOpen={setIsColumnSelectorOpen}
          buttonLabel="???????"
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

      {/* ????? ?????? ????? */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setSelectedContract(null);
        }}
        title="?????? ?????"
        size="lg"
      >
        <div className="p-6">
          {selectedContract && (
            <>
              <div className="mb-6 grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                <div>
                  <p className="text-sm text-gray-500">??????</p>
                  <p className="font-bold">{selectedContract.companyName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">???????</p>
                  <p className="font-bold">{selectedContract.projectName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">??? ?????</p>
                  <p className="font-bold">{selectedContract.materialType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">??? ?????</p>
                  <p className="font-bold">{selectedContract.contractNumber}</p>
                </div>
              </div>

              <div className="overflow-auto bg-white rounded shadow-sm">
                <table className="w-full min-w-max text-sm">
                  <thead>
                    <tr>
                      <th className="px-3 py-2 border text-center bg-primary-50">??? ?????</th>
                      <th className="px-3 py-2 border text-center bg-primary-50">??? ?????</th>
                      <th className="px-3 py-2 border text-center bg-primary-50">???? ?????</th>
                      <th className="px-3 py-2 border text-center bg-primary-50">?????? ???????</th>
                      <th className="px-3 py-2 border text-center bg-primary-50">??????? ????????</th>
                      <th className="px-3 py-2 border text-center bg-primary-50">???????</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedContract.contractDetails || []).map((detail, index) => (
                      <tr key={`${detail.contractNumber}-${index}`} className="odd:bg-white even:bg-primary-50/20">
                        <td className="px-3 py-2 border text-center">{detail.contractNumber}</td>
                        <td className="px-3 py-2 border text-center">{detail.contractName}</td>
                        <td className="px-3 py-2 border text-center">{formatNumber(detail.contractValue)}</td>
                        <td className="px-3 py-2 border text-center">{formatNumber(detail.paidAmount)}</td>
                        <td className="px-3 py-2 border text-center">{formatNumber(detail.deductedMaterials)}</td>
                        <td className="px-3 py-2 border text-center">{formatNumber(detail.remainingAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  variant="secondary"
                  icon={<FaTimes />}
                  onClick={() => {
                    setShowModal(false);
                    setSelectedContract(null);
                  }}
                >
                  ?????
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </section>
  );
}

