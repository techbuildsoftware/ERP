// src/components/MaterialIssue.js
import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import ReactPaginate from "react-paginate";
import {
  Search,
  Calendar,
  CircleX,
  Package,
  SquareArrowOutUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  ListChecks,
} from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import StatCard from "../Universal/StatCard";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useTheme } from "../../context/ThemeContext";
import { FaFilter } from "react-icons/fa";
import RedTextBadge from "../Universal/RedTextBadge";

const MaterialIssue = () => {
  const { backendUrl } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const itemsPerPage = 50;

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchMaterialIssues = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${backendUrl}/api/material-issues`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
        toast.error("Failed to fetch material issues");
      }
    };
    fetchMaterialIssues();
  }, [token]);

  const filteredData = useMemo(() => {
    return data.filter(
      (item) =>
        item.productionPlanId?.productionId
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) &&
        (statusFilter === "" || (item.displayStatus || item.status) === statusFilter) &&
        (!dateFrom || item.createdAt >= dateFrom) &&
        (!dateTo || item.expectedDeliveryDate <= dateTo)
    );
  }, [data, searchQuery, statusFilter, dateFrom, dateTo]);

  // Summary stats
  const stats = useMemo(() => {
    return {
      total: data.length,
      pending: data.filter((d) => (d.displayStatus || d.status) === "Pending").length,
      inProgress: data.filter((d) => (d.displayStatus || d.status) === "In Progress").length,
      completed: data.filter((d) => (d.displayStatus || d.status) === "Completed").length,
      onHold: data.filter((d) => (d.displayStatus || d.status) === "On Hold").length,
    };
  }, [data]);

  const pageCount = Math.ceil(filteredData.length / itemsPerPage);
  const offset = currentPage * itemsPerPage;
  const currentItems = useMemo(() => {
    return filteredData.slice(offset, offset + itemsPerPage);
  }, [filteredData, currentPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      {/* ── Header + Filters ── */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Package size={20} />
            <RedTextBadge label="Material Requests" />
          </h1>
          <FaFilter
            size={18}
            className="block lg:hidden cursor-pointer"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        <div
          className={`w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 transition-all duration-200 ${
            showFilters ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Search */}
          <div className="flex items-center gap-2 bg-white border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by Production ID..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(0); }}
              className="w-full bg-transparent outline-none text-[11px] text-gray-700 placeholder-gray-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status filter */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(0); }}
                className="bg-transparent outline-none text-[11px] text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="On Hold">On Hold</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Completed">Completed</option>
              </select>
              {statusFilter && (
                <CircleX
                  className="h-3.5 w-3.5 cursor-pointer text-gray-400 shrink-0"
                  onClick={() => { setStatusFilter(""); setCurrentPage(0); }}
                />
              )}
            </div>

            {/* From date */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(0); }}
                className="bg-transparent outline-none text-[11px] text-gray-700"
              />
            </div>

            {/* To date */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setCurrentPage(0); }}
                className="bg-transparent outline-none text-[11px] text-gray-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards-row">
        <StatCard
          icon={<ListChecks size={16} />}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          label="Total Issues"
          value={stats.total}
          sub="All production plans"
          accent="border-blue-400"
        />
        <StatCard
          icon={<AlertCircle size={16} />}
          iconBg="bg-red-50"
          iconColor="text-red-500"
          label="Pending"
          value={stats.pending}
          sub="Awaiting material issue"
          accent="border-red-400"
        />
        <StatCard
          icon={<Clock size={16} />}
          iconBg="bg-yellow-50"
          iconColor="text-yellow-600"
          label="In Progress"
          value={stats.inProgress}
          sub="Currently active"
          accent="border-yellow-400"
        />
        <StatCard
          icon={<CheckCircle2 size={16} />}
          iconBg="bg-green-50"
          iconColor="text-green-600"
          label="Completed"
          value={stats.completed}
          sub="Fully issued"
          accent="border-green-400"
        />
        <StatCard
          icon={<Package size={16} />}
          iconBg="bg-orange-50"
          iconColor="text-orange-500"
          label="On Hold"
          value={stats.onHold}
          sub="Paused issues"
          accent="border-orange-400"
        />
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-200px)] bg-white shadow-lg rounded-xl border border-gray-100 scrollbar-thin">
        <table className="min-w-full table-auto border-collapse">
          <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-20 shadow-sm">
            <tr>
              <th className="px-2 py-2 text-left">#</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Created At</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Updated At</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Prod. No.</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">PO No.</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Job Order Status</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">SKU Code</th>
              <th className="px-2 py-2 text-left">Item Name</th>
              <th className="px-2 py-2 text-left">Type</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Prod. Qty</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Start Date</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Exp. Del. Date</th>
              <th className="px-2 py-2 text-left whitespace-nowrap">Comp. Date</th>
              <th className="px-2 py-2 text-left">Status</th>
              <th className="px-2 py-2 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="15" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="15" className="h-16 text-center">
                  <TableError message={error} />
                </td>
              </tr>
            ) : currentItems.length > 0 ? (
              currentItems.map((item, index) => (
                <tr
                  key={item._id}
                  className="border-b divide-x divide-gray-100 border-gray-100 text-gray-700 hover:bg-red-50 transition-colors duration-150"
                >
                  <td className="px-2 py-1">{offset + index + 1}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{formatDateWithTime(item.createdAt)}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{formatDateWithTime(item.updatedAt)}</td>
                  <td className="px-2 py-1 font-medium text-slate-700">
                    {item.productionPlanId?.productionId || "-"}
                  </td>
                  <td className="px-2 py-1 text-purple-600 font-medium">
                    <TrimText text={item.poNumber || "-"} maxLen={12} />
                  </td>
                  <td className="px-2 py-1">
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                      item.jobOrderStatus === "Vendor"
                        ? "bg-blue-100 text-blue-700"
                        : item.jobOrderStatus === "Inhouse"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}>
                      {item.jobOrderStatus || "Not Created"}
                    </span>
                  </td>
                  <td className="px-2 py-1 font-mono text-[10px]">{item.SKU_Code}</td>
                  <td className="px-2 py-1">
                    <TrimText text={item.itemName} maxLen={28} />
                  </td>
                  <td className="px-2 py-1">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      item.type === "SFG" ? "bg-indigo-50 text-indigo-700" : "bg-teal-50 text-teal-700"
                    }`}>
                      {item.type}
                    </span>
                  </td>
                  <td className="px-2 py-1 font-semibold text-slate-700">{item.productionQty || "-"}</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    {item.startDate ? formatDateOnly(item.startDate) : "-"}
                  </td>
                  <td className="px-2 py-1 whitespace-nowrap">{formatDateOnly(item.expectedDeliveryDate)}</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    {item.completeDate ? formatDateOnly(item.completeDate) : "-"}
                  </td>
                  <td className="px-2 py-1">
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                      (item.displayStatus || item.status) === "On Hold"
                        ? "bg-amber-100 text-amber-700"
                        : (item.displayStatus || item.status) === "Cancelled"
                        ? "bg-red-100 text-red-700"
                        : (item.displayStatus || item.status) === "Pending"
                        ? "bg-gray-100 text-gray-600"
                        : (item.displayStatus || item.status) === "In Progress"
                        ? "bg-yellow-100 text-yellow-700"
                        : (item.displayStatus || item.status) === "Completed"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}>
                      {item.displayStatus || item.status}
                    </span>
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex items-center justify-center">
                      <Link
                        to={`/material-issue/${encodeURIComponent(item.productionPlanId?.productionId)}/${item._id}`}
                        className="text-blue-600 hover:text-blue-800 rounded-full hover:bg-blue-50 p-0.5 transition-all"
                      >
                        <SquareArrowOutUpRight size={13} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <TableNoData message="No material issue records found for the selected criteria." />
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      <div className="mt-3 flex justify-between items-center text-[11px] text-gray-600">
        <div>
          Showing {filteredData.length === 0 ? 0 : offset + 1} to{" "}
          {offset + currentItems.length} of {filteredData.length} entries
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
      <ToastContainer />
    </div>
  );
};

export default MaterialIssue;
