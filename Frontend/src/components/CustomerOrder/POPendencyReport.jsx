import React, { useState, useMemo, useEffect, useCallback } from "react";
import ReactPaginate from "react-paginate";
import {
  Search,
  Calendar,
  FileText,
  Pencil,
  CircleX,
  ChevronDown,
  ChevronUp,
  SquareArrowOutUpRight,
  PauseCircle,
  Package,
  ListFilter,
  ShoppingCart,
  Layers,
  Box,
  Loader2
} from "lucide-react";
import StatCard from "../Universal/StatCard";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import { useNavigate } from "react-router-dom";
import { MdOutlinePendingActions } from "react-icons/md";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import axios from "axios";
import getProdStatusStyles from "../Universal/getProdStatusStyles";
import formatPOType from "../Universal/formatPOType";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import useServerPagination from "../../hooks/useServerPagination";
import TrimText from "../Universal/TrimText";

function POPendencyReport() {
  const navigate = useNavigate();
  const { backendUrl } = useTheme();
  const [expandedRows, setExpandedRows] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [navigatingId, setNavigatingId] = useState(null);

  // Fetch function for server-side pagination
  const fetchPendencyData = useCallback(async (params) => {
    const queryParams = new URLSearchParams();
    
    // Add pagination params
    queryParams.append('page', params.page || 1);
    queryParams.append('limit', params.limit || 30);
    
    // Add search and filter params
    if (params.searchQuery) queryParams.append('searchQuery', params.searchQuery);
    if (params.dateFrom) queryParams.append('dateFrom', params.dateFrom);
    if (params.dateTo) queryParams.append('dateTo', params.dateTo);
    if (params.selectedMonth !== undefined && params.selectedMonth !== '') {
      queryParams.append('selectedMonth', params.selectedMonth);
    }
    if (params.poType) queryParams.append('poType', params.poType);
    
    // Add sorting params
    queryParams.append('sortField', params.sortField || 'lastDeliveryDate');
    queryParams.append('sortOrder', params.sortOrder || 'asc');

    const response = await axios.get(
      `${backendUrl}/api/purchaseOrders/pendency?${queryParams}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        signal: params.signal
      }
    );

    return response.data;
  }, [backendUrl]);

  // Use server pagination hook
  const {
    data: poPendencyData,
    loading: isLoading,
    error,
    meta,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    filters,
    searchQuery,
    handlePageChange,
    updateFilters,
    updateSearchQuery,
    resetPagination,
    preloadedPages,
    preloadingPages
  } = useServerPagination({
    fetchData: fetchPendencyData,
    initialFilters: {
      dateFrom: '',
      dateTo: '',
      selectedMonth: '',
      poType: ''
    },
    itemsPerPage: 30,
    preloadPages: 2,
    debounceMs: 500
  });


  const months = [
    { value: 0, label: "January" },
    { value: 1, label: "February" },
    { value: 2, label: "March" },
    { value: 3, label: "April" },
    { value: 4, label: "May" },
    { value: 5, label: "June" },
    { value: 6, label: "July" },
    { value: 7, label: "August" },
    { value: 8, label: "September" },
    { value: 9, label: "October" },
    { value: 10, label: "November" },
    { value: 11, label: "December" },
  ];

  const toggleRow = (id) => {
    setExpandedRows((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const buildPlanningUrl = (item) => {
    const itemObjectId = item.itemId?._id || item.itemId || "";
    const params = new URLSearchParams();
    if (item.lineItemId) params.set("lineItemId", item.lineItemId);
    if (item.releaseOrderId) params.set("releaseOrderId", item.releaseOrderId);
    return `/production-planning/${item.poId}/${itemObjectId}${params.toString() ? `?${params.toString()}` : ""}`;
  };

  // Check if order was created today
  const isCreatedToday = (createdAt) => {
    if (!createdAt) return false;
    const today = new Date();
    const createdDate = new Date(createdAt);
    return (
      today.getFullYear() === createdDate.getFullYear() &&
      today.getMonth() === createdDate.getMonth() &&
      today.getDate() === createdDate.getDate()
    );
  };

  // Handle month selection
  const handleMonthChange = useCallback((monthValue) => {
    if (monthValue !== "") {
      updateFilters({
        dateFrom: '', // Clear manual date inputs
        dateTo: '',   // Clear manual date inputs
        selectedMonth: monthValue
      });
    } else {
      updateFilters({
        dateFrom: '',
        dateTo: '',
        selectedMonth: ''
      });
    }
  }, [updateFilters]);

  // Handle date range changes
  const handleDateChange = useCallback((dateType, value) => {
    const newFilters = { [dateType]: value };
    
    // Clear month selection when manually setting dates
    if (value !== '') {
      newFilters.selectedMonth = '';
    }
    
    updateFilters(newFilters);
  }, [updateFilters]);

  // Handle search change
  const handleSearchChange = useCallback((value) => {
    updateSearchQuery(value);
  }, [updateSearchQuery]);

  // Reset all filters
  const resetFilters = useCallback(() => {
    updateFilters({
      dateFrom: '',
      dateTo: '',
      selectedMonth: '',
      poType: ''
    });
    updateSearchQuery('');
    resetPagination();
  }, [updateFilters, updateSearchQuery, resetPagination]);

  const cpoStats = useMemo(() => {
    if (meta?.summary) {
      return {
        single: meta.summary.single || 0,
        scatter: meta.summary.scatter || 0,
        rc: meta.summary.rc || 0,
        pendingQty: meta.summary.totalPendingQty || 0,
      };
    }

    let single = 0;
    let scatter = 0;
    let rc = 0;
    let pendingQty = 0;

    (poPendencyData || []).forEach(d => {
      if (d.poType === 'single-po') single++;
      if (d.poType === 'scatter-po') scatter++;
      if (d.poType === 'rc-po') rc++;
      pendingQty += d.pendingQty || 0;
    });

    return { single, scatter, rc, pendingQty };
  }, [poPendencyData, meta]);

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      <div className="flex flex-wrap items-center gap-3 mb-2 relative w-full">
        {/* Title */}
        <div className="flex items-center justify-between w-full sm:w-auto shrink-0">
          <h1 className="text-xl font-semibold text-red-600 flex items-center gap-2">
            <MdOutlinePendingActions size={20} />
            <RedTextBadge label="Customer Order Pendency Report" />
          </h1>
          <FaFilter
            size={18}
            className="block sm:hidden cursor-pointer text-gray-500"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* Filters and Buttons */}
        <div
          className={`flex-1 flex flex-col xl:flex-row items-center gap-2 min-w-max ${
            showFilters ? "flex" : "hidden sm:flex"
          }`}
        >
          <div className="flex-1 flex items-center gap-2 bg-white border border-gray-200 w-full px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition duration-200">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by POR No., Customer, Item Code, or Item Name..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400 text-[11px]"
            />
            {searchQuery && (
              <CircleX
                className="h-3.5 w-3.5 cursor-pointer text-gray-400 hover:text-gray-600 shrink-0"
                onClick={() => handleSearchChange('')}
              />
            )}
          </div>
          
          <div className="flex items-center gap-1.5 shrink-0 w-full xl:w-auto overflow-x-auto no-scrollbar pb-1 xl:pb-0">
            <div className="flex items-center gap-2 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition duration-200 shrink-0">
              <FileText className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <select
                value={filters.poType}
                onChange={(e) => updateFilters({ poType: e.target.value })}
                className="bg-transparent outline-none text-gray-700 text-[11px] w-20 sm:w-24"
                title="Filter by PO Type"
              >
                <option value="">All Types</option>
                <option value="single-po">Single PO</option>
                <option value="scatter-po">Scatter PO</option>
                <option value="rc-po">RC PO</option>
              </select>
              {filters.poType && (
                <CircleX
                  className="h-3.5 w-3.5 cursor-pointer text-gray-400 hover:text-gray-600 shrink-0"
                  onClick={() => updateFilters({ poType: '' })}
                  title="Clear PO type filter"
                />
              )}
            </div>
            <div className="flex items-center gap-2 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition duration-200 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <select
                value={filters.selectedMonth}
                onChange={(e) => handleMonthChange(e.target.value)}
                className="bg-transparent outline-none text-gray-700 text-[11px] w-24 sm:w-28"
                title="Filter by Last Delivery Date - Month Range"
              >
                <option value="" disabled>Select Month</option>
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
              {filters.selectedMonth && (
                <CircleX
                  className="h-3.5 w-3.5 cursor-pointer text-gray-400 hover:text-gray-600 shrink-0"
                  onClick={() => handleMonthChange('')}
                  title="Clear month filter"
                />
              )}
            </div>
            <div className="flex items-center gap-2 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition duration-200 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleDateChange('dateFrom', e.target.value)}
                placeholder="From Date"
                className="bg-transparent outline-none text-gray-700 placeholder-gray-400 text-[11px] w-24 sm:w-28"
                title="Filter by Last Delivery Date - From"
              />
            </div>
            <div className="flex items-center gap-2 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition duration-200 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleDateChange('dateTo', e.target.value)}
                placeholder="To Date"
                className="bg-transparent outline-none text-gray-700 placeholder-gray-400 text-[11px] w-24 sm:w-28"
                title="Filter by Last Delivery Date - To"
              />
            </div>
            
            {/* Clear All Filters Button */}
            {(searchQuery || filters.dateFrom || filters.dateTo || filters.selectedMonth || filters.poType) && (
              <button
                onClick={resetFilters}
                className="flex items-center justify-center gap-1 px-3 h-[30px] bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-all duration-200 text-[11px] font-medium whitespace-nowrap shrink-0"
                title="Clear all filters"
              >
                <CircleX size={14} />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="stat-cards-row">
        <StatCard
          icon={<ListFilter size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Total Results" value={totalItems}
          sub="Matching filters" accent="border-blue-400"
        />
        <StatCard
          icon={<Package size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="Pending Qty" value={cpoStats.pendingQty}
          sub="Items awaiting production" accent="border-orange-400"
        />
        <StatCard
          icon={<ShoppingCart size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Single POs" value={cpoStats.single}
          sub="Standard orders" accent="border-green-400"
        />
        <StatCard
          icon={<Layers size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="Scatter POs" value={cpoStats.scatter}
          sub="Scattered deliveries" accent="border-purple-400"
        />
        <StatCard
          icon={<Box size={16} />}
          iconBg="bg-indigo-50" iconColor="text-indigo-600"
          label="RC POs" value={cpoStats.rc}
          sub="Rate contracts" accent="border-indigo-400"
        />
      </div>

      <div
        className="overflow-x-auto max-h-[40rem] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto text-sm whitespace-nowrap">
          <thead className="sticky top-0 z-5 bg-gray-200 text-gray-800 text-xs font-semibold">
            <tr>
              <th className="p-2 text-left font-semibold">#</th>
              <th className="p-2 text-left font-semibold">POR No.</th>
              <th className="p-2 text-left font-semibold">PO Type</th>
              <th className="p-2 text-left font-semibold">Customer</th>
              <th className="p-2 text-left font-semibold">Item Code</th>
              <th className="p-2 text-left font-semibold">Item Name</th>
              <th className="p-2 text-left font-semibold">Last Del. Date</th>
              <th className="p-2 text-left font-semibold">Schedule Qty</th>
              <th className="p-2 text-left font-semibold">Delivered Qty</th>
              <th className="p-2 text-left font-semibold">In Prod.</th>
              <th className="p-2 text-left font-semibold">Allocated Qty</th>
              <th className="p-2 text-left font-semibold">Pending Qty</th>
              <th className="p-2 text-left font-semibold">Plan Prod.</th>
              {/* <th className="p-2 text-left font-semibold">View PO</th> */}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableLoader />
            ) : error && error !== 'canceled' ? (
              <TableError message={error} />
            ) : poPendencyData && poPendencyData.length > 0 ? (
              poPendencyData.map((item, index) => (
                <React.Fragment key={item._id}>
                  <tr
                    className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200 cursor-pointer"
                    onClick={() => toggleRow(item._id)}
                  >
                    <td className="px-2 py-1">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex items-center gap-2">
                        {item.porNo}
                        {/* {isCreatedToday(item.createdAt) && (
                          <span className="px-2 py-0.5 text-[10px] bg-green-100 text-green-700 rounded-md font-semibold">
                            NEW
                          </span>
                        )} */}
                      </div>
                    </td>
                    <td className="px-2 py-1">{formatPOType(item.typeOfPO)}</td>
                    <td className="px-2 py-1"><TrimText text={item.customer || "N/A"} /></td>
                    <td className="px-2 py-1">{item.itemCode || "N/A"}</td>
                    <td className="px-2 py-1"><TrimText text={item.itemName || "N/A"} /></td>
                    <td className="px-2 py-1">
                      {formatDateOnly(item.lastDeliveryDate)}
                    </td>
                    <td className="px-2 py-1 text-purple-600">{item.scheduleQty}</td>
                    <td className="px-2 py-1 text-green-600">
                      {item.deliveredQty != null ? (Number(item.deliveredQty) % 1 === 0 ? Number(item.deliveredQty) : Number(item.deliveredQty).toFixed(4)) : 0}
                    </td>
                    <td className="px-2 py-1 text-yellow-600">{item.productionQty || 0}</td>
                    <td className="px-2 py-1 text-blue-600">{item.allocatedQty || 0}</td>
                    <td className="px-2 py-1 text-red-600">
                      {item.pendingQty || 0}
                    </td>
                    <td className="px-2 py-1">
                      {(() => {
                        const hasOnHoldProduction = item.productionData?.some(
                          (prod) => prod.status === 'On Hold'
                        );
                        return (
                          <div className="flex items-center gap-2">
                            {/* Plan Production Button - always visible */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setNavigatingId(item._id);
                                setTimeout(() => {
                                  navigate(buildPlanningUrl(item));
                                }, 150);
                              }}
                              disabled={navigatingId === item._id}
                              className={`text-blue-600 hover:text-blue-800 rounded-full hover:bg-blue-50 transition-all duration-200 ${navigatingId === item._id ? 'opacity-70 cursor-wait' : ''}`}
                              title="Plan production"
                            >
                              {navigatingId === item._id ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Pencil size={14} />
                              )}
                            </button>
                            
                            {/* On Hold Indicator */}
                            {hasOnHoldProduction && (
                              <span 
                                className="flex items-center gap-1 text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-medium"
                                title="One or more productions are on hold"
                              >
                                <PauseCircle size={10} />
                                Hold
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    {/* <td className="px-2 py-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          alert("View PO functionality to be implemented");
                        }}
                        className="text-red-600 hover:text-red-800 rounded-full hover:bg-red-50 transition-all duration-200"
                      >
                        <FileText size={14} />
                      </button>
                    </td> */}
                  </tr>
                  {expandedRows[item._id] &&
                    Array.isArray(item.productionData) &&
                    item.productionData.length > 0 && (
                      <tr className="">
                        <td
                          colSpan="14"
                          className="p-0 border-t border-red-200"
                        >
                          <div className="p-2 border-r border-l border-b border-red-400 rounded-md rounded-tl-none rounded-tr-none">
                            <div className="border border-gray-300 rounded-md overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead className="bg-gray-200 border-b border-gray-300 text-gray-800">
                                  <tr>
                                    <th className="px-2 py-1 text-left font-normal">
                                      #
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Prod ID
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Created At
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Prod Qty
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Start Date
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      End Date
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Insp. Date
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Disp. Date
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Exp. Del. Date
                                    </th>
                                    <th className="px-2 py-1 text-left font-normal">
                                      Status
                                    </th>
                                    <th className="px-2 py-1 text-center font-normal">
                                      Details
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.productionData.map((prod, i) => (
                                    <tr
                                      key={prod._id}
                                      className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 hover:bg-gray-50 transition-all duration-200"
                                    >
                                      <td className="px-2 py-1">{i + 1}</td>
                                      <td className="px-2 py-1 text-red-500 font-medium">
                                        #{prod.productionId}
                                      </td>
                                      <td className="px-2 py-1">
                                        {formatDateWithTime(prod.createdAt)}
                                      </td>
                                      <td className="px-2 py-1">
                                        {prod.productionQty}
                                      </td>
                                      <td className="px-2 py-1">
                                        {formatDateOnly(prod.startDate)}
                                      </td>
                                      <td className="px-2 py-1">
                                        {formatDateOnly(prod.endDate)}
                                      </td>
                                      <td className="px-2 py-1">
                                        {formatDateOnly(prod.inspectionDate)}
                                      </td>
                                      <td className="px-2 py-1">
                                        {formatDateOnly(prod.dispatchDate)}
                                      </td>
                                      <td className="px-2 py-1">
                                        {formatDateOnly(
                                          prod.expectedDeliveryDate
                                        )}
                                      </td>
                                      <td className="px-2 py-0.5">
                                        <span
                                          className={`px-2 py-0.5 text-[10px] rounded text-xs font-medium ${getProdStatusStyles(
                                            prod.status
                                          )}`}
                                        >
                                          {prod.status}
                                        </span>
                                      </td>
                                      <td className="px-2 py-1">
                                        <button
                                          onClick={() =>
                                            navigate(
                                              `/production-details/${item.poId}/${prod._id}`
                                            )
                                          }
                                          className="text-green-600 flex items-center w-full justify-center hover:text-green-800 rounded-full hover:bg-green-50 transition-all duration-200"
                                        >
                                          <SquareArrowOutUpRight size={14} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                </React.Fragment>
              ))
            ) : (
              <TableNoData message="No pending POs found for the selected criteria." />
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700 order-1 sm:order-[0]">
          Showing {totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
          {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
          {preloadedPages.length > 0 && (
            <span className="ml-2 text-green-600">
              (Preloaded: {preloadedPages.join(', ')})
            </span>
          )}
          {preloadingPages.length > 0 && (
            <span className="ml-2 text-blue-600">
              (Loading: {preloadingPages.join(', ')})
            </span>
          )}
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={totalPages}
          onPageChange={({ selected }) => {
            const newPage = selected + 1;
            if (newPage !== currentPage) {
              handlePageChange(newPage);
            }
          }}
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
}

export default POPendencyReport;
