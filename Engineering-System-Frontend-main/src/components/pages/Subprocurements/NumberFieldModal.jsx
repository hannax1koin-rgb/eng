import React, { useRef, useState } from "react";
import Modal from "../../ui/Modal/Modal";
import Button from "../../ui/Button/Button";

/**
 * مودال إدخال قيمة رقمية + رفع ملف اختياري.
 * يُستخدم لـ "قيمة الإدارة" و"قيمة الهيئة" في طلبات التدبير.
 *
 * Props:
 *  - fileFieldName: اسم حقل الملف عند الإرسال (e.g. "managementValueFile")
 *  - onSubmit(formData: FormData): يستقبل FormData مباشرةً
 */
export default function NumberFieldModal({
  isOpen,
  onClose,
  procurement,
  title,
  label,
  value,
  onValueChange,
  fileFieldName,
  onSubmit,
  isPending,
}) {
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState("");

  if (!isOpen || !procurement) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileName(file ? file.name : "");
  };

  const handleClose = () => {
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    onClose();
  };

  const handleSubmit = () => {
    const formData = new FormData();
    // القيمة الرقمية
    formData.append(fileFieldName ? fileFieldName.replace("File", "") : "value", value);
    // الملف (اختياري)
    const file = fileInputRef.current?.files?.[0];
    if (file && fileFieldName) {
      formData.append(fileFieldName, file);
    }
    onSubmit(formData);
  };

  const isInvalid =
    isPending ||
    value === "" ||
    Number(value) < 0 ||
    Number.isNaN(Number(value));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="md">
      <div className="space-y-4">
        {/* القيمة الرقمية */}
        <div>
          <label className="block text-sm font-medium text-body mb-1">
            {label}
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            className="block px-3 py-2.5 w-full text-sm text-heading bg-transparent rounded-lg border focus:outline-none focus:ring-0 focus:border-primary-500"
            placeholder="أدخل القيمة"
          />
        </div>

        {/* رفع الملف الداعم */}
        {fileFieldName && (
          <div>
            <label className="block text-sm font-medium text-body mb-1">
              المستند الداعم (اختياري)
            </label>
            <label className="flex items-center gap-2 cursor-pointer px-3 py-2.5 border border-dashed rounded-lg hover:border-primary-400 transition-colors">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 16v-8m0 0-3 3m3-3 3 3M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1"
                />
              </svg>
              <span className="text-sm text-muted-foreground truncate max-w-[220px]">
                {fileName || "اختر ملفاً..."}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={isInvalid}>
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
