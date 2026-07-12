import React, { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import { FaDownload, FaUpload } from "react-icons/fa";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { downloadBulkTemplate, importBulkExcel } from "../../../api/bulkImportAPI";
import { toEnglishDigits } from "../../../utils/numberUtils";

const modelOptions = [
  { value: "users", label: "المستخدمين" },
  { value: "companies", label: "الشركات" },
  { value: "projects", label: "المشاريع" },
  { value: "contracts", label: "العقود" },
  { value: "materials", label: "الخامات" },
  { value: "materials-company-allocations", label: "تسكين خامات علي الشركات" },
  { value: "procurements", label: "أوامر التوريد" },
  { value: "settlements", label: "التسويات" },
  { value: "panels", label: "اللوحات" },
  { value: "protocols", label: "البروتوكولات" },
  { value: "extract-advances", label: "المستخلصات" },
  { value: "incoming-letters", label: "الرسائل الواردة" },
  { value: "outgoing-letters", label: "الرسائل الصادرة" },
  { value: "bill-of-quantities", label: "المقايسات" },
  { value: "subprocurements", label: "طلبات التدبير" },
];

const templateDownloadNames = {
  companies: "الشركات.xlsx",
  contracts: "العقود.xlsx",
  procurements: "اوامر التوريد.xlsx",
  settlements: "التسويات.xlsx",
  subprocurements: "طلبات التدبير.xlsx",
  "bill-of-quantities": "المقايسات.xlsx",
  "extract-advances": "استمارات الصرف.xlsx",
  "materials-company-allocations": "تسجيل الخامات علي الشركات .xlsx",
};

const mapResponse = (data = {}) => {
  if (data.summary) return data;
  const inserted = Number(data.insertedCount || 0);
  const errors = Array.isArray(data.errors) ? data.errors : [];
  return {
    success: inserted > 0,
    summary: {
      total: inserted + errors.length,
      inserted,
      failed: errors.length,
    },
    errors: errors.map((item) => ({
      row: item.row,
      message: typeof item.message === 'string' ? item.message : typeof item.error === 'string' ? item.error : "خطأ غير معروف",
    })),
  };
};

const BulkImportForm = () => {
  const [selectedModel, setSelectedModel] = useState("contracts");
  const [result, setResult] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { control, setValue } = useForm({ defaultValues: { model: "contracts" } });

  const downloadMutation = useMutation({
    mutationFn: (model) => downloadBulkTemplate(model),
    onSuccess: (res, model) => {
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", templateDownloadNames[model || selectedModel] || `${model || selectedModel}_template.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("تم تحميل النموذج بنجاح");
    },
    onError: (err) => toast.error(translateError(err) || "حدث خطأ أثناء تحميل النموذج"),
  });

  const importMutation = useMutation({
    mutationFn: ({ model, formData }) =>
      importBulkExcel({
        model,
        formData,
        onUploadProgress: (event) => {
          if (!event.total) return;
          setUploadProgress(Math.round((event.loaded * 100) / event.total));
        },
      }),
    onSuccess: (data) => {
      const normalized = mapResponse(data);
      setResult(normalized);
      toast.success(`تم إدراج ${toEnglishDigits(normalized.summary.inserted)} سجل`);
      setUploadProgress(0);
    },
    onError: (err) => {
      setResult(mapResponse(err?.response?.data || {}));
      toast.error(err?.response?.data?.message || "حدث خطأ أثناء الاستيراد");
      setUploadProgress(0);
    },
  });

  const summary = useMemo(() => result?.summary || { total: 0, inserted: 0, failed: 0 }, [result]);

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const name = file.name.toLowerCase();
    if (!name.endsWith(".xlsx") && !name.endsWith(".xls")) {
      toast.error("يرجى اختيار ملف Excel صحيح (.xlsx أو .xls)");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setResult(null);
    importMutation.mutate({ model: selectedModel, formData });
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8" dir="rtl">
      <div className="mb-4">
        <PageTitle title="الاستيراد المجمع من Excel" />
      </div>

      <div className="max-w-7xl mx-auto bg-white rounded-xl shadow-md p-6 space-y-6">
        <Controller
          name="model"
          control={control}
          render={({ field }) => (
            <AppSelect
              label="اختر النموذج"
              options={modelOptions}
              value={modelOptions.find((option) => option.value === field.value)}
              onChange={(selected) => {
                const value = selected?.value;
                setValue("model", value);
                setSelectedModel(value);
                setResult(null);
              }}
            />
          )}
        />

        <div className="p-4 border rounded-lg bg-gray-50">
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={() => downloadMutation.mutate(selectedModel)}>
              <FaDownload className="ml-2" /> تحميل النموذج
            </Button>

            <div>
              <input id="excel-upload" type="file" accept=".xlsx,.xls" className="hidden" onChange={handleUpload} />
              <Button type="button" onClick={() => document.getElementById("excel-upload").click()} disabled={importMutation.isPending}>
                <FaUpload className="ml-2" /> رفع ملف Excel
              </Button>
            </div>
          </div>

          {importMutation.isPending && (
            <p className="text-sm text-blue-700 mt-3">جاري الرفع... {toEnglishDigits(uploadProgress)}%</p>
          )}
        </div>

        {result && (
          <div className="border rounded-lg p-4 bg-white space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>الإجمالي: {toEnglishDigits(summary.total)}</div>
              <div>تم الإدراج: {toEnglishDigits(summary.inserted)}</div>
              <div>فشل: {toEnglishDigits(summary.failed)}</div>
            </div>

            {Array.isArray(result.errors) && result.errors.length > 0 && (
              <div className="overflow-auto max-h-96 border rounded">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-right">الصف</th>
                      <th className="px-3 py-2 text-right">الرسالة</th>
                    </tr>
                  </thead>
                  <tbody>
            {result.errors.map((error, idx) => {
              const row = typeof error?.row === 'object' ? '-' : (error?.row ?? '-');
              const msg = typeof error?.message === 'string' ? error.message : typeof error?.error === 'string' ? error.error : "خطأ غير معروف";
              return (
                <tr key={`${row}-${idx}`} className="border-t">
                  <td className="px-3 py-2">{toEnglishDigits(row)}</td>
                  <td className="px-3 py-2">{msg}</td>
                </tr>
              );
            })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BulkImportForm;
