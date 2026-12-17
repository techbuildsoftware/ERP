import { useState } from "react";
import * as XLSX from "xlsx";
import { Country, State } from "country-state-city";

const FileUpload = ({ children, onFileData }) => {
  const [fileName, setFileName] = useState("No file chosen");
  const [error, setError] = useState("");
  const countries = Country.getAllCountries();

  // Download a sample Excel file with the expected customer columns
  const handleDownload = () => {
    const sampleData = [
      [
        "Customer Name",
        "Alias Name",
        "Nature Of Business",
        "Address",
        "Country",
        "State",
        "City",
        "Postal Code",
        "GSTIN",
        "Bank Name",
        "Branch",
        "IFSC Code",
        "Agent Name",
        "Payment Terms",
        "Lead Competitor",
        "Transportation Time",
      ],
      [
        "Sample Customer",
        "SCust",
        "Retail",
        "123 Customer Street",
        "India",
        "Maharashtra",
        "Mumbai",
        "400001",
        "27AAACP9048D1ZQ",
        "State Bank",
        "Main Branch",
        "SBIN0001234",
        "John Agent",
        "Net 30",
        "Competitor Inc",
        "5 days",
      ],
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Customer Sample Data");
    XLSX.writeFile(workbook, "customers_sample_data.xlsx");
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
        "Customer Name",
        "Alias Name",
        "Nature Of Business",
        "Address",
        "Country",
        "State",
        "City",
        "Postal Code",
        "GSTIN",
        "Bank Name",
        "Branch",
        "IFSC Code",
        "Agent Name",
        "Payment Terms",
        "Lead Competitor",
        "Transportation Time",
      ];

      if (!jsonData[0] || jsonData[0].join() !== expectedHeaders.join()) {
        setError(
          "The uploaded Excel file must contain the columns in the order: " +
            expectedHeaders.join(", ")
        );
        setFileName(file.name);
        return;
      }

      const processedData = jsonData.slice(1).map((row) => {
        const countryName = row[4] || "";
        const stateName = row[5] || "";
        const cityName = row[6] || "";

        // Map country name to ISO code
        const country = countries.find((c) => c.name === countryName);
        const countryIsoCode = country ? country.isoCode : "";

        // Map state name to ISO code, if country is valid
        const states = countryIsoCode
          ? State.getStatesOfCountry(countryIsoCode)
          : [];
        const state = states.find((s) => s.name === stateName);
        const stateIsoCode = state ? state.isoCode : "";

        return {
          customerName: row[0] || "",
          aliasName: row[1] || "",
          natureOfBusiness: row[2] || "",
          address: row[3] || "",
          country: countryIsoCode,
          state: stateIsoCode,
          city: cityName,
          postalCode: row[7] || "",
          gstin: row[8] || "",
          bankName: row[9] || "",
          branch: row[10] || "",
          ifscCode: row[11] || "",
          agentName: row[12] || "",
          paymentTerms: row[13] || "",
          leadCompetitor: row[14] || "",
          transportationTime: row[15] || "",
          status: "Active",
          contacts: [],
          deliveryLocations: [],
        };
      });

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
