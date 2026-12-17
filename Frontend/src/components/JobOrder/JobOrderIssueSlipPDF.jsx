import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
import { formatDateOnly } from "../Universal/formatDate";
import { logoBase64 } from "../../assets/logoBase64";

pdfMake.vfs = vfs;
pdfMake.fonts = {
  Roboto: {
    normal: "Roboto-Regular.ttf",
    bold: "Roboto-Medium.ttf",
    italics: "Roboto-Italic.ttf",
    bolditalics: "Roboto-MediumItalic.ttf",
  },
};

const JobOrderIssueSlipPDF = {
  generateIssueSlipPDF: async (vendorData, sfgItems, rmItems) => {
    const slipNo = "";
    const slipDate = vendorData.slipDate
      ? formatDateOnly(new Date(vendorData.slipDate))
      : formatDateOnly(new Date());
    const productionId = vendorData.productionId || "";
    const partyName = vendorData.partyName || vendorData.vendorName || "";
    const itemName = vendorData.itemName || "";
    const plannedQty = vendorData.plannedQty || "";

    const indentor = vendorData.indentor || "";
    const storePerson = vendorData.storePerson || "";
    const receivedBy = vendorData.receivedBy || "";
    const dataEntryBy = vendorData.dataEntryBy || "";

    const items = (rmItems || []).map((item, index) => {
      // Handle both string and number formats for requiredQty and issueQty
      const requiredQty = parseFloat(item.requiredQty || item.qty || 0) || 0;
      const issuedQty = parseFloat(item.issueQty || 0) || 0;
      const pendingQty = Math.max(0, requiredQty - issuedQty);
      
      return {
        sNo: index + 1,
        skuCode: item.SKU_Code || "-",
        itemName: item.itemName || "-",
        uom: item.uom || "-",
        pendingQty: pendingQty,
        issuedQty: issuedQty,
        remarks: item.remarks || "",
      };
    });

    while (items.length < 15) {
      items.push({
        sNo: "",
        skuCode: "",
        itemName: "",
        uom: "",
        pendingQty: "",
        issuedQty: "",
        remarks: "",
      });
    }

    const tableBody = [
      // === HEADER ROW: ORIGINAL COLOR #57534e + WHITE TEXT ===
      [
        { text: "S.No.", style: "tableHeader", fillColor: "#57534e" },
        { text: "SKU Code", style: "tableHeader", fillColor: "#57534e" },
        { text: "Item Name", style: "tableHeader", fillColor: "#57534e" },
        { text: "Stock UOM", style: "tableHeader", fillColor: "#57534e" },
        { text: "Pending Qty", style: "tableHeader", fillColor: "#57534e" },
        { text: "Issued Qty", style: "tableHeader", fillColor: "#57534e" },
        { text: "Remarks", style: "tableHeader", fillColor: "#57534e" },
      ],
      ...items.map((item) => [
        { text: item.sNo, style: "tableData" },
        { text: item.skuCode, style: "tableData" },
        { text: item.itemName, style: "tableData" },
        { text: item.uom, style: "tableData" },
        {
          text: item.pendingQty !== "" && typeof item.pendingQty === "number" ? item.pendingQty.toFixed(2) : "",
          style: "tableData",
          alignment: "right",
        },
        { text: "", style: "tableData", alignment: "right" },
        { text: item.remarks, style: "tableData" },
      ]),
    ];

    const docDefinition = {
      pageSize: "A4",
      pageOrientation: "portrait",
      pageMargins: [25, 30, 25, 80],

      content: [
        // ROW 1
        {
          table: {
            widths: ["33.3%", "33.3%", "33.3%"],
            body: [
              [
                {
                  text: `SLIP No. : ${slipNo}`,
                  fontSize: 10,
                  bold: true,
                  border: [true, true, true, true],
                  margin: [5, 8, 5, 8],
                },
                {
                  text: "Material Issue Slip",
                  fontSize: 15,
                  bold: true,
                  color: "#000",
                  alignment: "center",
                  border: [true, true, true, true],
                  margin: [0, 6, 0, 0],
                },
                {
                  text: `Slip Date : ${slipDate}`,
                  fontSize: 10,
                  bold: true,
                  alignment: "right",
                  border: [true, true, true, true],
                  margin: [5, 8, 5, 8],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => "#000",
            vLineColor: () => "#000",
          },
        },
        // ROW 2
        {
          table: {
            widths: ["33%", "67%"],
            body: [
              [
                {
                  text: `Production ID : ${productionId}`,
                  fontSize: 10,
                  border: [true, false, true, true],
                  margin: [5, 6, 5, 6],
                },
                {
                  text: `Party Name : ${partyName}`,
                  fontSize: 10,
                  border: [true, false, true, true],
                  margin: [5, 6, 5, 6],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => "#000",
            vLineColor: () => "#000",
          },
          margin: [0, 0, 0, 0],
        },
        // ROW 3
        {
          table: {
            widths: ["70%", "30%"],
            body: [
              [
                {
                  text: `Item Name : ${itemName}`,
                  fontSize: 10,
                  border: [true, false, true, true],
                  margin: [5, 6, 5, 6],
                },
                {
                  text: `Planned Qty : ${plannedQty}`,
                  fontSize: 10,
                  border: [true, false, true, true],
                  margin: [5, 6, 5, 6],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => "#000",
            vLineColor: () => "#000",
          },
          margin: [0, 0, 0, 18],
        },

        // MAIN TABLE
        {
          table: {
            headerRows: 1,
            widths: ["7%", "13%", "29%", "12%", "13%", "12%", "14%"],
            body: tableBody,
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8,
            hLineColor: () => "#000",
            vLineColor: () => "#000",
            paddingLeft: () => 5,
            paddingRight: () => 5,
            paddingTop: () => 4,
            paddingBottom: () => 4,
          },
          margin: [0, 0, 0, 20],
        },

        // === BOTTOM SIGNATURES: WHITE BACKGROUND ===
        {
          table: {
            widths: ["25%", "25%", "25%", "25%"],
            body: [
              [
                {
                  stack: [
                    {
                      text: "Indentor :",
                      bold: true,
                      fontSize: 10,
                      margin: [0, 10, 0, 5],
                    },
                    { text: indentor || " ", fontSize: 9, alignment: "center" },
                  ],
                  border: [true, true, true, true],
                },
                {
                  stack: [
                    {
                      text: "Store Person :",
                      bold: true,
                      fontSize: 10,
                      margin: [0, 10, 0, 5],
                    },
                    {
                      text: storePerson || " ",
                      fontSize: 9,
                      alignment: "center",
                    },
                  ],
                  border: [true, true, true, true],
                },
                {
                  stack: [
                    {
                      text: "Received By :",
                      bold: true,
                      fontSize: 10,
                      margin: [0, 10, 0, 5],
                    },
                    {
                      text: receivedBy || " ",
                      fontSize: 9,
                      alignment: "center",
                    },
                  ],
                  border: [true, true, true, true],
                },
                {
                  stack: [
                    {
                      text: "Data Entry By :",
                      bold: true,
                      fontSize: 10,
                      margin: [0, 10, 0, 5],
                    },
                    {
                      text: dataEntryBy || " ",
                      fontSize: 9,
                      alignment: "center",
                    },
                  ],
                  border: [true, true, true, true],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => "#000",
            vLineColor: () => "#000",
            paddingLeft: () => 5,
            paddingRight: () => 5,
          },
          margin: [0, 15, 0, 0],
        },
      ],

      styles: {
        tableHeader: {
          bold: true,
          fontSize: 9,
          color: "white", // ← Visible on dark bg
          fillColor: "#57534e", // ← Your original color
          alignment: "center",
        },
        tableData: {
          fontSize: 9,
          color: "black",
        },
      },

      defaultStyle: { font: "Roboto" },
    };

    return new Promise((resolve, reject) => {
      try {
        const pdfDoc = pdfMake.createPdf(docDefinition);
        pdfDoc.getBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Failed to generate PDF blob"));
          }
        });
      } catch (error) {
        console.error("PDF Error:", error);
        reject(error);
      }
    });
  },
};

export default JobOrderIssueSlipPDF;
