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

const FGBOMPDF = {
  generatePDFBlob: async (fgData) => {
    const documentTitle = `Bill of Materials - ${fgData.SKU_Code}`;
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

    // FG Item Details
    const fgDetails = {
      columns: [
        {
          width: "50%",
          stack: [
            {
              text: `Item Name: ${fgData.itemName || "-"}`,
              fontSize: 10,
              bold: true,
            },
            { text: `Description: ${fgData.description || "-"}`, fontSize: 8 },
            { text: `HSN/SAC: ${fgData.hsnSac || "-"}`, fontSize: 8 },
            { text: `Type: ${fgData.type || "-"}`, fontSize: 8 },
            { text: `UOM: ${fgData.uom || "-"}`, fontSize: 8 },
            {
              text: `Quality Inspection: ${fgData.qualityInspection || "-"}`,
              fontSize: 8,
            },
            { text: `Location: ${fgData.location || "-"}`, fontSize: 8 },
            { text: `Status: ${fgData.status || "-"}`, fontSize: 8 },
          ],
        },
        {
          width: "50%",
          stack: [
            ...(logoBase64
              ? [
                  {
                    image: logoBase64,
                    width: 80,
                    alignment: "right",
                    margin: [0, 5, 0, 0],
                  },
                ]
              : []),
          ],
        },
      ],
      margin: [0, 5, 0, 10],
    };

    // Colors for different SFG levels
    const levelColors = ["#60A5FA", "#34D399", "#FBBF24", "#A78BFA", "#F472B6"];

    const toNumber = (value, fallback = 0) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    };

    // Collect all SFGs with their fully multiplied quantity so every nested level
    // carries the complete parent chain (FG -> SFG -> child SFG -> ...).
    const sfgList = [];
    const collectSFGs = (item, level = 0, requiredQty = 1) => {
      const normalizedRequiredQty = toNumber(requiredQty, 1);
      sfgList.push({
        ...item,
        level,
        requiredQty: normalizedRequiredQty,
      });
      if (item.components && item.components.length > 0) {
        item.components.forEach((component) => {
          if (component.consumed?.type === "SFG") {
            const childRequiredQty =
              normalizedRequiredQty * toNumber(component.quantity, 0);
            collectSFGs(
              component.consumed,
              level + 1,
              childRequiredQty
            );
          }
        });
      }
    };
    collectSFGs(fgData, 0, 1);

    // SFG Items Table (only names initially)
    const sfgItemHeaders = ["Level", "SKU Code", "Item Name"];
    const sfgItemRows = sfgList.map((sfg, index) => [
      //   {
      // text: `L${sfg.level}`,
      // style: { color: levelColors[sfg.level % levelColors.length] },
      //   },
      `L${sfg.level}`,
      sfg.SKU_Code || sfg.SKU_Code || "-",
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
        text: `Components for ${sfg.SKU_Code || sfg.SKU_Code} (Level ${
          sfg.level
        })`,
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
        const componentQty = toNumber(component.quantity, 0);
        const parentMultiplier = toNumber(sfg.requiredQty, 1);
        const scaledQtyNum = componentQty * parentMultiplier;
        const scaledQty = scaledQtyNum.toFixed(4);
        
        // Apply RM rate conversion only when purchase UOM and stock UOM differ.
        const basePriceRaw = component.consumed?.basePrice;
        const basePriceNum = Number.isFinite(Number(basePriceRaw))
          ? Number(basePriceRaw)
          : 0;
        const baseQuantityNum = Number(component.consumed?.baseQuantity) || 1;
        const conversionQtyNum = Number(component.consumed?.conversionQty) || 0;
        const purchaseUom = String(component.consumed?.uom || "")
          .trim()
          .toLowerCase();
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
        const cost = (unitCostNum * scaledQtyNum).toFixed(2);
        
        return [
          index + 1,
          component.consumed?.SKU_Code || component.consumed?.sku || "-",
          component.consumed?.itemName || "-",
          component.consumed?.description || "-",
          component.consumed?.type || "-",
          scaledQty,
          // Display computed base rate (formatted) instead of raw basePrice
          isFinite(baseRateNum) ? baseRateNum.toFixed(2) : "-",
          component.consumed?.conversionUom ||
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
              text: "No components for this FG.",
              fontSize: 8,
              color: "#57534e",
              margin: [0, 5, 0, 10],
            },
      ];
    });

    const docDefinition = {
      content: [
        bomHeading,
        fgDetails,
        {
          text: "FG Hierarchy",
          style: "subheader",
          margin: [0, 10, 0, 5],
        },
        sfgItemsTable,
        // Grand Total Section - Right after FG Hierarchy table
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
        ...(logoBase64
          ? [
              {
                image: logoBase64,
                width: 400,
                height: 400,
                opacity: 0.1,
                absolutePosition: { x: 100, y: 200 },
                angle: 45,
              },
            ]
          : []),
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

export default FGBOMPDF;
