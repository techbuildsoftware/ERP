import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
import { formatDateOnly } from "../Universal/formatDate";
import {logoBase64} from '../../assets/logoBase64'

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




const roundQty = (value) => {
  const number = parseFloat(value) || 0;
  const rounded = Number(number.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
};

const formatQty = (value) => roundQty(value).toFixed(4);

const MaterialIssuePDF = {
  generatePDFBlob: async (data) => {
    const documentTitle = `Material Issue - ${data.issueId}`;
    const issueHeading = {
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

    // Item Details
    const itemDetails = {
      columns: [
        {
          width: "50%",
          stack: [
            {
              text: `Issue ID: ${data.issueId || "-"}`,
              fontSize: 10,
              bold: true,
            },
            { text: `Item Name: ${data.itemName || "-"}`, fontSize: 8 },
            { text: `SKU Code: ${data.SKU_Code || "-"}`, fontSize: 8 },
            { text: `Description: ${data.description || "-"}`, fontSize: 8 },
            { text: `Type: ${data.type || "-"}`, fontSize: 8 },
            { text: `Status: ${data.status || "-"}`, fontSize: 8 },
            {
              text: `Expected Delivery: ${
                data.expectedDeliveryDate
                  ? formatDateOnly(data.expectedDeliveryDate)
                  : "-"
              }`,
              fontSize: 8,
            },
            {
              text: `Issue Date: ${formatDateOnly(data.date)}`,
              fontSize: 8,
            },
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

    // Components Table
    const componentHeaders = [
      "#",
      "SKU Code",
      "Item Name",
      "Description",
      "Type",
      "HSN/SAC",
      "UOM",
      "Location",
      "Issue Qty",
    ];

  const componentRows = data.components.map((component, index) => {
  const SKU_Code = component.consumed.SKU_Code;
  const requiredQty = roundQty(component.quantity);
  const issuedQty = roundQty(data.issuedTillDate[SKU_Code]);
  const issueQty = roundQty(data.issueQuantities[SKU_Code]);
  const pendingQty = roundQty(requiredQty - issuedQty);
  const status =
    issuedQty === 0 && issueQty === 0
      ? "Pending"
      : pendingQty <= 0
      ? "Completed"
      : "In Progress";

  return [
    index + 1,
    SKU_Code || "-",
    component.consumed.itemName || "-",
    component.consumed.description || "-",
    component.consumed.type || "-",
    component.consumed.hsnSac || "-",
    component.consumed.stockUom ||
      component.consumed.conversionUom ||
      component.consumed.uom ||
      "-",
    component.consumed.location || "-",
    formatQty(issuedQty),
  ];
});

    const componentsTable = {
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

    // Additional Items Table
    const additionalItemsTable =
      data.additionalItems?.length > 0
        ? {
            text: "Additional Items",
            fontSize: 10,
            bold: true,
            margin: [0, 10, 0, 5],
          }
        : null;

// Lines 91-97
const additionalComponentRows =
  data.additionalItems?.map((component, index) => {
    const SKU_Code = component.consumed.SKU_Code;
    const requiredQty = roundQty(component.quantity);
    const issuedQty = roundQty(data.issuedTillDate[SKU_Code]);
    const issueQty = roundQty(data.issueQuantities[SKU_Code]);
    const pendingQty = roundQty(requiredQty - issuedQty);
    const status =
      issuedQty === 0 && issueQty === 0
        ? "Pending"
        : pendingQty <= 0
        ? "Completed"
        : "In Progress";

    return [
      index + 1,
      SKU_Code || "-",
      component.consumed.itemName || "-",
      component.consumed.description || "-",
      component.consumed.type || "-",
      component.consumed.hsnSac || "-",
      component.consumed.stockUom ||
        component.consumed.conversionUom ||
        component.consumed.uom ||
        "-",
      component.consumed.location || "-",
      formatQty(issuedQty),
    ];
  }) || [];

    const additionalItemsTableBody =
      additionalComponentRows.length > 0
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
                ...additionalComponentRows.map((row) =>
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
          }
        : null;

    const docDefinition = {
      content: [
        issueHeading,
        itemDetails,
        componentsTable,
        ...(additionalItemsTable ? [additionalItemsTable] : []),
        ...(additionalItemsTableBody ? [additionalItemsTableBody] : []),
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

export default MaterialIssuePDF;
