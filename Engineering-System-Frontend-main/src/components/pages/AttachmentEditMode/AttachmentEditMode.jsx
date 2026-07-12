import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import Button from "../../ui/Button/Button";
import { BiPlus, BiTrash, BiSearch, BiSave, BiUpload, BiDownload, BiTable, BiFile } from "react-icons/bi";
import * as api from "../../../api/documentAttachmentAPI";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";

const OFFICE_ICONS = {
  accounting: "🧮", purchasing: "🛒", contracts: "📜", budget: "💰",
  supplies: "📦", follow_up: "📋", maintenance: "🔧", publishing: "📢",
};

const MODES_STATIC = ["سجل واحد", "قائمة (عدة سجلات)", "تكرار على صفوف الجدول"];

const FIELD_OPTIONS = [
  "اسم المشروع", "كود المشروع", "اسم العقد", "رقم العقد",
  "قيمة العقد", "اسم المقايسة", "رقم المقايسة", "قيمة المقايسة",
  "اسم الشركة", "رقم المذكرة", "المبلغ", "التاريخ", "الحالة", "ملاحظات",
];

export default function AttachmentEditMode() {
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedPageLabel, setSelectedPageLabel] = useState("");
  const [selectedButton, setSelectedButton] = useState(null);
  const [exportType, setExportType] = useState("word");
  const [selectedModel, setSelectedModel] = useState(MODES_STATIC[0]);
  const [selectedMode, setSelectedMode] = useState(MODES_STATIC[0]);
  const [description, setDescription] = useState("");
  const [filterRows, setFilterRows] = useState([
    { name: "", value: "" },
  ]);
  const [templateFileName, setTemplateFileName] = useState("");
  const [templateFields, setTemplateFields] = useState([]);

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

  const currentPage = pages.find(p => p.id === selectedPage);
  const buttons = currentPage?.buttons || [];

  const handleSelectOffice = (key) => {
    setSelectedOffice(key);
    setSelectedPage(null);
    setSelectedPageLabel("");
    setSelectedButton(null);
  };

  const handleSelectPage = (pageId, label) => {
    setSelectedPage(pageId);
    setSelectedPageLabel(label);
    setSelectedButton(null);
    setDescription(`قائمة بيانات ${label}`);
  };

  const handleSelectButton = (btn) => {
    setSelectedButton(btn);
  };

  const addFilterRow = () => {
    setFilterRows([...filterRows, { name: "", value: "" }]);
  };

  const removeLastFilter = () => {
    setFilterRows((prev) => prev.slice(0, -1));
  };

  const updateFilter = (index, field, val) => {
    const updated = [...filterRows];
    updated[index][field] = val;
    setFilterRows(updated);
  };

  const handleTemplateFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setTemplateFileName(file.name);

    if (file.name.endsWith(".xlsx")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const matches = new Set();
        let hasError = false;

        workbook.SheetNames.forEach((sheetName) => {
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

          // Track placeholders per column index
          const placeholdersPerCol = {};

          jsonData.forEach((row) => {
            row.forEach((cell, colIndex) => {
              if (typeof cell === "string") {
                const regex = /\{\{(\d+)\}\}/g;
                let match;
                while ((match = regex.exec(cell)) !== null) {
                  matches.add(parseInt(match[1], 10));
                  placeholdersPerCol[colIndex] = (placeholdersPerCol[colIndex] || 0) + 1;
                }
              }
            });
          });

          // Check if any column has more than one placeholder
          Object.values(placeholdersPerCol).forEach((count) => {
            if (count > 1) hasError = true;
          });
        });

        if (hasError) {
          toast.error("يوجد عمود يحتوي على أكثر من بليسهولدر واحد، وهذا غير مسموح.");
          setTemplateFields([]);
          return;
        }

        const sortedNumbers = Array.from(matches).sort((a, b) => a - b);
        setTemplateFields(
          sortedNumbers.map((num) => ({
            templateKey: num,
            mappedField: "",
          }))
        );
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target.result;
        const regex = /\{\{(\d+)\}\}/g;
        const matches = new Set();
        let match;

        while ((match = regex.exec(content)) !== null) {
          matches.add(parseInt(match[1], 10));
        }

        const sortedNumbers = Array.from(matches).sort((a, b) => a - b);
        setTemplateFields(
          sortedNumbers.map((num) => ({
            templateKey: num,
            mappedField: "",
          }))
        );
      };
      reader.readAsText(file);
    }
  };

  const updateFieldMapping = (index, value) => {
    const updated = [...templateFields];
    updated[index].mappedField = value;
    setTemplateFields(updated);
  };

  return (
    <section className="flex flex-col h-full gap-4 p-4" dir="rtl">
      <PageTitle title="وضع التعديل للمرفقات" />

      <div className="bg-primary-500 text-primary-content-500 text-xl font-bold text-center py-3 rounded-lg shadow-sm">
        منشئ قوالب المستندات
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* ═══ Left Panel: Office / Page / Button Tree ═══ */}
        <div className="w-72 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden shrink-0">
          <div className="p-3 bg-gradient-to-l from-blue-600 to-blue-700 text-white font-bold text-sm">
            المكاتب والصفحات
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
                </div>

                {selectedOffice === office.key && pages.map(page => (
                  <div key={page.id} className="mr-4">
                    <div
                      onClick={() => handleSelectPage(page.id, page.label)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer text-xs transition-colors ${
                        selectedPage === page.id
                          ? "bg-amber-50 text-amber-800 border-r-2 border-amber-500"
                          : "hover:bg-gray-50 text-gray-600"
                      }`}
                    >
                      <span>📄</span>
                      <span>{page.label}</span>
                    </div>

                    {selectedPage === page.id && page.buttons?.map(btn => (
                      <div
                        key={btn}
                        onClick={() => handleSelectButton(btn)}
                        className={`mr-6 flex items-center gap-1 px-3 py-1 rounded-md cursor-pointer text-xs transition-colors ${
                          selectedButton === btn
                            ? "bg-green-100 text-green-800 border-r-2 border-green-500 font-bold"
                            : "hover:bg-gray-50 text-gray-500"
                        }`}
                      >
                        <span>🔘</span>
                        <span className="truncate">{btn}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
            {offices.length === 0 && (
              <p className="text-xs text-gray-400 p-2 text-center">جاري تحميل المكاتب...</p>
            )}
          </div>
        </div>

        {/* ═══ Right Panel: Configuration ═══ */}
        <div className="flex-1 flex flex-col gap-4 min-h-0">
          {!selectedButton ? (
            <Card>
              <CardBody>
                <p className="text-gray-400 text-center py-8">
                  اختر مكتب ← صفحة ← زر لبدء تكوين القالب
                </p>
              </CardBody>
            </Card>
          ) : (
            <>
              {/* Selected Location Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-sm text-blue-800">
                <span className="font-bold">المكتب:</span> {offices.find(o => o.key === selectedOffice)?.label} |
                <span className="font-bold mr-2">الصفحة:</span> {selectedPageLabel} |
                <span className="font-bold mr-2">الزر:</span> {selectedButton}
              </div>

              {/* Template Settings */}
              <Card>
                <CardHeader>إعدادات القالب</CardHeader>
                <CardBody className="space-y-3">
                  <div className="flex items-center gap-2">
                    <label className="font-bold text-sm min-w-[80px] text-right">الزر/الإجراء:</label>
                    <select
                      value={selectedButton}
                      onChange={(e) => setSelectedButton(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      {buttons.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="font-bold text-sm min-w-[80px] text-right">نوع التصدير:</label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-1 text-sm cursor-pointer">
                        <input
                          type="radio" name="exportType" value="word"
                          checked={exportType === "word"}
                          onChange={() => setExportType("word")}
                        />
                        Word (.docx)
                      </label>
                      <label className="flex items-center gap-1 text-sm cursor-pointer">
                        <input
                          type="radio" name="exportType" value="excel"
                          checked={exportType === "excel"}
                          onChange={() => setExportType("excel")}
                        />
                        Excel (.xlsx)
                      </label>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Data Context Panel */}
              <Card>
                <CardHeader>سياق البيانات (مصدر البيانات والتصفية)</CardHeader>
                <CardBody className="space-y-3">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 flex-1">
                      <label className="font-bold text-sm min-w-[50px] text-right">المصدر:</label>
                      <select
                        value={selectedModel}
                        onChange={(e) => setSelectedModel(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        {MODES_STATIC.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2 flex-1">
                      <label className="font-bold text-sm min-w-[50px] text-right">النوع:</label>
                      <select
                        value={selectedMode}
                        onChange={(e) => setSelectedMode(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        {MODES_STATIC.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="font-bold text-sm min-w-[50px] text-right">الوصف:</label>
                    <input
                      type="text" value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="font-bold text-sm text-red-600">فلاتر التصفية:</label>
                    <Button size="sm" variant="success" icon={<BiPlus />} onClick={addFilterRow}>
                      إضافة فلتر
                    </Button>
                    <Button size="sm" variant="danger" icon={<BiTrash />} onClick={removeLastFilter}>
                      حذف آخر فلتر
                    </Button>
                  </div>

                  <div className="space-y-1">
                    {filterRows.map((row, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <label className="text-xs min-w-[50px] text-right">اسم الفلتر:</label>
                        <input
                          type="text" value={row.name}
                          onChange={(e) => updateFilter(idx, "name", e.target.value)}
                          className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                        <label className="text-xs min-w-[40px] text-right">القيمة:</label>
                        <input
                          type="text" value={row.value}
                          onChange={(e) => updateFilter(idx, "value", e.target.value)}
                          className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>

              {/* Editor Section */}
              <Card className="flex-1">
                <CardHeader>{exportType === "word" ? "محرر محتوى المستند" : "محرر جدول Excel"}</CardHeader>
                <CardBody className="flex flex-col gap-2 flex-1">
                  {exportType === "word" ? (
                    <>
                      <div className="flex items-center gap-2 bg-gray-100 p-2 rounded">
                        <Button size="sm" variant="success" icon={<BiPlus />}>إضافة حقل بيانات</Button>
                        <Button size="sm" variant="danger" icon={<BiTrash />}>مسح الكل</Button>
                        <Button size="sm" variant="secondary" icon={<BiSearch />}>معاينة الحقول</Button>
                      </div>

                      <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <BiFile className="size-5 text-amber-600" />
                        <label className="font-bold text-sm text-gray-700 min-w-[80px]">اختيار تمبلت:</label>
                        <input
                          type="file" accept=".txt,.doc,.docx,.html,.xml,.json,.csv"
                          onChange={handleTemplateFileChange}
                          className="flex-1 text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-amber-100 file:text-amber-700 hover:file:bg-amber-200 file:cursor-pointer"
                        />
                        {templateFileName && (
                          <span className="text-xs text-gray-500">: {templateFileName}</span>
                        )}
                      </div>

                      {templateFields.length > 0 && (
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                          <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                            <span className="text-sm font-bold text-gray-700">ربط الحقول</span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-gray-50 border-b border-gray-200">
                                  <th className="text-right px-3 py-2 font-bold text-gray-600 w-16">#</th>
                                  <th className="text-right px-3 py-2 font-bold text-gray-600">الرقم في القالب</th>
                                  <th className="text-right px-3 py-2 font-bold text-gray-600">الحقل المختار</th>
                                </tr>
                              </thead>
                              <tbody>
                                {templateFields.map((field, idx) => (
                                  <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                                    <td className="px-3 py-2 text-gray-500">{idx + 1}</td>
                                    <td className="px-3 py-2">
                                      <code className="bg-gray-100 text-primary-600 font-bold px-2 py-0.5 rounded text-xs">
                                        {'{'}{field.templateKey}{'}'}
                                      </code>
                                    </td>
                                    <td className="px-3 py-2">
                                      <select
                                        value={field.mappedField}
                                        onChange={(e) => updateFieldMapping(idx, e.target.value)}
                                        className="w-full px-2 py-1.5 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                                      >
                                        <option value="">-- اختر الحقل --</option>
                                        {FIELD_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                      </select>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      <textarea
                        className="flex-1 w-full min-h-[300px] p-4 border border-gray-300 rounded text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 font-[Cairo]"
                        dir="rtl"
                        defaultValue={`بسم الله الرحمن الرحيم\n\n{{المشروع ==> الاسم}}\nكود المشروع: {{المشروع ==> الكود}}\n\nبيانات العقد:\n- اسم العقد: {{العقد ==> اسم العقد}}\n- قيمة العقد: {{العقد ==> قيمة العقد}}\n\nالتوقيع: _______________`}
                      />
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 bg-gray-100 p-2 rounded">
                        <Button size="sm" variant="success" icon={<BiPlus />}>إدراج حقل في الخلية</Button>
                        <Button size="sm" variant="info" icon={<BiDownload />}>تعبئة للأسفل</Button>
                        <Button size="sm" variant="primary" icon={<BiPlus />}>+ صف</Button>
                        <Button size="sm" variant="primary" icon={<BiTable />}>+ عمود</Button>
                        <Button size="sm" variant="danger" icon={<BiTrash />}>مسح</Button>
                      </div>

                      <div className="flex-1 overflow-auto border border-gray-300 rounded">
                        <table className="w-full border-collapse text-sm" dir="rtl">
                          <thead>
                            <tr>
                              <th className="w-8 bg-gray-100 border p-1 text-xs font-bold text-center">#</th>
                              {["A", "B", "C", "D", "E", "F", "G", "H"].map((col) => (
                                <th key={col} className="bg-gray-100 border p-1 text-xs font-bold text-center min-w-[120px]">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              ["", "اسم المشروع", "كود المشروع", "قيمة العقد", "تاريخ العقد", "الحالة", "", ""],
                              ["", "{{المشروع ==> الاسم}}", "{{المشروع ==> الكود}}", "{{العقد ==> قيمة العقد}}", "{{العقد ==> تاريخ العقد}}", "{{العقد ==> الحالة}}", "", ""],
                              ["", "", "", "", "", "", "", ""],
                              ["", "", "", "", "", "", "", ""],
                              ["", "", "", "", "", "", "", ""],
                            ].map((row, ri) => (
                              <tr key={ri}>
                                <td className="bg-gray-50 border p-1 text-xs font-bold text-center">{ri + 1}</td>
                                {row.map((cell, ci) => (
                                  <td key={ci} className="border p-1 text-xs text-right">
                                    {cell.includes("{{") ? (
                                      <span className="text-primary-500 font-bold">{cell}</span>
                                    ) : (
                                      cell || <span className="text-gray-300">&nbsp;</span>
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </CardBody>
              </Card>

              {/* Footer Actions */}
              <div className="flex items-center gap-2 py-2">
                <Button variant="primary" size="lg">تصدير المستند</Button>
                <Button variant="dark" icon={<BiSave />}>حفظ القالب</Button>
                <Button variant="dark" icon={<BiUpload />}>تحميل القالب</Button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
