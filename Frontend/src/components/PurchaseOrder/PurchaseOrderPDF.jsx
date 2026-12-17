// PurchaseOrderPDF.jsx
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

// Helper: Format number in Indian format
function formatIndianNumber(num) {
  const rounded = Math.round(parseFloat(num));
  const numStr = rounded.toString();
  const lastThree = numStr.slice(-3);
  const otherNumbers = numStr.slice(0, -3);
  const formattedInteger = otherNumbers
    ? otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree
    : lastThree;
  return formattedInteger;
}

function formatIndianCurrency(num, fractionDigits = 2) {
  const parsed = Number.parseFloat(num);
  const safeNumber = Number.isFinite(parsed) ? parsed : 0;

  return safeNumber.toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

// Helper: Convert number to words (INR)
function INR(input) {
  const rupees = Number(parseInt(input, 10));
  const output = [];

  if (rupees === 0) {
    output.push("zero");
  } else if (rupees === 1) {
    output.push("one");
  } else {
    const crores = Math.floor(rupees / 10000000) % 100;
    if (crores > 0) output.push(`${getHundreds(crores)} crore`);

    const lakhs = Math.floor(rupees / 100000) % 100;
    if (lakhs > 0) output.push(`${getHundreds(lakhs)} lakh`);

    const thousands = Math.floor(rupees / 1000) % 100;
    if (thousands > 0) output.push(`${getHundreds(thousands)} thousand`);

    const hundreds = Math.floor((rupees % 1000) / 100);
    if (hundreds > 0 && hundreds < 10)
      output.push(`${getOnes(hundreds)} hundred`);

    const tens = rupees % 100;
    if (tens > 0) {
      if (rupees > 100) output.push("and");
      output.push(`${getHundreds(tens)}`);
    }
  }

  return ["Rupees", ...output, "only"]
    .join(" ")
    .split(/\s+/)
    .filter((e) => e)
    .map((e) => e.substr(0, 1).toUpperCase() + e.substr(1))
    .join(" ");
}

function getOnes(number) {
  const ones = [
    "",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
  ];
  return ones[number] || "";
}

function getTeens(number) {
  const teens = [
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
  ];
  return teens[number] || "";
}

function getTens(number) {
  const tens = [
    "",
    "",
    "twenty",
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
  ];
  return tens[number] || "";
}

function getHundreds(num) {
  if (num > 0 && num < 10) return getOnes(num);
  if (num >= 10 && num < 20) return getTeens(num % 10);
  if (num >= 20 && num < 100)
    return `${getTens(Math.floor(num / 10))} ${getOnes(num % 10)}`.trim();
  return "";
}

const PurchaseOrderPDF = {
  generatePDFBlob: async (poData) => {
    const supplier = poData.supplier || {};
    const invoiceTo = poData.invoiceTo || {};
    const items = Array.isArray(poData.items) ? poData.items : [];

    // --- Header Info ---
    const companyName = invoiceTo.companyName || "";
    const companyAddress = invoiceTo.address || "";
    const companyGST = invoiceTo.gstin || "";
    const companyContact =
      "Contact : Purchase Team - Ph.No: 9876500001, Ms. Priya Nair, Ph.No: 9876500002 , Mail ID : purchase@buildsoftware.io";

    // --- Supplier Info ---
    const vendorName = supplier.companyName || "";
    const vendorAddress = supplier.address || "";
    const vendorCity = supplier.city || "";
    const vendorPin = supplier.pinCode || "";
    const vendorState = supplier.state || "";
    const vendorCountry = supplier.country || "";
    const vendorGST = supplier.gstin || "NA";
    const vendorCode = supplier.vendorCode || "";
    const contactPerson = supplier.contactPerson || "NA";
    const mobile = supplier.mobile || "";
    const email = supplier.email || "";
    const vendorContactLine = `Contact Person: ${contactPerson}, Mobile: ${mobile || "NA"}, Email: ${email || "NA"}`;

    // --- PO Info ---
    const poNo = poData.purchaseOrderNo || "";
    const enquireNo = poData.enquireNo || "";
    const poDate = poData.date || "";
    const commercialTerms = poData.commercialTerms || supplier.priceTerms || "";
    // Use priceTerms from vendor master for Price field
    const price = supplier.priceTerms || "";
    const paymentTerms = poData.paymentTerms || supplier.paymentTerms || "NA";
    const jurisdiction = poData.jurisdiction || "Bengaluru";
    const gstTerms = poData.gstTerms || "";
    const consignTo = poData.consignee?.companyName || "";

    // --- Items Table ---
    const itemHeaders = [
      "S.No",
      "Item Code",
      "Item Name",
      "Description / Documents Attached",
      "HSN Code",
      "Qty",
      "UoM",
      "Rates",
      "Amount (Rs.)",
      "Date of Delivery",
    ];
    const itemRows = items.map((item, index) => [
      index + 1,
      item.itemCode || "",
      item.itemName || "",
      item.description || "",
      item.category || "",
      item.quantity || 0,
      item.uom || "",
      `₹${formatIndianNumber(item.rate || 0)}`,
      `₹${formatIndianNumber(item.amount || 0)}`,
      item.deliveryDate || "",
    ]);

    itemRows.forEach((row, index) => {
      row[7] = `Rs ${formatIndianCurrency(items[index]?.rate || 0, 2)}`;
    });

    // --- Document Definition ---
    const docDefinition = {
      pageSize: "A4",
      pageMargins: [20, 20, 20, 20],
      content: [
        // Header Table
        {
          table: {
            widths: ["*", "*", "*"],
            body: [
              [
                {
                  text: "PURCHASE ORDER",
                  bold: true,
                  fontSize: 12,
                  colSpan: 3,
                  alignment: "center",
                },
                {},
                {},
              ],
              [
                {
                  text: companyName,
                  bold: true,
                  fontSize: 14,
                  colSpan: 3,
                  alignment: "center",
                },
                {},
                {},
              ],
              [
                {
                  text: `${companyAddress}  GST No: ${companyGST}`,
                  fontSize: 9,
                  colSpan: 3,
                  alignment: "center",
                },
                {},
                {},
              ],
              [
                {
                  text: companyContact,
                  fontSize: 8,
                  colSpan: 3,
                  alignment: "center",
                },
                {},
                {},
              ],
            ],
          },
          layout: "noBorders",
          margin: [0, 0, 0, 10],
        },

        // Supplier & PO Details Table (6 columns)
        {
          table: {
            widths: [
              "16.66%",
              "16.66%",
              "16.66%",
              "16.66%",
              "16.66%",
              "16.66%",
            ],
            body: [
              // Row 1
              [
                {
                  text: `Party: M/s ${vendorName}`,
                  bold: false,
                  colSpan: 2,
                  fontSize: 9,
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: [
                    { text: "PO No.: ", bold: false },
                    { text: poNo, bold: true }
                  ],
                  colSpan: 2,
                  fontSize: 9,
                  alignment: "center",
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Date: ${poDate}`,
                  bold: false,
                  colSpan: 2,
                  fontSize: 9,
                  alignment: "left",
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
              ],
              // Row 2
              [
                {
                  text: `Address: ${vendorAddress}`,
                  colSpan: 2,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Commercial Terms: ${commercialTerms}`,
                  fontSize: 9,
                  colSpan: 2,
                  alignment: "left",
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Jurisdiction: ${jurisdiction}`,
                  fontSize: 9,
                  colSpan: 2,
                  alignment: "left",
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
              ],
              // Row 3 - 6 elements
              [
                {
                  text: `City: ${vendorCity}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `PIN Code: ${vendorPin}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `State: ${vendorState}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `Country: ${vendorCountry}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `Price: ${price}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `GST: ${gstTerms}`,
                  fontSize: 9,
                  alignment: "left",
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
              ],
              // Row 4 - 3 elements
              [
                {
                  text: `GST No: ${vendorGST}`,
                  fontSize: 9,
                  colSpan: 2,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Vendor Code: ${vendorCode}`,
                  fontSize: 9,
                  colSpan: 2,
                  alignment: "left",
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Payment Terms: ${paymentTerms}`,
                  fontSize: 9,
                  colSpan: 2,
                  alignment: "left",
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
              ],
              // Row 5 - 2 elements
              [
                {
                  text: vendorContactLine,
                  fontSize: 9,
                  colSpan: 4,
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {},
                {},
                {
                  text: `Consign to : ${consignTo}`,
                  fontSize: 9,
                  colSpan: 2,
                  border: [true, true, true, true],
                  alignment: "left",
                  margin: [2, 2, 2, 2],
                },
                {},
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => "black",
            vLineColor: () => "black",
          },
          margin: [0, 0, 0, 10],
        },

        // Dear Sir Section
        { text: "Dear Sir,", bold: true, fontSize: 9, margin: [0, 5, 0, 2] },
        {
          text: enquireNo ? `Ref: ${enquireNo}` : "",
          bold: true,
          fontSize: 9,
          margin: [0, 2, 0, 2],
        },
        {
          text: "Please supply the following item(s) as per the Commercial Terms and Spl. Instructions. Kindly adhere to the delivery Schedule mentioned in the PO.",
          fontSize: 9,
          margin: [0, 0, 0, 10],
        },

        // Items Table
        {
          table: {
            headerRows: 1,
            widths: [
              "auto",
              "auto",
              "*",
              "*",
              "auto",
              "auto",
              "auto",
              "auto",
              "auto",
              "auto",
            ],
            body: [
              itemHeaders.map((header) => ({
                text: header,
                style: "tableHeader",
              })),
              ...itemRows.map((row) =>
                row.map((cell) => ({ text: cell, style: "tableData" }))
              ),
              // ← TOTAL ROW IS GONE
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
        },

        // Special Instructions
        {
          margin: [0, 10, 0, 20],
          columns: [
            // LEFT 50% – Special Instructions list
            {
              width: "50%",
              stack: [
                {
                  text: "Special Instructions",
                  bold: true,
                  fontSize: 9,
                  margin: [0, 0, 0, 8],
                },
                {
                  text: "01. All Supplies must accompany your Original Invoice as per GST Specified Schedule.",
                  fontSize: 8,
                },
                {
                  text: "02. Must Prepare Separate Invoice for Different POs.",
                  fontSize: 8,
                  margin: [0, 4, 0, 0],
                },
                {
                  text: "03. TDS (if any) will be deducted as per Prevailing Govt. Norms",
                  fontSize: 8,
                  margin: [0, 4, 0, 0],
                },
                {
                  text: "04. Vendor must provide Appropriate Packing to avoid any damage in Transit.",
                  fontSize: 8,
                  margin: [0, 4, 0, 0],
                },
                {
                  text: "05. Your Invoice must contain - Item Code, Item Name, Our GST No., Purchase Order No.",
                  fontSize: 8,
                  margin: [0, 4, 0, 0],
                },
              ],
            },

            // RIGHT 50% – E&O.E + Signature block
            {
              width: "50%",
              stack: [
                // E & O.E.
                {
                  text: "E & O.E.",
                  bold: true,
                  fontSize: 10,
                  alignment: "right",
                  margin: [0, 0, 35, 5],
                },

                // Signature block
                {
                  stack: [
                    {
                      text: `For ${companyName.toUpperCase()}`,
                      bold: true,
                      fontSize: 10,
                      alignment: "right",
                    },
                    {
                      text: "Digital Signature (Authorised Signatory)",
                      fontSize: 9,
                      alignment: "right",
                      margin: [0, 25, 0, 20],
                    },
                    {
                      text: "Authorised Signatory",
                      fontSize: 10,
                      bold: true,
                      alignment: "right",
                    },
                  ],
                  alignment: "right",
                },
              ],
            },
          ],
        },

        {
          canvas: [
            { type: "line", x1: 0, y1: 5, x2: 555, y2: 5, lineWidth: 1 },
          ],
          margin: [0, 4, 0, 4],
        },
        // Footer (unchanged)
        {
          text: "Delhi Office: 207, Kirti Mahal, Rajendra Place, New Delhi - 110008\nContact Person (Delhi Office ) : Mr Hari Pandey (9990392680)",
          fontSize: 8,
          alignment: "center",
          margin: [0, 15, 0, 0],
        },
      ],
      styles: {
        tableHeader: {
          bold: true,
          fontSize: 8,
          alignment: "center",
          color: "black",
        },
        tableData: { fontSize: 8, alignment: "left", color: "black" },
      },
      defaultStyle: { font: "Roboto" },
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

export const downloadApprovedPO = async (poData) => {
  try {
    const blob = await PurchaseOrderPDF.generatePDFBlob(poData);
    const fileName = `Purchase-Order${poData.purchaseOrderNo || Date.now()}.pdf`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  } catch (err) {
    console.error("Error generating PDF:", err);
  }
};

// Export function to generate PDF blob without downloading
export const generateApprovedPOBlob = async (poData) => {
  try {
    const blob = await PurchaseOrderPDF.generatePDFBlob(poData);
    return blob;
  } catch (err) {
    console.error("Error generating PDF blob:", err);
    throw err;
  }
};

export default PurchaseOrderPDF;
