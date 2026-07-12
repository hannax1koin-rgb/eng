import React, { useState } from "react";
import Modal from "../../ui/Modal/Modal";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import { FaHashtag } from "react-icons/fa";

const NumbersModal = ({ isOpen, onClose, onAddNumbers, boq, isPending }) => {
  const [committeeNumber, setCommitteeNumber] = useState("");
  const [contractNumber, setContractNumber] = useState("");

  // Reset form when modal opens and auto-fill if data exists
  React.useEffect(() => {
    if (isOpen && boq) {
      setCommitteeNumber(boq.committeeNumber || "");
      setContractNumber(boq.contractNumber || "");
    } else if (isOpen) {
      setCommitteeNumber("");
      setContractNumber("");
    }
  }, [isOpen, boq]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!committeeNumber || !contractNumber) {
      return;
    }
    // FIX: Pass plain object instead of FormData
    // The backend /:id/numbers route has no file upload middleware,
    // so it reads from req.body which only works with JSON, not multipart/form-data
    onAddNumbers({ committeeNumber, contractNumber });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة رقم" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="رقم اللجنة"
          type="text"
          value={committeeNumber}
          onChange={(e) => setCommitteeNumber(e.target.value)}
          required
        />
        <Input
          label="رقم العقد"
          type="text"
          value={contractNumber}
          onChange={(e) => setContractNumber(e.target.value)}
          required
        />
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button 
            variant="primary" 
            type="submit" 
            disabled={isPending || !committeeNumber || !contractNumber}
            icon={<FaHashtag />}
          >
            {isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NumbersModal;