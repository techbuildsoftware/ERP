import React, { useState, useCallback, useRef } from "react";
import { useTheme } from "../../context/ThemeContext";
import { toast } from "react-toastify";
import {
  HiSearch,
  HiDocumentReport,
  HiDownload,
  HiRefresh,
  HiChevronDown,
  HiChevronUp,
  HiTable,
  HiViewGrid,
} from "react-icons/hi";
import {
  FaBoxOpen,
  FaTruck,
  FaIndustry,
  FaClipboardList,
  FaExclamationTriangle,
} from "react-icons/fa";

function StockReportTab() {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimerRef = useRef(null);

  // Date range state
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Report state
  const [reportData, setReportData] = useState(null);
  const [dateWiseReportData, setDateWiseReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState("table"); // "table" or "cards"

  // Expanded sections state
  const [expandedSections, setExpandedSections] = useState({
    materialIssue: false,
    purchaseInward: false,
    jobWork: false,
    productionInward: false,
    openingStock: false,
    adjustments: false,
  });

  // Search items API
  const searchItems = useCallback(
    async (query) => {
      if (!query.trim() || query.trim().length < 2) {
        setItems([]);
        return;
      }

      setIsSearching(true);
      try {
        const response = await fetch(
          `${backendUrl}/api/stock-reconciliation/stock-report/search-items?search=${encodeURIComponent(
            query
          )}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch items");
        }

        const data = await response.json();
        setItems(data);
      } catch (error) {
        console.error("Error searching items:", error);
        toast.error("Failed to search items");
      } finally {
        setIsSearching(false);
      }
    },
    [backendUrl, token]
  );

  // Debounced search handler
  const handleSearchChange = useCallback(
    (query) => {
      setSearchQuery(query);

      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }

      if (!query.trim() || query.trim().length < 2) {
        setItems([]);
        setShowDropdown(false);
        return;
      }

      searchTimerRef.current = setTimeout(() => {
        searchItems(query);
        setShowDropdown(true);
      }, 500);
    },
    [searchItems]
  );

  // Handle item selection
  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setSearchQuery(`${item.SKU_Code} - ${item.itemName}`);
    setShowDropdown(false);
    setReportData(null);
    setDateWiseReportData(null);
  };

  // Generate report
  const generateReport = async () => {
    if (!selectedItem) {
      toast.error("Please select a raw material");
      return;
    }

    if (!fromDate || !toDate) {
      toast.error("Please select date range");
      return;
    }

    if (new Date(fromDate) > new Date(toDate)) {
      toast.error("From date cannot be greater than to date");
      return;
    }

    setIsLoading(true);
    try {
      // Fetch date-wise report for table view
      const dateWiseResponse = await fetch(
        `${backendUrl}/api/stock-reconciliation/stock-report-datewise?itemId=${selectedItem._id}&fromDate=${fromDate}&toDate=${toDate}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!dateWiseResponse.ok) {
        const error = await dateWiseResponse.json();
        throw new Error(error.message || "Failed to generate date-wise report");
      }

      const dateWiseData = await dateWiseResponse.json();
      setDateWiseReportData(dateWiseData);

      // Also fetch detailed report for card view
      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/stock-report?itemId=${selectedItem._id}&fromDate=${fromDate}&toDate=${toDate}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to generate report");
      }

      const data = await response.json();
      setReportData(data);
      toast.success("Report generated successfully!");
    } catch (error) {
      console.error("Error generating report:", error);
      toast.error(error.message || "Failed to generate report");
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle section expansion
  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Clear form
  const clearForm = () => {
    setSelectedItem(null);
    setSearchQuery("");
    setFromDate("");
    setToDate("");
    setReportData(null);
    setDateWiseReportData(null);
    setItems([]);
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Format number with 3 decimal places
  const formatQty = (qty) => {
    return Number(qty || 0).toFixed(3);
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!dateWiseReportData || !dateWiseReportData.dateWiseData?.length) {
      toast.error("No data to export");
      return;
    }

    const headers = [
      "Date",
      "Day Start Balance",
      "Opening Qty (Stock Recon)",
      "Material Inward",
      "Material Issue",
      "Job Work (Vendor)",
      "Return From Vendor",
      "Return From Floor",
      "Closing Qty (In-Hand)",
    ];

    const rows = dateWiseReportData.dateWiseData
      .filter((row) => {
        // Only export rows with actual movement
        const hasMovement = row.materialInward > 0 || row.materialIssue > 0 || 
                           row.jobWork > 0 || 
                           row.returnFromVendor > 0 || row.returnFromFloor > 0 ||
                           row.openingQty > 0;
        return hasMovement;
      })
      .map((row) => [
      formatDate(row.date),
      formatQty(row.dayStartBalance),
      formatQty(row.openingQty),
      formatQty(row.materialInward),
      formatQty(row.materialIssue),
      formatQty(row.jobWork),
      formatQty(row.returnFromVendor),
      formatQty(row.returnFromFloor),
      formatQty(row.closingQty),
    ]);

    // Add totals row
    const totals = [
      "TOTAL",
      formatQty(dateWiseReportData.summary.initialDayStartBalance),
      formatQty(dateWiseReportData.summary.totalOpeningQty),
      formatQty(dateWiseReportData.summary.totalMaterialInward),
      formatQty(dateWiseReportData.summary.totalMaterialIssue),
      formatQty(dateWiseReportData.summary.totalJobWork),
      formatQty(dateWiseReportData.summary.totalReturnFromVendor),
      formatQty(dateWiseReportData.summary.totalReturnFromFloor),
      formatQty(dateWiseReportData.summary.finalClosingQty),
    ];
    rows.push(totals);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `stock_report_${dateWiseReportData.item.SKU_Code}_${fromDate}_to_${toDate}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Report exported successfully!");
  };

  const exportCardViewToCSV = () => {
    if (!reportData) {
      toast.error("No data to export");
      return;
    }

    let csvContent = "";

    // Add Material Issue Details
    if (reportData.details.materialIssue.length > 0) {
      csvContent += "Material Issue Details\n";
      csvContent += "Issue ID,Job Order No,Date,Issued Qty,Floor Qty,Net Qty\n";
      reportData.details.materialIssue.forEach((item) => {
        csvContent += `"${item.issueId}","${item.jobOrderNo}","${formatDate(item.date)}","${formatQty(item.issuedQty)}","${formatQty(item.floorQty)}","${formatQty(item.netQty)}"\n`;
      });
      csvContent += "\n";
    }

    // Add Purchase Inward Details
    if (reportData.details.purchaseInward.length > 0) {
      csvContent += "Purchase Inward Details\n";
      csvContent += "GRN No,Invoice No,Vendor,Date,Qty\n";
      reportData.details.purchaseInward.forEach((item) => {
        csvContent += `"${item.grnNo}","${item.invoiceNo}","${item.vendor}","${formatDate(item.date)}","${formatQty(item.qty)}"\n`;
      });
      csvContent += "\n";
    }

    // Add Job Work Inward Details
    if (reportData.details.jobWorkInward.length > 0) {
      csvContent += "Job Work Received from Vendor\n";
      csvContent += "GRN No,PO Number,Vendor,Date,Qty\n";
      reportData.details.jobWorkInward.forEach((item) => {
        csvContent += `"${item.grnNo}","${item.poNumber}","${item.vendor}","${formatDate(item.date)}","${formatQty(item.qty)}"\n`;
      });
      csvContent += "\n";
    }

    // Add Job Work Sent Details
    if (reportData.details.jobWorkSent.length > 0) {
      csvContent += "Job Work Sent to Vendor\n";
      csvContent += "Job Order No,Vendor,Date,Qty\n";
      reportData.details.jobWorkSent.forEach((item) => {
        csvContent += `"${item.jobOrderNo}","${item.vendor}","${formatDate(item.date)}","${formatQty(item.qty)}"\n`;
      });
      csvContent += "\n";
    }

    // Add Production Inward Details
    if (reportData.details.productionInward.length > 0) {
      csvContent += "Production Inward\n";
      csvContent += "Inward No,Job Order No,Date,Qty\n";
      reportData.details.productionInward.forEach((item) => {
        csvContent += `"${item.inwardNo}","${item.jobOrderNo}","${formatDate(item.date)}","${formatQty(item.qty)}"\n`;
      });
      csvContent += "\n";
    }

    // Add Production Consumed Details
    if (reportData.details.productionConsumed.length > 0) {
      csvContent += "Production Consumed\n";
      csvContent += "Inward No,Job Order No,Date,Qty\n";
      reportData.details.productionConsumed.forEach((item) => {
        csvContent += `"${item.inwardNo}","${item.jobOrderNo}","${formatDate(item.date)}","${formatQty(item.qty)}"\n`;
      });
      csvContent += "\n";
    }

    if (csvContent === "") {
      toast.error("No detail data to export");
      return;
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `stock_details_${dateWiseReportData.item.SKU_Code}_${fromDate}_to_${toDate}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Details exported successfully!");
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2 md:p-3">
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          {/* Item Search */}
          <div className="relative flex-[2]">
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Search Raw Material / Item
            </label>
            <div className="relative">
              <HiSearch className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => items.length > 0 && setShowDropdown(true)}
                placeholder="Search by SKU Code or Item Name..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 shadow-sm"
              />
              {isSearching && (
                <div className="absolute right-2.5 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin h-3 w-3 border-2 border-red-500 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>

            {/* Dropdown */}
            {showDropdown && items.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-y-auto">
                {items.map((item) => (
                  <div
                    key={item._id}
                    onClick={() => handleSelectItem(item)}
                    className="px-3 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-xs text-gray-800">
                          {item.SKU_Code}
                        </span>
                        <span className="text-[10px] text-gray-500 ml-2">
                          ({item.itemType})
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400">
                        {item.uom || item.conversionUom}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-600 truncate mt-0.5">
                      {item.itemName}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* From Date */}
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 shadow-sm"
            />
          </div>

          {/* To Date */}
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 shadow-sm"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={generateReport}
              disabled={isLoading || !selectedItem}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium transition-colors shadow-sm"
            >
            {isLoading ? (
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
            ) : (
              <HiDocumentReport />
            )}
            {isLoading ? "Generating..." : "Generate Report"}
            </button>
            <button
              onClick={clearForm}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-xs font-medium transition-colors shadow-sm"
            >
            <HiRefresh />
            Clear
          </button>
        </div>
      </div>
      </div>

      {/* Report Display */}
      {dateWiseReportData && (
        <div className="space-y-4">
          {/* Item Info Card */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-lg p-4 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold">{dateWiseReportData.item.SKU_Code}</h2>
                <p className="text-blue-100 text-sm">{dateWiseReportData.item.itemName}</p>
                <p className="text-blue-200 text-xs mt-1">
                  {dateWiseReportData.item.description || "No description"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-blue-200">Report Period</p>
                <p className="text-sm font-medium">
                  {formatDate(dateWiseReportData.dateRange.from)} -{" "}
                  {formatDate(dateWiseReportData.dateRange.to)}
                </p>
                <span className="inline-block mt-2 px-2 py-1 bg-blue-500/30 rounded text-xs">
                  {dateWiseReportData.item.type} | {dateWiseReportData.item.uom}
                </span>
              </div>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  viewMode === "table"
                    ? "bg-red-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                <HiTable />
                Table View
              </button>
              <button
                onClick={() => setViewMode("cards")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  viewMode === "cards"
                    ? "bg-red-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                <HiViewGrid />
                Card View
              </button>
            </div>
            <div className="text-sm text-gray-600">
              <span className="font-medium">Initial Balance:</span>{" "}
              <span className="text-blue-600">{formatQty(dateWiseReportData.summary.initialDayStartBalance)}</span>
              {" | "}
              <span className="font-medium">Final Closing:</span>{" "}
              <span className="text-green-600">{formatQty(dateWiseReportData.summary.finalClosingQty)}</span>
            </div>
          </div>

          {/* Table View */}
          {viewMode === "table" && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              {/* Export Button for Table */}
              <div className="flex justify-end p-3 bg-gray-50 border-b border-gray-200">
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium transition-colors"
                >
                  <HiDownload />
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-3 text-left font-semibold text-gray-700 border-b border-gray-200 sticky left-0 bg-gray-100 z-10">
                        Date
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-slate-50">
                        Day Start Balance
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-blue-50">
                        Opening Qty
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-green-50">
                        Material Inward
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-orange-50">
                        Material Issue
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-purple-50">
                        Job Work (Vendor)
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-teal-50">
                        Return From Vendor
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-cyan-50">
                        Return From Floor
                      </th>
                      <th className="px-3 py-3 text-right font-semibold text-gray-700 border-b border-gray-200 bg-emerald-50">
                        Closing Qty (In-Hand)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {dateWiseReportData.dateWiseData
                      .filter((row) => {
                        // Only show rows with actual movement
                        const hasMovement = row.materialInward > 0 || row.materialIssue > 0 || 
                                           row.jobWork > 0 || 
                                           row.returnFromVendor > 0 || row.returnFromFloor > 0 ||
                                           row.openingQty > 0;
                        return hasMovement;
                      })
                      .map((row, idx) => {
                      return (
                        <tr 
                          key={idx} 
                          className="hover:bg-gray-50"
                        >
                          <td className="px-3 py-2.5 text-gray-800 font-medium sticky left-0 bg-white border-r border-gray-100">
                            {formatDate(row.date)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-700 bg-slate-50/30">
                            {formatQty(row.dayStartBalance)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono bg-blue-50/30">
                            {row.openingQty > 0 ? (
                              <span className="text-blue-600 font-medium">+{formatQty(row.openingQty)}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono bg-green-50/30">
                            {row.materialInward > 0 ? (
                              <span className="text-green-600 font-medium">+{formatQty(row.materialInward)}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono bg-orange-50/30">
                            {row.materialIssue > 0 ? (
                              <span className="text-orange-600 font-medium">-{formatQty(row.materialIssue)}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono bg-purple-50/30">
                            {row.jobWork > 0 ? (
                              <span className="text-red-600 font-medium">-{formatQty(row.jobWork)}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono bg-teal-50/30">
                            {row.returnFromVendor > 0 ? (
                              <span className="text-teal-600 font-medium">+{formatQty(row.returnFromVendor)}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono bg-cyan-50/30">
                            {row.returnFromFloor > 0 ? (
                              <span className="text-cyan-600 font-medium">+{formatQty(row.returnFromFloor)}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-700 bg-emerald-50/30">
                            {formatQty(row.closingQty)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-gray-200">
                    <tr className="font-semibold">
                      <td className="px-3 py-3 text-gray-800 sticky left-0 bg-gray-200 border-r border-gray-300">
                        TOTAL
                      </td>
                      <td className="px-3 py-3 text-right text-slate-700 bg-slate-100/50">
                        {formatQty(dateWiseReportData.summary.initialDayStartBalance)}
                      </td>
                      <td className="px-3 py-3 text-right text-blue-700 bg-blue-100/50">
                        +{formatQty(dateWiseReportData.summary.totalOpeningQty)}
                      </td>
                      <td className="px-3 py-3 text-right text-green-700 bg-green-100/50">
                        +{formatQty(dateWiseReportData.summary.totalMaterialInward)}
                      </td>
                      <td className="px-3 py-3 text-right text-orange-700 bg-orange-100/50">
                        -{formatQty(dateWiseReportData.summary.totalMaterialIssue)}
                      </td>
                      <td className="px-3 py-3 text-right text-red-700 bg-purple-100/50">
                        -{formatQty(dateWiseReportData.summary.totalJobWork)}
                      </td>
                      <td className="px-3 py-3 text-right text-teal-700 bg-teal-100/50">
                        +{formatQty(dateWiseReportData.summary.totalReturnFromVendor)}
                      </td>
                      <td className="px-3 py-3 text-right text-cyan-700 bg-cyan-100/50">
                        +{formatQty(dateWiseReportData.summary.totalReturnFromFloor)}
                      </td>
                      <td className="px-3 py-3 text-right text-emerald-700 bg-emerald-100/50">
                        {formatQty(dateWiseReportData.summary.finalClosingQty)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* Card View (Original View) */}
          {viewMode === "cards" && reportData && (
            <>
              {/* Export Button for Card View */}
              <div className="flex justify-end mb-3">
                <button
                  onClick={exportCardViewToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium transition-colors"
                >
                  <HiDownload />
                  Export Details CSV
                </button>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {/* Material Issued */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <FaClipboardList className="text-orange-600" size={14} />
                    </div>
                    <span className="text-xs text-gray-500 font-medium">
                      Material Issued
                    </span>
                  </div>
                  <p className="text-lg font-bold text-gray-800">
                    {formatQty(reportData.summary.materialIssued)}
                  </p>
                </div>

                {/* Purchase Inward */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <FaTruck className="text-green-600" size={14} />
                    </div>
                    <span className="text-xs text-gray-500 font-medium">
                      Purchase Inward
                    </span>
                  </div>
                  <p className="text-lg font-bold text-gray-800">
                    {formatQty(reportData.summary.purchaseInward)}
                  </p>
                </div>

                {/* Job Work */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <FaIndustry className="text-purple-600" size={14} />
                    </div>
                    <span className="text-xs text-gray-500 font-medium">
                      Job Work (Vendor)
                    </span>
                  </div>
                  <p className="text-lg font-bold text-gray-800">
                    <span className="text-green-600">
                      +{formatQty(reportData.summary.jobWorkInward)}
                    </span>
                    <span className="text-gray-400 mx-1">/</span>
                    <span className="text-red-600">
                      -{formatQty(reportData.summary.jobWorkSent)}
                    </span>
                  </p>
                </div>

                {/* Production Inward */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FaBoxOpen className="text-blue-600" size={14} />
                    </div>
                    <span className="text-xs text-gray-500 font-medium">
                      Production
                    </span>
                  </div>
                  <p className="text-lg font-bold text-gray-800">
                    <span className="text-green-600">
                      +{formatQty(reportData.summary.productionInward)}
                    </span>
                    <span className="text-gray-400 mx-1">/</span>
                    <span className="text-red-600">
                      -{formatQty(reportData.summary.productionConsumed)}
                    </span>
                  </p>
                </div>

                {/* Opening Qty */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-teal-100 rounded-lg">
                      <FaBoxOpen className="text-teal-600" size={14} />
                    </div>
                    <span className="text-xs text-gray-500 font-medium">
                      Opening Qty
                    </span>
                  </div>
                  <p className="text-lg font-bold text-gray-800">
                    {formatQty(reportData.summary.openingQty)}
                  </p>
                </div>
              </div>

              {/* Damaged/Rejected/Lost Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-red-50 rounded-lg border border-red-200 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <FaExclamationTriangle className="text-red-500" size={12} />
                    <span className="text-xs text-red-700 font-medium">Damaged</span>
                  </div>
                  <p className="text-lg font-bold text-red-700">
                    {formatQty(reportData.summary.damagedQty)}
                  </p>
                </div>
                <div className="bg-orange-50 rounded-lg border border-orange-200 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <FaExclamationTriangle className="text-orange-500" size={12} />
                    <span className="text-xs text-orange-700 font-medium">
                      Rejected
                    </span>
                  </div>
                  <p className="text-lg font-bold text-orange-700">
                    {formatQty(reportData.summary.rejectedQty)}
                  </p>
                </div>
                <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <FaExclamationTriangle className="text-yellow-600" size={12} />
                    <span className="text-xs text-yellow-700 font-medium">
                      Lost/Theft
                    </span>
                  </div>
                  <p className="text-lg font-bold text-yellow-700">
                    {formatQty(reportData.summary.lostQty)}
                  </p>
                </div>
              </div>

              {/* Current Inventory Status */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FaBoxOpen className="text-gray-500" />
                  Current Inventory Status
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-gray-500">Physical Qty</p>
                    <p className="text-sm font-bold text-gray-800">
                      {formatQty(reportData.currentInventory.physicalQty)}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-gray-500">MIP Qty</p>
                    <p className="text-sm font-bold text-gray-800">
                      {formatQty(reportData.currentInventory.mipQty)}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-gray-500">Allocated Qty</p>
                    <p className="text-sm font-bold text-gray-800">
                      {formatQty(reportData.currentInventory.allocatedQty)}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-green-600">Available Qty</p>
                    <p className="text-sm font-bold text-green-700">
                      {formatQty(reportData.currentInventory.availableQty)}
                    </p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-2 text-center">
                    <p className="text-xs text-blue-600">Excess Qty</p>
                    <p className="text-sm font-bold text-blue-700">
                      {formatQty(reportData.currentInventory.excessQty)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Detailed Sections */}
              <div className="space-y-3">
                {/* Material Issue Details */}
                {reportData.details.materialIssue.length > 0 && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <button
                      onClick={() => toggleSection("materialIssue")}
                      className="w-full flex items-center justify-between p-3 bg-orange-50 hover:bg-orange-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FaClipboardList className="text-orange-600" />
                        <span className="text-sm font-medium text-gray-800">
                          Material Issue Details ({reportData.details.materialIssue.length})
                        </span>
                      </div>
                      {expandedSections.materialIssue ? (
                        <HiChevronUp className="text-gray-500" />
                      ) : (
                        <HiChevronDown className="text-gray-500" />
                      )}
                    </button>
                    {expandedSections.materialIssue && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Issue ID
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Job Order No
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Date
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Issued Qty
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Floor Qty
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Net Qty
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {reportData.details.materialIssue.map((item, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-3 py-2 text-gray-800">
                                  {item.issueId}
                                </td>
                                <td className="px-3 py-2 text-gray-600">
                                  {item.jobOrderNo}
                                </td>
                                <td className="px-3 py-2 text-gray-500">
                                  {formatDate(item.date)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono">
                                  {formatQty(item.issuedQty)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono text-blue-600">
                                  {formatQty(item.floorQty)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-medium">
                                  {formatQty(item.netQty)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Purchase Inward Details */}
                {reportData.details.purchaseInward.length > 0 && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <button
                      onClick={() => toggleSection("purchaseInward")}
                      className="w-full flex items-center justify-between p-3 bg-green-50 hover:bg-green-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FaTruck className="text-green-600" />
                        <span className="text-sm font-medium text-gray-800">
                          Purchase Inward Details ({reportData.details.purchaseInward.length})
                        </span>
                      </div>
                      {expandedSections.purchaseInward ? (
                        <HiChevronUp className="text-gray-500" />
                      ) : (
                        <HiChevronDown className="text-gray-500" />
                      )}
                    </button>
                    {expandedSections.purchaseInward && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                GRN No
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Invoice No
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Vendor
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Date
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Qty
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {reportData.details.purchaseInward.map((item, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-3 py-2 text-gray-800">
                                  {item.grnNo}
                                </td>
                                <td className="px-3 py-2 text-gray-600">
                                  {item.invoiceNo}
                                </td>
                                <td className="px-3 py-2 text-gray-600">
                                  {item.vendor}
                                </td>
                                <td className="px-3 py-2 text-gray-500">
                                  {formatDate(item.date)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-medium text-green-600">
                                  +{formatQty(item.qty)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Job Work Details */}
                {(reportData.details.jobWorkInward.length > 0 ||
                  reportData.details.jobWorkSent.length > 0) && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <button
                      onClick={() => toggleSection("jobWork")}
                      className="w-full flex items-center justify-between p-3 bg-purple-50 hover:bg-purple-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FaIndustry className="text-purple-600" />
                        <span className="text-sm font-medium text-gray-800">
                          Job Work (Vendor) Details (
                          {reportData.details.jobWorkInward.length +
                            reportData.details.jobWorkSent.length}
                          )
                        </span>
                      </div>
                      {expandedSections.jobWork ? (
                        <HiChevronUp className="text-gray-500" />
                      ) : (
                        <HiChevronDown className="text-gray-500" />
                      )}
                    </button>
                    {expandedSections.jobWork && (
                      <div className="p-3 space-y-3">
                        {/* Job Work Received */}
                        {reportData.details.jobWorkInward.length > 0 && (
                          <div>
                            <h4 className="text-xs font-medium text-green-700 mb-2">
                              ↓ Received from Vendor
                            </h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      GRN No
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      PO Number
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Vendor
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Date
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-600">
                                      Qty
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {reportData.details.jobWorkInward.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                      <td className="px-3 py-2 text-gray-800">
                                        {item.grnNo}
                                      </td>
                                      <td className="px-3 py-2 text-gray-600">
                                        {item.poNumber}
                                      </td>
                                      <td className="px-3 py-2 text-gray-600">
                                        {item.vendor}
                                      </td>
                                      <td className="px-3 py-2 text-gray-500">
                                        {formatDate(item.date)}
                                      </td>
                                      <td className="px-3 py-2 text-right font-mono font-medium text-green-600">
                                        +{formatQty(item.qty)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Job Work Sent */}
                        {reportData.details.jobWorkSent.length > 0 && (
                          <div>
                            <h4 className="text-xs font-medium text-red-700 mb-2">
                              ↑ Sent to Vendor
                            </h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Job Order No
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Vendor
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Date
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-600">
                                      Qty
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {reportData.details.jobWorkSent.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                      <td className="px-3 py-2 text-gray-800">
                                        {item.jobOrderNo}
                                      </td>
                                      <td className="px-3 py-2 text-gray-600">
                                        {item.vendor}
                                      </td>
                                      <td className="px-3 py-2 text-gray-500">
                                        {formatDate(item.date)}
                                      </td>
                                      <td className="px-3 py-2 text-right font-mono font-medium text-red-600">
                                        -{formatQty(item.qty)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Production Details */}
                {(reportData.details.productionInward.length > 0 ||
                  reportData.details.productionConsumed.length > 0) && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <button
                      onClick={() => toggleSection("productionInward")}
                      className="w-full flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FaBoxOpen className="text-blue-600" />
                        <span className="text-sm font-medium text-gray-800">
                          Production Details (
                          {reportData.details.productionInward.length +
                            reportData.details.productionConsumed.length}
                          )
                        </span>
                      </div>
                      {expandedSections.productionInward ? (
                        <HiChevronUp className="text-gray-500" />
                      ) : (
                        <HiChevronDown className="text-gray-500" />
                      )}
                    </button>
                    {expandedSections.productionInward && (
                      <div className="p-3 space-y-3">
                        {/* Production Inward */}
                        {reportData.details.productionInward.length > 0 && (
                          <div>
                            <h4 className="text-xs font-medium text-green-700 mb-2">
                              ↓ Production Inward
                            </h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Inward No
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Job Order No
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Date
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-600">
                                      Qty
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {reportData.details.productionInward.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                      <td className="px-3 py-2 text-gray-800">
                                        {item.inwardNo}
                                      </td>
                                      <td className="px-3 py-2 text-gray-600">
                                        {item.jobOrderNo}
                                      </td>
                                      <td className="px-3 py-2 text-gray-500">
                                        {formatDate(item.date)}
                                      </td>
                                      <td className="px-3 py-2 text-right font-mono font-medium text-green-600">
                                        +{formatQty(item.qty)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Production Consumed */}
                        {reportData.details.productionConsumed.length > 0 && (
                          <div>
                            <h4 className="text-xs font-medium text-red-700 mb-2">
                              ↑ Production Consumed
                            </h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Inward No
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Job Order No
                                    </th>
                                    <th className="px-3 py-2 text-left font-medium text-gray-600">
                                      Date
                                    </th>
                                    <th className="px-3 py-2 text-right font-medium text-gray-600">
                                      Qty
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {reportData.details.productionConsumed.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                      <td className="px-3 py-2 text-gray-800">
                                        {item.inwardNo}
                                      </td>
                                      <td className="px-3 py-2 text-gray-600">
                                        {item.jobOrderNo}
                                      </td>
                                      <td className="px-3 py-2 text-gray-500">
                                        {formatDate(item.date)}
                                      </td>
                                      <td className="px-3 py-2 text-right font-mono font-medium text-red-600">
                                        -{formatQty(item.qty)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Opening Stock Details */}
                {reportData.details.openingStock.length > 0 && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <button
                      onClick={() => toggleSection("openingStock")}
                      className="w-full flex items-center justify-between p-3 bg-teal-50 hover:bg-teal-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FaBoxOpen className="text-teal-600" />
                        <span className="text-sm font-medium text-gray-800">
                          Opening Stock Entries ({reportData.details.openingStock.length})
                        </span>
                      </div>
                      {expandedSections.openingStock ? (
                        <HiChevronUp className="text-gray-500" />
                      ) : (
                        <HiChevronDown className="text-gray-500" />
                      )}
                    </button>
                    {expandedSections.openingStock && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Date
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Qty
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Remarks
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {reportData.details.openingStock.map((item, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-3 py-2 text-gray-500">
                                  {formatDate(item.date)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-medium text-teal-600">
                                  +{formatQty(item.qty)}
                                </td>
                                <td className="px-3 py-2 text-gray-600">
                                  {item.remarks}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Adjustments Details */}
                {reportData.details.adjustments.length > 0 && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <button
                      onClick={() => toggleSection("adjustments")}
                      className="w-full flex items-center justify-between p-3 bg-red-50 hover:bg-red-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <FaExclamationTriangle className="text-red-600" />
                        <span className="text-sm font-medium text-gray-800">
                          Adjustments - Damaged/Lost/Rejected (
                          {reportData.details.adjustments.length})
                        </span>
                      </div>
                      {expandedSections.adjustments ? (
                        <HiChevronUp className="text-gray-500" />
                      ) : (
                        <HiChevronDown className="text-gray-500" />
                      )}
                    </button>
                    {expandedSections.adjustments && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Type
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Date
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Qty
                              </th>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Remarks
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {reportData.details.adjustments.map((item, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-3 py-2">
                                  <span
                                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                                      item.type === "Damaged"
                                        ? "bg-red-100 text-red-700"
                                        : item.type === "Rejected"
                                        ? "bg-orange-100 text-orange-700"
                                        : "bg-yellow-100 text-yellow-700"
                                    }`}
                                  >
                                    {item.type}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-gray-500">
                                  {formatDate(item.date)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-medium text-red-600">
                                  -{formatQty(item.qty)}
                                </td>
                                <td className="px-3 py-2 text-gray-600">
                                  {item.remarks}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* No Data Message */}
      {!dateWiseReportData && !isLoading && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <HiDocumentReport className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            Generate Stock Report
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            Select a raw material and date range, then click "Generate Report" to
            view detailed stock movements in a date-wise table format.
          </p>
        </div>
      )}
    </div>
  );
}

export default StockReportTab;
