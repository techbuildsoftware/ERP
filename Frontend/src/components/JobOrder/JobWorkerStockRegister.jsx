import React, { useMemo, useCallback, useEffect, useState } from "react";
import ReactPaginate from "react-paginate";
import { Search, Calendar, CircleX, FileText } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { FaWarehouse, FaFilter } from "react-icons/fa"; // Added FaFilter import
import { formatDateWithTime } from "../Universal/formatDate";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import useServerPagination from "../../hooks/useServerPagination";

const JobWorkerStockRegister = () => {
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle
  const { backendUrl } = useTheme();
  const fetchStockData = useCallback(async (params) => {
    const token = localStorage.getItem("token");
    const response = await axios.get(`${backendUrl}/api/job-orders`, {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        page: params.page || 1,
        limit: params.limit || 30,
        searchQuery: params.searchQuery || "",
        dateFrom: params.dateFrom || "",
        dateTo: params.dateTo || "",
      },
      signal: params.signal,
    });
    return response.data;
  }, [backendUrl]);

  const {
    data: stockData,
    loading: isLoading,
    error,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    filters,
    searchQuery,
    handlePageChange,
    updateFilters,
    updateSearchQuery,
  } = useServerPagination({
    fetchData: fetchStockData,
    initialFilters: {
      dateFrom: "",
      dateTo: "",
    },
    itemsPerPage: 30,
    preloadPages: 1,
    debounceMs: 300,
  });

  const currentItems = useMemo(() => stockData, [stockData]);

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FaWarehouse size={20} />
            <RedTextBadge label="Job Worker Stock Register" />
          </h1>
          <FaFilter
            size={18}
            className="block lg:hidden cursor-pointer"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        <div
          className={`w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm transition-all duration-200 ${
            showFilters ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Job Order No..."
              value={searchQuery}
              onChange={(e) => {
                updateSearchQuery(e.target.value);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={filters.dateFrom || ""}
                onChange={(e) => {
                  updateFilters({ dateFrom: e.target.value });
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={filters.dateTo || ""}
                onChange={(e) => {
                  updateFilters({ dateTo: e.target.value });
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-30 shadow-sm">
            <tr>
              <th className="p-2 text-left font-semibold">#</th>
              <th className="p-2 text-left font-semibold" title="Job Order No">
                J. O. No.
              </th>
              <th className="p-2 text-left font-semibold" title="Production ID">
                Prod. ID
              </th>
              <th className="p-2 text-left font-semibold" title="PO Number">
                PO No.
              </th>
              <th className="p-2 text-left font-semibold">Vendor</th>
              <th className="p-2 text-left font-semibold">Item Code</th>
              <th className="p-2 text-left font-semibold">Item Name</th>
              <th
                className="p-2 text-left font-semibold"
                title="Job Allocated Qty"
              >
                Alc. Qty
              </th>
              <th
                className="p-2 text-left font-semibold"
                title="Total Issued Qty"
              >
                Isud. Qty
              </th>
              <th className="p-2 text-left font-semibold" title="Excess Issued">
                Excess
              </th>
              <th
                className="p-2 text-left font-semibold"
                title="Consumed Till Date"
              >
                Cons. Till Date.
              </th>
              <th
                className="p-2 text-left font-semibold"
                title="Physical Qty with Job Worker"
              >
                Phy. Qty.
              </th>
              <th className="p-2 text-left font-semibold" title="Lost / Damaged">
                L./ D.
              </th>
              <th
                className="p-2 text-left font-semibold"
                title="Process Loss Qty"
              >
                P. L. Qty
              </th>
              <th
                className="p-2 text-left font-semibold"
                title="Returned Balance Qty"
              >
                Ret. Bal. Qty.
              </th>
              <th className="p-2 text-left font-semibold" title="Job Work Stock">
                J. W. Stk.
              </th>
              <th className="p-2 text-left font-semibold">Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : currentItems.length === 0 ? (
              <TableNoData message="No stock records found for the selected criteria." />
            ) : (
              currentItems.map((item, index) => (
                <tr
                  key={index}
                  className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200"
                >
                  <td className="px-2 py-1">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </td>
                  <td className="px-2 py-1">{item.jobOrderNo}</td>
                  <td className="px-2 py-1 text-blue-600 font-medium">{item.productionId || "-"}</td>
                  <td className="px-2 py-1 text-purple-600 font-medium">{item.poNumber || "-"}</td>
                  <td className="px-2 py-1">{item.vendorName}</td>
                  <td className="px-2 py-1">{item.itemCode}</td>
                  <td className="px-2 py-1">{item.itemName}</td>
                  <td className="px-2 py-1">{item.jobQtyAllocated}</td>
                  <td className="px-2 py-1">{item.totalQtyIssued}</td>
                  <td className="px-2 py-1">{item.excessQty}</td>
                  <td className="px-2 py-1">{item.consumedTillDate}</td>
                  <td className="px-2 py-1">{item.physicalQtyWithJobWorker}</td>
                  <td className="px-2 py-1">{item.lostDamaged}</td>
                  <td className="px-2 py-1">{item.processLossQty}</td>
                  <td className="px-2 py-1">{item.returnedBalanceQty}</td>
                  <td className="px-2 py-1">{item.jobWorkStock}</td>
                  <td className="px-2 py-1 text-nowrap">
                    {formatDateWithTime(item.lastUpdated)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <div>
          Showing{" "}
          {totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to{" "}
          {Math.min(currentPage * itemsPerPage, totalItems)} of{" "}
          {totalItems} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={totalPages}
          onPageChange={({ selected }) => handlePageChange(selected + 1)}
          forcePage={currentPage - 1}
        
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
    </div>
  );
};

export default JobWorkerStockRegister;
