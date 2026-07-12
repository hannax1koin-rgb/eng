import React, { useState } from "react";
import Modal from "../../ui/Modal/Modal";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import Button from "../../ui/Button/Button";
import { FaBuilding } from "react-icons/fa";

const ManagementValueModal = ({ isOpen, onClose, onAddManagementValue, boq, isPending }) => {
  const [managementValue, setManagementValue] = useState("");
  const [file, setFile] = useState(null);

  React.useEffect(() => {
    if (isOpen && boq) {
      setManagementValue(boq.managementValue?.toString() || "");
      setFile(null);
    } else if (!isOpen) {
      setManagementValue("");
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
    if (!managementValue || !file) {
      return;
    }
    const formData = new FormData();
    formData.append("managementValue", managementValue);
    // Append the File directly — NOT file[0] from a FileList
    formData.append("managementValueFile", file);
    onAddManagementValue(formData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة قيمة الإدارة" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="قيمة الإدارة"
          type="number"
          value={managementValue}
          onChange={(e) => setManagementValue(e.target.value)}
          required
        />
        <FileInput
          label="ملف قيمة الإدارة (PDF)"
          id="managementValueFile"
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
            disabled={isPending || !managementValue || !file}
            icon={<FaBuilding />}
          >
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ManagementValueModal;