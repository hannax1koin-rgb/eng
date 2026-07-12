import { saveAs } from "file-saver";

const EXCEL_EXTENSION = ".xlsx";

const stripQuotes = (value) => String(value || "").trim().replace(/^["']|["']$/g, "");

const sanitizeFilename = (value) => {
  const cleaned = stripQuotes(value)
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || "تصدير";
};

export const buildExcelFilename = (modelName = "تصدير") => {
  const safeName = sanitizeFilename(modelName).replace(/\.xlsx$/i, "");
  return `${safeName}${EXCEL_EXTENSION}`;
};

export const getFilenameFromContentDisposition = (contentDisposition) => {
  if (!contentDisposition) return null;

  const encodedMatch = String(contentDisposition).match(/filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return sanitizeFilename(decodeURIComponent(stripQuotes(encodedMatch[1])));
    } catch {
      return sanitizeFilename(encodedMatch[1]);
    }
  }

  const filenameMatch = String(contentDisposition).match(/filename\s*=\s*([^;]+)/i);
  if (!filenameMatch?.[1]) return null;

  const filename = stripQuotes(filenameMatch[1]);
  try {
    return sanitizeFilename(decodeURIComponent(filename));
  } catch {
    return sanitizeFilename(filename);
  }
};

export const getExcelFilenameFromResponse = (response, fallbackModelName = "تصدير") => {
  const contentDisposition =
    response?.headers?.["content-disposition"] ||
    response?.headers?.["Content-Disposition"] ||
    response?.headers?.get?.("content-disposition");

  return getFilenameFromContentDisposition(contentDisposition) || buildExcelFilename(fallbackModelName);
};

export const saveExcelResponse = (response, fallbackModelName = "تصدير") => {
  saveAs(response.data, getExcelFilenameFromResponse(response, fallbackModelName));
};

export const saveExcelBlob = (blob, fallbackModelName = "تصدير") => {
  saveAs(blob, buildExcelFilename(fallbackModelName));
};
