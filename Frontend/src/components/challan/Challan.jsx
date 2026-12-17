import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
// Make sure this path is correct for your project structure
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

const ChallanPDF = {
  generatePDFBlob: async (challanDataInput) => {
    // --- DATA ---
    const companyInfo = {
      name: "BUILDSOFTWARE PVT. LTD.",
      worksAddress:
        "Works : 42, TECH PARK ROAD, WHITEFIELD, BENGALURU-560066",
      regdAddress: "Regd. Office : C-111, New Multan Nagar, New Delhi-110056.",
      gstin: "05AAACA1814D1ZI",
    };

    const headerDetails = {
      challanNo: "226/2025-26",
      dateOfIssue: "29/12/2025",
      dateOfSupply: "29/12/2025",
      placeOfSupply: "LAKHANWALA HERBERTPUR",
      transport: "",
      grNo: "",
      grDate: "",
      vehicleNo: "UK07CA8682",
      jobOrderNo: "",
      dated: "",
      jobOrderDate: "",
    };

    const consigneeInfo = {
      name: "BUILDSOFTWARE LABS PRIVATE LIMITED",
      address:
        "18, Hinjewadi Phase 2, Pune, Maharashtra, 411057",
      gstin: "05AAGCA8293A1ZV",
      state: "MAHARASHTRA",
      stateCode: "29",
    };

    const items = [
      {
        sNo: 1,
        itemName: "ALUMINIUM SHEET",
        description: "",
        hsnCode: "760611",
        qty: 79.5,
        unit: "KGS",
        rate: 240,
        amount: 19080.0,
      },
    ];

    const totals = {
      totalAmount: 19080.0,
      freight: "",
      taxableAmount: 19080.0,
      cgstRate: "9%",
      cgstAmount: 1717.2,
      sgstRate: "9%",
      sgstAmount: 1717.2,
      igstRate: "",
      igstAmount: "",
      roundOff: -0.4,
      grandTotal: 22514.0,
      amountInWords: "Rs. Two Lakh Twenty Five Thousand and Fourteen Only/-",
    };

    const itemColWidths = [25, 120, "*", 50, 40, 30, 45, 60];

    const docDefinition = {
      pageSize: "A4",
      pageMargins: [20, 20, 20, 20],
      // --- Watermark Background (Added based on your example) ---
      ...(logoBase64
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
      content: [
        // 1. HEADER (Updated for bold labels)
        {
          table: {
            widths: ["35%", "40%", "25%"],
            body: [
              [
                {
                  stack: [
                    { text: companyInfo.name, style: "companyHeader" },
                    { text: companyInfo.worksAddress, style: "companySub" },
                    { text: companyInfo.regdAddress, style: "companySub" },
                    {
                      text: [
                        { text: "GSTIN : ", bold: true },
                        companyInfo.gstin,
                      ],
                      style: "companySub",
                      margin: [0, 2, 0, 0],
                    },
                  ],
                  rowSpan: 2,
                  margin: [2, 2, 2, 2],
                },
                {
                  text: "Delivery Challan",
                  style: "docTitle",
                  alignment: "center",
                  bold: true,
                  fontSize: 12,
                  margin: [0, 5, 0, 0],
                },
                { text: "Original for Recipient", style: "copyType" },
              ],
              [
                {},
                {
                  // These were already bold in previous version, kept them bold
                  stack: [
                    {
                      columns: [
                        {
                          text: `Challan No. : ${headerDetails.challanNo}`,
                          style: "labelBold",
                        },
                        {
                          text: `Date of Issue : ${headerDetails.dateOfIssue}`,
                          style: "labelBold",
                        },
                      ],
                    },
                  ],
                },
                { text: "Duplicate for Transporter", style: "copyType" },
              ],
              [
                // Updated to split label and value for boldness
                {
                  text: [
                    { text: "Date of Supply : ", style: "labelBold" },
                    { text: headerDetails.dateOfSupply, style: "label" },
                  ],
                  colSpan: 2,
                },
                {},
                { text: "Triplicate for Supplier", style: "copyType" },
              ],
            ],
          },
          layout: { hLineWidth: () => 1, vLineWidth: () => 1 },
        },
        // 2. CONSIGNEE (Updated for bold labels)
        {
          table: {
            widths: ["50%", "50%"],
            body: [
              [
                {
                  text: [
                    { text: "Consignee ", style: "labelBold" },
                    { text: consigneeInfo.name, style: "label" },
                  ],
                },
                // Place of supply label was already bold
                {
                  text: [
                    { text: "Place of Supply :", style: "labelBold" },
                    { text: headerDetails.placeOfSupply, style: "labelBold" },
                  ],
                },
              ],
              [
                // Address and Transport labels bolded
                {
                  text: [
                    { text: "Address : ", style: "labelBold" },
                    { text: consigneeInfo.address, style: "label" },
                  ],
                  rowSpan: 3,
                },
                {
                  text: [
                    { text: "Transport : ", style: "labelBold" },
                    { text: headerDetails.transport, style: "label" },
                  ],
                },
              ],
              [
                {},
                // GR details labels bolded
                {
                  columns: [
                    {
                      text: [
                        { text: "GR No. : ", style: "labelBold" },
                        { text: headerDetails.grNo, style: "label" },
                      ],
                      width: "50%",
                    },
                    {
                      text: [
                        { text: "GR Date : ", style: "labelBold" },
                        { text: headerDetails.grDate, style: "label" },
                      ],
                      width: "50%",
                    },
                  ],
                },
              ],
              [
                {},
                // Vehicle No label bolded
                {
                  text: [
                    { text: "Vehicle No. : ", style: "labelBold" },
                    { text: headerDetails.vehicleNo, style: "label" },
                  ],
                },
              ],
              [
                {
                  text: `Consignee ${consigneeInfo.gstin}`,
                  style: "labelBold",
                },
                // Job order label bolded
                {
                  text: [
                    { text: "Job Order No. / PO No. : ", style: "labelBold" },
                    { text: headerDetails.jobOrderNo, style: "label" },
                  ],
                },
              ],
              [
                // State details labels bolded
                {
                  columns: [
                    {
                      text: [
                        { text: "Delivery State : ", style: "labelBold" },
                        { text: consigneeInfo.state, style: "label" },
                      ],
                      width: "60%",
                    },
                    {
                      text: [
                        { text: "State Code : ", style: "labelBold" },
                        { text: consigneeInfo.stateCode, style: "label" },
                      ],
                      width: "40%",
                    },
                  ],
                },
                // Dated label bolded
                {
                  text: [
                    { text: "Dated: ", style: "labelBold" },
                    { text: headerDetails.dated, style: "label" },
                  ],
                },
              ],
              [
                // Vendor invoice details labels bolded
                {
                  columns: [
                    {
                      text: [
                        { text: "Vendor Invoice No.:", style: "labelBold" },
                      ],
                      width: "50%",
                    },
                    {
                      text: [{ text: "Dated :", style: "labelBold" }],
                      width: "50%",
                    },
                  ],
                },
                // Job Order Date label bolded
                {
                  text: [
                    { text: "Job Order / PO Dated : ", style: "labelBold" },
                    { text: headerDetails.jobOrderDate, style: "label" },
                  ],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: (i, node) =>
              i === 0 || i === node.table.body.length ? 0 : 1,
            vLineWidth: () => 1,
            paddingTop: () => 3,
            paddingBottom: () => 3,
          },
        },
        // 3. ITEMS (Unchanged)
        {
          table: {
            headerRows: 1,
            widths: itemColWidths,
            body: [
              [
                { text: "S.No.", style: "tableHeader" },
                { text: "Item Name", style: "tableHeader" },
                { text: "Description of Good", style: "tableHeader" },
                { text: "HSN Code", style: "tableHeader" },
                { text: "Qty.", style: "tableHeader" },
                { text: "Unit", style: "tableHeader" },
                { text: "Rate (INR)", style: "tableHeader" },
                {
                  text: "Amount (Rs.)",
                  style: "tableHeader",
                  alignment: "right",
                },
              ],
              ...items.map((item) => [
                { text: item.sNo, style: "tableData", alignment: "center" },
                { text: item.itemName, style: "tableData", bold: true },
                { text: item.description, style: "tableData" },
                { text: item.hsnCode, style: "tableData", alignment: "center" },
                {
                  text: item.qty.toFixed(1),
                  style: "tableData",
                  alignment: "center",
                },
                { text: item.unit, style: "tableData", alignment: "center" },
                { text: item.rate, style: "tableData", alignment: "right" },
                {
                  text: item.amount.toFixed(2),
                  style: "tableData",
                  alignment: "right",
                },
              ]),
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            paddingTop: () => 4,
            paddingBottom: () => 4,
          },
        },

        // 4. FOOTER (Layout Unchanged, Declaration Label Bolded)
        {
          table: {
            widths: ["*", 135],
            body: [
              // Row 1: Value of Goods
              [
                {
                  text: [
                    { text: "Value of goods : ", style: "labelBold" },
                    { text: totals.amountInWords, style: "labelBold" },
                    {
                      text: "\nGoods not for sale.",
                      style: "label",
                      bold: true,
                    },
                  ],
                  colSpan: 2,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
              ],

              // Row 2: Left (Declaration + 2 Sigs) | Right (Calculations)
              [
                // --- LEFT BOX ---
                {
                  stack: [
                    // A. Declaration Text (Up side) - Label bolded
                    {
                      text: "Declaration :",
                      style: "labelBold",
                      fontSize: 8,
                      margin: [0, 5, 0, 0],
                    },
                    {
                      text: "Certified that the above Quantities of Goods are are being sent against Rejection of Material being suppllied by us.",
                      fontSize: 7,
                      margin: [0, 2, 0, 2],
                    },
                    {
                      text: "Debit Note Against the Same Shall be raised, if the Replacment agains the same is not Received with in 7 Days.",
                      fontSize: 7,
                    },

                    // Spacer to push signatures down
                    { text: "\n\n\n\n\n", fontSize: 5 },

                    // B. Signatures (Down side - Side by Side)
                    {
                      columns: [
                        // Left Signature
                        {
                          stack: [
                            {
                              text: "Certified that Material Received in Good Condition",
                              style: "labelBold",
                              //   decoration: "underline",
                              margin: [0, 0, 0, 2],
                            },
                            { text: "\n\n\n\n\n", fontSize: 5 },
                            {
                              text: "Signature of Consignee / Material Receipent",
                              style: "labelBold",
                              margin: [0, 0, 0, 2],
                            },
                          ],
                        },
                        // Right Signature
                        {
                          stack: [
                            {
                              text: "for BuildSoftware (P) Ltd.",
                              style: "labelBold",
                              alignment: "right",
                              margin: [0, 0, 0, 2],
                            },
                            { text: "\n\n\n\n\n", fontSize: 5 },
                            {
                              text: "Authorised Signatory",
                              style: "labelBold",
                              alignment: "right",
                              margin: [0, 0, 0, 2],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                  border: [true, false, true, true],
                  margin: [2, 0, 2, 5],
                },

                // --- RIGHT BOX (Calculation Only) ---
                {
                  table: {
                    widths: ["*", 60],
                    body: [
                      [
                        { text: "Total of Above", style: "label" },
                        {
                          text: totals.totalAmount.toFixed(2),
                          style: "labelRight",
                        },
                      ],
                      [
                        { text: "Freight & Insurance", style: "label" },
                        { text: totals.freight || "", style: "labelRight" },
                      ],
                      [
                        { text: "Total Taxable Amount", style: "label" },
                        {
                          text: totals.taxableAmount.toFixed(2),
                          style: "labelRight",
                        },
                      ],
                      [
                        {
                          text: `IGST @ ${totals.igstRate || ""}`,
                          style: "label",
                        },
                        { text: totals.igstAmount || "", style: "labelRight" },
                      ],
                      [
                        {
                          text: `CGST @ ${totals.cgstRate || ""}`,
                          style: "label",
                        },
                        { text: totals.cgstAmount, style: "labelRight" },
                      ],
                      [
                        {
                          text: `SGST @ ${totals.sgstRate || ""}`,
                          style: "label",
                        },
                        { text: totals.sgstAmount, style: "labelRight" },
                      ],
                      [
                        { text: "Round Off", style: "label" },
                        { text: totals.roundOff, style: "labelRight" },
                      ],
                      [
                        { text: "Total Amount(Rs.)", style: "labelBold" },
                        {
                          text: totals.grandTotal.toFixed(2),
                          style: "labelRightBold",
                        },
                      ],
                    ],
                  },
                  layout: {
                    hLineWidth: () => 1,
                    vLineWidth: () => 1,
                    paddingTop: () => 2,
                    paddingBottom: () => 2,
                  },
                  margin: [-5, -3, -5, 0],
                  border: [false, false, true, true],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
          },
        },
      ],

      styles: {
        docTitle: { fontSize: 14, bold: true, color: "black" },
        companyHeader: { fontSize: 11, bold: true, color: "black" },
        companySub: { fontSize: 8, color: "black" },
        copyType: { fontSize: 8, color: "black" },
        label: { fontSize: 8, color: "black" },
        labelBold: { fontSize: 8, bold: true, color: "black" },
        labelRight: { fontSize: 8, alignment: "right" },
        labelRightBold: { fontSize: 8, bold: true, alignment: "right" },
        tableHeader: {
          bold: true,
          fontSize: 8,
          color: "black",
          alignment: "center",
        },
        tableData: { fontSize: 9, color: "black" },
      },
    };

    return new Promise((resolve, reject) => {
      try {
        const pdfDoc = pdfMake.createPdf(docDefinition);
        pdfDoc.getBlob((blob) => resolve(blob));
      } catch (error) {
        reject(error);
      }
    });
  },
};

export default ChallanPDF;
