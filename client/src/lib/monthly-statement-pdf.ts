import {
  formatDhakaStatementDate,
  type MonthlyStatement,
} from "@shared/financial-balance";

const PAGE_WIDTH_PX = 794;
const PAGE_HEIGHT_PX = 1123;
const moneyFormat = new Intl.NumberFormat("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

type PdfPage = {
  element: HTMLDivElement;
  tbody: HTMLTableSectionElement;
  table: HTMLTableElement;
  footer: HTMLDivElement;
};

function formatMoney(value: number) {
  return `৳${moneyFormat.format(value)}`;
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  css?: Partial<CSSStyleDeclaration>,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (css) Object.assign(element.style, css);
  return element;
}

function createCell(text: string, options: { align?: "left" | "right"; bold?: boolean } = {}) {
  return createElement("td", text, {
    padding: "7px 6px",
    borderBottom: "1px solid #d8dee8",
    verticalAlign: "top",
    fontSize: "12px",
    lineHeight: "1.4",
    textAlign: options.align ?? "left",
    fontWeight: options.bold ? "700" : "400",
    overflowWrap: "anywhere",
    whiteSpace: "pre-wrap",
  });
}

function addDataRow(
  tbody: HTMLTableSectionElement,
  values: [string, string, string, string, string],
  options: { summary?: boolean } = {},
) {
  const row = document.createElement("tr");
  if (options.summary) {
    row.style.backgroundColor = "#f1f5f9";
    row.style.fontWeight = "700";
  }
  row.append(
    createCell(values[0], { bold: options.summary }),
    createCell(values[1], { bold: options.summary }),
    createCell(values[2], { align: "right", bold: options.summary }),
    createCell(values[3], { align: "right", bold: options.summary }),
    createCell(values[4], { align: "right", bold: true }),
  );
  return row;
}

function createPage(title: string, generatedAt: string, pageNumber: number): PdfPage {
  const page = createElement("div", undefined, {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    width: `${PAGE_WIDTH_PX}px`,
    height: `${PAGE_HEIGHT_PX}px`,
    padding: "45px",
    backgroundColor: "#ffffff",
    color: "#111827",
    fontFamily: '"Noto Sans Bengali", Arial, sans-serif',
    overflow: "visible",
  });
  page.dataset.pageNumber = String(pageNumber);

  const header = createElement("header", undefined, {
    flex: "0 0 auto",
    borderBottom: "2px solid #1e3557",
    paddingBottom: "16px",
    marginBottom: "14px",
    textAlign: "center",
  });
  header.append(
    createElement("p", "DYNAMIC COACHING CENTER", {
      margin: "0",
      color: "#53657d",
      fontSize: "12px",
      fontWeight: "700",
      letterSpacing: "2px",
    }),
    createElement("h1", title, {
      margin: "7px 0 0",
      color: "#172b49",
      fontSize: "22px",
      lineHeight: "1.25",
      fontWeight: "800",
    }),
    createElement("p", `Generated ${generatedAt} · Values in Bangladeshi Taka`, {
      margin: "7px 0 0",
      color: "#64748b",
      fontSize: "10px",
    }),
  );
  page.append(header);

  if (pageNumber === 1) {
    const summary = createElement("div", undefined, {
      display: "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap: "8px",
      marginBottom: "14px",
      flex: "0 0 auto",
    });
    page.append(summary);
    page.dataset.summaryContainer = "true";
  } else {
    header.style.paddingBottom = "10px";
    header.style.marginBottom = "10px";
    header.querySelector("h1")!.textContent = `${title} · Continued`;
  }

  const table = createElement("table", undefined, {
    width: "100%",
    tableLayout: "fixed",
    borderCollapse: "collapse",
    flex: "0 0 auto",
    color: "#111827",
  });
  const colgroup = document.createElement("colgroup");
  ["15%", "41%", "14%", "14%", "16%"].forEach((width) => {
    const col = document.createElement("col");
    col.style.width = width;
    colgroup.append(col);
  });
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  ["Date", "Description", "Debits", "Credits", "Balance"].forEach((label, index) => {
    const th = createElement("th", label, {
      padding: "8px 6px",
      borderBottom: "1px solid #9aa9bd",
      backgroundColor: "#e8eef6",
      color: "#243b5b",
      textAlign: index >= 2 ? "right" : "left",
      fontSize: "10px",
      fontWeight: "700",
      letterSpacing: "0.4px",
      textTransform: "uppercase",
    });
    headerRow.append(th);
  });
  thead.append(headerRow);
  const tbody = document.createElement("tbody");
  table.append(colgroup, thead, tbody);

  const footer = createElement("div", undefined, {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginTop: "auto",
    paddingTop: "10px",
    borderTop: "1px solid #cbd5e1",
    color: "#64748b",
    fontSize: "9px",
    flex: "0 0 auto",
  });
  footer.dataset.pageFooter = "true";
  footer.textContent = `Dynamic Coaching Center · Page ${pageNumber}`;
  page.append(table, footer);

  return { element: page, tbody, table, footer };
}

function addSummaryCards(page: PdfPage, statement: MonthlyStatement) {
  const summary = page.element.querySelector<HTMLElement>('[data-summary-container="true"]');
  if (!summary) return;
  [
    ["Opening Balance", statement.openingBalance],
    ["Total Credits", statement.totalCredits],
    ["Total Debits", statement.totalDebits],
    ["Closing Balance", statement.closingBalance],
  ].forEach(([label, amount]) => {
    const card = createElement("div", undefined, {
      border: "1px solid #d8dee8",
      borderRadius: "6px",
      padding: "9px",
      backgroundColor: "#f8fafc",
    });
    card.append(
      createElement("p", String(label), {
        margin: "0",
        color: "#64748b",
        fontSize: "9px",
        fontWeight: "700",
        textTransform: "uppercase",
      }),
      createElement("p", formatMoney(Number(amount)), {
        margin: "5px 0 0",
        color: "#172b49",
        fontSize: "12px",
        fontWeight: "800",
      }),
    );
    summary.append(card);
  });
}

function addPeriodTotals(table: HTMLTableElement, statement: MonthlyStatement) {
  const tfoot = document.createElement("tfoot");
  tfoot.append(
    addDataRow(tfoot, [
      "",
      "Period totals",
      formatMoney(statement.totalDebits),
      formatMoney(statement.totalCredits),
      "",
    ], { summary: true }),
    addDataRow(tfoot, [
      "",
      "Closing balance",
      "",
      "",
      formatMoney(statement.closingBalance),
    ], { summary: true }),
  );
  tfoot.querySelectorAll("td").forEach((cell) => {
    cell.style.borderTop = "2px solid #94a3b8";
  });
  table.append(tfoot);
}

export async function downloadMonthlyStatementPdf(
  statement: MonthlyStatement,
  title: string,
  fromDate: string,
): Promise<void> {
  await document.fonts.load('12px "Noto Sans Bengali"');
  await document.fonts.ready;
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);
  const generatedAt = new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
  const host = createElement("div", undefined, {
    position: "fixed",
    top: "0",
    left: "-10000px",
    width: `${PAGE_WIDTH_PX}px`,
    pointerEvents: "none",
    zIndex: "-1",
  });
  document.body.append(host);
  const pages: PdfPage[] = [];

  try {
    let page = createPage(title, generatedAt, 1);
    pages.push(page);
    host.append(page.element);
    addSummaryCards(page, statement);

    const reportRows: [string, string, string, string, string][] = [
      [
        formatDhakaStatementDate(new Date(`${fromDate}T06:00:00.000Z`)),
        "Opening balance",
        "—",
        "—",
        formatMoney(statement.openingBalance),
      ],
      ...statement.rows.map((row) => [
        formatDhakaStatementDate(row.date),
        row.description,
        row.debit ? formatMoney(row.debit) : "—",
        row.credit ? formatMoney(row.credit) : "—",
        formatMoney(row.balance),
      ] as [string, string, string, string, string]),
    ];

    for (const values of reportRows) {
      const row = addDataRow(page.tbody, values);
      page.tbody.append(row);
      if (page.element.scrollHeight > PAGE_HEIGHT_PX && page.tbody.rows.length > 1) {
        row.remove();
        page = createPage(title, generatedAt, pages.length + 1);
        pages.push(page);
        host.append(page.element);
        page.tbody.append(addDataRow(page.tbody, values));
      }
    }

    addPeriodTotals(page.table, statement);
    if (page.element.scrollHeight > PAGE_HEIGHT_PX && page.tbody.rows.length > 0) {
      page.table.querySelector("tfoot")?.remove();
      page = createPage(title, generatedAt, pages.length + 1);
      pages.push(page);
      host.append(page.element);
      addPeriodTotals(page.table, statement);
    }

    pages.forEach((pdfPage, index) => {
      pdfPage.footer.textContent = `Dynamic Coaching Center · Page ${index + 1} of ${pages.length}`;
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    for (let index = 0; index < pages.length; index += 1) {
      const pdfPage = pages[index];
      const canvas = await html2canvas(pdfPage.element, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
        logging: false,
        width: PAGE_WIDTH_PX,
        height: PAGE_HEIGHT_PX,
        windowWidth: PAGE_WIDTH_PX,
        windowHeight: PAGE_HEIGHT_PX,
      });
      if (index > 0) pdf.addPage("a4", "portrait");
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.96), "JPEG", 0, 0, 210, 297, undefined, "FAST");
    }
    const safeTitle = title
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase();
    pdf.save(`dcc_statement_${safeTitle || "export"}.pdf`);
  } finally {
    host.remove();
  }
}
