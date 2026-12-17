import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import ReactPaginate from "react-paginate";
import { Search, Calendar, CircleX, SquareArrowOutUpRight, ClipboardList, CheckCircle, Clock, AlertTriangle, Package } from "lucide-react";
import StatCard from "../Universal/StatCard";
import axios from "axios";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { Factory } from "lucide-react";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import getProdStatusStyles from "../Universal/getProdStatusStyles";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import { canAccessRoute } from "../../utils/rolePermissions";

const ProductionList = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [productionList, setProductionList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const itemsPerPage = 100;
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");
  const canEditProductionList = canAccessRoute(
    userRole,
    "/production-details/:productionPlanId",
    "edit",
  );

  // Debounce search query - only update after user stops typing for 500ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch data when debounced search query or other filters change
  useEffect(() => {
    const fetchProductionList = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(
          `${backendUrl}/api/purchaseOrders/production-list`,
          {
            params: {
              searchQuery: debouncedSearchQuery,
              dateFrom,
              dateTo,
              statusFilter,
            },
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        setProductionList(response.data);
      } catch (err) {
        setError("Failed to fetch production list. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProductionList();
  }, [debouncedSearchQuery, dateFrom, dateTo, statusFilter]);

  // Filter data (client-side filtering is retained as a fallback or for additional filtering)
  const filteredData = useMemo(() => {
    return productionList.filter(
      (item) =>
        (item.porNo.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
          item.customer.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
          item.itemCode.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
          item.itemName.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
          (item.itemType && item.itemType.toLowerCase().includes(debouncedSearchQuery.toLowerCase())) ||
          item.productionId
            .toLowerCase()
            .includes(debouncedSearchQuery.toLowerCase())) &&
        (statusFilter === "" || item.status === statusFilter) &&
        (!dateFrom || item.startDate >= dateFrom) &&
        (!dateTo || item.expectedDeliveryDate <= dateTo)
    );
  }, [debouncedSearchQuery, statusFilter, dateFrom, dateTo, productionList]);

  const pageCount = Math.ceil(filteredData.length / itemsPerPage);
  const offset = currentPage * itemsPerPage;
  const currentItems = useMemo(() => {
    return filteredData.slice(offset, offset + itemsPerPage);
  }, [filteredData, currentPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  const prodStats = useMemo(() => {
    let planned = 0;
    let inProgress = 0;
    let completed = 0;
    let holdCancelled = 0;

    filteredData.forEach(d => {
      if (d.status === 'Planned') planned++;
      else if (d.status === 'In Progress') inProgress++;
      else if (d.status === 'Completed' || d.status === 'Fully Dispatched') completed++;
      else if (d.status === 'On Hold' || d.status === 'Cancelled') holdCancelled++;
    });

    return { total: filteredData.length, planned, inProgress, completed, holdCancelled };
  }, [filteredData]);

  if (error) {
    return <TableError message={error} />;
  }

  return (
    <div className="p-4 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Factory size={20} />
            <RedTextBadge label="Production Plans" />
          </h1>
          <FaFilter
            size={18}
            className="block lg:hidden cursor-pointer"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* Filters */}
        <div
          className={`w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm transition-all duration-200 ${
            showFilters ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by POR No., Customer, Item Code..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
            {loading && (
              <div className="animate-spin rounded-full h-3 w-3 border-2 border-gray-300 border-t-red-500"></div>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(0);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Fully Dispatched">Fully Dispatched</option>
                <option value="On Hold">On Hold</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              {statusFilter && (
                <CircleX
                  className="h-4 w-4 cursor-pointer text-gray-400"
                  onClick={() => {
                    setStatusFilter("");
                    setCurrentPage(0);
                  }}
                />
              )}
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(0);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(0);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="stat-cards-row">
        <StatCard
          icon={<ClipboardList size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Total Productions" value={prodStats.total}
          sub="Matching filters" accent="border-blue-400"
        />
        <StatCard
          icon={<Calendar size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="Planned" value={prodStats.planned}
          sub="Scheduled jobs" accent="border-purple-400"
        />
        <StatCard
          icon={<Clock size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="In Progress" value={prodStats.inProgress}
          sub="Active production" accent="border-orange-400"
        />
        <StatCard
          icon={<CheckCircle size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Completed" value={prodStats.completed}
          sub="Finished goods" accent="border-green-400"
        />
        <StatCard
          icon={<AlertTriangle size={16} />}
          iconBg="bg-red-50" iconColor="text-red-500"
          label="Hold/Cancelled" value={prodStats.holdCancelled}
          sub="Stopped jobs" accent="border-red-400"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
            <tr>
              <th className="p-2 text-left font-semibold">#</th>
              <th className="p-2 text-left font-semibold">Created At</th>
              <th className="p-2 text-left font-semibold">POR No.</th>
              <th className="p-2 text-left font-semibold">Customer</th>
              <th className="p-2 text-left font-semibold">Item Code</th>
              <th className="p-2 text-left font-semibold">Item Name</th>
              <th className="p-2 text-left font-semibold">Type</th>
              <th className="p-2 text-left font-semibold">Prod. ID</th>
              <th className="p-2 text-left font-semibold">Prod. Qty</th>
              <th className="p-2 text-left font-semibold">Job Work</th>
              <th className="p-2 text-left font-semibold">Start Date</th>
              <th className="p-2 text-left font-semibold">End Date</th>
              <th className="p-2 text-left font-semibold">Insp. Date</th>
              <th className="p-2 text-left font-semibold">Disp. Date</th>
              <th className="p-2 text-left font-semibold">Exp. Del. Date</th>
              <th className="p-2 text-left font-semibold">Status</th>
              <th className="p-2 font-semibold text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="17" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : currentItems.length > 0 ? (
              currentItems.map((item, index) => (
                <tr
                  key={item.id}
                  className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200"
                >
                  <td className="px-2 py-1">{offset + index + 1}</td>
                  <td className="px-2 py-1 text-nowrap">
                    {formatDateWithTime(item.createdAt)}
                  </td>
                  <td className="px-2 py-1">{item.porNo}</td>
                  <td className="px-2 py-1">
                    {<TrimText text={item.customer} maxLen={20} />}
                  </td>
                  <td className="px-2 py-1">{item.itemCode}</td>
                  <td className="px-2 py-1">
                    {<TrimText text={item.itemName} maxLen={30} />}
                  </td>
                  <td className="px-2 py-1">
                    <span className={`px-2 py-0.5 text-[10px] rounded font-medium ${
                      item.itemType === 'FG' ? 'bg-blue-100 text-blue-800' :
                      item.itemType === 'SFG' ? 'bg-green-100 text-green-800' :
                      item.itemType === 'RM' ? 'bg-orange-100 text-orange-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {item.itemType || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-2 py-1 text-red-500 font-medium">
                    #{item.productionId}
                  </td>
                  <td className="px-2 py-1">{item.productionQty}</td>
                  <td className="px-2 py-1">
                    <span 
                      className={`px-2 py-0.5 text-[10px] rounded font-medium border ${
                        item.jobWorkStatus === 'Inhouse' 
                          ? 'bg-blue-50 text-blue-700 border-blue-200' 
                          : item.jobWorkStatus === 'Vendor' 
                            ? 'bg-purple-50 text-purple-700 border-purple-200' 
                            : 'bg-gray-50 text-gray-600 border-gray-200'
                      }`}
                      title={item.jobOrderNo ? `Job Order: ${item.jobOrderNo}` : 'No job order created'}
                    >
                      {item.jobWorkStatus || 'Not Created'}
                    </span>
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {item.startDate ? formatDateOnly(item.startDate) : "-"}
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {item.endDate ? formatDateOnly(item.endDate) : "-"}
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {item.inspectionDate
                      ? formatDateOnly(item.inspectionDate)
                      : "-"}
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {item.dispatchDate
                      ? formatDateOnly(item.dispatchDate)
                      : "-"}
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {formatDateOnly(item.expectedDeliveryDate)}
                  </td>
                  <td className="px-2 py-0.5">
                    <span
                      className={`px-2 py-0.5 text-[10px] rounded text-xs font-medium ${getProdStatusStyles(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex items-center justify-center">
                      {canEditProductionList && (
                        <Link
                          to={`/production-details/${item.id}`}
                          className="text-blue-600 hover:text-blue-800 rounded-full hover:bg-blue-50 transition-all duration-200"
                          title="View Production Details"
                        >
                          <SquareArrowOutUpRight size={14} />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <TableNoData message="No production records found for the selected criteria." />
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <div>
          Showing{" "}
          {filteredData.length === 0 ? 0 : currentPage * itemsPerPage + 1} to{" "}
          {currentPage * itemsPerPage + currentItems.length} of{" "}
          {filteredData.length} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={pageCount}
          onPageChange={handlePageChange}
        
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

export default ProductionList;
