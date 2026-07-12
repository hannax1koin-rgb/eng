import React, { useState } from "react";
import Modal from "../../ui/Modal/Modal";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import Button from "../../ui/Button/Button";
import { FaSave } from "react-icons/fa";

const ConsultantValueModal = ({ isOpen, onClose, onAddConsultantValue, boq, isPending }) => {
  const [consultantValue, setConsultantValue] = useState("");
  const [file, setFile] = useState(null);

  React.useEffect(() => {
    if (isOpen && boq) {
      setConsultantValue(boq.consultantValue?.toString() || "");
      setFile(null);
    } else if (!isOpen) {
      setConsultantValue("");
      setFile(null);
    }
  }, [isOpen, boq]);

  const handleFileChange = (e) => {
    // Store the actual File object, not the FileList
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!consultantValue || !file) {
      return;
    }
    const formData = new FormData();
    formData.append("consultantValue", consultantValue);
    // Append the File directly — NOT file[0] from a FileList
    formData.append("consultantValueFile", file);
    onAddConsultantValue(formData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة قيمة الاستشاري" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="قيمة الاستشاري"
          type="number"
          value={consultantValue}
          onChange={(e) => setConsultantValue(e.target.value)}
          required
        />
        <FileInput
          label="ملف قيمة الاستشاري (PDF)"
          id="consultantValueFile"
          onChange={handleFileChange}
          required
          accept=".pdf"
        />
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={isPending || !consultantValue || !file}
            icon={<FaSave />}
          >
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ConsultantValueModal;