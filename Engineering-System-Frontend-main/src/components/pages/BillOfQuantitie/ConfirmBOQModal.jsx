import React, { useState } from "react";
import Modal from "../../ui/Modal/Modal";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import Button from "../../ui/Button/Button";
import { FaCheck } from "react-icons/fa";

const ConfirmBOQModal = ({ isOpen, onClose, onConfirm, boq, isPending }) => {
  const [contractValue, setContractValue] = useState("");
  const [file, setFile] = useState(null);

  // Set default value when modal opens and boq is available
  React.useEffect(() => {
    if (boq) {
      const calculatedValue = boq.disciplines?.reduce((sum, d) => sum + (d.amount || 0), 0) || 0;
      setContractValue(calculatedValue.toString());
    }
  }, [boq, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!contractValue || !file) {
      return;
    }
    const formData = new FormData();
    formData.append("contractValue", contractValue);
    if (file && file[0]) {
      formData.append("confirmationFile", file[0]);
    }
    onConfirm(formData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تأكيد المقايسة وتحويلها إلى عقد">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="قيمة العقد"
          type="number"
          value={contractValue}
          onChange={(e) => setContractValue(e.target.value)}
          required
        />
        <FileInput
          label="ملف التأكيد (PDF / Excel)"
          id="confirmationFile"
          onChange={(e) => setFile(e.target.files)}
          required
        />
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button 
            variant="success" 
            type="submit" 
            disabled={isPending || !contractValue || !file}
            icon={<FaCheck />}
          >
            {isPending ? "جاري التأكيد..." : "تأكيد"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ConfirmBOQModal;
