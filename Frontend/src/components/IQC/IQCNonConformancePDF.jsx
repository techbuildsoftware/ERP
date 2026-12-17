import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
import { toast } from "react-toastify";
import { formatDateOnly } from "../Universal/formatDate";

// Configure VFS and register fonts for PDF
pdfMake.vfs = vfs;
pdfMake.fonts = {
  Roboto: {
    normal: "Roboto-Regular.ttf",
    bold: "Roboto-Medium.ttf",
    italics: "Roboto-Italic.ttf",
    bolditalics: "Roboto-MediumItalic.ttf",
  },
};

const IQCNonConformancePDF = {
  generatePDFBlob: async (inward) => {
    const docDefinition = {
      content: [
        {
          text: "NON-CONFORMANCE REPORT (NCR)",
          fontSize: 12,
          bold: true,
          alignment: "center",
          color: "#1457f5",
          margin: [0, 0, 0, 10],
          decoration: "underline",
        },
        {
          columns: [
            {
              width: "60%",
              stack: [
                {
                  text: "BUILDSOFTWARE PVT. LTD.",
                  fontSize: 14,
                  bold: true,
                  color: "#1457f5",
                  alignment: "left",
                  margin: [0, 5, 0, 0],
                },
                {
                  text: "42, Tech Park Road, Whitefield, Bengaluru",
                  fontSize: 8,
                },
                { text: "GSTIN: 29AABCB1234F1Z5", fontSize: 8 },
                { text: "State Name: Karnataka, Code: 560066", fontSize: 8 },
                { text: "E-Mail: purchase@buildsoftware.io", fontSize: 8 },
              ],
            },
            {
              width: "40%",
              stack: [
                {
                  text: `GRN No.: ${inward.grnNo}`,
                  fontSize: 10,
                  bold: true,
                  alignment: "right",
                  color: "#1457f5",
                  margin: [0, 2, 0, 0],
                },
                {
                  text: `Invoice No.: ${inward.invoiceNo}`,
                  fontSize: 9,
                  alignment: "right",
                  color: "#1457f5",
                  margin: [0, 2, 0, 0],
                },
                {
                  text: `Invoice Date: ${formatDateOnly(inward.invoiceDate)}`,
                  fontSize: 9,
                  alignment: "right",
                  color: "#1457f5",
                  margin: [0, 2, 0, 0],
                },
                {
                  text: `PO No.: ${inward.poNumber}`,
                  fontSize: 9,
                  alignment: "right",
                  color: "#1457f5",
                  margin: [0, 2, 0, 0],
                },
              ],
            },
          ],
          margin: [0, 0, 0, 5],
        },
        {
          columns: [
            {
              width: "50%",
              stack: [
                {
                  text: "Supplier Details:",
                  style: "subheader",
                  margin: [0, 5, 0, 3],
                },
                { text: inward.supplier.companyName, fontSize: 8, bold: true },
                { text: inward.supplier.address, fontSize: 8 },
                { text: `GSTIN: ${inward.supplier.gstin}`, fontSize: 8 },
                { text: `State Name: ${inward.supplier.state}`, fontSize: 8 },
              ],
            },
            {
              width: "50%",
              stack: [
                {
                  text: "Consignee:",
                  style: "subheader",
                  margin: [0, 5, 0, 3],
                },
                {
                  text: "BUILDSOFTWARE PVT. LTD.",
                  fontSize: 8,
                  bold: true,
                },
                {
                  text: "42, Tech Park Road, Whitefield, Bengaluru",
                  fontSize: 8,
                },
                { text: "GSTIN: 29AABCB1234F1Z5", fontSize: 8 },
                { text: "State Name: Karnataka, Code: 560066", fontSize: 8 },
                { text: "E-Mail: purchase@buildsoftware.io", fontSize: 8 },
              ],
            },
          ],
          margin: [0, 5, 0, 5],
        },
        {
          text: "Non-Conforming Item Details",
          style: "subheader",
          margin: [0, 10, 0, 5],
        },
        {
          table: {
            headerRows: 1,
            widths:
              inward.grnType === "Purchase"
                ? [
                    "auto",
                    "*",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "*",
                  ]
                : [
                    "auto",
                    "*",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "auto",
                    "*",
                  ],
            body: [
              [
                { text: "SKU Code", style: "tableHeader" },
                { text: "Item Name", style: "tableHeader" },
                { text: "Description", style: "tableHeader" },
                { text: "HSN/SAC", style: "tableHeader" },
                { text: "Type", style: "tableHeader" },
                { text: "UOM", style: "tableHeader" },
                ...(inward.grnType === "Purchase"
                  ? [{ text: "PckQty", style: "tableHeader" }]
                  : []),
                { text: "Rcv. Qty", style: "tableHeader" },
                { text: "Rej. Qty", style: "tableHeader" },
                { text: "Rejection Reason", style: "tableHeader" },
              ],
              ...inward.items.map((item) => [
                { text: item.SKU_Code || "-", style: "tableData" },
                { text: item.itemName || "-", style: "tableData" },
                { text: item.description || "-", style: "tableData" },
                { text: item.hsnSac || "-", style: "tableData" },
                { text: item.type || "-", style: "tableData" },
                { text: item.uom || "-", style: "tableData" },
                ...(inward.grnType === "Purchase"
                  ? [
                      {
                        text:
                          typeof item.packagingQuantity === "number"
                            ? item.packagingQuantity.toFixed(3)
                            : "-",
                        style: "tableData",
                      },
                    ]
                  : []),
                {
                  text:
                    typeof item.receiveQty === "number"
                      ? item.receiveQty.toFixed(3)
                      : "-",
                  style: "tableData",
                },
                {
                  text:
                    typeof item.rejectedQty === "number"
                      ? item.rejectedQty.toFixed(3)
                      : "-",
                  style: "tableData",
                },
                { text: item.rejectionReason || "-", style: "tableData" },
              ]),
            ],
          },
          layout: {
            hLineColor: "gray",
            vLineColor: "gray",
            hLineWidth() {
              return 0.5;
            },
            vLineWidth() {
              return 0.5;
            },
            paddingLeft() {
              return 4;
            },
            paddingRight() {
              return 4;
            },
            paddingTop() {
              return 2;
            },
            paddingBottom() {
              return 2;
            },
          },
          margin: [0, 5, 0, 5],
        },
        {
          columns: [
            { width: "50%", text: "" },
            {
              width: "50%",
              stack: [
                {
                  text: "For BUILDSOFTWARE PVT. LTD.",
                  fontSize: 8,
                  bold: true,
                  alignment: "right",
                  margin: [0, 0, 0, 30],
                },
                {
                  text: "Authorised Signatory",
                  fontSize: 8,
                  alignment: "right",
                },
              ],
            },
          ],
          margin: [0, 20, 0, 0],
        },
      ],
      styles: {
        subheader: { fontSize: 9, bold: true, color: "#57534e" },
        tableHeader: {
          bold: true,
          fontSize: 8,
          color: "white",
          fillColor: "#57534e",
          alignment: "left",
        },
        tableData: { fontSize: 8, color: "black", alignment: "left" },
      },
      defaultStyle: { font: "Roboto" },
      pageMargins: [20, 20, 20, 20],
    };

    return new Promise((resolve, reject) => {
      try {
        const pdfDoc = pdfMake.createPdf(docDefinition);
        pdfDoc.getBlob((blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `NCR_${inward.grnNo}.pdf`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
          toast.success(`NCR generated for GRN ${inward.grnNo}`);
          resolve(blob);
        });
      } catch (error) {
        toast.error(`Failed to generate NCR: ${error.message}`);
        reject(error);
      }
    });
  },
};

export default IQCNonConformancePDF;
