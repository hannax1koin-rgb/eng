import React, { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  Archive,
  Check,
  Database,
  Download,
  FileArchive,
  FolderOpen,
  Inbox,
  RefreshCcw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  exportDataTransfer,
  getDataTransferRegistry,
  importDataTransfer,
  previewDataTransfer,
} from "../../../api/dataTransferAPI";

const PARTY_FALLBACK = {
  battalion: { label: "كتيبة" },
  brigade: { label: "لواء" },
  administration: { label: "إدارة" },
  estimatesBranch: { label: "فرع المقايسات" },
};

const MODE_LABELS = {
  all: "كل الحقول",
  selected: "أعمدة محددة",
};

const IMPORT_MODES = [
  { value: "insert_missing", label: "إضافة غير الموجود فقط" },
  { value: "update_selected", label: "تحديث الأعمدة القادمة فقط" },
  { value: "fill_nulls", label: "ملء الخانات الفارغة فقط" },
  { value: "replace_all", label: "استبدال القيم القادمة" },
];

const formatNumber = (value) => new Intl.NumberFormat("ar-EG").format(Number(value) || 0);

const formatBytes = (bytes = 0) => {
  if (!bytes) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

const getModelColumns = (models, modelKey) => models?.[modelKey]?.columns || {};

const saveTransferFile = async (blob, fileName) => {
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: "Encrypted data package",
            accept: { "application/octet-stream": [".edb"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const Panel = ({ title, icon: Icon, children, action }) => (
  <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-md bg-slate-100 text-slate-700">
          <Icon className="size-5" />
        </span>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
      </div>
      {action}
    </div>
    <div className="p-4">{children}</div>
  </section>
);

const Metric = ({ label, value, tone = "slate" }) => {
  const tones = {
    slate: "bg-slate-50 text-slate-800 border-slate-200",
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-900 border-amber-200",
    blue: "bg-blue-50 text-blue-800 border-blue-200",
  };

  return (
    <div className={`rounded-lg border px-3 py-2 ${tones[tone]}`}>
      <div className="text-xs font-medium opacity-80">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
};

export default function DataTransferPage() {
  const fileInputRef = useRef(null);
  const [registry, setRegistry] = useState(null);
  const [loadingRegistry, setLoadingRegistry] = useState(true);
  const [activeTab, setActiveTab] = useState("send");
  const [sendParty, setSendParty] = useState("battalion");
  const [receiveParty, setReceiveParty] = useState("administration");
  const [fieldMode, setFieldMode] = useState("all");
  const [includeFiles, setIncludeFiles] = useState(true);
  const [selectedModels, setSelectedModels] = useState([]);
  const [activeModelKey, setActiveModelKey] = useState("");
  const [columnsByModel, setColumnsByModel] = useState({});
  const [modelSearch, setModelSearch] = useState("");
  const [columnSearch, setColumnSearch] = useState("");
  const [exporting, setExporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMode, setImportMode] = useState("insert_missing");
  const [importReport, setImportReport] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoadingRegistry(true);
    getDataTransferRegistry()
      .then((data) => {
        if (!mounted) return;
        setRegistry(data);
      })
      .catch((error) => {
        toast.error(error?.response?.data?.message || "تعذر تحميل إعدادات الإرسال والاستقبال");
      })
      .finally(() => mounted && setLoadingRegistry(false));

    return () => {
      mounted = false;
    };
  }, []);

  const partyTypes = registry?.partyTypes || PARTY_FALLBACK;
  const presets = registry?.presets || {};
  const models = registry?.models || {};

  const availableModels = useMemo(
    () =>
      Object.values(models)
        .filter((model) => model.available !== false)
        .sort((a, b) => a.label.localeCompare(b.label, "ar")),
    [models],
  );

  const sendPreset = presets?.send?.[sendParty];
  const receivePreset = presets?.receive?.[receiveParty];
  const destinationLabel = partyTypes?.[sendPreset?.destinationType]?.label || "حسب الإعداد";

  const filteredModels = useMemo(() => {
    const term = modelSearch.trim().toLowerCase();
    if (!term) return availableModels;
    return availableModels.filter(
      (model) => model.label.toLowerCase().includes(term) || model.key.toLowerCase().includes(term),
    );
  }, [availableModels, modelSearch]);

  const activeColumns = useMemo(() => {
    const columns = getModelColumns(models, activeModelKey);
    const term = columnSearch.trim().toLowerCase();
    return Object.entries(columns).filter(([key, label]) => {
      if (!term) return true;
      return key.toLowerCase().includes(term) || String(label).toLowerCase().includes(term);
    });
  }, [models, activeModelKey, columnSearch]);

  const selectedColumnCount = columnsByModel[activeModelKey]?.length || 0;

  const applySendPreset = (partyKey) => {
    const preset = presets?.send?.[partyKey];
    const allKeys = availableModels.map((model) => model.key);
    const nextModelKeys =
      preset?.modelKeys === "all"
        ? allKeys
        : (preset?.modelKeys || allKeys).filter((key) => models[key] && models[key].available !== false);

    const suggested = preset?.suggestedColumns || {};
    const nextColumnsByModel = {};
    nextModelKeys.forEach((key) => {
      const suggestedColumns = suggested[key];
      nextColumnsByModel[key] = suggestedColumns?.length ? suggestedColumns : Object.keys(getModelColumns(models, key));
    });

    setFieldMode(preset?.fieldMode || "selected");
    setIncludeFiles(preset?.includeFiles ?? true);
    setSelectedModels(nextModelKeys);
    setActiveModelKey(nextModelKeys[0] || "");
    setColumnsByModel(nextColumnsByModel);
  };

  useEffect(() => {
    if (!availableModels.length) return;
    applySendPreset(sendParty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendParty, availableModels.length]);

  useEffect(() => {
    setImportMode(receivePreset?.importMode || "insert_missing");
  }, [receivePreset?.importMode]);

  const toggleModel = (modelKey) => {
    setSelectedModels((current) => {
      const exists = current.includes(modelKey);
      const next = exists ? current.filter((key) => key !== modelKey) : [...current, modelKey];
      if (!next.includes(activeModelKey)) setActiveModelKey(next[0] || "");
      return next;
    });

    setColumnsByModel((current) => ({
      ...current,
      [modelKey]: current[modelKey] || Object.keys(getModelColumns(models, modelKey)),
    }));
  };

  const toggleColumn = (columnKey) => {
    setColumnsByModel((current) => {
      const currentColumns = current[activeModelKey] || [];
      const exists = currentColumns.includes(columnKey);
      return {
        ...current,
        [activeModelKey]: exists
          ? currentColumns.filter((key) => key !== columnKey)
          : [...currentColumns, columnKey],
      };
    });
  };

  const selectAllModels = () => {
    const allKeys = availableModels.map((model) => model.key);
    setSelectedModels(allKeys);
    setActiveModelKey(allKeys[0] || "");
    setColumnsByModel((current) =>
      allKeys.reduce(
        (acc, key) => ({
          ...acc,
          [key]: current[key] || Object.keys(getModelColumns(models, key)),
        }),
        {},
      ),
    );
  };

  const clearModels = () => {
    setSelectedModels([]);
    setActiveModelKey("");
  };

  const selectAllColumns = () => {
    setColumnsByModel((current) => ({
      ...current,
      [activeModelKey]: Object.keys(getModelColumns(models, activeModelKey)),
    }));
  };

  const clearColumns = () => {
    setColumnsByModel((current) => ({ ...current, [activeModelKey]: [] }));
  };

  const handleExport = async () => {
    if (!selectedModels.length) {
      toast.error("اختار نوع بيانات واحد على الأقل");
      return;
    }

    if (fieldMode === "selected") {
      const emptyModel = selectedModels.find((key) => !(columnsByModel[key]?.length));
      if (emptyModel) {
        toast.error(`اختار أعمدة ${models[emptyModel]?.label || emptyModel} أو استخدم كل الحقول`);
        return;
      }
    }

    setExporting(true);
    try {
      const { blob, fileName } = await exportDataTransfer({
        sourceType: sendParty,
        destinationType: sendPreset?.destinationType,
        fieldMode,
        includeFiles,
        modelKeys: selectedModels,
        columnsByModel: fieldMode === "selected" ? columnsByModel : {},
      });
      await saveTransferFile(blob, fileName);
      toast.success("تم تجهيز ملف الإرسال المشفر");
    } catch (error) {
      toast.error(error?.response?.data?.message || "فشل تجهيز ملف الإرسال");
    } finally {
      setExporting(false);
    }
  };

  const handlePreview = async () => {
    if (!selectedFile) {
      toast.error("اختار ملف استقبال الأول");
      return;
    }

    setPreviewing(true);
    setPreview(null);
    setImportReport(null);
    try {
      const data = await previewDataTransfer(selectedFile);
      setPreview(data);
      toast.success("تم فك التشفير وعرض المعاينة");
    } catch (error) {
      toast.error(error?.response?.data?.message || "تعذر قراءة ملف الاستقبال");
    } finally {
      setPreviewing(false);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error("اختار ملف استقبال الأول");
      return;
    }

    setImporting(true);
    setImportReport(null);
    try {
      const report = await importDataTransfer({
        file: selectedFile,
        receiverType: receiveParty,
        mode: importMode,
      });
      setImportReport(report);
      toast.success("تم تنفيذ الاستقبال");
    } catch (error) {
      toast.error(error?.response?.data?.message || "فشل تنفيذ الاستقبال");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-full bg-[#f4f7fb] p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <ShieldCheck className="size-6" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-950">الإرسال والاستقبال</h1>
                <p className="text-sm text-slate-600">
                  حزم بيانات مشفرة تشمل السجلات والمرفقات المرتبطة من مجلد uploads.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:flex">
              <button
                type="button"
                onClick={() => setActiveTab("send")}
                className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-bold transition ${
                  activeTab === "send" ? "bg-blue-700 text-white shadow-sm" : "text-slate-700 hover:bg-white"
                }`}
              >
                <Send className="size-4" />
                إرسال
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("receive")}
                className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-bold transition ${
                  activeTab === "receive" ? "bg-emerald-700 text-white shadow-sm" : "text-slate-700 hover:bg-white"
                }`}
              >
                <Inbox className="size-4" />
                استقبال
              </button>
            </div>
          </div>
        </header>

        {loadingRegistry ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
            جاري تحميل إعدادات البيانات...
          </div>
        ) : activeTab === "send" ? (
          <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
            <Panel title="إعدادات الإرسال" icon={Settings2}>
              <div className="space-y-4">
                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">الجهة المرسلة</span>
                  <select
                    value={sendParty}
                    onChange={(event) => setSendParty(event.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    {Object.entries(partyTypes).map(([key, value]) => (
                      <option key={key} value={key}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
                  <div className="font-bold">{sendPreset?.title || "إرسال بيانات"}</div>
                  <div className="mt-1">{sendPreset?.description}</div>
                  <div className="mt-2 flex items-center gap-2 text-xs font-bold">
                    <span>{partyTypes?.[sendParty]?.label}</span>
                    <span className="text-blue-500">←</span>
                    <span>{destinationLabel}</span>
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">نطاق الحقول</span>
                  <select
                    value={fieldMode}
                    onChange={(event) => setFieldMode(event.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="all">{MODE_LABELS.all}</option>
                    <option value="selected">{MODE_LABELS.selected}</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeFiles}
                    onChange={(event) => setIncludeFiles(event.target.checked)}
                    className="size-4 accent-blue-700"
                  />
                  ضم ملفات PDF والمستندات المرتبطة
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <Metric label="أنواع مختارة" value={formatNumber(selectedModels.length)} tone="blue" />
                  <Metric label="طريقة التصدير" value={MODE_LABELS[fieldMode]} tone={fieldMode === "all" ? "green" : "amber"} />
                </div>

                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Download className="size-4" />
                  {exporting ? "جاري تجهيز الملف..." : "اختيار مكان الحفظ والتصدير"}
                </button>
              </div>
            </Panel>

            <div className="grid gap-4 lg:grid-cols-[minmax(280px,360px)_1fr]">
              <Panel
                title="أنواع البيانات"
                icon={Database}
                action={
                  <div className="flex gap-2">
                    <button type="button" onClick={selectAllModels} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      الكل
                    </button>
                    <button type="button" onClick={clearModels} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      مسح
                    </button>
                  </div>
                }
              >
                <div className="mb-3 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2">
                  <Search className="size-4 text-slate-400" />
                  <input
                    value={modelSearch}
                    onChange={(event) => setModelSearch(event.target.value)}
                    placeholder="بحث في الأنواع"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
                <div className="max-h-[560px] space-y-2 overflow-auto pr-1">
                  {filteredModels.map((model) => {
                    const checked = selectedModels.includes(model.key);
                    return (
                      <button
                        key={model.key}
                        type="button"
                        onClick={() => toggleModel(model.key)}
                        className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-right text-sm transition ${
                          checked ? "border-blue-300 bg-blue-50 text-blue-950" : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`grid size-5 shrink-0 place-items-center rounded border ${checked ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300"}`}>
                            {checked && <Check className="size-3" />}
                          </span>
                          <span className="truncate font-bold">{model.label}</span>
                        </span>
                        <span className="text-xs text-slate-500">{Object.keys(model.columns || {}).length}</span>
                      </button>
                    );
                  })}
                </div>
              </Panel>

              <Panel
                title={fieldMode === "all" ? "محتوى الحزمة" : "اختيار الأعمدة"}
                icon={Archive}
                action={
                  fieldMode === "selected" && activeModelKey ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={selectAllColumns} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        الكل
                      </button>
                      <button type="button" onClick={clearColumns} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        مسح
                      </button>
                    </div>
                  ) : null
                }
              >
                {fieldMode === "all" ? (
                  <div className="grid gap-3 md:grid-cols-3">
                    <Metric label="أنواع البيانات" value={formatNumber(selectedModels.length)} tone="blue" />
                    <Metric label="المرفقات" value={includeFiles ? "مفعلة" : "غير مفعلة"} tone={includeFiles ? "green" : "amber"} />
                    <Metric label="المسار" value={`${partyTypes?.[sendParty]?.label || ""} ← ${destinationLabel}`} tone="slate" />
                    <div className="md:col-span-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                      سيتم تصدير السجلات كاملة للأنواع المختارة، مع حذف الحقول الحساسة تلقائيًا. عند تفعيل المرفقات سيتم ضم أي ملف مرتبط بمسار
                      <span className="mx-1 font-bold text-slate-950">uploads</span>
                      داخل نفس الملف المشفر.
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="block">
                      <span className="mb-1 block text-sm font-bold text-slate-700">نوع البيانات النشط</span>
                      <select
                        value={activeModelKey}
                        onChange={(event) => setActiveModelKey(event.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                      >
                        {selectedModels.map((key) => (
                          <option key={key} value={key}>
                            {models[key]?.label || key}
                          </option>
                        ))}
                      </select>
                    </label>

                    {activeModelKey ? (
                      <>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <Metric label="الأعمدة المختارة" value={formatNumber(selectedColumnCount)} tone="amber" />
                          <Metric label="إجمالي الأعمدة" value={formatNumber(Object.keys(getModelColumns(models, activeModelKey)).length)} tone="slate" />
                          <Metric label="نوع البيانات" value={models[activeModelKey]?.label || activeModelKey} tone="blue" />
                        </div>

                        <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2">
                          <Search className="size-4 text-slate-400" />
                          <input
                            value={columnSearch}
                            onChange={(event) => setColumnSearch(event.target.value)}
                            placeholder="بحث في الأعمدة"
                            className="w-full bg-transparent text-sm outline-none"
                          />
                        </div>

                        <div className="grid max-h-[430px] gap-2 overflow-auto pr-1 md:grid-cols-2">
                          {activeColumns.map(([columnKey, label]) => {
                            const checked = columnsByModel[activeModelKey]?.includes(columnKey);
                            return (
                              <button
                                key={columnKey}
                                type="button"
                                onClick={() => toggleColumn(columnKey)}
                                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-right text-sm transition ${
                                  checked ? "border-amber-300 bg-amber-50 text-amber-950" : "border-slate-200 bg-white hover:bg-slate-50"
                                }`}
                              >
                                <span className={`grid size-5 shrink-0 place-items-center rounded border ${checked ? "border-amber-700 bg-amber-600 text-white" : "border-slate-300"}`}>
                                  {checked && <Check className="size-3" />}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate font-bold">{label}</span>
                                  <span className="block truncate text-xs text-slate-500">{columnKey}</span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                        اختار نوع بيانات من القائمة.
                      </div>
                    )}
                  </div>
                )}
              </Panel>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
            <Panel title="إعدادات الاستقبال" icon={Inbox}>
              <div className="space-y-4">
                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">الجهة المستقبلة</span>
                  <select
                    value={receiveParty}
                    onChange={(event) => setReceiveParty(event.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  >
                    {Object.entries(partyTypes).map(([key, value]) => (
                      <option key={key} value={key}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-900">
                  <div className="font-bold">{receivePreset?.title || "استقبال بيانات"}</div>
                  <div className="mt-1">{receivePreset?.description}</div>
                </div>

                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">طريقة التطبيق</span>
                  <select
                    value={importMode}
                    onChange={(event) => setImportMode(event.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  >
                    {IMPORT_MODES.map((mode) => (
                      <option key={mode.value} value={mode.value}>
                        {mode.label}
                      </option>
                    ))}
                  </select>
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".edb,application/octet-stream"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setSelectedFile(file);
                    setPreview(null);
                    setImportReport(null);
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <FolderOpen className="size-4" />
                  Browse ملف الاستقبال
                </button>

                {selectedFile && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <div className="truncate font-bold text-slate-900">{selectedFile.name}</div>
                    <div className="mt-1 text-slate-500">{formatBytes(selectedFile.size)}</div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handlePreview}
                    disabled={previewing || !selectedFile}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FileArchive className="size-4" />
                    {previewing ? "معاينة..." : "معاينة"}
                  </button>
                  <button
                    type="button"
                    onClick={handleImport}
                    disabled={importing || !selectedFile}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Upload className="size-4" />
                    {importing ? "تنفيذ..." : "استقبال"}
                  </button>
                </div>
              </div>
            </Panel>

            <div className="space-y-4">
              <Panel
                title="معاينة الملف"
                icon={FileArchive}
                action={
                  preview ? (
                    <button
                      type="button"
                      onClick={handlePreview}
                      disabled={previewing}
                      className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCcw className="size-3" />
                      تحديث
                    </button>
                  ) : null
                }
              >
                {preview ? (
                  <div className="space-y-4">
                    <div className="grid gap-2 md:grid-cols-4">
                      <Metric label="كل السجلات" value={formatNumber(preview.analysis?.totalRecords)} tone="blue" />
                      <Metric label="موجودة بالفعل" value={formatNumber(preview.analysis?.existingRecords)} tone="amber" />
                      <Metric label="غير موجودة" value={formatNumber(preview.analysis?.missingRecords)} tone="green" />
                      <Metric label="المرفقات" value={`${formatNumber(preview.files?.count)} / ${formatBytes(preview.files?.totalSize)}`} tone="slate" />
                    </div>

                    <div className="overflow-hidden rounded-lg border border-slate-200">
                      <table className="w-full border-collapse text-sm">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr>
                            <th className="px-3 py-2 text-right">نوع البيانات</th>
                            <th className="px-3 py-2 text-right">السجلات</th>
                            <th className="px-3 py-2 text-right">موجود</th>
                            <th className="px-3 py-2 text-right">جديد</th>
                            <th className="px-3 py-2 text-right">الأعمدة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {preview.packages?.map((pkg) => (
                            <tr key={pkg.modelKey} className="border-t border-slate-200 bg-white">
                              <td className="px-3 py-2 font-bold text-slate-900">{pkg.label}</td>
                              <td className="px-3 py-2">{formatNumber(pkg.recordsCount)}</td>
                              <td className="px-3 py-2 text-amber-700">{formatNumber(pkg.existingCount)}</td>
                              <td className="px-3 py-2 text-emerald-700">{formatNumber(pkg.missingCount)}</td>
                              <td className="px-3 py-2">{pkg.fullDocument ? "كل الحقول" : formatNumber(pkg.columns?.length)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">
                    اختار ملف استقبال ثم اضغط معاينة لفك التشفير وعرض الموجود والجديد قبل التنفيذ.
                  </div>
                )}
              </Panel>

              {importReport && (
                <Panel title="نتيجة الاستقبال" icon={Upload}>
                  <div className="grid gap-2 md:grid-cols-5">
                    <Metric label="تمت المعالجة" value={formatNumber(importReport.processed)} tone="blue" />
                    <Metric label="تمت الإضافة" value={formatNumber(importReport.inserted)} tone="green" />
                    <Metric label="تم التحديث" value={formatNumber(importReport.updated)} tone="green" />
                    <Metric label="تم التجاوز" value={formatNumber(importReport.skipped)} tone="amber" />
                    <Metric label="ملفات مستعادة" value={formatNumber(importReport.files?.restored)} tone="slate" />
                  </div>

                  {!!importReport.errors?.length && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                      <div className="font-bold">أخطاء أثناء الاستقبال</div>
                      <ul className="mt-2 space-y-1">
                        {importReport.errors.slice(0, 5).map((error, index) => (
                          <li key={`${error.id}-${index}`}>{error.modelKey}: {error.message}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Panel>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
