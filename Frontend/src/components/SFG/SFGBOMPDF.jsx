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

// Logo is now imported from assets/logoBase64.js

 // Truncated for brevity
// function isValidBase64Image(base64Str) {
//   if (!base64Str || typeof base64Str !== "string") return false;
//   const regex = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
//   return regex.test(base64Str);
// }

const SFGBOMPDF = {
  generatePDFBlob: async (sfgData) => {
    const documentTitle = `BILL OF MATERIALS- ${sfgData.SKU_Code}`;
    const bomHeading = {
      columns: [
        {
          width: "100%",
          text: documentTitle,
          fontSize: 12,
          bold: true,
          alignment: "center",
          color: "#1457f5",
          margin: [0, 5, 0, 0],
          decoration: "underline",
          decorationStyle: "solid",
          decorationColor: "#1457f5",
        },
      ],
      margin: [0, 0, 0, 10],
    };

    // SFG Item Details
    const sfgDetails = {
      columns: [
        {
          width: "50%",
          stack: [
            {
              text: `Item Name: ${sfgData.itemName}`,
              fontSize: 10,
              bold: true,
            },
            { text: `Description: ${sfgData.description || "-"}`, fontSize: 8 },
            { text: `HSN/SAC: ${sfgData.hsnSac || "-"}`, fontSize: 8 },
            { text: `Type: ${sfgData.type || "-"}`, fontSize: 8 },
            { text: `UOM: ${sfgData.uom || "-"}`, fontSize: 8 },
            {
              text: `Quality Inspection: ${sfgData.qualityInspection || "-"}`,
              fontSize: 8,
            },
            { text: `Location: ${sfgData.location || "-"}`, fontSize: 8 },
            { text: `Status: ${sfgData.status || "-"}`, fontSize: 8 },
          ],
        },
        {
          width: "50%",
          stack: [
            // ...(isValidBase64Image(logoBase64)
            // ?
            [
              {
                image: logoBase64,
                width: 80,
                alignment: "right",
                margin: [0, 5, 0, 0],
              },
            ],
            // : []),
          ],
        },
      ],
      margin: [0, 5, 0, 10],
    };

    // Colors for different SFG levels
    const levelColors = ["#60A5FA", "#34D399", "#FBBF24", "#A78BFA", "#F472B6"];

    // Collect all SFGs and their components
    const sfgList = [];
    const collectSFGs = (item, level = 0, parentQty = 1) => {
      const scaledQty = (parseFloat(item.quantity || 1) * parentQty).toFixed(4);
      sfgList.push({ ...item, level, scaledQty });
      if (item.components && item.components.length > 0) {
        item.components.forEach((component) => {
          if (component.consumed?.type === "SFG") {
            // Calculate the scaled quantity for the child SFG
            const childScaledQty = (parseFloat(component.quantity || 0) * parseFloat(scaledQty)).toFixed(4);
            collectSFGs(component.consumed, level + 1, childScaledQty);
          }
        });
      }
    };
    collectSFGs(sfgData);

    // SFG Items Table (only names initially)
    const sfgItemHeaders = ["Level", "SKU Code", "Item Name"];
    const sfgItemRows = sfgList.map((sfg, index) => [
      // {
      //   text: `L${sfg.level}`,
      //   style: { color: levelColors[sfg.level % levelColors.length] },
      // },
      `L${sfg.level}`,
      sfg.SKU_Code || "-",
      sfg.itemName || "-",
    ]);

    const sfgItemsTable = {
      table: {
        headerRows: 1,
        widths: ["auto", "auto", "*"],
        body: [
          sfgItemHeaders.map((header) => ({
            text: header,
            style: "tableHeader",
          })),
          ...sfgItemRows.map((row) =>
            row.map((cell) =>
              typeof cell === "string"
                ? { text: cell, style: "tableData" }
                : cell
            )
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

    // Calculate grand total across all SFG components
    let grandTotal = 0;
    
    // Components for each SFG
    const componentTables = sfgList.map((sfg, sfgIndex) => {
      const componentsHeader = {
        text: `Components for ${sfg.SKU_Code} (Level ${sfg.level})`,
        style: "subheader",
        fillColor: levelColors[sfg.level % levelColors.length],
        margin: [0, 10, 0, 5],
      };

      const componentHeaders = [
        "#",
        "SKU Code",
        "Item Name",
        "Description",
        "Type",
        "Qty",
        "Base rate",
        "UOM",
        "Cost",
      ];

      const componentRows = (sfg.components || []).map((component, index) => {
        const isSFG = component.consumed?.type === "SFG";
        const scaledQty = (
          (parseFloat(component.quantity) || 0) * parseFloat(sfg.scaledQty)
        ).toFixed(4);
        
  // Apply RM rate conversion only when purchase UOM and stock UOM differ.
  const basePriceRaw = component.consumed?.basePrice;
  const basePriceNum = isFinite(Number(basePriceRaw)) ? Number(basePriceRaw) : 0;
  const baseQuantityNum = Number(component.consumed?.baseQuantity) || 1;
  const conversionQtyNum = Number(component.consumed?.conversionQty) || 0;
  const purchaseUom = String(component.consumed?.uom || "").trim().toLowerCase();
  const stockUom = String(
    component.consumed?.conversionUom || component.consumed?.uom || ""
  )
    .trim()
    .toLowerCase();
  const shouldConvertRate =
    purchaseUom &&
    stockUom &&
    purchaseUom !== stockUom &&
    baseQuantityNum > 0 &&
    conversionQtyNum > 0;
  const baseRateNum = shouldConvertRate
    ? (basePriceNum * baseQuantityNum) / conversionQtyNum
    : basePriceNum;

  // Unit cost is equal to baseRateNum (cost per consumed unit), but keep variable for clarity
  const unitCostNum = baseRateNum;

  // Total cost for the scaled quantity
  const cost = (unitCostNum * (parseFloat(scaledQty) || 0)).toFixed(2);
        
        
        return [
          index + 1,
          isSFG
            ? component.consumed.SKU_Code || "-"
            : component.consumed?.SKU_Code ||
              component.consumed?.SKU_Code ||
              "-",
          isSFG
            ? component.consumed.itemName || "-"
            : component.consumed?.itemName || "-",
          isSFG
            ? component.consumed.description || "-"
            : component.consumed?.description || "-",
          isSFG
            ? component.consumed.type || "-"
            : component.consumed?.type || "-",
          scaledQty,
          // Display computed base rate (formatted) instead of raw basePrice
          isFinite(baseRateNum) ? baseRateNum.toFixed(2) : "-",
          isSFG
            ? component.consumed.conversionUom || component.consumed.uom || "-"
            : component.consumed?.conversionUom ||
              component.consumed?.uom ||
              "-",
          cost,
        ];
      });

      // Calculate total cost
      const totalCost = componentRows.reduce((sum, row) => {
        const cost = parseFloat(row[8]) || 0; // Cost is at index 8
        return sum + cost;
      }, 0).toFixed(2);
      
      // Add to grand total
      grandTotal += parseFloat(totalCost);

      // Add total cost row - create proper array with 9 elements
      const totalRow = [
        "", // Column 1
        "", // Column 2
        "", // Column 3
        "", // Column 4
        "", // Column 5
        "", // Column 6
        "", // Column 7
        "Total Cost:", // Column 8
        `₹${totalCost}`, // Column 9
      ];

      return [
        componentsHeader,
        componentRows.length > 0
          ? {
              table: {
                headerRows: 1,
                widths: [
                  "auto",
                  "auto",
                  "auto",
                  "*",
                  "auto",
                  "auto",
                  "auto",
                  "auto",
                  "auto",
                ],
                body: [
                  componentHeaders.map((header) => ({
                    text: header,
                    style: "tableHeader",
                  })),
                  ...componentRows.map((row) =>
                    row.map((cell) => ({ text: cell, style: "tableData" }))
                  ),
                  totalRow.map((cell, index) => {
                    if (index === 7) {
                      // "Total Cost:" label (8th column)
                      return {
                        text: cell,
                        style: "tableTotalLabel",
                        bold: true,
                      };
                    } else if (index === 8) {
                      // Total cost value (9th column)
                      return {
                        text: cell,
                        style: "tableTotalValue",
                        bold: true,
                      };
                    } else {
                      // Empty cells for first 7 columns
                      return {
                        text: cell,
                        style: "tableData",
                      };
                    }
                  }),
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
            }
          : {
              text: "No components for this SFG.",
              fontSize: 8,
              color: "#57534e",
              margin: [0, 5, 0, 10],
            },
      ];
    });

    const docDefinition = {
      content: [
        bomHeading,
        sfgDetails,
        {
          text: "SFG Hierarchy",
          style: "subheader",
          margin: [0, 10, 0, 5],
        },
        sfgItemsTable,
        // Grand Total Section - Right after SFG Hierarchy table
        {
          text: "Grand Total",
          style: "subheader",
          margin: [0, 10, 0, 5],
          fillColor: "#374151",
          color: "white",
        },
        {
          table: {
            headerRows: 0,
            widths: ["*", "auto"],
            body: [
              [
                {
                  text: "Total Cost of All Components",
                  style: "grandTotalLabel",
                  alignment: "right",
                },
                {
                  text: `₹${grandTotal.toFixed(2)}`,
                  style: "grandTotalValue",
                  alignment: "left",
                },
              ],
            ],
          },
          layout: {
            hLineColor: "gray",
            vLineColor: "gray",
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            paddingLeft: () => 8,
            paddingRight: () => 8,
            paddingTop: () => 4,
            paddingBottom: () => 4,
          },
          margin: [0, 5, 0, 20],
        },
        ...componentTables.flat(),
      ],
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
        tableTotalLabel: {
          fontSize: 8,
          color: "black",
          alignment: "right",
          bold: true,
        },
        tableTotalValue: {
          fontSize: 8,
          color: "black",
          alignment: "left",
          bold: true,
        },
        grandTotalLabel: {
          fontSize: 10,
          color: "black",
          bold: true,

        },
        grandTotalValue: {
          fontSize: 12,
          color: "black",
          bold: true,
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

export default SFGBOMPDF;
