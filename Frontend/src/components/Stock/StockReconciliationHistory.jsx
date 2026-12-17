import React from "react";
import ReactPaginate from "react-paginate";
import { Calendar, CircleX, Download } from "lucide-react";
import GreenBadge from "../Universal/GreenBadge";
import TrimText from "../Universal/TrimText";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";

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

function StockReconciliationHistory({
  historyData,
  historyLoading,
  historyError,
  historyPage,
  setHistoryPage,
  historyTotalPages,
  historyTotalItems,
  itemsPerPage,
  historyFromDate,
  historyToDate,
  setHistoryFromDate,
  setHistoryToDate,
  onExportCsv,
  historyExporting,
}) {
  return (
    <div className="bg-white rounded-sm shadow-sm border border-gray-200 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-2 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1 rounded-md shadow-sm">
            <Calendar className="h-4 w-4 text-gray-400" />
            <input
              type="date"
              value={historyFromDate}
              onChange={(e) => setHistoryFromDate(e.target.value)}
              className="bg-transparent outline-none text-xs text-gray-700"
            />
          </div>
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1 rounded-md shadow-sm">
            <Calendar className="h-4 w-4 text-gray-400" />
            <input
              type="date"
              value={historyToDate}
              onChange={(e) => setHistoryToDate(e.target.value)}
              className="bg-transparent outline-none text-xs text-gray-700"
            />
          </div>
          {(historyFromDate || historyToDate) && (
            <button
              type="button"
              onClick={() => {
                setHistoryFromDate("");
                setHistoryToDate("");
              }}
              className="flex items-center justify-center gap-1 px-3 py-1 text-xs rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
            >
              <CircleX className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onExportCsv}
          disabled={historyExporting}
          className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs rounded-md bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          <Download className="h-4 w-4" />
          {historyExporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>
      <div className="max-h-[calc(100vh-180px)] overflow-x-auto overflow-y-auto scrollbar-thin">
        <table className="w-full table-fixed">
          <thead className="bg-gray-300 text-gray-800 font-semibold text-xs border-b border-gray-200 sticky top-0 z-30">
            <tr>
              <th className="p-1 text-left font-semibold w-10">#</th>
              <th className="p-1 text-left font-semibold w-20">SKU</th>
              <th className="p-1 text-left font-semibold w-32">Item Name</th>
              <th className="p-1 text-left font-semibold w-12">Type</th>
              <th className="p-1 text-left font-semibold w-18">Recon.</th>
              <th className="p-1 text-left font-semibold w-16">Open Qty</th>
              <th className="p-1 text-left font-semibold w-20">Open Date</th>
              <th className="p-1 text-left font-semibold w-16">Damaged</th>
              <th className="p-1 text-left font-semibold w-16">Lost</th>
              <th className="p-1 text-left font-semibold w-16">Rejected</th>
              <th className="p-1 text-left font-semibold w-18">Prev Phy</th>
              <th className="p-1 text-left font-semibold w-18">New Phy</th>
              <th className="p-1 text-left font-semibold w-16">Status</th>
              <th className="p-1 text-left font-semibold w-24">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {historyLoading ? (
              <TableLoader />
            ) : historyError ? (
              <TableError error={historyError} />
            ) : historyData.length > 0 ? (
              historyData.map((item, index) => (
                <tr
                  key={item._id}
                  className="hover:bg-gray-50 divide-x divide-gray-200 transition-colors text-xs"
                >
                  <td className="px-1 py-0.5">
                    {(historyPage - 1) * itemsPerPage + index + 1}
                  </td>
                  <td className="px-1 py-0.5">{item.SKU_Code}</td>
                  <td className="px-1 py-0.5">
                    <TrimText text={item.itemName} maxLen={20} />
                  </td>
                  <td className="px-1 py-0.5">{item.type}</td>
                  <td className="px-1 py-0.5">
                    <span className={`px-1 py-0.5 rounded text-xs ${
                      item.reconciliationType === 'Opening' 
                        ? 'bg-blue-100 text-blue-700'
                        : item.reconciliationType === 'Damaged'
                        ? 'bg-red-100 text-red-700'
                        : item.reconciliationType === 'Lost'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {item.reconciliationType}
                    </span>
                  </td>
                  <td className="px-1 py-0.5 text-blue-600 font-medium">
                    {item.openingQty ? Number(item.openingQty).toFixed(2) : "-"}
                  </td>
                  <td className="px-1 py-0.5">{formatDate(item.openingDate)}</td>
                  <td className="px-1 py-0.5 text-red-500">
                    {item.damagedQty ? Number(item.damagedQty).toFixed(2) : "-"}
                  </td>
                  <td className="px-1 py-0.5 text-orange-500">
                    {item.lostQty ? Number(item.lostQty).toFixed(2) : "-"}
                  </td>
                  <td className="px-1 py-0.5 text-red-600">
                    {item.rejectedQty ? Number(item.rejectedQty).toFixed(2) : "-"}
                  </td>
                  <td className="px-1 py-0.5 text-gray-600">
                    {Number(item.previousPhysicalQty).toFixed(2)}
                  </td>
                  <td className="px-1 py-0.5 text-green-600 font-medium">
                    {Number(item.newPhysicalQty).toFixed(2)}
                  </td>
                  <td className="px-1 py-0.5">
                    <GreenBadge label={item.status} />
                  </td>
                  <td className="px-1 py-0.5 whitespace-nowrap">
                    {formatDateTime(item.createdAt)}
                  </td>
                </tr>
              ))
            ) : (
              <TableNoData message="No reconciliation records found." />
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row gap-1 justify-between items-center p-2 border-t border-gray-200">
        <div className="text-xs text-gray-700">
          Showing {historyTotalItems > 0 ? (historyPage - 1) * itemsPerPage + 1 : 0} to{" "}
          {Math.min(historyPage * itemsPerPage, historyTotalItems)} of {historyTotalItems} entries
        </div>
        {historyTotalPages > 1 && (
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={historyTotalPages}
            onPageChange={({ selected }) => setHistoryPage(selected + 1)}
            forcePage={Math.max(historyPage - 1, 0)}
          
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
        )}
      </div>
    </div>
  );
}

export default StockReconciliationHistory;
