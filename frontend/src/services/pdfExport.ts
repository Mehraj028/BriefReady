import { jsPDF } from "jspdf";
import type { EditableBrief } from "../types/brief";

function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[^a-zA-Z0-9\s-_]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return cleaned || "project-brief";
}

export function formatBriefAsText(brief: EditableBrief): string {
  const formatList = (items: string[] | undefined, emptyLabel: string) =>
    items && items.length > 0
      ? items.map((item) => `- ${item}`).join("\n")
      : `- ${emptyLabel}`;

  return [
    `# ${brief.projectTitle || "Project Brief"}`,
    "",
    "## Project Overview",
    brief.overview || "To be confirmed.",
    "",
    "## Target Audience",
    brief.targetAudience || "To be confirmed",
    "",
    "## Confirmed Objectives",
    formatList(brief.confirmedObjectives, "No objectives explicitly stated yet."),
    "",
    "## Confirmed Deliverables",
    formatList(brief.confirmedDeliverables, "No deliverables explicitly confirmed yet."),
    "",
    "## Confirmed Features",
    formatList(brief.confirmedFeatures, "No specific features explicitly confirmed yet."),
    "",
    "## Technical Requirements",
    formatList(brief.technicalRequirements, "To be confirmed."),
    "",
    "## Design Requirements",
    formatList(brief.designRequirements, "To be confirmed."),
    "",
    "## Constraints",
    formatList(brief.constraints, "None explicitly provided."),
    "",
    "## Explicit Exclusions",
    formatList(brief.explicitExclusions, "None specified."),
    "",
    "## Timeline",
    brief.timeline || "To be confirmed",
    "",
    "## Responsibilities",
    formatList(brief.responsibilities, "To be confirmed."),
    "",
    "## Unresolved Decisions",
    formatList(brief.unresolvedDecisions, "None identified."),
    "",
    "## Definition of Done",
    brief.definitionOfDone || "To be confirmed",
  ].join("\n");
}

export function exportBriefToPdf(brief: EditableBrief): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 54;

  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 52;
    }
  };

  // Top header bar
  doc.setFillColor(15, 34, 64); // navy-900
  doc.rect(0, 0, pageWidth, 82, "F");

  doc.setTextColor(186, 230, 253); // light blue accent
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("BRIEFREADY  |  PROJECT BRIEF", marginX, 30);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(
    brief.projectTitle || "Project Brief",
    maxWidth
  );
  doc.text(titleLines[0] ?? "Project Brief", marginX, 56);

  const dateText = `Generated ${new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(220, 230, 245);
  doc.text(dateText, pageWidth - marginX, 30, { align: "right" });

  y = 110;

  const drawSectionTitle = (title: string) => {
    ensureSpace(34);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(27, 60, 107);
    doc.text(title.toUpperCase(), marginX, y);
    y += 6;
    doc.setDrawColor(219, 234, 254);
    doc.setLineWidth(1);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 14;
  };

  const drawParagraph = (text: string, muted = false) => {
    doc.setFont("helvetica", muted ? "italic" : "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(muted ? 100 : 30, muted ? 116 : 41, muted ? 139 : 59);
    const lines: string[] = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      ensureSpace(16);
      doc.text(line, marginX, y);
      y += 15;
    }
    y += 8;
  };

  const drawList = (items: string[] | undefined, emptyMessage: string) => {
    if (!items || items.length === 0) {
      drawParagraph(emptyMessage, true);
      return;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(30, 41, 59);

    for (const item of items) {
      const wrapped: string[] = doc.splitTextToSize(item, maxWidth - 14);
      ensureSpace(wrapped.length * 15 + 4);
      doc.setFillColor(14, 165, 233);
      doc.circle(marginX + 3, y - 3.5, 2, "F");
      wrapped.forEach((line, idx) => {
        doc.text(line, marginX + 14, y);
        y += 15;
        if (idx < wrapped.length - 1) {
          ensureSpace(15);
        }
      });
      y += 3;
    }
    y += 6;
  };

  drawSectionTitle("Project Overview");
  drawParagraph(brief.overview || "To be confirmed.", !brief.overview);

  drawSectionTitle("Target Audience");
  drawParagraph(
    brief.targetAudience || "To be confirmed",
    !brief.targetAudience || brief.targetAudience.toLowerCase() === "to be confirmed"
  );

  drawSectionTitle("Confirmed Objectives");
  drawList(brief.confirmedObjectives, "No objectives explicitly stated yet.");

  drawSectionTitle("Confirmed Deliverables");
  drawList(
    brief.confirmedDeliverables,
    "No deliverables explicitly confirmed yet."
  );

  drawSectionTitle("Confirmed Features");
  drawList(
    brief.confirmedFeatures,
    "No specific features explicitly confirmed yet."
  );

  drawSectionTitle("Technical Requirements");
  drawList(brief.technicalRequirements, "To be confirmed.");

  drawSectionTitle("Design Requirements");
  drawList(brief.designRequirements, "To be confirmed.");

  drawSectionTitle("Constraints");
  drawList(brief.constraints, "None explicitly provided.");

  drawSectionTitle("Explicit Exclusions");
  drawList(brief.explicitExclusions, "None specified.");

  drawSectionTitle("Timeline");
  drawParagraph(
    brief.timeline || "To be confirmed",
    !brief.timeline ||
      brief.timeline.toLowerCase().includes("to be confirmed") ||
      brief.timeline.toLowerCase().includes("not explicitly provided")
  );

  drawSectionTitle("Responsibilities");
  drawList(brief.responsibilities, "To be confirmed.");

  drawSectionTitle("Unresolved Decisions");
  drawList(brief.unresolvedDecisions, "None identified.");

  drawSectionTitle("Definition of Done");
  drawParagraph(
    brief.definitionOfDone || "To be confirmed",
    !brief.definitionOfDone ||
      brief.definitionOfDone.toLowerCase() === "to be confirmed"
  );

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `BriefReady • Page ${page} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 24,
      { align: "center" }
    );
  }

  doc.save(`BriefReady-${sanitizeFilename(brief.projectTitle)}.pdf`);
}
