import React, { useState, useMemo, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload, Send, Download, Database, Eye, EyeOff, Save, FileDown } from "lucide-react";
import toast from "react-hot-toast";
import { exportDataTransfer, previewDataTransfer, importDataTransfer } from "../../../api/dataTransferAPI";
import { getUnitsTree } from "../../../api/organizationUnitsAPI";
import { flattenOrgUnits } from "../../../utils/resolveUserOrgUnits";
import { getBillOfQuantities } from "../../../api/billOfQuantitieAPI";
import { getProcurements } from "../../../api/procurementsAPI";
import { getSubprocurements } from "../../../api/subprocurementsAPI";
import { getAuthorizations } from "../../../api/authorizationAPI";
import { getExtractAdvances } from "../../../api/extractAdvancesApi";
import DataTable from "../../common/DataTabel/DataTable";
import AppSelect from "../../ui/AppSelect/AppSelect";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import { translateError } from "../../../utils/errorTranslator";

const MAIN_TABS = [
  { id: "send", label: "تحميل" },
  { id: "send-with-file", label: "إرسال" },
  { id: "receive", label: "استقبال" },
];

const SEND_SUB_TABS = [
  { id: "estimates", label: "مقايسات/طلبات تدبير" },
  { id: "memos", label: "مذكرات خفض/رفع" },
  { id: "disbursement", label: "استمارات الصرف" },
  { id: "protocols", label: "تفاويض" },
];

const RECEIVE_SUB_TABS = [
  { id: "completed-estimates", label: "تمام مقايسات/طلبات تدبير" },
  { id: "completed-disbursement", label: "تمام استمارات الصرف" },
  { id: "fulfillment", label: "الاستيفاء" },
  { id: "data", label: "البيانات" },
];

const SUB_TAB_COLUMNS = {
  estimates: [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "committeeNum", header: "رقم المقايسة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "name", header: "اسم المقايسة", accessorKey: "name", meta: { filterType: "text" } },
    { id: "company", header: "الشركة", accessorKey: "company", meta: { filterType: "text" } },
    { id: "value", header: "القيمة", accessorKey: "value", meta: { filterType: "text" } },
    { id: "date", header: "التاريخ", accessorKey: "date", meta: { filterType: "text" } },
    { id: "status", header: "الحالة", accessorKey: "status", meta: { filterType: "text" } },
  ],
  memos: [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "memoNum", header: "رقم المذكرة", accessorKey: "memoNum", meta: { filterType: "text" } },
    { id: "type", header: "النوع", accessorKey: "type", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "amount", header: "المبلغ", accessorKey: "amount", meta: { filterType: "text" } },
    { id: "date", header: "التاريخ", accessorKey: "date", meta: { filterType: "text" } },
    { id: "notes", header: "ملاحظات", accessorKey: "notes", meta: { filterType: "text" } },
  ],
  disbursement: [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد", accessorKey: "contractName", meta: { filterType: "text" } },
    { id: "companyName", header: "اسم الشركة", accessorKey: "companyName", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "extractType", header: "النوع", accessorKey: "extractType", meta: { filterType: "text" } },
    { id: "amount", header: "القيمة", accessorKey: "amount", meta: { filterType: "text" } },
    { id: "date", header: "التاريخ", accessorKey: "date", meta: { filterType: "text" } },
  ],
  protocols: [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "protocolNum", header: "رقم التفويض", accessorKey: "protocolNum", meta: { filterType: "text" } },
    { id: "entity", header: "الجهة", accessorKey: "entity", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "materialType", header: "نوع الخامة", accessorKey: "materialType", meta: { filterType: "text" } },
    { id: "quantity", header: "الكمية", accessorKey: "quantity", meta: { filterType: "text" } },
    { id: "date", header: "التاريخ", accessorKey: "date", meta: { filterType: "text" } },
  ],
  "completed-estimates": [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "committeeNum", header: "رقم المقايسة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "name", header: "اسم المقايسة", accessorKey: "name", meta: { filterType: "text" } },
    { id: "value", header: "قيمة المقايسة", accessorKey: "value", meta: { filterType: "text" } },
    { id: "disbursementStatus", header: "تمام استمارة الصرف", accessorKey: "disbursementStatus", meta: { filterType: "text" } },
    { id: "notes", header: "ملاحظات", accessorKey: "notes", meta: { filterType: "text" } },
  ],
  "completed-disbursement": [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "committeeNum", header: "رقم المقايسة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "name", header: "اسم المقايسة", accessorKey: "name", meta: { filterType: "text" } },
    { id: "value", header: "قيمة المقايسة", accessorKey: "value", meta: { filterType: "text" } },
    { id: "disbursementStatus", header: "تمام استمارة الصرف", accessorKey: "disbursementStatus", meta: { filterType: "text" } },
    { id: "notes", header: "ملاحظات", accessorKey: "notes", meta: { filterType: "text" } },
  ],
  fulfillment: [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "committeeNum", header: "رقم المقايسة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "name", header: "اسم المقايسة", accessorKey: "name", meta: { filterType: "text" } },
    { id: "value", header: "قيمة المقايسة", accessorKey: "value", meta: { filterType: "text" } },
    { id: "fulfillmentDate", header: "تاريخ الاستيفاء", accessorKey: "fulfillmentDate", meta: { filterType: "text" } },
    { id: "notes", header: "ملاحظات", accessorKey: "notes", meta: { filterType: "text" } },
  ],
  data: [
    { id: "num", header: "م", accessorKey: "index", meta: { filterType: "text" } },
    { id: "committeeNum", header: "رقم المقايسة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "projectName", header: "اسم المشروع", accessorKey: "projectName", meta: { filterType: "text" } },
    { id: "name", header: "اسم المقايسة", accessorKey: "name", meta: { filterType: "text" } },
    { id: "value", header: "قيمة المقايسة", accessorKey: "value", meta: { filterType: "text" } },
    { id: "description", header: "البيان", accessorKey: "description", meta: { filterType: "text" } },
    { id: "source", header: "المصدر", accessorKey: "source", meta: { filterType: "text" } },
  ],
};

function TabButton({ isActive, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
        isActive
          ? "border-primary-500 text-primary-700"
          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
      }`}
    >
      {children}
    </button>
  );
}

function ActionButton({ icon: Icon, label, onClick, color = "primary", className = "" }) {
  const colorClasses = {
    primary: "bg-primary-600 hover:bg-primary-700 text-white",
    success: "bg-green-600 hover:bg-green-700 text-white",
    warning: "bg-amber-500 hover:bg-amber-600 text-white",
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-md ${colorClasses[color]} ${className}`}
    >
      {Icon && <Icon className="size-5" />}
      {label}
    </button>
  );
}

const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const UNIT_FILTER_FIELDS_BY_MODEL = {
  authorizations: ["mainUnit", "subUnit"],
  materialTransactions: ["sourceMainUnit", "sourceSubUnit", "destinationMainUnit", "destinationSubUnit"],
};

const buildUnitFiltersByModel = (unitId, modelKeys = []) => {
  if (!unitId) return {};
  return modelKeys.reduce((filters, modelKey) => {
    const fields = UNIT_FILTER_FIELDS_BY_MODEL[modelKey] || ["organizationalUnit"];
    filters[modelKey] = fields.length === 1
      ? { [fields[0]]: unitId }
      : { $or: fields.map((field) => ({ [field]: unitId })) };
    return filters;
  }, {});
};

export default function DataTransferNewPage() {
  const [activeMainTab, setActiveMainTab] = useState("send");
  const [activeSendSubTab, setActiveSendSubTab] = useState("estimates");
  const [activeReceiveSubTab, setActiveReceiveSubTab] = useState("completed-estimates");
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [showTable, setShowTable] = useState(true);
  const [rowSelection, setRowSelection] = useState({});
  const fileInputRef = useRef(null);
  const [receiveFile, setReceiveFile] = useState(null);

  const { data: orgUnitsRes, isLoading: unitsLoading } = useQuery({
    queryKey: ["organizationalUnits"],
    queryFn: () => getUnitsTree(),
  });

  const flatUnits = useMemo(() => {
    if (!orgUnitsRes?.data) return [];
    return flattenOrgUnits(orgUnitsRes.data);
  }, [orgUnitsRes]);

  const unitOptions = useMemo(() => {
    return flatUnits.map((u) => ({ value: u.value, label: u.label }));
  }, [flatUnits]);

  React.useEffect(() => {
    if (flatUnits.length > 0 && !selectedUnit) {
      setSelectedUnit(flatUnits[0]);
    }
  }, [flatUnits]);

  const currentSubTabId = activeMainTab === "receive" ? activeReceiveSubTab : activeSendSubTab;

  const baseColumns = useMemo(() => SUB_TAB_COLUMNS[currentSubTabId] || [], [currentSubTabId]);

  const columns = useMemo(() => {
    if (activeMainTab === "send") {
      return [
        {
          id: "select",
          header: ({ table }) => (
            <input
              type="checkbox"
              className="size-4 cursor-pointer"
              checked={table.getIsAllRowsSelected()}
              onChange={table.getToggleAllRowsSelectedHandler()}
            />
          ),
          cell: ({ row }) => (
            <input
              type="checkbox"
              className="size-4 cursor-pointer"
              checked={row.getIsSelected()}
              onChange={row.getToggleSelectedHandler()}
            />
          ),
          enableSorting: false,
          meta: { filterType: null },
        },
        ...baseColumns,
      ];
    }
    return baseColumns;
  }, [activeMainTab, baseColumns]);

  const { data: estimatesRes, isLoading: estimatesLoading } = useQuery({
    queryKey: ["estimates", selectedUnit?.value],
    queryFn: async () => {
      if (!selectedUnit?.value) return { boq: [], subproc: [] };

      const [boqRes, subprocRes] = await Promise.all([
        getBillOfQuantities({ organizationalUnit: selectedUnit.value, limit: 1000 }),
        getSubprocurements({ organizationalUnit: selectedUnit.value, limit: 1000 }),
      ]);

      return { boq: boqRes?.data || [], subproc: subprocRes?.data || [] };
    },
    enabled: !!selectedUnit?.value,
  });

  const { data: memosRes, isLoading: memosLoading } = useQuery({
    queryKey: ["memos", selectedUnit?.value],
    queryFn: async () => {
      if (!selectedUnit?.value) return [];

      const res = await getProcurements({ organizationalUnit: selectedUnit.value, limit: 1000 });
      const procurements = res?.data || [];

      return procurements.filter(p => p.variationOrders && p.variationOrders.length > 0);
    },
    enabled: !!selectedUnit?.value,
  });

  const { data: disbursementRes, isLoading: disbursementLoading } = useQuery({
    queryKey: ["disbursement", selectedUnit?.value],
    queryFn: async () => {
      if (!selectedUnit?.value) return [];

      const res = await getExtractAdvances({ organizationalUnit: selectedUnit.value, limit: 1000 });
      return res?.data || [];
    },
    enabled: !!selectedUnit?.value,
  });

  const { data: protocolsRes, isLoading: protocolsLoading } = useQuery({
    queryKey: ["protocols"],
    queryFn: async () => {
      const res = await getAuthorizations({ limit: 1000 });
      return res?.data || [];
    },
    enabled: true,
  });

  const data = useMemo(() => {
    let result = [];

    switch (currentSubTabId) {
      case "estimates": {
        const boqData = (estimatesRes?.boq || []).map((item, idx) => ({
          index: idx + 1,
          committeeNum: item.committeeNumber || item.boqNumber || item.number || "-",
          projectName: item.project?.name || item.projectName || "-",
          name: item.name || "-",
          company: item.company?.companyName || "-",
          value: (item.consultantValue || item.managementValue) ? (item.consultantValue || item.managementValue).toLocaleString("ar-EG") : "-",
          date: item.createdAt ? new Date(item.createdAt).toLocaleDateString("ar-EG") : "-",
          status: item.status || "-",
        }));

        const subprocData = (estimatesRes?.subproc || []).map((item, idx) => ({
          index: boqData.length + idx + 1,
          committeeNum: item.number || "-",
          projectName: item.project?.name || item.projectName || "-",
          name: item.name || "-",
          company: item.company?.companyName || "-",
          value: item.value ? item.value.toLocaleString("ar-EG") : "-",
          date: item.createdAt ? new Date(item.createdAt).toLocaleDateString("ar-EG") : "-",
          status: item.status || "-",
        }));

        result = [...boqData, ...subprocData];
        break;
      }

      case "memos":
        result = (memosRes || []).flatMap((proc, pIdx) =>
          (proc.variationOrders || []).map((memo, mIdx) => ({
            index: pIdx * 10 + mIdx + 1,
            memoNum: memo.memoNumber || "-",
            type: memo.type === "increase" ? "رفع" : memo.type === "decrease" ? "خفض" : memo.type || "تعديل",
            projectName: proc.project?.name || proc.projectName || "-",
            amount: memo.difference ? memo.difference.toLocaleString("ar-EG") : "-",
            date: memo.createdAt ? new Date(memo.createdAt).toLocaleDateString("ar-EG") : "-",
            notes: memo.notes || "-",
          }))
        );
        break;

      case "disbursement":
        result = (disbursementRes || []).map((item, idx) => ({
          index: idx + 1,
          contractName: item.contractName || item.contract?.contractName || item.billOfQuantities?.name || "-",
          companyName: item.companyName || item.company?.companyName || "-",
          projectName: item.projectName || item.project?.name || "-",
          extractType: `${item.extractType || ""}${item.paymentNumber || ""}` || "-",
          amount: (item.extractType === "سلفة" ? item.advanceValue : item.extractValue)?.toLocaleString("ar-EG") || "-",
          date: item.createdAt ? new Date(item.createdAt).toLocaleDateString("ar-EG") : "-",
        }));
        break;

      case "protocols":
        result = (protocolsRes || []).map((auth, idx) => ({
          index: idx + 1,
          protocolNum: auth.authorizationNumber || "-",
          projectName: auth.project?.name || "-",
          entity: auth.factoryName || "-",
          materialType: auth.materialType || "-",
          quantity: auth.authorizedQuantity ? auth.authorizedQuantity.toLocaleString("ar-EG") : "-",
          date: auth.createdAt ? new Date(auth.createdAt).toLocaleDateString("ar-EG") : "-",
        }));
        break;

      case "completed-estimates":
        result = (estimatesRes?.boq || [])
          .filter(item => item.status === "completed" || item.status === "مكتمل" || item.status === "APPROVED")
          .map((item, idx) => ({
            index: idx + 1,
            committeeNum: item.committeeNumber || item.boqNumber || "-",
            projectName: item.project?.name || item.projectName || "-",
            name: item.name || "-",
            value: (item.consultantValue || item.managementValue) ? (item.consultantValue || item.managementValue).toLocaleString("ar-EG") : "-",
            disbursementStatus: item.subCompletion ? "تم" : "لم يتم",
            notes: item.notes || "-",
          }));
        break;

      case "completed-disbursement":
        result = (disbursementRes || [])
          .filter(item => (item.subUnit || item.unitSub) === "تم الصرف")
          .map((item, idx) => ({
            index: idx + 1,
            committeeNum: item.contractNumber || item.contract?.contractNumber || "-",
            projectName: item.projectName || item.project?.name || "-",
            name: item.contractName || item.contract?.contractName || "-",
            value: (item.extractType === "سلفة" ? item.advanceValue : item.extractValue)?.toLocaleString("ar-EG") || "-",
            disbursementStatus: "تم",
            notes: "-",
          }));
        break;

      case "fulfillment":
        result = (estimatesRes?.boq || [])
          .filter(item => item.subCompletion === true || item.mainCompletion === true)
          .map((item, idx) => ({
            index: idx + 1,
            committeeNum: item.committeeNumber || item.boqNumber || "-",
            projectName: item.project?.name || item.projectName || "-",
            name: item.name || "-",
            value: (item.consultantValue || item.managementValue) ? (item.consultantValue || item.managementValue).toLocaleString("ar-EG") : "-",
            fulfillmentDate: item.updatedAt ? new Date(item.updatedAt).toLocaleDateString("ar-EG") : "-",
            notes: item.notes || "-",
          }));
        break;

      case "data":
        result = (estimatesRes?.boq || []).map((item, idx) => ({
          index: idx + 1,
          committeeNum: item.committeeNumber || item.boqNumber || "-",
          projectName: item.project?.name || item.projectName || "-",
          name: item.name || "-",
          value: (item.consultantValue || item.managementValue) ? (item.consultantValue || item.managementValue).toLocaleString("ar-EG") : "-",
          description: item.description || "بيانات المشروع الأساسية",
          source: "قاعدة البيانات الرئيسية",
        }));
        break;

      default:
        result = [];
    }

    return result;
  }, [estimatesRes, memosRes, disbursementRes, protocolsRes, currentSubTabId]);

  const handleLoad = useCallback(() => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }
    fileInputRef.current?.click();
  }, [selectedUnit]);

  const handleUploadFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await previewDataTransfer(file);
      toast.success(`تم تحميل الملف بنجاح`);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }, []);

  const handleSend = useCallback(async () => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }
    if (!selectedFile) {
      toast.error("يرجى اختيار ملف أولاً");
      return;
    }

    setImporting(true);
    try {
      const result = await importDataTransfer({
        file: selectedFile,
        receiverType: "administration",
        mode: "fill_nulls",
      });
      toast.success(`تم الاستيراد: ${result.inserted || 0} إدراج، ${result.updated || 0} تحديث`);
      setSelectedFile(null);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setImporting(false);
    }
  }, [selectedUnit, selectedFile]);

  const handleReceiveFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) setReceiveFile(file);
  }, []);

  const handleSendFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  }, []);

  const handleDownloadUpdate = useCallback(async () => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }

    try {
      const { blob, fileName } = await exportDataTransfer({
        modelKeys: ["billOfQuantities", "subprocurements", "procurements", "contracts", "projects"],
        filtersByModel: buildUnitFiltersByModel(selectedUnit.value, ["billOfQuantities", "subprocurements", "procurements", "contracts"]),
        sourceType: "administration",
        fieldMode: "all",
        includeFiles: false,
      });
      downloadBlob(blob, fileName);
      toast.success("تم تحميل التحديث بنجاح");
    } catch (error) {
      toast.error(translateError(error));
    }
  }, [selectedUnit]);

  const handleLoadTasksAndMaterials = useCallback(async () => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }

    try {
      const { blob, fileName } = await exportDataTransfer({
        modelKeys: ["billOfQuantities", "subprocurements", "procurements", "materialTransactions", "authorizations"],
        filtersByModel: buildUnitFiltersByModel(selectedUnit.value, ["billOfQuantities", "subprocurements", "procurements", "materialTransactions", "authorizations"]),
        sourceType: "administration",
        fieldMode: "all",
        includeFiles: false,
      });
      downloadBlob(blob, fileName);
      toast.success("تم تحميل المهام وبيانات الخامات بنجاح");
    } catch (error) {
      toast.error(translateError(error));
    }
  }, [selectedUnit]);

  const handleDownloadBatch = useCallback(async () => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }

    try {
      const { blob, fileName } = await exportDataTransfer({
        modelKeys: ["billOfQuantities", "subprocurements", "procurements", "contracts", "projects"],
        filtersByModel: buildUnitFiltersByModel(selectedUnit.value, ["billOfQuantities", "subprocurements", "procurements", "contracts"]),
        sourceType: "administration",
        fieldMode: "all",
        includeFiles: false,
      });
      downloadBlob(blob, fileName);
      toast.success("تم تحميل الدفعة بنجاح");
    } catch (error) {
      toast.error(translateError(error));
    }
  }, [selectedUnit]);

  const handleReceiveDownloadUpdate = useCallback(async () => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }

    try {
      const { blob, fileName } = await exportDataTransfer({
        modelKeys: ["billOfQuantities", "subprocurements", "procurements", "contracts", "projects"],
        filtersByModel: buildUnitFiltersByModel(selectedUnit.value, ["billOfQuantities", "subprocurements", "procurements", "contracts"]),
        sourceType: "administration",
        fieldMode: "all",
        includeFiles: false,
      });
      downloadBlob(blob, fileName);
      toast.success("تم تحميل ملف التحديث بنجاح");
    } catch (error) {
      toast.error(translateError(error));
    }
  }, [selectedUnit]);

  const handleSaveAndSend = useCallback(async () => {
    if (!selectedUnit) {
      toast.error("يرجى اختيار الوحدة أولاً");
      return;
    }
    if (!selectedFile) {
      toast.error("يرجى اختيار ملف أولاً");
      return;
    }

    setImporting(true);
    try {
      const result = await importDataTransfer({
        file: selectedFile,
        receiverType: "administration",
        mode: "fill_nulls",
      });
      toast.success(`تم الحفظ والإرسال: ${result.inserted || 0} إدراج، ${result.updated || 0} تحديث`);
      setSelectedFile(null);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setImporting(false);
    }
  }, [selectedUnit, selectedFile]);

  const renderActionButtons = () => {
    if (activeMainTab === "receive") return null;

    return (
      <div className="flex flex-wrap gap-4">
        {activeMainTab === "send" && (
          <ActionButton icon={Upload} label={uploading ? "جاري الرفع..." : "رفع"} onClick={handleLoad} />
        )}
        {activeMainTab === "send-with-file" && (
          <ActionButton icon={Send} label={importing ? "جاري الإرسال..." : "إرسال"} onClick={handleSend} color="success" />
        )}
      </div>
    );
  };

  if (unitsLoading) return <Loading />;

  return (
    <div className="p-4 space-y-6 max-w-7xl mx-auto">
      <PageTitle title={activeMainTab === "send-with-file" ? "إرسال تحديث" : "الإرسال والاستقبال"} />

      {/* Main Tabs */}
      <div className="flex gap-1 border-b border-gray-200 bg-white rounded-t-lg px-4 pt-2">
        {MAIN_TABS.map((tab) => (
          <TabButton
            key={tab.id}
            isActive={activeMainTab === tab.id}
            onClick={() => setActiveMainTab(tab.id)}
          >
            {tab.label}
          </TabButton>
        ))}
      </div>

      {/* Unit Selection - Send tabs */}
      {activeMainTab !== "receive" && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <AppSelect
              options={unitOptions}
              value={selectedUnit}
              onChange={setSelectedUnit}
              label={activeMainTab === "receive" ? "الجهة المستقبلة" : "الجهة المرسلة"}
              isCreatable={false}
            />
          </div>

          {renderActionButtons()}

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUploadFile}
            accept=".edb"
            className="hidden"
          />

          {activeMainTab === "send-with-file" && (
            <div className="border-t border-gray-100 pt-5 mt-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">الملف</h3>
              <input
                type="file"
                onChange={handleSendFileChange}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 file:shadow-sm file:cursor-pointer"
              />
              {selectedFile && (
                <p className="text-xs text-gray-500 mt-2">تم اختيار: {selectedFile.name}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Unit Selection - Receive tab */}
      {activeMainTab === "receive" && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <AppSelect
              options={unitOptions}
              value={selectedUnit}
              onChange={setSelectedUnit}
              label="الجهة المستقبلة"
              isCreatable={false}
            />
          </div>

          <div className="border-t border-gray-100 pt-5 mt-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">رفع ملف التحديث</h3>
            <div className="flex flex-wrap items-center gap-4">
              <input
                type="file"
                onChange={handleReceiveFileChange}
                className="block w-full max-w-sm text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 file:shadow-sm file:cursor-pointer"
              />
              <ActionButton icon={Download} label="تحميل ملف التحديث" onClick={handleReceiveDownloadUpdate} />
            </div>
            {receiveFile && (
              <p className="text-xs text-gray-500 mt-2">تم اختيار: {receiveFile.name}</p>
            )}
          </div>
        </div>
      )}

      {/* Send Sections */}
      {activeMainTab !== "receive" && (
        <>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-4 pt-4 pb-2 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-800">المهام المنتظر ارسالها</h2>
            </div>

            <div className="flex gap-1 border-b border-gray-100 px-4">
              {SEND_SUB_TABS.map((tab) => (
                <TabButton
                  key={tab.id}
                  isActive={activeSendSubTab === tab.id}
                  onClick={() => setActiveSendSubTab(tab.id)}
                >
                  {tab.label}
                </TabButton>
              ))}
            </div>

            <div className="p-4">
              {(estimatesLoading || memosLoading || disbursementLoading || protocolsLoading) && (
                <div className="flex justify-center py-8">
                  <Loading />
                </div>
              )}
              {!(estimatesLoading || memosLoading || disbursementLoading || protocolsLoading) && (
                <DataTable
                  columns={columns}
                  data={data}
                  columnFilterMode="dropdown"
                  pageSize={10}
                  routeSlug="data-transfer-new"
                  tableName={`send-${activeSendSubTab}`}
                  enableRowSelection={activeMainTab === "send"}
                  rowSelection={rowSelection}
                  onRowSelectionChange={setRowSelection}
                />
              )}
            </div>

            {/* Send tab action buttons below table */}
            {activeMainTab === "send-with-file" && (
              <div className="px-4 pb-4 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                <ActionButton icon={Save} label="حفظ وارسال" onClick={handleSaveAndSend} color="success" />
                <ActionButton icon={Send} label={importing ? "جاري الإرسال..." : "إرسال"} onClick={handleSend} />
                <ActionButton icon={Upload} label="تعديل التحديث" onClick={handleLoad} />
              </div>
            )}
          </div>

          {/* Tasks & Materials section for send tab */}
          {activeMainTab === "send" && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h2 className="text-base font-bold text-gray-800 mb-3">تحميل المهام والبيانات</h2>
              <p className="text-sm text-gray-500 mb-3">قم بتحميل ملف يحتوي على المهام وبيانات الخامات المرتبطة</p>
              <ActionButton icon={Database} label="تحميل المهام وبيانات الخامات" onClick={handleLoadTasksAndMaterials} />
            </div>
          )}

          {/* Download batch section for send-with-file tab */}
          {activeMainTab === "send-with-file" && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h2 className="text-base font-bold text-gray-800 mb-3">تحميل الدفعة</h2>
              <p className="text-sm text-gray-500 mb-3">قم بتحميل الدفعة الحالية</p>
              <ActionButton icon={FileDown} label="تحميل الدفعة" onClick={handleDownloadBatch} />
            </div>
          )}
        </>
      )}

      {/* Receive Sections */}
      {activeMainTab === "receive" && (
        <>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-4 pt-4 pb-2 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-800">المهام المستلمة و التحديثات</h2>
              <button
                onClick={() => setShowTable(!showTable)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md transition-colors"
              >
                {showTable ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {showTable ? "إخفاء" : "عرض"}
              </button>
            </div>

            {showTable && (
              <>
                <div className="flex gap-1 border-b border-gray-100 px-4 overflow-x-auto">
                  {RECEIVE_SUB_TABS.map((tab) => (
                    <TabButton
                      key={tab.id}
                      isActive={activeReceiveSubTab === tab.id}
                      onClick={() => setActiveReceiveSubTab(tab.id)}
                    >
                      {tab.label}
                    </TabButton>
                  ))}
                </div>

                <div className="p-4">
                  {(estimatesLoading || memosLoading || disbursementLoading || protocolsLoading) && (
                    <div className="flex justify-center py-8">
                      <Loading />
                    </div>
                  )}
                  {!(estimatesLoading || memosLoading || disbursementLoading || protocolsLoading) && (
                    <DataTable
                      columns={columns}
                      data={data}
                      columnFilterMode="dropdown"
                      pageSize={10}
                      routeSlug="data-transfer-new"
                      tableName={`receive-${activeReceiveSubTab}`}
                    />
                  )}
                </div>
              </>
            )}
          </div>

          {/* System Update Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h2 className="text-base font-bold text-gray-800 mb-3">تحديث المنظومة</h2>
            <div className="flex flex-wrap gap-3">
              <ActionButton icon={Download} label="تحميل التحديث" onClick={handleDownloadUpdate} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
