import React, { useState, useCallback } from "react";
import axios from "axios";
import ReactPaginate from "react-paginate";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Search, FileText, ListFilter, Package, IndianRupee, ShoppingCart, X, Download, Loader2 } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import StatCard from "../Universal/StatCard";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import useServerPagination from "../../hooks/useServerPagination";
import { useLocation } from "react-router-dom";

function POPendencyReport() {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialDelayedStatus = queryParams.get("delayedStatus") || "";

  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const fetchPendencyData = useCallback(
    async (params) => {
      const response = await axios.get(`${backendUrl}/api/inventory/purchase-orders/pendency-report`, {
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          searchQuery: params.searchQuery || "",
          fromDate: params.fromDate || "",
          toDate: params.toDate || "",
          delayedStatus: params.delayedStatus || "",
        },
        headers: { Authorization: `Bearer ${token}` },
        signal: params.signal,
      });
      return response.data;
    },
    [backendUrl, token]
  );

  const {
    data: filteredData,
    loading,
    error: paginationError,
    meta,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    searchQuery,
    filters,
    handlePageChange,
    updateSearchQuery,
    updateFilters,
  } = useServerPagination({
    fetchData: fetchPendencyData,
    initialFilters: { fromDate: "", toDate: "", delayedStatus: initialDelayedStatus },
    itemsPerPage: 25,
    preloadPages: 1,
    debounceMs: 300,
  });

  React.useEffect(() => {
    setError(paginationError || "");
    if (paginationError) {
      toast.error(paginationError);
    }
  }, [paginationError]);

  const handleExportCsv = useCallback(async () => {
    try {
      setExporting(true);
      const response = await axios.get(`${backendUrl}/api/inventory/purchase-orders/pendency-report`, {
        params: {
          searchQuery: searchQuery || "",
          fromDate: filters.fromDate || "",
          toDate: filters.toDate || "",
          delayedStatus: filters.delayedStatus || "",
          export: "csv",
        },
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const today = new Date().toISOString().split("T")[0];
      link.href = downloadUrl;
      link.download = `po_pendency_report_${today}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      toast.success("PO pendency report exported successfully.");
    } catch (exportError) {
      console.error("Error exporting PO pendency report:", exportError);
      toast.error("Failed to export PO pendency report.");
    } finally {
      setExporting(false);
    }
  }, [backendUrl, filters.delayedStatus, filters.fromDate, filters.toDate, searchQuery, token]);

  const poStats = React.useMemo(() => {
    if (meta?.summary) {
      return {
        pendingQty: meta.summary.pendingQty || 0,
        pendingAmt: meta.summary.pendingAmt || 0,
        receivedAmt: meta.summary.receivedAmt || 0,
        poQty: meta.summary.poQty || 0,
      };
    }

    let pendingQty = 0;
    let pendingAmt = 0;
    let receivedAmt = 0;
    let poQty = 0;

    (filteredData || []).forEach(d => {
      pendingQty += (d.pendingQty || d.balQty || 0); // "Bal Qty"
      pendingAmt += (d.pendingAmount || 0);
      receivedAmt += (d.receivedAmount || 0);
      poQty += (d.poQty || 0);
    });

    return { pendingQty, pendingAmt, receivedAmt, poQty };
  }, [filteredData, meta]);

  return (
    <div className="p-4">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <FileText size={20} />
            <RedTextBadge label="Pending Deliveries" />
          </h1>
        </div>

        <div className="w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm transition-all duration-200 flex">
          
          {/* Date Range Filter */}
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg shadow-sm px-2 py-1.5 focus-within:ring-2 focus-within:ring-blue-500 transition-all">
            <input
              type="date"
              value={filters.fromDate || ""}
              onChange={(e) => updateFilters({ fromDate: e.target.value })}
              className="bg-transparent outline-none text-xs text-gray-700 w-full sm:w-auto"
            />
            <span className="text-gray-400 text-xs">to</span>
            <input
              type="date"
              value={filters.toDate || ""}
              onChange={(e) => updateFilters({ toDate: e.target.value })}
              className="bg-transparent outline-none text-xs text-gray-700 w-full sm:w-auto"
            />
          </div>

          {/* PO Delayed Status Filter */}
          <select
            value={filters.delayedStatus || ""}
            onChange={(e) => updateFilters({ delayedStatus: e.target.value })}
            className="bg-gray-50 border border-gray-200 text-gray-700 text-xs rounded-lg shadow-sm px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all min-w-[120px]"
          >
            <option value="">All Status</option>
            <option value="Delayed">Delayed</option>
            <option value="On Time">On Time</option>
          </select>

          {/* Clear Filters Button */}
          {(filters.fromDate || filters.toDate || filters.delayedStatus) && (
            <button
              onClick={() => updateFilters({ fromDate: "", toDate: "", delayedStatus: "" })}
              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all flex items-center justify-center bg-gray-50 border border-gray-200 shadow-sm"
              title="Clear filters"
            >
              <X size={16} />
            </button>
          )}

          {/* Search Bar */}
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by PO No, Supplier Name, SKU Code, or Item"
              value={searchQuery}
              onChange={(e) => updateSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>

          <button
            onClick={handleExportCsv}
            disabled={exporting}
            className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-green-600 hover:bg-green-700 shadow-sm transition-all min-w-[110px] ${exporting ? "opacity-70 cursor-not-allowed" : ""}`}
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      <div className="stat-cards-row">
        <StatCard
          icon={<ListFilter size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Total Results" value={totalItems}
          sub="Matching items" accent="border-blue-400"
        />
        <StatCard
          icon={<ShoppingCart size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="Total PO Qty" value={poStats.poQty}
          sub="Ordered quantity" accent="border-purple-400"
        />
        <StatCard
          icon={<Package size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="Bal Qty" value={poStats.pendingQty}
          sub="Pending receipt" accent="border-orange-400"
        />
        <StatCard
          icon={<IndianRupee size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Received Amt" 
          value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(poStats.receivedAmt)}
          sub="Inwarded value" accent="border-green-400"
        />
        <StatCard
          icon={<IndianRupee size={16} />}
          iconBg="bg-red-50" iconColor="text-red-500"
          label="Pending Amt" 
          value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(poStats.pendingAmt)}
          sub="Awaiting value" accent="border-red-400"
        />
      </div>

      <div
        className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse text-sm whitespace-nowrap">
          <thead className="sticky top-0 z-30 bg-gray-200 text-nowrap text-xs text-left text-gray-800">
            <tr>
              {[
                "#",
                "PO No",
                "Supplier Name",
                "SKU Code",
                "Item",
                "Po Qty",
                "Inward Qty",
                "Bal Qty",
                "Rate",
                "Received Amount",
                "Pending Amount",
                "Ex Delivery Date",
              ].map((header) => (
                <th key={header} className="p-2 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : !filteredData || filteredData.length === 0 ? (
              <TableNoData message="No pending items found." />
            ) : (
              filteredData.map((row, index) => (
                <tr
                  key={`${row.poNo}-${row.item}-${index}`}
                  className="text-xs border border-b divide-x divide-gray-200 text-gray-700 border-gray-200 hover:bg-red-50"
                >
                  <td className="px-2 py-1">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                  <td className="px-2 py-1 font-medium">{row.poNo}</td>
                  <td className="px-2 py-1">{row.supplierName}</td>
                  <td className="px-2 py-1 font-bold text-gray-800">{row.SKU_Code || '-'}</td>
                  <td className="px-2 py-1">{row.item}</td>
                  <td className="px-2 py-1 text-blue-600 font-medium">{(row.poQty).toFixed(2)}</td>
                  <td className="px-2 py-1 text-green-600 font-medium">{row.inwardQty}</td>
                  <td className="px-2 py-1 text-red-600 font-bold">{row.balQty}</td>
                  <td className="px-2 py-1">₹{(row.rate || 0).toFixed(2)}</td>
                  <td className="px-2 py-1 text-green-600 font-medium">₹{(row.inwardedAmount || 0).toFixed(2)}</td>
                  <td className="px-2 py-1 text-red-600 font-bold">₹{(row.pendingAmount || 0).toFixed(2)}</td>
                  <td className="px-2 py-1 text-nowrap">{row.exDeliveryDate}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700">
          Showing {totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
          {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={totalPages}
          onPageChange={({ selected }) => handlePageChange(selected + 1)}
          forcePage={Math.max(currentPage - 1, 0)}
        
          marginPagesDisplayed={2}
          pageRangeDisplayed={5}

          containerClassName={"pagination flex flex-row items-center space-x-2 text-xs"}
          pageClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          previousClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          previousLinkClassName={"text-gray-700"}
          nextClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          nextLinkClassName={"text-gray-700"}
          breakClassName={"px-3 py-1"}
          breakLinkClassName={"text-gray-700"}
          activeClassName={"bg-orange-600 text-white hover:bg-orange-700"}
          disabledClassName={"opacity-50 cursor-not-allowed"}
        />
      </div>
      <ToastContainer />
    </div>
  );
}

export default POPendencyReport;

