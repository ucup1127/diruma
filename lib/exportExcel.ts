"use client";

import * as XLSX from "xlsx";

export interface ExportExcelOptions {
  title: string;
  sheetName: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  summaryRows?: (string | number)[][];
}

export function exportToExcel({
  title,
  sheetName,
  filename,
  headers,
  rows,
  summaryRows,
}: ExportExcelOptions) {
  const printedAt = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const aoa: (string | number)[][] = [
    ["DIRUMA COFFEE AND LIVING"],
    [title, "", `Dicetak: ${printedAt} WIB`],
    [],
    headers,
    ...rows,
  ];

  if (summaryRows && summaryRows.length > 0) {
    aoa.push([]);
    aoa.push(...summaryRows);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(aoa);

  // Auto-calculate clean column widths
  const colWidths = headers.map((header, colIdx) => {
    let maxLen = header.length;
    for (const row of rows) {
      const val = row[colIdx] !== undefined ? String(row[colIdx]) : "";
      if (val.length > maxLen) maxLen = val.length;
    }
    return { wch: Math.min(Math.max(maxLen + 4, 12), 45) };
  });
  worksheet["!cols"] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));

  const safeName = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}
