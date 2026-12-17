import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import ReactPaginate from "react-paginate";
import { FaEye, FaSearch, FaBan, FaDownload } from "react-icons/fa";
import { HiOutlineX, HiExclamation } from "react-icons/hi";
import TrimText from "../Universal/TrimText";
import GreenBadge from "../Universal/GreenBadge";
import { TableLoader, TableNoData, TableError } from "../Universal/TableLoader";
import ConsumableIssueSlipPDF from "./ConsumableIssueSlipPDF";

const ITEMS_PER_PAGE = 15;

// Format date helper
const formatDate = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Get status badge color
const getStatusBadge = (status) => {
  switch (status) {
    case "Pending":
      return "bg-yellow-100 text-yellow-700";
    case "Partially Issued":
      return "bg-blue-100 text-blue-700";
    case "Completed":
      return "bg-green-100 text-green-700";
    case "Cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

function ConsumableIndentHistory({ backendUrl, token, refreshTrigger }) {
  const [indents, setIndents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Detail modal
  const [selectedIndent, setSelectedIndent] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [issueSlips, setIssueSlips] = useState([]);
  const [downloadingSlip, setDownloadingSlip] = useState(null);

  // Cancel confirmation
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancellingIndent, setCancellingIndent] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Fetch indents
  const fetchIndents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let url = `${backendUrl}/api/consumable-indent?page=${page}&limit=${ITEMS_PER_PAGE}`;
      if (statusFilter !== "All") {
        url += `&status=${statusFilter}`;
      }
      if (searchQuery) {
        url += `&search=${encodeURIComponent(searchQuery)}`;
      }

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch indents");
      }

      const data = await response.json();
      setIndents(data.data || []);
      setTotalPages(data.totalPages || 0);
      setTotalItems(data.total || 0);
    } catch (error) {
      console.error("Error fetching indents:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, token, page, statusFilter, searchQuery]);

  useEffect(() => {
    fetchIndents();
  }, [fetchIndents, refreshTrigger]);

  // Fetch indent detail
  const fetchIndentDetail = async (id) => {
    setLoadingDetail(true);
    setIssueSlips([]);
    try {
      // Fetch indent details
      const response = await fetch(`${backendUrl}/api/consumable-indent/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch indent details");
      }

      const data = await response.json();
      setSelectedIndent(data);

      // Fetch issue history for this indent
      try {
        const historyResponse = await fetch(
          `${backendUrl}/api/consumable-indent/${id}/issue-history`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (historyResponse.ok) {
          const historyData = await historyResponse.json();
          setIssueSlips(historyData.issueSlips || []);
        }
      } catch (historyError) {
        console.error("Error fetching issue history:", historyError);
      }

      setShowDetailModal(true);
    } catch (error) {
      console.error("Error fetching indent details:", error);
      toast.error("Failed to fetch indent details");
    } finally {
      setLoadingDetail(false);
    }
  };

  // Download issue slip PDF
  const handleDownloadIssueSlip = async (slip) => {
    setDownloadingSlip(slip.issueSlipNo);
    try {
      const pdfData = {
        issueSlipNo: slip.issueSlipNo,
        indentNo: slip.indentNo,
        purpose: selectedIndent?.purpose || "",
        department: selectedIndent?.department || "",
        issuedTo: slip.issuedTo,
        remarks: slip.remarks,
        items: slip.items.map((item) => ({
          SKU_Code: item.SKU_Code,
          itemName: item.itemName,
          description: item.description || "",
          uom: item.uom,
          issueQty: item.issuedQty,
        })),
      };

      await ConsumableIssueSlipPDF.downloadPDF(pdfData);
      toast.success(`Downloaded ${slip.issueSlipNo}`);
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast.error("Failed to download PDF");
    } finally {
      setDownloadingSlip(null);
    }
  };

  // Cancel indent
  const handleCancelIndent = async () => {
    if (!cancellingIndent) return;

    setIsCancelling(true);
    try {
      const response = await fetch(
        `${backendUrl}/api/consumable-indent/${cancellingIndent._id}/cancel`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to cancel indent");
      }

      toast.success("Indent cancelled successfully");
      setShowCancelDialog(false);
      setCancellingIndent(null);
      fetchIndents();
    } catch (error) {
      console.error("Error cancelling indent:", error);
      toast.error(error.message || "Failed to cancel indent");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mt-2">
      {/* Filters */}
      <div className="flex flex-wrap gap-2 p-3 border-b border-gray-100 bg-white items-center">
        <div className="flex-1 min-w-[200px] relative">
          <FaSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by indent no, purpose, SKU..."
            className="w-full pl-7 pr-2 py-1.5 text-[11px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 text-[11px] border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
        >
          <option value="All">All Status</option>
          <option value="Pending">Issue - Pending</option>
          <option value="Partially Issued">Partially Issued</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="max-h-[38rem] overflow-x-auto overflow-y-auto scrollbar-thin">
        <table className="w-full table-fixed bg-white">
          <thead className="bg-gray-50/80 text-gray-500 uppercase text-[10px] tracking-wider font-semibold border-b border-gray-100 sticky top-0 z-30">
            <tr>
              <th className="p-2 text-left w-10">#</th>
              <th className="p-2 text-left w-24">Indent No</th>
              <th className="p-2 text-left w-20">Date</th>
              <th className="p-2 text-left w-28">Purpose</th>
              <th className="p-2 text-left w-24">Department</th>
              <th className="p-2 text-left w-12">Items</th>
              <th className="p-2 text-left w-20">Status</th>
              <th className="p-2 text-left w-20">Created By</th>
              <th className="p-2 text-left w-16">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError error={error} />
            ) : indents.length > 0 ? (
              indents.map((indent, index) => (
                <tr
                  key={indent._id}
                  className="hover:bg-gray-50 divide-x divide-gray-200 transition-colors text-xs"
                >
                  <td className="px-1 py-0.5">
                    {(page - 1) * ITEMS_PER_PAGE + index + 1}
                  </td>
                  <td className="px-1 py-0.5 font-medium text-red-600">
                    {indent.indentNo}
                  </td>
                  <td className="px-1 py-0.5">{formatDate(indent.indentDate)}</td>
                  <td className="px-1 py-0.5">
                    <TrimText text={indent.purpose || "-"} maxLen={20} />
                  </td>
                  <td className="px-1 py-0.5">
                    <TrimText text={indent.department || "-"} maxLen={15} />
                  </td>
                  <td className="px-1 py-0.5 text-center">
                    {indent.items?.length || 0}
                  </td>
                  <td className="px-1 py-0.5">
                    <span
                      className={`px-1 py-0.5 rounded text-xs ${getStatusBadge(indent.status)}`}
                    >
                      {indent.status === "Pending" ? "Issue - Pending" : indent.status}
                    </span>
                  </td>
                  <td className="px-1 py-0.5">
                    <TrimText text={indent.createdBy?.name || "-"} maxLen={12} />
                  </td>
                  <td className="px-1 py-0.5">
                    <div className="flex gap-1">
                      <button
                        onClick={() => fetchIndentDetail(indent._id)}
                        disabled={loadingDetail}
                        className="p-0.5 text-blue-500 hover:bg-blue-100 rounded cursor-pointer"
                        title="View Details"
                      >
                        <FaEye size={12} />
                      </button>
                      {(indent.status === "Pending" || indent.status === "Partially Issued") && (
                        <button
                          onClick={() => {
                            setCancellingIndent(indent);
                            setShowCancelDialog(true);
                          }}
                          className="p-0.5 text-red-500 hover:bg-red-100 rounded cursor-pointer"
                          title="Cancel Indent"
                        >
                          <FaBan size={12} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <TableNoData message="No indents found." />
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row gap-1 justify-between items-center p-2 border-t border-gray-200">
        <div className="text-xs text-gray-700">
          Showing {totalItems > 0 ? (page - 1) * ITEMS_PER_PAGE + 1 : 0} to{" "}
          {Math.min(page * ITEMS_PER_PAGE, totalItems)} of {totalItems} entries
        </div>
        {totalPages > 1 && (
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={totalPages}
            marginPagesDisplayed={2}
            pageRangeDisplayed={3}
            onPageChange={({ selected }) => setPage(selected + 1)}
            forcePage={Math.max(page - 1, 0)}
            containerClassName={"pagination flex flex-row items-center space-x-1 text-xs"}
            pageClassName={"px-2 py-0.5 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
            previousClassName={"px-2 py-0.5 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
            previousLinkClassName={"text-gray-700"}
            nextClassName={"px-2 py-0.5 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
            nextLinkClassName={"text-gray-700"}
            breakClassName={"px-2 py-0.5"}
            breakLinkClassName={"text-gray-700"}
            activeClassName={"bg-orange-600 text-white hover:bg-orange-700"}
            disabledClassName={"opacity-50 cursor-not-allowed"}
          />
        )}
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedIndent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div
            className="bg-white rounded-md p-3 max-h-[90vh] overflow-y-auto w-full max-w-4xl mx-4"
            style={{ scrollbarWidth: "thin" }}
          >
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-gray-800">
                Indent Details: {selectedIndent.indentNo}
              </h2>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedIndent(null);
                }}
                className="text-gray-600 hover:text-gray-700 cursor-pointer"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            {/* Indent Info */}
            <div className="grid grid-cols-4 gap-2 mb-3 p-2 bg-gray-50 rounded-sm border border-gray-200">
              <div>
                <p className="text-xs text-gray-500">Date</p>
                <p className="text-xs font-medium">{formatDate(selectedIndent.indentDate)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Purpose</p>
                <p className="text-xs font-medium">{selectedIndent.purpose || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Department</p>
                <p className="text-xs font-medium">{selectedIndent.department || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Status</p>
                <span className={`px-1 py-0.5 rounded text-xs ${getStatusBadge(selectedIndent.status)}`}>
                  {selectedIndent.status === "Pending" ? "Issue - Pending" : selectedIndent.status}
                </span>
              </div>
            </div>

            {/* Items Table */}
            <h3 className="text-xs font-semibold text-gray-700 mb-1">Items</h3>
            <div className="overflow-x-auto rounded-sm shadow-sm border border-gray-300 mb-3">
              <table className="min-w-full table-auto text-xs">
                <thead className="text-white bg-gray-700">
                  <tr>
                    {["#", "SKU Code", "Item Name", "UOM", "Indent Qty", "Issued Qty", "Pending Qty", "Current Stock"].map(
                      (header) => (
                        <th key={header} className="px-2 py-1 text-left font-normal">
                          {header}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {selectedIndent.items.map((item, index) => (
                    <tr
                      key={item._id || index}
                      className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100"
                    >
                      <td className="px-2 py-1">{index + 1}</td>
                      <td className="px-2 py-1 font-medium">{item.SKU_Code}</td>
                      <td className="px-2 py-1">
                        <TrimText text={item.itemName} maxLen={25} />
                      </td>
                      <td className="px-2 py-1">{item.conversionUom || item.uom}</td>
                      <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                        {item.indentQty?.toFixed(2)}
                      </td>
                      <td className="px-2 py-1 bg-green-50 text-green-600">
                        {item.issuedQty?.toFixed(2) || "0.00"}
                      </td>
                      <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                        {item.pendingQty?.toFixed(2) || "0.00"}
                      </td>
                      <td className="px-2 py-1 text-gray-600">
                        {item.currentPhysicalQty?.toFixed(2) || "0.00"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedIndent.remarks && (
              <div className="p-2 bg-gray-50 rounded-sm border border-gray-200 mb-3">
                <p className="text-xs text-gray-700">Remarks: <span className="text-red-600 ml-2"> {selectedIndent.remarks}</span></p>
              </div>
            )}

            {/* Issue Slips Section */}
            {issueSlips.length > 0 && (
              <div className="mb-3">
                <h3 className="text-xs font-semibold text-gray-700 mb-1">
                  Issue Slips ({issueSlips.length})
                </h3>
                <div className="space-y-2">
                  {issueSlips.map((slip) => (
                    <div
                      key={slip.issueSlipNo}
                      className="p-2 border border-gray-200 rounded-sm bg-gray-50"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <div>
                          <span className="text-xs font-medium text-red-600">
                            {slip.issueSlipNo}
                          </span>
                          <span className="text-xs text-gray-500 ml-2">
                            {formatDateTime(slip.issuedAt)}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDownloadIssueSlip(slip)}
                          disabled={downloadingSlip === slip.issueSlipNo}
                          className="px-2 py-0.5 text-xs bg-blue-600 text-white rounded-sm hover:bg-blue-700 flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                        >
                          <FaDownload size={10} />
                          {downloadingSlip === slip.issueSlipNo ? "..." : "PDF"}
                        </button>
                      </div>
                      <div className="text-xs text-gray-600">
                        <span>Issued To: <strong>{slip.issuedTo || "-"}</strong></span>
                        <span className="ml-3">
                          Items: <strong>{slip.items.length}</strong>
                        </span>
                        <span className="ml-3">
                          Total Qty:{" "}
                          <strong className="text-green-600">
                            {slip.items
                              .reduce((sum, item) => sum + (item.issuedQty || 0), 0)
                              .toFixed(2)}
                          </strong>
                        </span>
                      </div>
                      {slip.remarks && (
                        <p className="text-xs text-gray-500 mt-1">
                          Remarks: {slip.remarks}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedIndent(null);
                }}
                className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded-sm hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {showCancelDialog && cancellingIndent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-md p-3 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-gray-800">Cancel Indent</h2>
              <button
                onClick={() => {
                  setShowCancelDialog(false);
                  setCancellingIndent(null);
                }}
                className="text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <div className="mb-3">
              <div className="p-2 bg-red-50 border border-red-200 rounded-sm mb-2">
                <div className="flex items-start gap-2">
                  <HiExclamation className="text-red-600 mt-0.5" size={14} />
                  <div className="text-xs text-red-800">
                    <strong>Warning:</strong> This will cancel the indent and
                    release the allocated quantities back to inventory.
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-600">
                Are you sure you want to cancel indent{" "}
                <strong>{cancellingIndent.indentNo}</strong>?
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowCancelDialog(false);
                  setCancellingIndent(null);
                }}
                className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded-sm hover:bg-gray-300"
              >
                No, Keep It
              </button>
              <button
                onClick={handleCancelIndent}
                disabled={isCancelling}
                className="px-3 py-1 text-xs bg-red-600 text-white rounded-sm hover:bg-red-700 disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ConsumableIndentHistory;
