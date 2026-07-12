import React, { useState, useEffect } from "react";
import Button from "../../../../ui/Button/Button";
import Input from "../../../../ui/Input/Input";
import toast from "react-hot-toast";
import { getTemplates, generateDocument } from "../../../../api/documentAPI";

export default function PrintMemosTab({ contract }) {
  const [dynamicButtons, setDynamicButtons] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const data = await getTemplates("طباعة مذكرات النشر");
        setDynamicButtons(data.templates || []);
      } catch (error) {
        console.error("Error fetching templates:", error);
      }
    };
    fetchTemplates();
  }, []);

  const handlePrint = async (template) => {
    try {
      setLoading(true);
      // Determine filters based on template context if needed
      // For this page, we usually filter by projectCode or contractCode
      const filters = {
        projectCode: contract?.projectCode,
        contractCode: contract?.contractCode
      };
      
      const response = await generateDocument(template.id, filters);
      
      // Handle download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Get filename from header if possible, otherwise use button label
      const contentDisposition = response.headers['content-disposition'];
      let filename = `${template.button}.${template.export_type === 'word' ? 'docx' : 'xlsx'}`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch.length === 2) filename = decodeURIComponent(filenameMatch[1]);
      }
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error("حدث خطأ أثناء إنشاء المستند");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Section Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">طباعة المذكرات</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left side: contract info */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-4">بيانات العقد</h4>
          <div className="space-y-4">
            <Input
              label="رقم العقد"
              value={contract?.contractCode || ""}
              disabled={true}
            />
            <Input
              label="اسم العقد"
              value={contract?.contractName || ""}
              disabled={true}
            />
            <Input
              label="قيمة العقد"
              value={contract?.contractValue || ""}
              disabled={true}
            />
          </div>
        </div>

        {/* Right side: print buttons */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-700 mb-4">خيارات الطباعة (قوالب مخصصة)</h4>
          {dynamicButtons.length === 0 && !loading && (
            <p className="text-sm text-gray-500 italic">لا توجد قوالب مخصصة لهذا الزر حالياً. استخدم برنامج منشئ القوالب لإضافة واحد.</p>
          )}
          {loading && <p className="text-sm text-blue-600">جاري المعالجة...</p>}
          {dynamicButtons.map((btn) => (
            <Button
              key={btn.id}
              variant="secondary"
              onClick={() => handlePrint(btn)}
              className="w-full justify-center"
              disabled={loading}
            >
              {btn.button}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}