import { useState } from "react";
import * as XLSX from "xlsx";

const FileUpload = ({ children, onFileData }) => {
  const [fileName, setFileName] = useState("No file chosen");
  const [error, setError] = useState("");

  // Download a sample Excel file with the expected vendor columns
  const handleDownload = () => {
    const sampleData = [
      [
        "Vendor Name",
        "Nature of Business",
        "Address",
        "Country",
        "State",
        "City",
        "Postal Code",
        "GSTIN",
        "Factory/Store Address",
        "Factory Country",
        "Factory State",
        "Factory City",
        "Factory Postal Code",
        "Bank Name",
        "Branch",
        "Account No",
        "IFSC Code",
        "Price Terms",
        "Payment Terms",
      ],
      [
        "Sample Vendor",
        "Manufacturing",
        "123 Vendor Street",
        "India",
        "Maharashtra",
        "Mumbai",
        "400001",
        "27AAACP9048D1ZQ",
        "456 Factory Road",
        "India",
        "Maharashtra",
        "Pune",
        "411001",
        "State Bank",
        "Main Branch",
        "1234567890",
        "SBIN0001234",
        "FOB",
        "Net 30",
      ],
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Vendor Sample Data");
    XLSX.writeFile(workbook, "vendors_sample_data.xlsx");
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (!file) {
      setFileName("No file chosen");
      setError("");
      return;
    }

    const validMimeTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];

    if (!validMimeTypes.includes(file.type)) {
      setFileName("Invalid file type");
      setError("Please upload a valid Excel file (.xls or .xlsx).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      const expectedHeaders = [
        "Vendor Name",
        "Nature of Business",
        "Address",
        "Country",
        "State",
        "City",
        "Postal Code",
        "GSTIN",
        "Factory/Store Address",
        "Factory Country",
        "Factory State",
        "Factory City",
        "Factory Postal Code",
        "Bank Name",
        "Branch",
        "Account No",
        "IFSC Code",
        "Price Terms",
        "Payment Terms",
      ];

      if (!jsonData[0] || jsonData[0].join() !== expectedHeaders.join()) {
        setError(
          "The uploaded Excel file must contain the columns in the order: " +
            expectedHeaders.join(", ")
        );
        setFileName(file.name);
        return;
      }

      const processedData = jsonData.slice(1).map((row) => ({
        vendorName: row[0] || "",
        natureOfBusiness: row[1] || "",
        address: row[2] || "",
        country: row[3] || "",
        state: row[4] || "",
        city: row[5] || "",
        postalCode: row[6] || "",
        gstin: row[7] || "",
        factoryAddress: row[8] || "",
        factoryCountry: row[9] || "",
        factoryState: row[10] || "",
        factoryCity: row[11] || "",
        factoryPostalCode: row[12] || "",
        bankName: row[13] || "",
        branch: row[14] || "",
        accountNo: row[15] || "",
        ifscCode: row[16] || "",
        priceTerms: row[17] || "",
        paymentTerms: row[18] || "",
        status: "Active",
        contacts: [],
        mappings: [],
      }));

      onFileData(processedData);
      setFileName(file.name);
      setError("");
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="h-fit text-[1rem] w-fit mb-2">
      <h4 className="mb-2 text-black">{children}</h4>
      <div className="flex flex-col gap-2 rounded border border-gray-300 border-opacity-100 p-1">
        <div className="flex items-center gap-4">
          <label className="text-xs cursor-pointer rounded bg-blue-500 px-3 py-1 text-white hover:bg-blue-600">
            Upload
            <input
              type="file"
              className="hidden"
              accept=".xls,.xlsx"
              onChange={handleFileChange}
            />
          </label>
          <span className="text-xs text-gray-600">{fileName}</span>
          <button
            type="button"
            className="text-xs bg-green-700 hover:bg-green-800 text-white px-3 py-1 rounded-sm"
            onClick={handleDownload}
          >
            Format
          </button>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    </div>
  );
};

export default FileUpload;
