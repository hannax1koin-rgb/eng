import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../../ui/Table/Table";
import Pagination from "../../ui/Pagination/Pagination";
import Loading from "../../common/Loading/Loading";
import { getPatients } from "../../../api/patientAPI";

export default function Doctor() {
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ["patients", page, searchInput],
    queryFn: () =>
      getPatients({
        page,
        limit: 10,
        search: searchInput.trim() || undefined,
      }),
    keepPreviousData: true,
  });

  const handleSearch = () => {
    setPage(1);
  };

  const handleClear = () => {
    setSearchInput("");
    setPage(1);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const handleViewPatient = (patient) => {
    // Construct PACS link
    const pacsLink = `http://pacsdokky/ImageViewer/single?&studyUID=${patient.studyInstanceUID}&seriesUID=${patient.studyInstanceUID}.AllImages&culture=en-US&dataSource=PACSDOKKY&desktopSession=localhost:8081`;
    window.open(pacsLink, '_blank');
  };

  if (isLoading) return <Loading />;

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">حدث خطأ أثناء تحميل البيانات</p>
        <p className="text-gray-600">{error.response?.data?.message || error.message}</p>
      </div>
    );
  }

  const patients = data?.data || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div dir="rtl">
      <PageTitle title="قائمة المرضى" />

      <div className="bg-white shadow rounded-lg p-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-6">
          <Input
            label="البحث"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="بحث في المرضى..."
            onKeyDown={handleKeyDown}
          />
          <div className="flex gap-2 mt-2">
            <Button onClick={handleSearch} className="flex-1">بحث</Button>
            <Button variant="secondary" onClick={handleClear} className="flex-1">مسح</Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الإجراءات</TableHead>
              <TableHead>الفئة الفرعية</TableHead>
              <TableHead>الفئة الرئيسية</TableHead>
              <TableHead>المصدر</TableHead>
              <TableHead>عدد الصور</TableHead>
              <TableHead>تاريخ الميلاد</TableHead>
              <TableHead>رقم الوصول</TableHead>
              <TableHead>اسم المريض</TableHead>
              <TableHead>النمط</TableHead>
              <TableHead>وصف الإجراء</TableHead>
              <TableHead>تاريخ ووقت الدراسة</TableHead>
              <TableHead>اسم اللقطة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {patients.length > 0 ? (
              patients.map((patient) => (
                <TableRow key={patient._id}>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleViewPatient(patient)}
                    >
                      عرض
                    </Button>
                  </TableCell>
                  <TableCell>{patient.subClass || "-"}</TableCell>
                  <TableCell>{patient.mainClass || "-"}</TableCell>
                  <TableCell>{patient.source}</TableCell>
                  <TableCell className="text-center">{patient.imageCount}</TableCell>
                  <TableCell>{new Date(patient.birthDate).toLocaleDateString("ar-EG")}</TableCell>
                  <TableCell>{patient.accessionNo}</TableCell>
                  <TableCell>{patient.patientName}</TableCell>
                  <TableCell>{patient.modality}</TableCell>
                  <TableCell>{patient.procDescription}</TableCell>
                  <TableCell>{new Date(patient.studyDateTime).toLocaleString("ar-EG")}</TableCell>
                  <TableCell>{patient.snapshotName}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={12} className="text-center text-gray-500 py-8">
                  لا توجد مرضى
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}