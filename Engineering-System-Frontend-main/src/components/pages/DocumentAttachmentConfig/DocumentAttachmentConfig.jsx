import React, { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import * as api from "../../../api/documentAttachmentAPI";

const OFFICE_ICONS = {
  accounting: "🧮", purchasing: "🛒", contracts: "📜", budget: "💰",
  supplies: "📦", follow_up: "📋", maintenance: "🔧", publishing: "📢",
};

function TreeNode({ node, depth = 0, selectedPath, onSelect, label }) {
  const hasChildren = node.nodes && node.nodes.length > 0;
  const isSelected = selectedPath === node.path;
  const indent = depth * 16;
  return (
    <div>
      <div
        onClick={() => onSelect(node.path, label)}
        className={`flex items-center gap-1 px-2 py-1 rounded cursor-pointer text-xs transition-colors ${
          isSelected ? "bg-blue-100 text-blue-800 font-bold" : "hover:bg-gray-100 text-gray-600"
        }`}
        style={{ marginRight: indent }}
      >
        {node.isRelation ? "🔗" : "📋"}
        <span className="truncate">{node.label}</span>
      </div>
      {hasChildren && node.nodes.map((child, i) => (
        <TreeNode key={i} node={child} depth={depth + 1} selectedPath={selectedPath} onSelect={onSelect} label={label} />
      ))}
    </div>
  );
}

function FieldSelectorPanel({ fieldTree, sourceLabel, selectedPath, onSelectField }) {
  const [search, setSearch] = useState("");

  const buildTree = (tree) => {
    const nodes = [];
    for (const model of tree) {
      const modelNode = {
        path: `${sourceLabel}:${model.model}.`,
        label: model.label,
        isRelation: false,
        nodes: [],
      };
      for (const f of model.fields) {
        const fullPath = `${sourceLabel}:${model.model}.${f.key}`;
        modelNode.nodes.push({
          path: fullPath,
          label: f.label,
          isRelation: false,
          nodes: [],
        });
      }
      if (model.relations) {
        for (const [relKey, rel] of Object.entries(model.relations)) {
          const relNode = {
            path: `${sourceLabel}:${model.model}.${relKey}.`,
            label: `🔗 ${rel.label}`,
            isRelation: true,
            nodes: [],
          };
          const relModel = tree.find(m => m.model === rel.model);
          if (relModel) {
            for (const f of relModel.fields) {
              const fullPath = `${sourceLabel}:${model.model}.${relKey}.${f.key}`;
              relNode.nodes.push({
                path: fullPath,
                label: f.label,
                isRelation: false,
                nodes: [],
              });
            }
          }
          modelNode.nodes.push(relNode);
        }
      }
      nodes.push(modelNode);
    }
    return nodes;
  };

  const treeData = buildTree(fieldTree || []);

  const filterTree = (nodes, q) => {
    if (!q) return nodes;
    return nodes.reduce((acc, node) => {
      const match = node.label.includes(q) || (node.nodes && filterTree(node.nodes, q).length > 0);
      if (match) {
        acc.push({ ...node, nodes: node.nodes ? filterTree(node.nodes, q) : [] });
      }
      return acc;
    }, []);
  };

  const filtered = filterTree(treeData, search);

  return (
    <div className="border border-gray-200 rounded-lg bg-white overflow-hidden">
      <div className="p-2 bg-gray-100 border-b border-gray-200">
        <input
          type="text"
          placeholder="🔍 بحث في الحقول..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
        />
      </div>
      <div className="max-h-64 overflow-y-auto p-1">
        {filtered.map((node, i) => (
          <TreeNode key={i} node={node} selectedPath={selectedPath} onSelect={onSelectField} label={sourceLabel} />
        ))}
        {filtered.length === 0 && <p className="text-xs text-gray-400 p-2 text-center">لا توجد نتائج</p>}
      </div>
    </div>
  );
}

export default function DocumentAttachmentConfig() {
  const queryClient = useQueryClient();

  const [selectedOffice, setSelectedOffice] = useState(null);
  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedButton, setSelectedButton] = useState(null);
  const [configMode, setConfigMode] = useState(false);
  const [activeConfig, setActiveConfig] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [filterMode, setFilterMode] = useState("dropdown");
  const [activeFilterPickerIdx, setActiveFilterPickerIdx] = useState(null);
  const iframeRef = useRef(null);

  const { data: officesData } = useQuery({
    queryKey: ["doc-offices"],
    queryFn: api.getOffices,
  });
  const offices = officesData?.offices || [];

  const { data: pagesData } = useQuery({
    queryKey: ["doc-pages", selectedOffice],
    queryFn: () => api.getOfficePages(selectedOffice),
    enabled: !!selectedOffice,
  });
  const pages = pagesData?.pages || [];

  const { data: configsData } = useQuery({
    queryKey: ["doc-configs"],
    queryFn: api.getAllConfigs,
  });
  const allConfigs = configsData?.configs || [];

  const { data: fieldTreeData } = useQuery({
    queryKey: ["doc-field-tree"],
    queryFn: api.getFieldTree,
  });
  const fieldTree = fieldTreeData?.fieldTree || [];

  const [formData, setFormData] = useState({
    templateFile: null,
    dataSources: [],
    placeholders: [],
    filters: [],
  });

  const [selectedPlaceholderIdx, setSelectedPlaceholderIdx] = useState(null);

  const activeConfigForButton = allConfigs.find(
    c => c.officeKey === selectedOffice && c.pageId === selectedPage && c.buttonLabel === selectedButton
  );

  useEffect(() => {
    if (activeConfigForButton) {
      setActiveConfig(activeConfigForButton);
      setFormData({
        templateFile: activeConfigForButton.templateFile || null,
        dataSources: activeConfigForButton.dataSources || [],
        placeholders: activeConfigForButton.placeholders || [],
        filters: activeConfigForButton.filters || [],
      });
    } else {
      setActiveConfig(null);
      setFormData({ templateFile: null, dataSources: [], placeholders: [], filters: [] });
    }
  }, [activeConfigForButton]);

  const handleSelectOffice = (key) => {
    setSelectedOffice(key);
    setSelectedPage(null);
    setSelectedButton(null);
    setConfigMode(false);
    setActiveConfig(null);
    setShowPreview(false);
  };

  const handleSelectPage = (pageId) => {
    setSelectedPage(pageId);
    setSelectedButton(null);
    setConfigMode(false);
    setActiveConfig(null);
    setShowPreview(false);
  };

  const handleSelectButton = (button) => {
    setSelectedButton(button);
    setConfigMode(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("template", file);
    if (activeConfig?._id) fd.append("configId", activeConfig._id);
    const res = await api.uploadTemplate(fd);
    if (res.success) {
      toast.success("تم رفع الملف بنجاح");
      setFormData(prev => ({
        ...prev,
        templateFile: { fileName: res.fileName, fileUrl: res.fileUrl, originalName: res.originalName, fileType: res.fileType },
        placeholders: res.placeholders?.map(p => ({ ...p, sourceModel: "" })) || prev.placeholders,
      }));
      queryClient.invalidateQueries({ queryKey: ["doc-configs"] });
    }
  };

  const addDataSource = () => {
    if (formData.dataSources.length >= 5) {
      toast.error("يمكن إضافة 5 مصادر بيانات كحد أقصى");
      return;
    }
    const available = fieldTree.filter(m => !formData.dataSources.find(d => d.model === m.model));
    if (available.length === 0) {
      toast.error("تم إضافة جميع المصادر المتاحة");
      return;
    }
    const first = available[0];
    setFormData(prev => ({
      ...prev,
      dataSources: [...prev.dataSources, { model: first.model, label: first.label }],
    }));
  };

  const removeDataSource = (idx) => {
    setFormData(prev => {
      const removed = prev.dataSources[idx];
      return {
        ...prev,
        dataSources: prev.dataSources.filter((_, i) => i !== idx),
        placeholders: prev.placeholders.filter(p => p.sourceModel !== removed?.label),
      };
    });
  };

  const updateDataSource = (idx, modelKey) => {
    const model = fieldTree.find(m => m.model === modelKey);
    setFormData(prev => {
      const updated = [...prev.dataSources];
      const oldLabel = updated[idx]?.label;
      updated[idx] = { model: modelKey, label: model?.label || modelKey };
      return {
        ...prev,
        dataSources: updated,
        placeholders: prev.placeholders.map(p =>
          p.sourceModel === oldLabel ? { ...p, sourceModel: model?.label || modelKey } : p
        ),
      };
    });
  };

  const handleSelectField = (path, label) => {
    if (selectedPlaceholderIdx === null) return;
    setFormData(prev => {
      const updated = [...prev.placeholders];
      // path format: "sourceLabel:model.field" or "sourceLabel:model.rel.field"
      const parts = path.split(":");
      const sourceLabel = parts[0];
      const fieldPath = parts.slice(1).join(":");
      // extract field label from path
      const pathParts = fieldPath.split(".");
      const fieldLabel = pathParts[pathParts.length - 1];
      updated[selectedPlaceholderIdx] = {
        ...updated[selectedPlaceholderIdx],
        sourceModel: sourceLabel,
        fieldPath: fieldPath,
        fieldLabel: fieldLabel,
      };
      return { ...prev, placeholders: updated };
    });
  };

  const handleFieldSearchSelect = (idx, sourceLabel, fieldPath) => {
    setFormData(prev => {
      const updated = [...prev.placeholders];
      const pathParts = fieldPath.split(".");
      const fieldLabel = pathParts[pathParts.length - 1];
      updated[idx] = {
        ...updated[idx],
        sourceModel: sourceLabel,
        fieldPath,
        fieldLabel,
      };
      return { ...prev, placeholders: updated };
    });
  };

  // Inject click-capture script into the iframe so elements glow and send postMessage on click
  const injectClickCapture = useCallback((activate) => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc) return;
      // Remove any existing injected overlay
      const existing = doc.getElementById('__field_picker_style__');
      if (existing) existing.remove();
      const existingHandler = doc.getElementById('__field_picker_handler__');
      if (existingHandler) existingHandler.remove();
      if (!activate) {
        // Remove cursor style from body
        doc.body.style.cursor = '';
        doc.body.style.outline = '';
        return;
      }
      // Inject CSS for hover highlights
      const style = doc.createElement('style');
      style.id = '__field_picker_style__';
      style.textContent = `
        .__field_pick_hover { outline: 2.5px solid #7c3aed !important; background: rgba(124,58,237,0.08) !important; cursor: crosshair !important; border-radius: 3px; }
        body.__field_picking * { cursor: crosshair !important; }
      `;
      doc.head.appendChild(style);
      doc.body.classList.add('__field_picking');
      // Inject event handlers
      const script = doc.createElement('script');
      script.id = '__field_picker_handler__';
      script.textContent = `
        (function() {
          if (window.__fieldPickerActive) return;
          window.__fieldPickerActive = true;
          var lastEl = null;
          function onOver(e) {
            if (lastEl && lastEl !== e.target) lastEl.classList.remove('__field_pick_hover');
            e.target.classList.add('__field_pick_hover');
            lastEl = e.target;
            e.stopPropagation();
          }
          function onClick(e) {
            e.preventDefault();
            e.stopPropagation();
            var el = e.target;
            var text = (el.textContent || el.innerText || '').trim().replace(/\\s+/g,' ').substring(0,80);
            var fieldKey = el.getAttribute('data-field') || el.getAttribute('data-key') ||
              el.getAttribute('data-column') || el.getAttribute('name') ||
              el.getAttribute('id') || '';
            var label = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder') || text;
            window.parent.postMessage({ type: 'FIELD_PICKER_SELECT', text: text, fieldKey: fieldKey, label: label }, '*');
            cleanup();
          }
          function cleanup() {
            document.removeEventListener('mouseover', onOver, true);
            document.removeEventListener('click', onClick, true);
            document.body.classList.remove('__field_picking');
            if (lastEl) lastEl.classList.remove('__field_pick_hover');
            window.__fieldPickerActive = false;
          }
          document.addEventListener('mouseover', onOver, true);
          document.addEventListener('click', onClick, true);
        })();
      `;
      doc.body.appendChild(script);
    } catch (err) {
      console.warn('Field picker injection failed (cross-origin?):', err);
    }
  }, []);

  // Listen for postMessage from iframe
  useEffect(() => {
    const handler = (e) => {
      if (!e.data || e.data.type !== 'FIELD_PICKER_SELECT') return;
      const { fieldKey, label, text } = e.data;
      if (activeFilterPickerIdx === null) return;
      const resolvedField = fieldKey || text || label;
      const resolvedLabel = label || text || fieldKey;
      setFormData(prev => {
        const updated = [...prev.filters];
        updated[activeFilterPickerIdx] = {
          ...updated[activeFilterPickerIdx],
          field: resolvedField,
          label: resolvedLabel,
          selectedByPageClick: true,
        };
        return { ...prev, filters: updated };
      });
      setActiveFilterPickerIdx(null);
      // Deactivate picker in iframe
      injectClickCapture(false);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [activeFilterPickerIdx, injectClickCapture]);

  // When activeFilterPickerIdx changes, activate/deactivate iframe picker
  useEffect(() => {
    if (!showPreview) return;
    injectClickCapture(activeFilterPickerIdx !== null);
  }, [activeFilterPickerIdx, showPreview, injectClickCapture]);

  const addFilter = () => {
    setFormData(prev => ({
      ...prev,
      filters: [...prev.filters, { field: "", value: "", label: "", sourceModel: "", selectedByPageClick: false }],
    }));
  };

  const updateFilter = (index, field, value) => {
    setFormData(prev => {
      const updated = [...prev.filters];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, filters: updated };
    });
  };

  const removeFilter = (index) => {
    setFormData(prev => ({
      ...prev,
      filters: prev.filters.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    if (!selectedOffice || !selectedPage || !selectedButton) return;
    const currentPage = pages.find(p => p.id === selectedPage);
    const payload = {
      officeKey: selectedOffice,
      officeLabel: offices.find(o => o.key === selectedOffice)?.label || selectedOffice,
      pageId: selectedPage,
      pageLabel: currentPage?.label || selectedPage,
      pageRoute: currentPage?.route || "",
      buttonId: selectedButton,
      buttonLabel: selectedButton,
      dataSources: formData.dataSources,
      placeholders: formData.placeholders,
      filters: formData.filters,
    };
    try {
      if (activeConfig?._id) {
        await api.updateConfig(activeConfig._id, payload);
        toast.success("تم تحديث التكوين");
      } else {
        await api.createConfig(payload);
        toast.success("تم حفظ التكوين");
      }
      queryClient.invalidateQueries({ queryKey: ["doc-configs"] });
    } catch (err) {
      toast.error(err.response?.data?.message || "حدث خطأ");
    }
  };

  const handleDelete = async () => {
    if (!activeConfig?._id) return;
    try {
      await api.deleteConfig(activeConfig._id);
      toast.success("تم حذف التكوين");
      setActiveConfig(null);
      setFormData({ templateFile: null, dataSources: [], placeholders: [], filters: [] });
      queryClient.invalidateQueries({ queryKey: ["doc-configs"] });
    } catch { toast.error("حدث خطأ"); }
  };

  const getSourceData = (sourceLabel) => {
    const ds = fieldTree.find(m => m.label === sourceLabel);
    return ds || null;
  };

  const currentPageRoute = pages.find(p => p.id === selectedPage)?.route;

  return (
    <div className="h-full flex flex-col gap-4 p-4 bg-gray-50" dir="rtl">
      <PageTitle title="وضع التعديل للمرفقات" subtitle="تكوين قالب المستند لكل زر في صفحات المكاتب" />

      <div className="flex gap-4 flex-1 min-h-0">
        {/* ═══ Left Panel: Office / Page / Button Tree ═══ */}
        <div className="w-72 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden shrink-0">
          <div className="p-3 bg-gradient-to-l from-blue-600 to-blue-700 text-white font-bold text-sm">
            المكاتب - فرع التموين
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {offices.map(office => (
              <div key={office.key}>
                <div
                  onClick={() => handleSelectOffice(office.key)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm font-medium transition-colors ${
                    selectedOffice === office.key
                      ? "bg-blue-100 text-blue-800 border-r-4 border-blue-600"
                      : "hover:bg-gray-100 text-gray-700"
                  }`}
                >
                  <span>{OFFICE_ICONS[office.key] || "📁"}</span>
                  <span>{office.label}</span>
                  {allConfigs.filter(c => c.officeKey === office.key).length > 0 && (
                    <span className="mr-auto bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">
                      {allConfigs.filter(c => c.officeKey === office.key).length}
                    </span>
                  )}
                </div>

                {selectedOffice === office.key && pages.map(page => (
                  <div key={page.id} className="mr-4">
                    <div
                      onClick={() => handleSelectPage(page.id)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer text-xs transition-colors ${
                        selectedPage === page.id
                          ? "bg-amber-50 text-amber-800 border-r-2 border-amber-500"
                          : "hover:bg-gray-50 text-gray-600"
                      }`}
                    >
                      <span>📄</span>
                      <span>{page.label}</span>
                    </div>

                    {selectedPage === page.id && page.buttons?.map(btn => {
                      const hasCfg = allConfigs.find(
                        c => c.officeKey === office.key && c.pageId === page.id && c.buttonLabel === btn
                      );
                      return (
                        <div
                          key={btn}
                          onClick={() => handleSelectButton(btn)}
                          className={`mr-6 flex items-center gap-1 px-3 py-1 rounded-md cursor-pointer text-xs transition-colors ${
                            selectedButton === btn
                              ? "bg-green-100 text-green-800 border-r-2 border-green-500 font-bold"
                              : "hover:bg-gray-50 text-gray-500"
                          }`}
                        >
                          <span>{hasCfg ? "✅" : "🔘"}</span>
                          <span className="truncate">{btn}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ═══ Right Panel: Configuration ═══ */}
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
          {!configMode ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-lg">
              اختر مكتب ← صفحة ← زر لبدء التكوين
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">{selectedButton}</h2>
                  <p className="text-sm text-gray-500">
                    {offices.find(o => o.key === selectedOffice)?.label} / {pages.find(p => p.id === selectedPage)?.label}
                  </p>
                </div>
                <div className="flex gap-2">
                  {activeConfig && <Button variant="danger" size="sm" onClick={handleDelete}>🗑️ حذف</Button>}
                  <Button variant="primary" size="sm" onClick={handleSave}>💾 حفظ</Button>
                </div>
              </div>

              {/* Step 1: Upload Template */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="font-bold text-sm mb-3 text-blue-700">١. رفع ملف القالب</h3>
                <div className="flex items-center gap-4 flex-wrap">
                  <label className="cursor-pointer bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm transition-colors">
                    📤 اختيار ملف
                    <input type="file" accept=".docx,.xlsx,.pdf" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <span className="text-sm text-gray-600">
                    {formData.templateFile?.originalName ? `الملف: ${formData.templateFile.originalName}` : "لم يتم رفع ملف بعد"}
                  </span>
                  {formData.templateFile?.fileUrl && (
                    <a href={`http://localhost:5000/${formData.templateFile.fileUrl}`} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm">معاينة</a>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-2">يدعم: Word (.docx), Excel (.xlsx), PDF (.pdf)</p>
              </div>

              {/* Step 2: Placeholders Display */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="font-bold text-sm mb-3 text-blue-700">٢. البليس هولدرز المستخرجة</h3>
                {formData.placeholders.length === 0 ? (
                  <p className="text-sm text-gray-400">قم برفع ملف لاستخراج البليس هولدرز تلقائياً</p>
                ) : (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {formData.placeholders.map((ph, i) => (
                      <span
                        key={i}
                        onClick={() => setSelectedPlaceholderIdx(i)}
                        className={`cursor-pointer px-3 py-1 rounded-full text-sm font-mono transition-colors ${
                          selectedPlaceholderIdx === i
                            ? "bg-green-600 text-white ring-2 ring-green-300"
                            : ph.sourceModel ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {`{{${ph.number}}}`}
                        {ph.fieldLabel && <span className="mr-1 text-xs">({ph.fieldLabel})</span>}
                      </span>
                    ))}
                  </div>
                )}
                {selectedPlaceholderIdx !== null && formData.placeholders[selectedPlaceholderIdx] && (
                  <p className="text-xs text-gray-500">
                    اختر مصدر بيانات وحقل للبليس هولدر <strong>{`{{${formData.placeholders[selectedPlaceholderIdx].number}}}`}</strong>
                  </p>
                )}
              </div>

              {/* Step 3: Data Sources */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm text-blue-700">٣. مصادر البيانات</h3>
                  <button onClick={addDataSource} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors">
                    ➕ إضافة مصدر بيانات
                  </button>
                </div>

                {formData.dataSources.map((ds, i) => (
                  <div key={i} className="mb-3 p-3 bg-white rounded-lg border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <select
                        value={ds.model}
                        onChange={(e) => updateDataSource(i, e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white flex-1"
                      >
                        {fieldTree.map(m => (
                          <option key={m.model} value={m.model} disabled={!!formData.dataSources.find(d => d.model === m.model && d.model !== ds.model)}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <button onClick={() => removeDataSource(i)} className="text-red-500 hover:text-red-700 text-lg">✕</button>
                    </div>

                    {selectedPlaceholderIdx !== null && (
                      <FieldSelectorPanel
                        fieldTree={fieldTree.filter(m => m.model === ds.model)}
                        sourceLabel={ds.label}
                        selectedPath={
                          formData.placeholders[selectedPlaceholderIdx]?.sourceModel === ds.label
                            ? `${ds.label}:${formData.placeholders[selectedPlaceholderIdx].fieldPath}`
                            : ""
                        }
                        onSelectField={handleSelectField}
                      />
                    )}
                  </div>
                ))}

                {formData.dataSources.length === 0 && (
                  <p className="text-sm text-gray-400">أضف مصدر بيانات لبدء ربط البليس هولدرز بالحقول</p>
                )}

                {/* Placeholder Mapping Table */}
                {formData.dataSources.length > 0 && formData.placeholders.length > 0 && (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-gray-200">
                          <th className="p-2 text-right border">#</th>
                          <th className="p-2 text-right border">البليس هولدر</th>
                          <th className="p-2 text-right border">مصدر البيانات</th>
                          <th className="p-2 text-right border">حقل البيانات</th>
                          <th className="p-2 text-right border">نوع البيان</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.placeholders.map((ph, i) => {
                          const sources = formData.dataSources;
                          return (
                            <tr key={i} className={`hover:bg-blue-50 ${selectedPlaceholderIdx === i ? "bg-green-50" : ""}`}
                                onClick={() => setSelectedPlaceholderIdx(i)}>
                              <td className="p-2 border text-gray-400">{i + 1}</td>
                              <td className="p-2 border font-mono text-blue-700">{`{{${ph.number}}}`}</td>
                              <td className="p-2 border">
                                <select
                                  value={ph.sourceModel}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setFormData(prev => {
                                      const updated = [...prev.placeholders];
                                      updated[i] = { ...updated[i], sourceModel: val, fieldPath: "", fieldLabel: "" };
                                      return { ...prev, placeholders: updated };
                                    });
                                  }}
                                  className="border border-gray-300 rounded px-2 py-1 text-xs w-full bg-white"
                                >
                                  <option value="">-- اختر --</option>
                                  {sources.map(s => (
                                    <option key={s.label} value={s.label}>{s.label}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-2 border">
                                {ph.sourceModel && (
                                  <select
                                    value={ph.fieldPath}
                                    onChange={(e) => handleFieldSearchSelect(i, ph.sourceModel, e.target.value)}
                                    className="border border-gray-300 rounded px-2 py-1 text-xs w-full bg-white"
                                  >
                                    <option value="">-- اختر --</option>
                                    {(() => {
                                      const src = getSourceData(ph.sourceModel);
                                      if (!src) return null;
                                      const opts = [];
                                      src.fields?.forEach(f => {
                                        const fullPath = `${src.model}.${f.key}`;
                                        opts.push(<option key={fullPath} value={fullPath}>{f.label}</option>);
                                      });
                                      if (src.relations) {
                                        for (const [relKey, rel] of Object.entries(src.relations)) {
                                          const relModel = fieldTree.find(m => m.model === rel.model);
                                          if (relModel) {
                                            relModel.fields.forEach(f => {
                                              const fullPath = `${src.model}.${relKey}.${f.key}`;
                                              opts.push(<option key={fullPath} value={fullPath}>{rel.label} ← {f.label}</option>);
                                            });
                                          }
                                        }
                                      }
                                      return opts;
                                    })()}
                                  </select>
                                )}
                              </td>
                              <td className="p-2 border text-gray-500 text-xs">{ph.fieldLabel || "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Step 4: Filters with visual preview */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm text-blue-700">٤. الفلاتر</h3>
                  <button onClick={addFilter} className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors">
                    ➕ إضافة فلتر
                  </button>
                </div>

                <div className="mb-3 flex gap-4 text-sm">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="radio" name="filterMode" checked={filterMode === "dropdown"} onChange={() => setFilterMode("dropdown")} />
                    <span>قائمة منسدلة</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="radio" name="filterMode" checked={filterMode === "visual"} onChange={() => setFilterMode("visual")} />
                    <span>اختيار من الصفحة</span>
                  </label>
                </div>

                {filterMode === "visual" && (
                  <div className="mb-3">
                    <button
                      onClick={() => {
                        setShowPreview(v => !v);
                        setActiveFilterPickerIdx(null);
                      }}
                      className="text-xs bg-purple-600 text-white px-3 py-1.5 rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      {showPreview ? "🔼 إخفاء معاينة الصفحة" : "👁️ عرض الصفحة"}
                    </button>
                    {showPreview && currentPageRoute && (
                      <div className="mt-2 relative">
                        {activeFilterPickerIdx !== null && (
                          <div
                            className="absolute inset-0 z-10 flex items-start justify-center pt-4 pointer-events-none"
                            style={{ background: 'rgba(124,58,237,0.08)' }}
                          >
                            <div className="bg-purple-700 text-white text-sm font-bold px-4 py-2 rounded-xl shadow-lg animate-pulse pointer-events-none">
                              🖱️ انقر على أي عنصر في الصفحة لتحديده كفلتر
                            </div>
                          </div>
                        )}
                        <div
                          className={`border-2 rounded-lg overflow-hidden transition-all ${
                            activeFilterPickerIdx !== null
                              ? 'border-purple-500 shadow-lg shadow-purple-200'
                              : 'border-purple-300'
                          }`}
                          style={{ height: "420px" }}
                        >
                          <iframe
                            ref={iframeRef}
                            src={`http://localhost:5173${currentPageRoute}`}
                            className="w-full h-full"
                            title="معاينة الصفحة"
                            onLoad={() => {
                              if (activeFilterPickerIdx !== null) {
                                injectClickCapture(true);
                              }
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {formData.filters.length === 0 ? (
                  <p className="text-sm text-gray-400">لا توجد فلاتر. أضف فلتراً لتصفية البيانات.</p>
                ) : (
                  <div className="space-y-2">
                    {formData.filters.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-200">
                        <select
                          value={f.sourceModel}
                          onChange={(e) => updateFilter(i, "sourceModel", e.target.value)}
                          className="border border-gray-300 rounded px-2 py-1 text-xs w-28 bg-white"
                        >
                          <option value="">المصدر</option>
                          {formData.dataSources.map(s => (
                            <option key={s.label} value={s.label}>{s.label}</option>
                          ))}
                        </select>
                        {filterMode === "dropdown" ? (
                          <>
                            <select
                              value={f.field}
                              onChange={(e) => updateFilter(i, "field", e.target.value)}
                              className="border border-gray-300 rounded px-2 py-1 text-xs flex-1 bg-white"
                            >
                              <option value="">-- اختر حقل الفلتر --</option>
                              {formData.dataSources.map(ds => {
                                const src = fieldTree.find(m => m.model === ds.model);
                                if (!src) return null;
                                return (src.fields || []).map(fld => (
                                  <option key={fld.key} value={`${ds.model}.${fld.key}`}>{ds.label} / {fld.label}</option>
                                ));
                              })}
                            </select>
                          </>
                        ) : (
                          <>
                            <input
                              placeholder="حقل الفلتر (اختر من الصفحة)"
                              value={f.field}
                              onChange={(e) => updateFilter(i, "field", e.target.value)}
                              className={`border rounded px-2 py-1 text-xs flex-1 ${
                                activeFilterPickerIdx === i
                                  ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-300'
                                  : f.selectedByPageClick
                                  ? 'border-green-400 bg-green-50'
                                  : 'border-gray-300 bg-yellow-50'
                              }`}
                            />
                            <button
                              onClick={() => {
                                if (!showPreview) {
                                  setShowPreview(true);
                                }
                                setActiveFilterPickerIdx(prev => prev === i ? null : i);
                              }}
                              title="انقر لتفعيل وضع اختيار الحقل من الصفحة"
                              className={`text-xs px-2 py-1 rounded-lg transition-colors font-semibold ${
                                activeFilterPickerIdx === i
                                  ? 'bg-purple-700 text-white animate-pulse'
                                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                              }`}
                            >
                              {activeFilterPickerIdx === i ? '⏳ انتظار...' : '🖱️ اختر'}
                            </button>
                          </>
                        )}
                        <input
                          placeholder="تسمية"
                          value={f.label}
                          onChange={(e) => updateFilter(i, "label", e.target.value)}
                          className="border border-gray-300 rounded px-2 py-1 text-xs w-24"
                        />
                        <button onClick={() => removeFilter(i)} className="text-red-500 hover:text-red-700 text-lg">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 5: Save & Test */}
              <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                <h3 className="font-bold text-sm mb-2 text-yellow-700">٥. حفظ واختبار</h3>
                <p className="text-xs text-gray-600 mb-3">سيتم حفظ التكوين في قاعدة البيانات. يمكن أيضاً تصدير JSON أو اختبار التحميل.</p>
                <div className="flex gap-2 flex-wrap">
                  <Button variant="primary" size="sm" onClick={handleSave}>💾 حفظ التكوين</Button>
                  {activeConfig?._id && (
                    <>
                      <Button variant="secondary" size="sm" onClick={async () => {
                        try {
                          await api.saveConfigToJsonFile(activeConfig._id);
                          toast.success("تم حفظ ملف JSON");
                        } catch { toast.error("حدث خطأ"); }
                      }}>📄 تصدير JSON</Button>
                      <Button variant="secondary" size="sm" onClick={async () => {
                        try {
                          const res = await api.generateDocumentAttachment(activeConfig._id);
                          const cd = res.headers["content-disposition"];
                          const match = cd?.match(/filename="?([^"]+)"?/);
                          const fn = match ? decodeURIComponent(match[1]) : "document.docx";
                          const url = window.URL.createObjectURL(new Blob([res.data]));
                          const a = document.createElement("a");
                          a.href = url; a.download = fn; a.click();
                          window.URL.revokeObjectURL(url);
                          toast.success("تم تحميل المستند");
                        } catch { toast.error("خطأ في التوليد"); }
                      }}>⬇️ اختبار التحميل</Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
