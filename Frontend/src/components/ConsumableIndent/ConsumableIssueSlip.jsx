import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { HiOutlineX, HiExclamation, HiCheckCircle, HiCheck } from "react-icons/hi";
import { FaSearch, FaDownload, FaFileAlt } from "react-icons/fa";
import * as XLSX from "xlsx";
import TrimText from "../Universal/TrimText";
import { TableNoData } from "../Universal/TableLoader";
import ConsumableIssueSlipPDF from "./ConsumableIssueSlipPDF";

function ConsumableIssueSlip({ backendUrl, token, onSuccess }) {
  // Pending indents
  const [pendingIndents, setPendingIndents] = useState([]);
  const [loadingIndents, setLoadingIndents] = useState(false);

  // Selected indent for issue
  const [selectedIndent, setSelectedIndent] = useState(null);
  const [loadingIndentDetail, setLoadingIndentDetail] = useState(false);

  // Issue form
  const [issueData, setIssueData] = useState([]);
  const [issuedTo, setIssuedTo] = useState("");
  const [issueRemarks, setIssueRemarks] = useState("");

  // Submission
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Issue slip result
  const [issueSlipResult, setIssueSlipResult] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Search
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch pending indents
  const fetchPendingIndents = useCallback(async () => {
    setLoadingIndents(true);
    try {
      const response = await fetch(`${backendUrl}/api/consumable-indent/pending`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch pending indents");
      }

      const data = await response.json();
      setPendingIndents(data);
    } catch (error) {
      console.error("Error fetching pending indents:", error);
      toast.error("Failed to fetch pending indents");
    } finally {
      setLoadingIndents(false);
    }
  }, [backendUrl, token]);

  useEffect(() => {
    fetchPendingIndents();
  }, [fetchPendingIndents]);

  // Fetch indent detail for issue
  const handleSelectIndent = async (indent) => {
    setLoadingIndentDetail(true);
    try {
      const response = await fetch(
        `${backendUrl}/api/consumable-indent/${indent._id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch indent details");
      }

      const data = await response.json();
      setSelectedIndent(data);

      // Initialize issue data for items with pending qty
      const initialIssueData = data.items
        .filter((item) => item.pendingQty > 0)
        .map((item) => ({
          itemId: item.itemId,
          SKU_Code: item.SKU_Code,
          itemName: item.itemName,
          uom: item.uom,
          indentQty: item.indentQty || 0, // Original requested quantity
          pendingQty: item.pendingQty,
          currentStock: item.currentPhysicalQty || 0,
          issueQty: 0,
          maxIssueQty: Math.min(item.pendingQty, item.currentPhysicalQty || 0),
        }));
      setIssueData(initialIssueData);
    } catch (error) {
      console.error("Error fetching indent details:", error);
      toast.error("Failed to fetch indent details");
    } finally {
      setLoadingIndentDetail(false);
    }
  };

  // Update issue quantity
  const handleIssueQtyChange = (index, value) => {
    const qty = parseFloat(value) || 0;
    setIssueData((prev) =>
      prev.map((item, i) => {
        if (i === index) {
          // Limit to max issue qty
          const limitedQty = Math.min(qty, item.maxIssueQty);
          return { ...item, issueQty: limitedQty };
        }
        return item;
      })
    );
  };

  // Set max quantity for an item
  const handleSetMax = (index) => {
    setIssueData((prev) =>
      prev.map((item, i) => {
        if (i === index) {
          return { ...item, issueQty: item.maxIssueQty };
        }
        return item;
      })
    );
  };

  // Calculate totals
  const totalIssueQty = issueData.reduce(
    (sum, item) => sum + (item.issueQty || 0),
    0
  );
  const itemsToIssue = issueData.filter((item) => item.issueQty > 0);

  // Clear form
  const clearForm = () => {
    setSelectedIndent(null);
    setIssueData([]);
    setIssuedTo("");
    setIssueRemarks("");
  };

  // Handle submit
  const handleSubmit = () => {
    if (!selectedIndent) {
      toast.error("Please select an indent");
      return;
    }

    if (itemsToIssue.length === 0) {
      toast.error("Please enter issue quantity for at least one item");
      return;
    }

    // Validate issue quantities
    for (const item of itemsToIssue) {
      if (item.issueQty > item.currentStock) {
        toast.error(
          `Issue quantity exceeds current stock for ${item.SKU_Code}`
        );
        return;
      }
      if (item.issueQty > item.pendingQty) {
        toast.error(
          `Issue quantity exceeds pending quantity for ${item.SKU_Code}`
        );
        return;
      }
    }

    setShowConfirmDialog(true);
  };

  // Confirm and submit
  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setShowConfirmDialog(false);

    try {
      const payload = {
        issueData: itemsToIssue.map((item) => ({
          itemId: item.itemId,
          issueQty: item.issueQty,
        })),
        issuedTo,
        remarks: issueRemarks,
      };

      const response = await fetch(
        `${backendUrl}/api/consumable-indent/${selectedIndent._id}/issue`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to issue consumables");
      }

      const result = await response.json();
      
      // Prepare PDF data
      const pdfData = {
        issueSlipNo: result.issueSlipNo,
        indentNo: selectedIndent.indentNo,
        purpose: selectedIndent.purpose,
        department: selectedIndent.department,
        issuedTo,
        remarks: issueRemarks,
        items: itemsToIssue.map((item) => ({
          SKU_Code: item.SKU_Code,
          itemName: item.itemName,
          description: item.description || "",
          uom: item.uom,
          issueQty: item.issueQty,
        })),
      };

      // Auto-generate and download PDF
      try {
        await ConsumableIssueSlipPDF.downloadPDF(pdfData);
      } catch (pdfError) {
        console.error("PDF generation failed:", pdfError);
        toast.warning("Issue successful but PDF generation failed.");
      }

      setIssueSlipResult({ ...result, pdfData });
      setShowSuccessModal(true);
      clearForm();
      fetchPendingIndents();
      onSuccess && onSuccess();
    } catch (error) {
      console.error("Error issuing consumables:", error);
      toast.error(error.message || "Failed to issue consumables");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter indents by search
  const filteredIndents = pendingIndents.filter((indent) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      indent.indentNo.toLowerCase().includes(query) ||
      indent.purpose?.toLowerCase().includes(query) ||
      indent.department?.toLowerCase().includes(query) ||
      indent.items.some(
        (item) =>
          item.SKU_Code.toLowerCase().includes(query) ||
          item.itemName.toLowerCase().includes(query)
      )
    );
  });

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleExportIssueSlipExcel = () => {
    const rows = filteredIndents.flatMap((indent) =>
      (indent.items || []).map((item) => ({
        Date: formatDate(indent.indentDate),
        "Indent No.": indent.indentNo || "-",
        "SKU Code": item.SKU_Code || "-",
        "Item name": item.itemName || "-",
        UOM: item.uom || "-",
        "Req. Issue": Number(item.indentQty || 0),
        Pending: Number(item.pendingQty || 0),
        Stock: Number(item.currentPhysicalQty || 0),
      }))
    );

    if (rows.length === 0) {
      toast.error("No indents available to export");
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Issue Slip Indents");
    XLSX.writeFile(workbook, `Consumable-Issue-Slip-Indents-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-2">
        {/* Left: Pending Indents List */}
        <div className="lg:col-span-1 border border-gray-100 bg-gray-50/30 rounded-xl p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-semibold text-gray-700">
              Pending Indents
            </h3>
            <button
              onClick={handleExportIssueSlipExcel}
              disabled={loadingIndents || filteredIndents.length === 0}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-medium text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FaDownload size={10} />
              Export Excel
            </button>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <FaSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search indents..."
              className="w-full pl-7 pr-2 py-1.5 text-[11px] border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-red-400 transition-all shadow-sm"
            />
          </div>

          {/* Indent List */}
          {loadingIndents ? (
            <div className="flex justify-center py-6">
              <div className="animate-spin h-5 w-5 border-2 border-red-500 border-t-transparent rounded-full"></div>
            </div>
          ) : filteredIndents.length === 0 ? (
            <div className="text-center py-6 text-gray-500 text-xs">
              No pending indents found
            </div>
          ) : (
            <div className="space-y-1 max-h-[350px] overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
              {filteredIndents.map((indent) => (
                <div
                  key={indent._id}
                  onClick={() => handleSelectIndent(indent)}
                  className={`p-3 border rounded-xl cursor-pointer transition-all shadow-sm ${
                    selectedIndent?._id === indent._id
                      ? "border-red-500 bg-red-50 shadow-red-100"
                      : "border-gray-100 bg-white hover:border-red-200 hover:shadow-md"
                  }`}
                >
                  <div className="flex justify-between items-start mb-0.5">
                    <span className="font-medium text-xs text-red-600">
                      {indent.indentNo}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatDate(indent.indentDate)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-0.5 truncate">
                    {indent.purpose || "No purpose specified"}
                  </p>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">
                      {indent.items.length} item(s)
                    </span>
                    <span
                      className={`px-1 py-0.5 rounded text-xs ${
                        indent.status === "Pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {indent.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Issue Form */}
        <div className="lg:col-span-2 border border-gray-100 bg-white rounded-xl p-3 shadow-sm">
          {!selectedIndent ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[250px] text-gray-400 bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
              <FaFileAlt size={24} className="mb-2 text-gray-300" />
              <p className="text-xs font-medium">Select an indent from the left to issue items</p>
            </div>
          ) : loadingIndentDetail ? (
            <div className="flex justify-center items-center h-full min-h-[250px] bg-gray-50/50 rounded-xl">
              <div className="animate-spin h-6 w-6 border-2 border-red-500 border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <>
              {/* Indent Header */}
              <div className="bg-gray-50/80 p-3 rounded-xl mb-3 border border-gray-100 shadow-sm">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Indent No</p>
                    <p className="text-xs font-medium text-red-600">
                      {selectedIndent.indentNo}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Date</p>
                    <p className="text-xs font-medium">
                      {formatDate(selectedIndent.indentDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Purpose</p>
                    <p className="text-xs font-medium">
                      {selectedIndent.purpose || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Department</p>
                    <p className="text-xs font-medium">
                      {selectedIndent.department || "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Issue To & Remarks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-500 mb-1 uppercase">
                    Issued To
                  </label>
                  <input
                    type="text"
                    value={issuedTo}
                    onChange={(e) => setIssuedTo(e.target.value)}
                    placeholder="Person/Department name..."
                    className="w-full px-2.5 py-1.5 text-[11px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-gray-500 mb-1 uppercase">
                    Issue Remarks
                  </label>
                  <input
                    type="text"
                    value={issueRemarks}
                    onChange={(e) => setIssueRemarks(e.target.value)}
                    placeholder="Enter remarks..."
                    className="w-full px-2.5 py-1.5 text-[11px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
                  />
                </div>
              </div>

              {/* Items Table */}
              <h3 className="text-[11px] font-bold tracking-wide text-gray-700 mb-2 uppercase flex items-center gap-1.5">
                <span className="bg-red-100 text-red-600 px-1.5 rounded-md">{issueData.length}</span> Items to Issue
              </h3>
              <div className="overflow-x-auto rounded-xl shadow-sm border border-gray-100 mb-3">
                <table className="min-w-full table-auto text-xs bg-white">
                  <thead className="bg-gray-50/80 text-gray-500 uppercase text-[10px] tracking-wider font-semibold border-b border-gray-100">
                    <tr>
                      {["SKU Code", "Item Name", "UOM", "Req. Issue", "Pending", "Stock", "Issue Qty", "Action"].map(
                        (header) => (
                          <th key={header} className="px-3 py-2 text-left">
                            {header}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {issueData.length > 0 ? (
                      issueData.map((item, index) => (
                        <tr
                          key={item.itemId}
                          className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100"
                        >
                          <td className="px-2 py-1 font-medium">{item.SKU_Code}</td>
                          <td className="px-2 py-1">
                            <TrimText text={item.itemName} maxLen={20} />
                          </td>
                          <td className="px-2 py-1">{item.uom}</td>
                          <td className="px-2 py-1 bg-purple-50 text-purple-600 font-medium">
                            {item.indentQty?.toFixed(2)}
                          </td>
                          <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                            {item.pendingQty?.toFixed(2)}
                          </td>
                          <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                            {item.currentStock?.toFixed(2)}
                          </td>
                          <td className="px-2 py-1 bg-green-50/50">
                            <input
                              type="number"
                              min="0"
                              max={item.maxIssueQty}
                              step="0.001"
                              value={item.issueQty || ""}
                              onChange={(e) => handleIssueQtyChange(index, e.target.value)}
                              className={`w-16 px-1.5 py-1 text-xs text-center border rounded focus:outline-none focus:ring-1 focus:ring-green-500 bg-white shadow-sm transition-colors ${
                                item.issueQty > 0 ? "border-green-500 ring-1 ring-green-200" : "border-gray-200"
                              }`}
                            />
                          </td>
                          <td className="px-2 py-1 text-center">
                            <button
                              onClick={() => handleSetMax(index)}
                              disabled={item.maxIssueQty === 0}
                              className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-sm hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              Max
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <TableNoData message="No items with pending quantity." />
                    )}
                  </tbody>
                </table>
              </div>

              {/* Summary & Actions */}
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 pt-3 border-t border-gray-100 mt-2">
                <div className="text-xs text-gray-600">
                  <span className="font-medium">{itemsToIssue.length}</span> item(s) |
                  Total Issue Qty:{" "}
                  <span className="font-medium text-green-600">
                    {totalIssueQty.toFixed(2)}
                  </span>
                </div>
                {/* Action Buttons */}
              <div className="flex justify-end gap-2">
                <button
                  onClick={clearForm}
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs bg-gray-100 text-gray-600 font-medium rounded-lg hover:bg-gray-200 transition-all focus:outline-none focus:ring-2 focus:ring-gray-300"
                >
                  Clear Form
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || itemsToIssue.length === 0}
                  className="px-4 py-1.5 text-xs bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <HiCheck size={14} />
                  {isSubmitting ? "Processing..." : "Issue Items"}
                </button>
              </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-md p-3 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-gray-800">Confirm Issue</h2>
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <div className="mb-3">
              <div className="p-2 bg-yellow-50 border border-yellow-200 rounded-sm mb-2">
                <div className="flex items-start gap-2">
                  <HiExclamation className="text-yellow-600 mt-0.5" size={14} />
                  <div className="text-xs text-yellow-800">
                    <strong>Note:</strong> This will deduct the issue quantities
                    from physical stock and update the indent.
                  </div>
                </div>
              </div>

              <div className="p-2 bg-blue-50 border border-blue-200 rounded-sm text-xs">
                <p className="text-blue-800 mb-1">
                  <strong>Indent:</strong> {selectedIndent?.indentNo}
                </p>
                <p className="text-blue-800 mb-1">
                  <strong>Items to Issue:</strong> {itemsToIssue.length}
                </p>
                <p className="text-blue-800">
                  <strong>Total Qty:</strong> {totalIssueQty.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded-sm hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={isSubmitting}
                className="px-3 py-1 text-xs bg-green-600 text-white rounded-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
              >
                <HiCheck size={12} />
                {isSubmitting ? "Processing..." : "Confirm Issue"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && issueSlipResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-md p-3 max-w-sm w-full mx-4 shadow-xl">
            <div className="text-center mb-3">
              <HiCheckCircle className="mx-auto text-green-500" size={40} />
              <h2 className="text-sm font-semibold text-gray-800 mt-2">
                Issue Successful!
              </h2>
            </div>

            <div className="p-2 bg-green-50 border border-green-200 rounded-sm mb-3">
              <p className="text-xs text-green-800 text-center">
                <strong>Issue Slip No:</strong>{" "}
                <span className="text-sm font-bold">
                  {issueSlipResult.issueSlipNo}
                </span>
              </p>
            </div>

            <div className="flex justify-center gap-2">
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  setIssueSlipResult(null);
                }}
                className="px-4 py-1 text-xs bg-gray-200 text-gray-700 rounded-sm hover:bg-gray-300"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  try {
                    if (issueSlipResult.pdfData) {
                      await ConsumableIssueSlipPDF.downloadPDF(issueSlipResult.pdfData);
                      toast.success("PDF downloaded successfully!");
                    }
                  } catch (error) {
                    toast.error("Failed to download PDF");
                  }
                }}
                className="px-4 py-1 text-xs bg-blue-600 text-white rounded-sm hover:bg-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <FaDownload size={10} />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ConsumableIssueSlip;
