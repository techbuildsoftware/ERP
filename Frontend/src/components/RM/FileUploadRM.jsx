import { useState } from "react";
import * as XLSX from "xlsx";

const FileUploadRM = ({ children, onFileData }) => {
  const [fileName, setFileName] = useState("No file chosen");
  const [error, setError] = useState("");

  const handleDownload = () => {
    const sampleData = [
      [
        "Item Name",
        "Description",
        "HSN/SAC",
        "Type",
        "Quality Inspection",
        "Location",
        "Base Quantity",
        "Packaging Quantity",
        "MOQ",
        "Purchase Uom",
        "Base Price",
        "GST %",
        "Stock Uom",
        "Stock Qty",
      ],
      [
        "Sample Item",
        "Sample Description",
        "123456",
        "RM",
        "Required",
        "Store Base Floor",
        "1",
        "10",
        "100",
        "Kgs",
        "10",
        "18",
        "Nos",
        "10",
      ],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sample Data");
    XLSX.writeFile(workbook, "raw_materials_sample_data.xlsx");
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (!file) {
      setFileName("No file chosen");
      setError("");
      return;
    }

    const validExtensions = [".xls", ".xlsx"];
    const fileExtension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();
    if (!validExtensions.includes(fileExtension)) {
      setFileName(file.name);
      setError("Please upload a valid Excel file (.xls or .xlsx).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          setError("No sheets found in the Excel file.");
          setFileName(file.name);
          return;
        }

        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        if (!jsonData.length || jsonData.length < 2) {
          setError("The Excel file is empty or has no data rows.");
          setFileName(file.name);
          return;
        }

        const headers = jsonData[0].map((h) =>
          h?.toString().trim().toLowerCase()
        );
        const expectedHeaders = [
          "item name",
          "description",
          "hsn/sac",
          "type",
          "quality inspection",
          "location",
          "base quantity",
          "packaging quantity",
          "moq",
          "purchase uom",
          "base price",
          "gst %",
          "stock uom",
          "stock qty",
        ];

        if (!expectedHeaders.every((header, idx) => headers[idx] === header)) {
          setError(
            "The uploaded Excel file must contain the columns in the order: " +
              expectedHeaders.map((h) => h.toUpperCase()).join(", ") +
              "."
          );
          setFileName(file.name);
          return;
        }

        const processedData = jsonData.slice(1).map((row) => ({
          itemName: row[0]?.toString() || "",
          description: row[1]?.toString() || "",
          hsnSac: row[2]?.toString() || "",
          type: row[3]?.toString() || "RM",
          qualityInspection: row[4]?.toString() || "Required",
          location: row[5]?.toString() || "",
          baseQuantity: row[6] ? parseFloat(row[6]) || "" : "",
          packagingQuantity: row[7] ? parseFloat(row[7]) || "" : "",
          moq: row[8] ? parseFloat(row[8]) || "" : "",
          uom: row[9]?.toString() || "",
          basePrice: row[10]?.toString() || "",
          gstPercentage: row[11]?.toString() || "",
          conversionUom: row[12]?.toString() || "",
          conversionQty: row[13] ? parseFloat(row[13]) || "" : "",
        }));

        if (processedData.length === 0) {
          setError("No valid data rows found after the header.");
          setFileName(file.name);
          return;
        }

        onFileData(processedData);
        setFileName(file.name);
        setError("");
      } catch (err) {
        console.error("Error processing Excel file:", err);
        setError("Failed to process the Excel file. Please ensure it’s valid.");
        setFileName(file.name);
      }
    };

    reader.onerror = () => {
      setError("Error reading the file. Please try again.");
      setFileName(file.name);
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="h-fit text-[1rem] w-fit">
      <h4 className="mb-2 text-black">{children}</h4>
      <div className="flex flex-col gap-2 rounded border border-gray-300 border-opacity-50 p-1">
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
            className="text-xs !bg-green-600 hover:!bg-green-700 cursor-pointer text-white px-3 py-1 rounded"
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

export default FileUploadRM;
