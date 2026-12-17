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

const MaterialInwardPDF = {
  generatePDFBlob: async (data) => {
    const grnDate = data.receivedAt
      ? new Date(data.receivedAt).toLocaleDateString("en-GB")
      : new Date().toLocaleDateString("en-GB");

    // Defining GOOD RECEIVING NOTE heading - use vertical name if available, otherwise use default
    const verticalName = data.vertical && data.vertical.trim() 
      ? data.vertical.trim() 
      : "BUILDSOFTWARE PVT. LTD.";
    
    const goodReceivingNoteHeading = {
      text: verticalName,
      fontSize: 14,
      bold: true,
      alignment: "center",
      color: "#000000",
      margin: [0, 0, 0, 15],
      decoration: "underline",
      decorationStyle: "solid",
      decorationColor: "#000000",
    };

    // Preparing the big table body rows
    const bodyRows = [];

    // GRN row
    bodyRows.push([
      {
        text: `GRN NO.: ${data.grnNo || ""}`,
        bold: true,
        color: "#000000",
        fontSize: 11,
        colSpan: 2,
        margin: [0, 3, 0, 0],
      },
      {},
      {
        text: "GOOD RECEIVING NOTE",
        colSpan: 4,
        alignment: "center",
        bold: true,
        color: "#000000",
        fontSize: 11,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
      {
        text: `DATE : ${grnDate}`,
        bold: true,
        color: "#000000",
        fontSize: 9,
        colSpan: 2,
        margin: [0, 3, 0, 0],
      },
      {},
    ]);

    // Supplier row
    bodyRows.push([
      {
        text: `Supplier : ${data.supplier.companyName}`,
        colSpan: 4,
        bold: true,
        color: "#000000",
        fontSize: 10,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
      {
        text: `Transporter. : ${data.transport?.vendorName || data.transport?.companyName || "BUILDSOFTWARE PVT. LTD."}`,
        colSpan: 4,
        bold: true,
        color: "#000000",
        fontSize: 10,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
    ]);

    // Invoice details row
    bodyRows.push([
      {
        text: `INVOICE NO. : ${data.invoiceNo || "\u00A0".repeat(30)}`,
        bold: true,
        fontSize: 9,
        colSpan: 2,
        margin: [0, 4, 0, 0],
      },
      {},
      {
        text: `DATED: ${data.invoiceDate || "\u00A0".repeat(20)}`,
        bold: true,
        fontSize: 9,
        colSpan: 2,
        margin: [0, 4, 0, 0],
      },
      {},
      {
        text: "L.R NO.: " + "\u00A0".repeat(20),
        bold: true,
        fontSize: 9,
        colSpan: 2,
        margin: [0, 4, 0, 0],
      },
      {},
      {
        text: "DATED : " + "\u00A0".repeat(20),
        bold: true,
        fontSize: 9,
        colSpan: 2,
        margin: [0, 4, 0, 0],
      },
      {},
    ]);

    // E-way bill row
    bodyRows.push([
      {
        text: "E WAY BILL : Attached / Not Applicable",
        bold: true,
        fontSize: 9,
        colSpan: 4,
        margin: [0, 4, 0, 0],
      },
      {},
      {},
      {},
      {
        columns: [
          {
            text: "FREIGHT : Rs." + "\u00A0".repeat(20),
            bold: true,
            fontSize: 9,
          },
          {
            text: "(PAID / TO PAY / INCLUSIVE)",
            bold: true,
            fontSize: 9,
            alignment: "right",
          },
        ],
        colSpan: 4,
        margin: [0, 4, 0, 0],
      },
      {},
      {},
      {},
    ]);
    // --- ADD SPACE ABOVE ITEMS TABLE ---
    bodyRows.push([
      {
        text: "",
        colSpan: 8,
        border: [false, false, false, false],
        margin: [0, 10, 0, 0],
      },
      {},
      {},
      {},
      {},
      {},
      {},
      {},
    ]);
    bodyRows.push([
      { text: "S.NO.", style: "tableHeader" },
      { text: "ITEM NAME", style: "tableHeader" },
      { text: "PO NO.", style: "tableHeader" },
      { text: "BAL PO QTY", style: "tableHeader" },
      { text: "RECD. QTY", style: "tableHeader" },
      { text: "PO RATE", style: "tableHeader" },
      { text: "BILLED RATE", style: "tableHeader" },
      { text: "REMARKS", style: "tableHeader" },
    ]);

    // Items rows
    data.items.forEach((item, index) => {
      const sanitizedItem = {
        itemName: item.itemName || "Unknown",
        receiveQty: item.receiveQty
          ? Number(item.receiveQty).toFixed(3)
          : "0.000",
        lastPurchaseRate: item.lastPurchaseRate
          ? Number(item.lastPurchaseRate).toFixed(2)
          : "0.00",
      };
      bodyRows.push([
        { text: index + 1, style: "tableData" },
        { text: sanitizedItem.itemName, style: "tableData" },
        { text: data.poNumber || "-", style: "tableData" },
        { text: item.pendingQty !== undefined && item.pendingQty !== null ? Number(item.pendingQty).toFixed(3) : "", style: "tableData" },
        { text: sanitizedItem.receiveQty, style: "tableData" },
        { text: sanitizedItem.lastPurchaseRate, style: "tableData" },
        { text: "", style: "tableData" },
        { text: "", style: "tableData" },
      ]);
    });

    // --- ADD SPACE BELOW ITEMS TABLE ---
    bodyRows.push([
      {
        text: "",
        colSpan: 8,
        border: [false, false, false, false],
        margin: [0, 0, 0, 10],
      },
      {},
      {},
      {},
      {},
      {},
      {},
      {},
    ]);

    // Summary rows
    bodyRows.push([
      {
        text: "Invoice Basic Amount :" + "\u00A0".repeat(40),
        fontSize: 9,
        colSpan: 2,
      },
      {},
      {
        text: "Debit Note No. :" + "\u00A0".repeat(35),
        fontSize: 9,
        colSpan: 2,
      },
      {},
      { text: "Date :" + "\u00A0".repeat(25), fontSize: 9, colSpan: 2 },
      {},
      {
        stack: [
          { text: "AMOUNT PASSED (RS.):", bold: true, fontSize: 9 },
          { text: "\n\n________________________", fontSize: 9 },
        ],
        colSpan: 2,
      },
      {},
    ]);

    bodyRows.push([
      {
        text: "Freight Charged :" + "\u00A0".repeat(30),
        fontSize: 9,
        colSpan: 2,
        margin: [0, 3, 0, 0],
      },
      {},
      {
        text: "Debit Note Amount :" + "\u00A0".repeat(50),
        fontSize: 9,
        colSpan: 6,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
      {},
    ]);

    bodyRows.push([
      {
        text: "GST Amount :" + "\u00A0".repeat(40),
        fontSize: 9,
        colSpan: 2,
        margin: [0, 3, 0, 0],
      },
      {},
      {
        text: "Reason :" + "\u00A0".repeat(70),
        fontSize: 9,
        colSpan: 6,
        rowSpan: 2,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
      {},
      {},
    ]);

    bodyRows.push([
      {
        text: "Grand Total :" + "\u00A0".repeat(40),
        fontSize: 9,
        colSpan: 2,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
      {},
      {},
      {},
      {},
    ]);

    // Payment details row (fixed to prevent "On:" breaking line)
    bodyRows.push([
      {
        columns: [
          {
            width: "*",
            text:
              "Payment Details : Cheque No/LC No/Online :" +
              "\u00A0".repeat(50) +
              "Due\u00A0On\u00A0:" + // non-breaking spaces keep "Due On :" on same line
              "\u00A0".repeat(10),
            fontSize: 9,
          },
          {
            width: "auto",
            text: "(HDFC BANK)",
            fontSize: 9,
            alignment: "right",
          },
        ],
        colSpan: 8,
        margin: [0, 3, 0, 0],
      },
      {},
      {},
      {},
      {},
      {},
      {},
      {},
    ]);

    bodyRows.push([
      {
        stack: [
          { text: " ", margin: [0, 0, 0, 6] },
          { text: "Stores : (Physical Verification)", bold: true, fontSize: 9 },
        ],
        colSpan: 2,
      },
      {},
      {
        stack: [
          { text: " ", margin: [0, 0, 0, 6] },
          { text: "Purchase Head (Approve) :", bold: true, fontSize: 9 },
        ],
        colSpan: 2,
      },
      {},
      {
        stack: [
          { text: " ", margin: [0, 0, 0, 6] },
          { text: "Purchase : (Bill Verify)", bold: true, fontSize: 9 },
        ],
        colSpan: 2,
      },
      {},
      {
        stack: [
          { text: " ", margin: [0, 0, 0, 6] },
          { text: "Finance : (Payment)", bold: true, fontSize: 9 },
        ],
        colSpan: 2,
      },
      {},
    ]);

    // Defining the big table (ONLY CHANGE IS HERE)
    const mainTable = {
      table: {
        headerRows: 0,
        widths: [40, 100, 60, 60, 60, 60, 60, "*"], // fixed widths to prevent shifting
        body: bodyRows,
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
      margin: [0, 20, 0, 20],
    };

    const docDefinition = {
      content: [goodReceivingNoteHeading, mainTable],
      styles: {
        subheader: {
          fontSize: 9,
          bold: true,
          color: "#57534e",
        },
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
      pageMargins: [20, 20, 20, 20],
      ...(isValidBase64Image(logoBase64)
        ? {
            background: [
              {
                image: logoBase64,
                width: 400,
                height: 400,
                opacity: 0.1,
                absolutePosition: { x: 100, y: 200 },
                angle: 45,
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
};

export default MaterialInwardPDF;
