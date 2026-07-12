import { saveAs } from "file-saver";
import { buildExcelFilename } from "./downloadExcel";

const EXCLUDED_COLUMN_IDS = new Set(["actions", "select"]);
const ORGANIZATION_NAME = "ادارة الاشغال العسكرية";
const HEADER_FILL = "FF1F4E79";

const getColumnLetter = (columnNumber) => {
  let letter = "";
  let current = columnNumber;

  while (current > 0) {
    const mod = (current - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    current = Math.floor((current - mod) / 26);
  }

  return letter;
};

const sanitizeSheetName = (name) =>
  String(name || "تصدير")
    .replace(/[\\/?*[\]:]/g, " ")
    .trim()
    .slice(0, 31) || "تصدير";

const normalizeColumn = (column) => {
  const accessorKey = column?.accessorKey || column?.key || column?.id;
  if (!accessorKey || EXCLUDED_COLUMN_IDS.has(accessorKey)) return null;

  const header = typeof column?.header === "string" ? column.header : accessorKey;
  return { accessorKey, header };
};

const getNestedValue = (row, accessorKey) => {
  if (!accessorKey) return undefined;
  if (!String(accessorKey).includes(".")) return row?.[accessorKey];

  return String(accessorKey)
    .split(".")
    .reduce((acc, key) => (acc == null ? undefined : acc[key]), row);
};

const getCellValue = (value) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.map((item) => getCellValue(item)).filter(Boolean).join(" - ");
  }
  if (typeof value === "object") {
    const displayValue = value?.companyName || value?.name || value?.fullNameArabic || value?.title || value?.label;
    if (displayValue && typeof displayValue === "string") return displayValue;
    return JSON.stringify(value);
  }
  return String(value);
};

const buildCsvBlob = (rows) => {
  const csvBody = rows
    .map((row) => row
      .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
      .join(","))
    .join("\n");

  return new Blob([`\uFEFF${csvBody}`], { type: "text/csv;charset=utf-8;" });
};

export const exportToExcel = async (data, columns, sheetName = "export") => {
  if (!Array.isArray(data) || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  const exportColumns = (columns || []).map(normalizeColumn).filter(Boolean);
  if (!exportColumns.length) {
    console.warn("No columns to export");
    return;
  }

  const modelName = String(sheetName || "تصدير").trim() || "تصدير";
  const safeSheetName = sanitizeSheetName(modelName);
  const filename = buildExcelFilename(modelName);

  try {
    const ExcelJS = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(safeSheetName, {
      views: [{ rightToLeft: true }],
    });

    const lastColLetter = getColumnLetter(exportColumns.length);

    worksheet.mergeCells(`A1:${lastColLetter}1`);
    const row1 = worksheet.getRow(1);
    row1.height = 60;
    row1.getCell(1).value = ORGANIZATION_NAME;
    row1.getCell(1).font = { size: 28, bold: true, name: "Calibri" };
    row1.getCell(1).alignment = { vertical: "middle", horizontal: "center" };

    worksheet.mergeCells(`A2:${lastColLetter}2`);
    const row2 = worksheet.getRow(2);
    row2.height = 36;
    row2.getCell(1).value = modelName;
    row2.getCell(1).font = { size: 18, bold: true, name: "Arial" };
    row2.getCell(1).alignment = { vertical: "middle", horizontal: "center" };

    const headerRow = worksheet.getRow(3);
    headerRow.height = 24;
    exportColumns.forEach((col, index) => {
      const cell = headerRow.getCell(index + 1);
      cell.value = col.header;
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 12, name: "Arial" };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "medium" },
        left: { style: index === 0 ? "medium" : "thin" },
        bottom: { style: "thin" },
        right: { style: index === exportColumns.length - 1 ? "medium" : "thin" }
      };
    });

    data.forEach((row, rowIndex) => {
      const dataRow = worksheet.getRow(rowIndex + 4);
      dataRow.height = 22;
      exportColumns.forEach((col, colIndex) => {
        const cell = dataRow.getCell(colIndex + 1);
        cell.value = getCellValue(getNestedValue(row, col.accessorKey));
        cell.alignment = { vertical: "middle", wrapText: false };
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" }
        };
      });
    });

    worksheet.columns.forEach((column, index) => {
      let maxWidth = 10;
      const headerValue = exportColumns[index]?.header || "";
      maxWidth = Math.max(maxWidth, String(headerValue).length);
      column.eachCell({ includeEmpty: true }, (cell) => {
        if (cell.row > 2) {
          const cellValue = cell.value ? String(cell.value) : "";
          maxWidth = Math.max(maxWidth, cellValue.length);
        }
      });
      column.width = Math.max(10, Math.min(maxWidth + 3, 60));
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    saveAs(blob, filename);

  } catch (error) {
    console.error("Excel generation failed, falling back to CSV", error);
    const headerRow = exportColumns.map((c) => c.header);
    const bodyRows = data.map((row) =>
      exportColumns.map((col) => getCellValue(getNestedValue(row, col.accessorKey)))
    );
    const csvBlob = buildCsvBlob([headerRow, ...bodyRows]);
    saveAs(csvBlob, filename.replace(/\.xlsx$/i, ".csv"));
  }
};
