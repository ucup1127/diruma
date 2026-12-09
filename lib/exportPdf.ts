"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface ExportPdfOptions {
  title: string;
  subtitle?: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  summaryLines?: string[];
  orientation?: "portrait" | "landscape";
}

export function exportToPdf({
  title,
  subtitle,
  filename,
  headers,
  rows,
  summaryLines,
  orientation = "portrait",
}: ExportPdfOptions) {
  const doc = new jsPDF({
    orientation,
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Brand Header Banner (Espresso #2C1E16)
  doc.setFillColor(44, 30, 22);
  doc.rect(0, 0, pageWidth, 28, "F");

  // Accent Strip (Terracotta #C87D55)
  doc.setFillColor(200, 125, 85);
  doc.rect(0, 28, pageWidth, 2, "F");

  doc.setTextColor(250, 248, 245);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("DIRUMA COFFEE AND LIVING", 14, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(229, 216, 204);
  doc.text("Specialty Coffee • Living Space • Meeting Room", 14, 20);

  const printedAt = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  doc.setFontSize(8.5);
  doc.text(`Dicetak: ${printedAt} WIB`, pageWidth - 14, 20, { align: "right" });

  // Report Title & Subtitle
  doc.setTextColor(44, 30, 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(title, 14, 40);

  let startY = 46;
  if (subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(107, 89, 77);
    doc.text(subtitle, 14, 46);
    startY = 52;
  }

  autoTable(doc, {
    startY,
    head: [headers],
    body: rows,
    theme: "striped",
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [44, 30, 22],
      lineColor: [232, 224, 214],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [44, 30, 22],
      textColor: [250, 248, 245],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [250, 248, 245],
    },
    margin: { left: 14, right: 14 },
  });

  if (summaryLines && summaryLines.length > 0) {
    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
        ?.finalY ?? startY + 20;
    let y = finalY + 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(44, 30, 22);
    for (const line of summaryLines) {
      doc.text(line, 14, y);
      y += 5.5;
    }
  }

  const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  doc.save(safeName);
}
