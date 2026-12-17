import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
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

const ReturnChallanPDF = {
  generatePDFBlob: async (challanDataInput) => {
    // --- DATA ---
    const companyInfo = {
      name: "BUILDSOFTWARE PVT. LTD.",
      worksAddress:
        "Works : 42, TECH PARK ROAD, WHITEFIELD, BENGALURU-560066",
      regdAddress: "Regd. Office : C-111, New Multan Nagar, New Delhi-110056.",
      gstin: "05AAACA1814D1ZI",
    };

    // Format date helper
    const formatDate = (dateStr) => {
      if (!dateStr) return "";
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    };

    // Extract vendor/consignee info from challan data
    const vendorInfo = challanDataInput?.vendor || {};
    
    // Check if this is a Scrap type challan (by returnType or by quantities)
    const totalDamaged = (challanDataInput?.items || []).reduce((sum, item) => sum + (item.damagedQty || 0), 0);
    const totalRejected = (challanDataInput?.items || []).reduce((sum, item) => sum + (item.rejectedQty || 0), 0);
    const isScrapType = challanDataInput?.returnType === 'Scrap' || 
                        challanDataInput?.returnType === 'Damaged' ||
                        (totalDamaged > 0 && totalRejected === 0);
    
    const headerDetails = {
      challanNo: challanDataInput?.challanNo || "",
      dateOfIssue: formatDate(challanDataInput?.createdAt || new Date()),
      dateOfSupply: formatDate(challanDataInput?.createdAt || new Date()),
      placeOfSupply: vendorInfo?.address?.split(",")[0] || vendorInfo?.state || "",
      transport: challanDataInput?.transport || "",
      grNo: challanDataInput?.grNo || "",
      grDate: formatDate(challanDataInput?.grDate) || "",
      vehicleNo: challanDataInput?.vehicleNo || "",
      jobOrderNo: challanDataInput?.poNumber || "",
      dated: formatDate(challanDataInput?.createdAt) || "",
      jobOrderDate: formatDate(challanDataInput?.poDate) || "",
    };

    const consigneeInfo = {
      name: vendorInfo?.companyName || vendorInfo?.vendorName || "",
      address: vendorInfo?.address || "",
      gstin: vendorInfo?.gstin || "",
      state: vendorInfo?.state || "",
      stateCode: vendorInfo?.stateCode || "",
    };

    // Check if vendor is from the home state (Karnataka, state code 29)
    const isHomeState = vendorInfo?.stateCode === "29" || 
                          (vendorInfo?.state || "").toLowerCase().includes("karnataka");

    // Map items from challan data
    const items = (challanDataInput?.items || []).map((item, index) => {
      const rejQty = item.rejectedQty || 0;
      const damQty = item.damagedQty || 0;
      const totalQty = rejQty + damQty;
      const rate = item.rate || item.lastPurchaseRate || 0;
      const amount = totalQty * rate;
      
      // Build description with qty breakdown
      let description = item.description || item.rejectionReason || "";
      const qtyDetails = [];
      if (rejQty > 0) qtyDetails.push(`Rej: ${rejQty.toFixed(3)}`);
      if (damQty > 0) qtyDetails.push(`Dam: ${damQty.toFixed(3)}`);
      if (qtyDetails.length > 0) {
        description = description ? `${description} (${qtyDetails.join(", ")})` : qtyDetails.join(", ");
      }
      
      return {
        sNo: index + 1,
        itemName: item.itemName || "",
        description: description,
        hsnCode: item.hsnSac || item.hsnCode || "",
        qty: totalQty,
        unit: item.stockUom || item.uom || item.unit || "Nos",
        rate: rate,
        amount: amount,
      };
    });

    // Calculate totals
    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
    const taxableAmount = totalAmount;
    
    // GST calculations based on state (skip for Scrap type)
    let cgstRate = "", cgstAmount = "";
    let sgstRate = "", sgstAmount = "";
    let igstRate = "", igstAmount = "";
    let gstTotal = 0;
    
    if (!isScrapType) {
      if (isHomeState) {
        cgstRate = "9%";
        cgstAmount = (taxableAmount * 0.09).toFixed(2);
        sgstRate = "9%";
        sgstAmount = (taxableAmount * 0.09).toFixed(2);
      } else {
        igstRate = "18%";
        igstAmount = (taxableAmount * 0.18).toFixed(2);
      }
      
      gstTotal = isHomeState 
        ? parseFloat(cgstAmount || 0) + parseFloat(sgstAmount || 0)
        : parseFloat(igstAmount || 0);
    }
    
    const grandTotalRaw = taxableAmount + gstTotal;
    const grandTotal = Math.round(grandTotalRaw);
    const roundOff = (grandTotal - grandTotalRaw).toFixed(2);

    // Number to words function
    const numberToWords = (num) => {
      const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
        'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
      const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
      
      if (num === 0) return 'Zero';
      
      num = Math.abs(Math.floor(num));
      const parts = [];
      
      if (num >= 10000000) {
        const crores = Math.floor(num / 10000000);
        parts.push(numberToWords(crores) + ' Crore');
        num = num % 10000000;
      }
      if (num >= 100000) {
        const lakhs = Math.floor(num / 100000);
        parts.push(numberToWords(lakhs) + ' Lakh');
        num = num % 100000;
      }
      if (num >= 1000) {
        const thousands = Math.floor(num / 1000);
        parts.push(numberToWords(thousands) + ' Thousand');
        num = num % 1000;
      }
      if (num >= 100) {
        const hundreds = Math.floor(num / 100);
        parts.push(ones[hundreds] + ' Hundred');
        num = num % 100;
      }
      if (num >= 20) {
        parts.push(tens[Math.floor(num / 10)]);
        num = num % 10;
      }
      if (num > 0) {
        parts.push(ones[num]);
      }
      
      return parts.join(' ').trim();
    };

    const totals = {
      totalAmount: totalAmount,
      freight: "",
      taxableAmount: taxableAmount,
      cgstRate: cgstRate,
      cgstAmount: cgstAmount,
      sgstRate: sgstRate,
      sgstAmount: sgstAmount,
      igstRate: igstRate,
      igstAmount: igstAmount,
      roundOff: roundOff,
      grandTotal: grandTotal,
      amountInWords: `Rs. ${numberToWords(grandTotal)} Only/-`,
      isScrapType: isScrapType,
    };

    const itemColWidths = [25, 120, "*", 50, 40, 30, 45, 60];

    const docDefinition = {
      pageSize: "A4",
      pageMargins: [20, 20, 20, 20],
      // --- Watermark Background ---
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
        // 1. HEADER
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
                  text: totals.isScrapType ? "Scrap Challan" : "Delivery Challan",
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
        // 2. CONSIGNEE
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
                {
                  text: [
                    { text: "Place of Supply :", style: "labelBold" },
                    { text: headerDetails.placeOfSupply, style: "labelBold" },
                  ],
                },
              ],
              [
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
                {
                  text: [
                    { text: "Job Order No. / PO No. : ", style: "labelBold" },
                    { text: headerDetails.jobOrderNo, style: "label" },
                  ],
                },
              ],
              [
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
                {
                  text: [
                    { text: "Dated: ", style: "labelBold" },
                    { text: headerDetails.dated, style: "label" },
                  ],
                },
              ],
              [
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
        // 3. ITEMS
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

        // 4. FOOTER
        {
          table: {
            widths: ["*", 135],
            body: [
              // Row 0: Remarks (if present)
              ...(challanDataInput?.remarks ? [
                [
                  {
                    text: [
                      { text: "Remarks : ", style: "labelBold" },
                      { text: challanDataInput.remarks, style: "label" },
                    ],
                    colSpan: 2,
                    border: [true, false, true, true],
                    margin: [2, 2, 2, 2],
                  },
                  {},
                ],
              ] : []),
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
                    // A. Declaration Text
                    {
                      text: "Declaration :",
                      style: "labelBold",
                      fontSize: 8,
                      margin: [0, 5, 0, 0],
                    },
                    {
                      text: totals.isScrapType 
                        ? "Certified that the above Quantities of Goods are being sent as Scrap/Damaged Material for disposal."
                        : "Certified that the above Quantities of Goods are are being sent against Rejection of Material being suppllied by us.",
                      fontSize: 7,
                      margin: [0, 2, 0, 2],
                    },
                    {
                      text: totals.isScrapType
                        ? "This material is not suitable for use and is being disposed of as per company policy."
                        : "Debit Note Against the Same Shall be raised, if the Replacment agains the same is not Received with in 7 Days.",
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
                      ...(totals.isScrapType ? [] : [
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
                      ]),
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

export default ReturnChallanPDF;
