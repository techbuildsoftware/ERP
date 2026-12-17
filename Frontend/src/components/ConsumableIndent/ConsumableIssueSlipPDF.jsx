import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
import { logoBase64 } from "../../assets/logoBase64";

// Configure VFS and register fonts
pdfMake.vfs = vfs;
pdfMake.fonts = {
  Roboto: {
    normal: "Roboto-Regular.ttf",
    bold: "Roboto-Medium.ttf",
    italics: "Roboto-Italic.ttf",
    bolditalics: "Roboto-MediumItalic.ttf",
  },
};

function isValidBase64Image(base64Str) {
  if (!base64Str || typeof base64Str !== "string") return false;
  const regex = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
  return regex.test(base64Str);
}

const ConsumableIssueSlipPDF = {
  generatePDFBlob: async (data) => {
    // Header
    const companyHeading = {
      text: "BUILDSOFTWARE PVT. LTD.",
      fontSize: 14,
      bold: true,
      alignment: "center",
      color: "#000000",
      margin: [0, 0, 0, 5],
      decoration: "underline",
      decorationStyle: "solid",
      decorationColor: "#000000",
    };

    const documentTitle = {
      text: "CONSUMABLE ISSUE SLIP",
      fontSize: 12,
      bold: true,
      alignment: "center",
      color: "#333333",
      margin: [0, 0, 0, 15],
    };

    // Header info table
    const headerInfo = {
      table: {
        widths: ["25%", "25%", "25%", "25%"],
        body: [
          [
            {
              text: `Issue Slip No: ${data.issueSlipNo || "-"}`,
              bold: true,
              fontSize: 10,
            },
            {
              text: `Indent No: ${data.indentNo || "-"}`,
              bold: true,
              fontSize: 10,
            },
            {
              text: `Issue Date: ${new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}`,
              fontSize: 10,
            },
            {
              text: `Time: ${new Date().toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}`,
              fontSize: 10,
            },
          ],
          [
            {
              text: `Purpose: ${data.purpose || "-"}`,
              fontSize: 9,
              colSpan: 2,
            },
            {},
            {
              text: `Department: ${data.department || "-"}`,
              fontSize: 9,
              colSpan: 2,
            },
            {},
          ],
          [
            {
              text: `Issued To: ${data.issuedTo || "-"}`,
              fontSize: 9,
              bold: true,
              colSpan: 4,
            },
            {},
            {},
            {},
          ],
        ],
      },
      layout: {
        hLineColor: "gray",
        vLineColor: "gray",
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        paddingLeft: () => 4,
        paddingRight: () => 4,
        paddingTop: () => 3,
        paddingBottom: () => 3,
      },
      margin: [0, 0, 0, 15],
    };

    // Items table header
    const itemsTableHeader = [
      { text: "S.No.", style: "tableHeader", alignment: "center" },
      { text: "SKU Code", style: "tableHeader" },
      { text: "Item Name", style: "tableHeader" },
      { text: "Description", style: "tableHeader" },
      { text: "UOM", style: "tableHeader", alignment: "center" },
      { text: "Issued Qty", style: "tableHeader", alignment: "right" },
    ];

    // Items table rows
    const itemsRows = (data.items || []).map((item, index) => [
      { text: index + 1, style: "tableData", alignment: "center" },
      { text: item.SKU_Code || "-", style: "tableData" },
      { text: item.itemName || "-", style: "tableData" },
      { text: item.description || "-", style: "tableData", fontSize: 7 },
      { text: item.uom || "-", style: "tableData", alignment: "center" },
      {
        text: item.issueQty ? Number(item.issueQty).toFixed(3) : "0.000",
        style: "tableData",
        alignment: "right",
        bold: true,
      },
    ]);

    // Calculate total
    const totalQty = (data.items || []).reduce(
      (sum, item) => sum + (parseFloat(item.issueQty) || 0),
      0
    );

    // Add total row
    const totalRow = [
      {
        text: "TOTAL",
        colSpan: 5,
        alignment: "right",
        bold: true,
        fontSize: 9,
        fillColor: "#f0f0f0",
      },
      {},
      {},
      {},
      {},
      {
        text: totalQty.toFixed(3),
        alignment: "right",
        bold: true,
        fontSize: 9,
        fillColor: "#f0f0f0",
      },
    ];

    // Items table
    const itemsTable = {
      table: {
        headerRows: 1,
        widths: [30, 60, "*", 80, 40, 60],
        body: [itemsTableHeader, ...itemsRows, totalRow],
      },
      layout: {
        hLineColor: "gray",
        vLineColor: "gray",
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        paddingLeft: () => 4,
        paddingRight: () => 4,
        paddingTop: () => 2,
        paddingBottom: () => 2,
      },
      margin: [0, 0, 0, 20],
    };

    // Remarks section
    const remarksSection = {
      table: {
        widths: ["*"],
        body: [
          [
            {
              text: `Remarks: ${data.remarks || "-"}`,
              fontSize: 9,
              margin: [0, 2, 0, 2],
            },
          ],
        ],
      },
      layout: {
        hLineColor: "gray",
        vLineColor: "gray",
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        paddingLeft: () => 4,
        paddingRight: () => 4,
        paddingTop: () => 3,
        paddingBottom: () => 3,
      },
      margin: [0, 0, 0, 30],
    };

    // Signature section
    const signatureSection = {
      table: {
        widths: ["33%", "33%", "34%"],
        body: [
          [
            {
              stack: [
                { text: "\n\n\n", fontSize: 8 },
                { text: "________________________", alignment: "center" },
                {
                  text: "Stores (Issued By)",
                  alignment: "center",
                  bold: true,
                  fontSize: 9,
                  margin: [0, 5, 0, 0],
                },
              ],
            },
            {
              stack: [
                { text: "\n\n\n", fontSize: 8 },
                { text: "________________________", alignment: "center" },
                {
                  text: "Received By",
                  alignment: "center",
                  bold: true,
                  fontSize: 9,
                  margin: [0, 5, 0, 0],
                },
              ],
            },
            {
              stack: [
                { text: "\n\n\n", fontSize: 8 },
                { text: "________________________", alignment: "center" },
                {
                  text: "Authorized By",
                  alignment: "center",
                  bold: true,
                  fontSize: 9,
                  margin: [0, 5, 0, 0],
                },
              ],
            },
          ],
        ],
      },
      layout: "noBorders",
      margin: [0, 10, 0, 0],
    };

    // Footer note
    const footerNote = {
      text: "Note: This is a computer-generated document. The issue slip is valid only with authorized signatures.",
      fontSize: 7,
      italics: true,
      color: "#666666",
      alignment: "center",
      margin: [0, 20, 0, 0],
    };

    const docDefinition = {
      content: [
        companyHeading,
        documentTitle,
        headerInfo,
        itemsTable,
        remarksSection,
        signatureSection,
        footerNote,
      ],
      styles: {
        tableHeader: {
          bold: true,
          fontSize: 8,
          color: "white",
          fillColor: "#57534e",
          alignment: "left",
        },
        tableData: {
          fontSize: 8,
          color: "black",
          alignment: "left",
        },
      },
      defaultStyle: {
        font: "Roboto",
      },
      pageMargins: [30, 30, 30, 30],
      pageSize: "A4",
      ...(isValidBase64Image(logoBase64)
        ? {
            background: [
              {
                image: logoBase64,
                width: 300,
                height: 300,
                opacity: 0.08,
                absolutePosition: { x: 150, y: 300 },
              },
            ],
          }
        : {}),
    };

    return new Promise((resolve, reject) => {
      try {
        const pdfDoc = pdfMake.createPdf(docDefinition);
        pdfDoc.getBlob((blob) => {
          resolve(blob);
        });
      } catch (error) {
        reject(error);
      }
    });
  },

  // Download PDF directly
  downloadPDF: async (data) => {
    try {
      const blob = await ConsumableIssueSlipPDF.generatePDFBlob(data);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ConsumableIssueSlip_${data.issueSlipNo || "slip"}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      return true;
    } catch (error) {
      console.error("PDF generation failed:", error);
      throw error;
    }
  },
};

export default ConsumableIssueSlipPDF;
