import React, { useState, useEffect } from "react";
import Button from "../../ui/Button/Button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../ui/Table/Table";
import TaskRouteModal from "./TaskRouteModal";
import api from "../../../api/axiosInstance";
import { toast } from "react-hot-toast";
import Loading from "../../common/Loading/Loading";
import { translateError } from "../../../utils/errorTranslator";

export default function TaskWorkflow() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const fetchWorkflows = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/task-workflows");
      // Mongoose paginate-v2 wraps results in data.docs if we did res.json(data)
      setWorkflows(data?.data?.docs || data?.data || []);
    } catch (error) {
      toast.error(translateError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWorkflow = async (workflowData) => {
    try {
      await api.post("/task-workflows", workflowData);
      toast.success("تم إنشاء سير العمل بنجاح");
      setIsModalOpen(false);
      fetchWorkflows();
    } catch (error) {
      toast.error(translateError(error));
    }
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">لوحة تحكم سير العمل (Workflows)</h1>
        <Button onClick={() => setIsModalOpen(true)}>إنشاء سير عمل جديد</Button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        {workflows.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>عنوان المهمة</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>نوع المستند</TableHead>
                <TableHead>المستند المرتبط</TableHead>
                <TableHead>المسار</TableHead>
                <TableHead>الخطوة الحالية</TableHead>
                <TableHead>تاريخ الإنشاء</TableHead>
                <TableHead>بواسطة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workflows.map((wf) => (
                <TableRow key={wf._id}>
                  <TableCell className="font-semibold">{wf.taskTitle}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded text-xs ${
                      wf.status === 'completed' ? 'bg-green-100 text-green-800' : 
                      wf.status === 'template' ? 'bg-purple-100 text-purple-800' : 
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {wf.status === 'in_progress' ? 'قيد التنفيذ' : 
                       wf.status === 'completed' ? 'مكتمل' : 
                       wf.status === 'template' ? 'قالب (أتمتة)' : wf.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    {wf.relatedDocumentType === 'Contract' ? 'عقود' :
                     wf.relatedDocumentType === 'ExtractAdvance' ? 'مستخلصات' :
                     (wf.relatedDocumentType === 'BillOfQuantities' || wf.relatedDocumentType === 'BillOfQuantitie') ? 'مقايسات' :
                     wf.relatedDocumentType === 'Subprocurement' ? 'طلبات تدبير' :
                     wf.relatedDocumentType === 'Procurement' ? 'أوامر توريد' :
                     wf.relatedDocumentType === 'AuthenticationRequest' ? 'طلبات تصديق' : '-'}
                  </TableCell>
                  <TableCell>
                    {wf.relatedDocumentId ? (wf.relatedDocumentId.name || wf.relatedDocumentId.projectName || wf.relatedDocumentId.projectCode || 'مستند') : '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs max-w-xs overflow-x-auto whitespace-nowrap">
                      {wf.route?.map((step, idx) => (
                        <span key={step._id || idx}>
                          {step.officeName}
                          {idx < wf.route.length - 1 && <span className="mx-1 text-gray-400">←</span>}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {wf.route?.find(s => s.order === (wf.currentStepOrder || 1))?.officeName || "-"}
                  </TableCell>
                  <TableCell>{new Date(wf.createdAt).toLocaleDateString("ar-EG")}</TableCell>
                  <TableCell>{wf.createdBy?.fullNameArabic || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center text-gray-500 py-10">
            لا توجد مهام سير عمل حالياً. انقر على "إنشاء سير عمل جديد" للبدء.
          </div>
        )}
      </div>

      <TaskRouteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveWorkflow}
      />
    </div>
  );
}
