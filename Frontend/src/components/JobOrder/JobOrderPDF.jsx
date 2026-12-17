import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";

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

// Placeholder base64 image
import { logoBase64 } from "../../assets/logoBase64";
function isValidBase64Image(base64Str) {
  if (!base64Str || typeof base64Str !== "string") return false;
  const regex = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
  return regex.test(base64Str);
}

const JobOrderPDF = {
  generatePDFBlob: async (joData) => {
    const documentTitle = "JOB WORK ORDER";
    const jobOrderHeading = {
      text: documentTitle,
      fontSize: 12,
      bold: true,
      alignment: "center",
      color: "#1457f5",
      margin: [0, 0, 0, 10],
      decoration: "underline",
      decorationStyle: "solid",
      decorationColor: "#1457f5",
    };

    const issuerDetails = {
      columns: [
        {
          width: "60%",
          stack: [
            {
              text: joData.issuer.companyName,
              fontSize: 14,
              bold: true,
              color: "#1457f5",
              alignment: "left",
              margin: [0, 5, 0, 0],
            },
            { text: joData.issuer.address, fontSize: 8 },
            {
              text: `State Name: ${joData.issuer.state}, Code: ${joData.issuer.stateCode}`,
              fontSize: 8,
            },
            { text: `E-Mail: ${joData.issuer.email}`, fontSize: 8 },
          ],
        },
        {
          width: "40%",
          stack: [
            ...(isValidBase64Image(logoBase64)
              ? [
                  {
                    image: logoBase64,
                    width: 100,
                    alignment: "right",
                    margin: [0, 5, 0, 0],
                  },
                ]
              : []),
            {
              text: `Job Order No: ${joData.jobOrderNo}`,
              fontSize: 10,
              bold: true,
              alignment: "right",
              color: "#1457f5",
              margin: [0, 2, 0, 0],
            },
            {
              text: `Dated: ${joData.date}`,
              fontSize: 9,
              alignment: "right",
              color: "#1457f5",
              margin: [0, 2, 0, 0],
            },
            {
              text: `Job Due Date: ${joData.jobDueDate}`,
              fontSize: 9,
              alignment: "right",
              color: "#1457f5",
              margin: [0, 2, 0, 0],
            },
          ],
        },
      ],
      margin: [0, 0, 0, 5],
    };

    const vendorDetails = {
      columns: [
        {
          width: "100%",
          stack: [
            {
              text: "Vendor Details:",
              style: "subheader",
              canvas: [
                {
                  type: "rect",
                  x: -4,
                  y: -10,
                  w: 510,
                  h: 22,
                  color: "#d1d5db",
                },
              ],
              margin: [0, 5, 0, 3],
            },
            { text: joData.vendor.companyName, fontSize: 8, bold: true },
            { text: joData.vendor.address, fontSize: 8 },
            {
              text: `State Name: ${joData.vendor.state}, Code: ${joData.vendor.stateCode}`,
              fontSize: 8,
            },
            { text: `Contact: ${joData.vendor.contact}`, fontSize: 8 },
          ],
        },
      ],
      margin: [0, 5, 0, 5],
    };

    // SFG Items Table
    const itemHeaders = [
      "Sl No.",
      "Item Code",
      "Item Name",
      "Category",
      "Description",
      "Qty",
      "UOM",
      "Attachments",
    ];
    const itemRows = joData.items.map((item, index) => [
      index + 1,
      item.itemCode || "",
      item.itemName || "", // Added Item Name
      item.category || "",
      item.description || "",
      item.quantity || 0,
      item.uom || "",
      item.attachments.map((file) => file.name).join(", ") || "None",
    ]);

    const itemsTable = {
      table: {
        headerRows: 1,
        widths: ["auto", "auto", "auto", "auto", "*", "auto", "auto", "auto"],
        body: [
          itemHeaders.map((header) => ({ text: header, style: "tableHeader" })),
          ...itemRows.map((row) =>
            row.map((cell) => ({ text: cell, style: "tableData" }))
          ),
        ],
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
      margin: [0, 5, 0, 10],
    };

    // RM Items Table
    const rmHeader = {
      text: "Required Raw Materials",
      style: "subheader",
      margin: [0, 10, 0, 5],
    };

    // Combine RMs from SFG components
    const rmMap = new Map();
    joData.items.forEach((sfg) => {
      const sfgQty = parseFloat(sfg.quantity) || 0;
      (sfg.components || []).forEach((component) => {
        if (component.consumed?.type === "RM") {
          const rm = component.consumed;
          const rmQty = parseFloat(component.quantity) * sfgQty;
          const existing = rmMap.get(rm.SKU_Code);
          if (existing) {
            rmMap.set(rm.SKU_Code, {
              ...existing,
              qty: (parseFloat(existing.qty) + rmQty).toFixed(4),
            });
          } else {
            rmMap.set(rm.SKU_Code, {
              SKU_Code: rm.SKU_Code || "",
              itemName: rm.itemName || "", // Ensure Item Name is included
              description: rm.description || "",
              hsnSac: rm.hsnSac || "",
              type: rm.type || "",
              uom: rm.uom || "",
              qty: rmQty.toFixed(4),
            });
          }
        }
      });
    });

    const rmRows = Array.from(rmMap.values());
    const rmTable =
      rmRows.length > 0
        ? {
            table: {
              headerRows: 1,
              widths: ["auto", "auto", "auto", "auto", "*", "auto", "auto"],
              body: [
                [
                  "Sl No.",
                  "Item Code",
                  "Item Name",
                  "Category",
                  "Description",
                  "Qty",
                  "UOM",
                ].map((header) => ({ text: header, style: "tableHeader" })),
                ...rmRows.map((rm, index) =>
                  [
                    index + 1,
                    rm.SKU_Code,
                    rm.itemName, // Added Item Name
                    rm.type,
                    rm.description,
                    rm.qty,
                    rm.uom,
                  ].map((cell) => ({ text: cell, style: "tableData" }))
                ),
              ],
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
            margin: [0, 5, 0, 5],
          }
        : {
            text: "No raw materials required.",
            fontSize: 8,
            color: "#57534e",
            margin: [0, 5, 0, 5],
          };

    const signatureSection = {
      columns: [
        {
          width: "50%",
          text: "",
        },
        {
          width: "50%",
          stack: [
            {
              text: "For YOUR COMPANY NAME",
              fontSize: 8,
              bold: true,
              alignment: "right",
            },
            { text: "", margin: [0, 20, 0, 0] },
            { text: "Authorised Signatory", fontSize: 8, alignment: "right" },
          ],
        },
      ],
      margin: [0, 20, 0, 0],
    };

    const docDefinition = {
      content: [
        jobOrderHeading,
        issuerDetails,
        vendorDetails,
        itemsTable,
        rmHeader,
        rmTable,
        signatureSection,
      ],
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

export default JobOrderPDF;
