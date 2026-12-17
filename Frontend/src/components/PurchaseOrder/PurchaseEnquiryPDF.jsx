import { m } from "framer-motion";
import pdfMake from "pdfmake/build/pdfmake";
import { vfs } from "pdfmake/build/vfs_fonts";
import { logoBase64 } from "../../assets/logoBase64";

// 1. Configure Fonts
pdfMake.vfs = vfs;
pdfMake.fonts = {
  Roboto: {
    normal: "Roboto-Regular.ttf",
    bold: "Roboto-Medium.ttf",
    italics: "Roboto-Italic.ttf",
    bolditalics: "Roboto-MediumItalic.ttf",
  },
};

// --- Helper to create a cell with vertical splits ---
// This creates a nested table that removes its own outer borders, leaving only the internal vertical lines.
const createSplitCell = (items) => {
  return {
    table: {
      widths: items.map(() => "*"), // Distribute width equally (or use 'auto' for content fit)
      body: [
        items.map((item, index) => ({
          text: item,
          fontSize: 8,
          // Draw vertical line on the right, unless it's the last item
          border: [
            false,
            false,
            index < items.length - 1 ? true : false,
            false,
          ],
          margin: [2, 0, 2, 0],
        })),
      ],
    },
    layout: "noBorders",
    margin: [0, 0, 0, 0],
  };
};

const PurchaseEnquiryPDF = {
  generatePDFBlob: async (poDataInput) => {
    // --- A. DATA MAPPING ---
    const data = poDataInput || {};
    const supplier = data.supplier || {};
    const invoiceTo = data.invoiceTo || {};
    const items = Array.isArray(data.items) ? data.items : [];

    // Header Data
    const companyName = invoiceTo.companyName;
    const companyAddress = invoiceTo.address;
    const companyGST = invoiceTo.gstin;
    const companyContact = `Contact : Purchase Team - Ph.No: 9876500001, Ms. Priya Nair, Ph.No: 9876500002 , Mail ID : ${invoiceTo.email}`;

    // Party Data - No fallback values, use only actual data
    const vendorName = supplier.companyName;
    const vendorAddress = supplier.address;
    const vendorCity = supplier.city;
    const vendorPin = supplier.pinCode;
    const vendorState = supplier.state;
    const vendorCountry = supplier.country;
    const vendorGST = supplier.gstin || "NA";
    const vendorCode = supplier.vendorCode || supplier.vendorId || "";
    const contactPerson = supplier.contactPerson || "NA";
    const mobile = supplier.mobile || "";
    const email = supplier.email || "";
    const vendorContactLine = `Contact Person: ${contactPerson}, Mobile: ${mobile || "NA"}, Email: ${email || "NA"}`;

    // Enquiry Data
    const enquiryNo = data.purchaseOrderNo;
    const enquiryDate = data.date;
    const reqTerms = ""; // Make Required Terms blank
    const priceTerms = supplier.priceTerms || ""; // Use priceTerms from vendor master
    const gstTerms = data.gstTerms || "NA";
    const payTerms = data.paymentTerms || supplier.paymentTerms || "NA";
    const jurisdiction = data.jurisdiction || "Bengaluru";

    // --- B. DEFINE THE ITEMS TABLE ROWS ---
    const itemRows = [
      [
        { text: "S.No", style: "tableHeader" },
        { text: "Item Code", style: "tableHeader" },
        { text: "Item Name", style: "tableHeader" },
        { text: "Description", style: "tableHeader" },
        { text: "HSN Code", style: "tableHeader" },
        { text: "Qty", style: "tableHeader" },
        { text: "Unit", style: "tableHeader" },
        { text: "Delivery Date", style: "tableHeader" },
      ],
    ];

    items.forEach((item, index) => {
      itemRows.push([
        { text: index + 1, style: "tableData", alignment: "center" },
        { text: item.itemCode || "", style: "tableData" },
        { text: item.itemName || "", style: "tableData" },
        { text: item.description || "", style: "tableData" },
        { text: item.hsnCode || item.hsnSac || "", style: "tableData", alignment: "center" },
        { text: (item.quantity || 0).toFixed(2), style: "tableData", alignment: "center" },
        { text: item.unit || item.uom || "", style: "tableData", alignment: "center" },
        {
          text: data.lastDeliveryDate || item.deliveryDate || "",
          style: "tableData",
          alignment: "center",
        },
      ]);
    });

    // --- C. DOCUMENT DEFINITION ---
    const docDefinition = {
      pageSize: "A4",
      pageMargins: [20, 20, 20, 20],
      content: [
        // HEADER
        {
          text: "PURCHASE ENQUIRY",
          alignment: "center",
          bold: true,
          fontSize: 12,
          margin: [0, 5, 0, 5],
        },
        { text: companyName, style: "companyNameHeader" },
        {
          text: [
            { text: `${companyAddress}  `, fontSize: 9 },
            { text: `GST No : ${companyGST}`, fontSize: 9, bold: true },
          ],
          alignment: "center",
          margin: [0, 0, 0, 2],
        },
        { text: companyContact, style: "contactHeader" },
        // PARTY & ENQUIRY DETAILS TABLE
        {
          table: {
            widths: [
              "15%",
              "15%",
              "15%",
              "15%",
              "20%",
              "20%",
            ], // 6 columns - adjusted widths for Price and GST (increased GST column width)
            body: [
              // ROW 1
              [
                {
                  text: `Party : M/s.${vendorName}`,
                  colSpan: 2,
                  bold: false,
                  fontSize: 9,
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Enquiry No. :${enquiryNo}`,
                  colSpan: 2,
                  bold: false,
                  fontSize: 9,
                  alignment: "center",
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Date : ${enquiryDate}`,
                  colSpan: 2,
                  bold: false,
                  fontSize: 9,
                  alignment: "left",
                  border: [true, true, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
              ],

              // ROW 2
              [
                {
                  text: `Address : ${vendorAddress}`,
                  fontSize: 9,
                  colSpan: 4,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {},
                {},
                {
                  text: `Required Terms : ${reqTerms || ""}`,
                  fontSize: 9,
                  alignment: "left",
                  colSpan: 2,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
              ],

              // ROW 3 - 6 elements: City, PIN, State, Country, Price, GST
              [
                {
                  text: `City : ${vendorCity}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `PIN Code : ${vendorPin}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `State : ${vendorState}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `Country : ${vendorCountry}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {
                  text: `Price : ${priceTerms || ""}`,
                  fontSize: 9,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                  noWrap: true, // Prevent text wrapping
                },
                {
                  text: `GST : ${gstTerms}`,
                  fontSize: 8,
                  alignment: "left",
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                  // Allow text wrapping to prevent overflow
                  lineHeight: 1.2,
                },
              ],

              // ROW 4 - 3 elements: GST No, Vendor Code, Payment Terms (spread across 6 columns)
              [
                {
                  text: `GST No : ${vendorGST}`,
                  fontSize: 9,
                  colSpan: 2,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Vendor Code : ${vendorCode}`,
                  fontSize: 9,
                  alignment: "left",
                  colSpan: 2,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
                {
                  text: `Payment Terms : ${payTerms || ""}`,
                  fontSize: 9,
                  alignment: "left",
                  colSpan: 2,
                  border: [true, false, true, true],
                  margin: [2, 2, 2, 2],
                },
                {},
              ],

              // ROW 5 - 2 elements: Contact line and Jurisdiction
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
                  text: `Jurisdiction : ${jurisdiction}`,
                  fontSize: 9,
                  alignment: "left",
                  colSpan: 2,
                  border: [true, true, true, true],
                  margin: [8, 2, 2, 2],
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
          margin: [0, 15, 0, 10],
        },

        // DEAR SIR
        {
          text: [
            { text: "Dear Sir,\n", bold: true, italics: true },
            {
              text: "Please provide your most competitive offer at earliest, for the following item(s) along with Commercial Terms and conditions :",
              italics: true,
            },
          ],
          fontSize: 10,
          margin: [0, 5, 0, 12],
        },

        // ITEMS TABLE - YOUR ORIGINAL
        {
          table: {
            headerRows: 1,
            widths: [25, 60, "*", "*", 50, 35, 35, 50],
            body: itemRows,
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8,
            paddingTop: () => 5,
            paddingBottom: () => 5,
          },
        },

        // SIGNATURE
        {
          table: {
            widths: ["*", 220],
            body: [
              [
                {
                  text: "Please find List of Documents Attached (If any)",
                  fontSize: 9,
                  margin: [5, 5, 0, 0],
                  border: [true, true, false, true],
                },
                {
                  stack: [
                    {
                      text: `for ${companyName}`,
                      bold: true,
                      fontSize: 9,
                      margin: [0, 5, 0, 5],
                      alignment: "right",
                    },
                    {
                      text: "Digital Signature (Authorised Signatory)",
                      fontSize: 7,
                      margin: [0, 2, 0, 20],
                      alignment: "right",
                    },
                    // { canvas: [{ type: "rect", x: 0, y: -50, w: 150, h: 60 }] },
                    {
                      text: "Authorised Signatory",
                      fontSize: 12,
                      alignment: "right",
                      bold: true,
                      margin: [0, 0, 0, 20],
                    },
                  ],
                  border: [false, true, true, true],
                },
              ],
            ],
          },
          layout: { hLineWidth: () => 1, vLineWidth: () => 1 },
          margin: [0, 20, 0, 0],
        },

        // BOTTOM
        {
          text: "Delhi Office: 207 , Kirti Mahal , Rajendra Place , New delhi - 110008\nContact Person (Delhi Office ) : Mr.Hari Pandey (9990392680)",
          fontSize: 8,
          alignment: "center",
          margin: [0, 15, 0, 0],
        },
      ],
      styles: {
        docHeader: {
          fontSize: 11,
          bold: true,
          italics: true,
          alignment: "center",
          decoration: "underline",
          margin: [0, 0, 0, 2],
        },
        companyNameHeader: {
          fontSize: 14,
          bold: true,
          alignment: "center",
          margin: [0, 0, 0, 2],
        },
        contactHeader: {
          fontSize: 8,
          alignment: "center",
          margin: [0, 0, 0, 2],
        },
        tableHeader: {
          bold: true,
          fontSize: 9,
          color: "black",
          alignment: "center",
        },
        tableData: {
          fontSize: 9,
          color: "black",
        },
      },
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
        pdfDoc.getBlob((blob) => {
          resolve(blob);
        });
      } catch (error) {
        reject(error);
      }
    });
  },
};

export default PurchaseEnquiryPDF;
