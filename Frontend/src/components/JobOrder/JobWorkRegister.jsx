import React, { useState, useEffect, useMemo, useCallback } from "react";
import ReactPaginate from "react-paginate";
import { Search, Calendar, CircleX, FileText, Edit, BriefcaseBusiness, CheckCircle, Clock, AlertTriangle, ListFilter } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import StatCard from "../Universal/StatCard";
import { FaFilter } from "react-icons/fa"; // Added FaFilter import
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";
import axios from 'axios';
import RedTextBadge from "../Universal/RedTextBadge";
import JobOrderEditModal from "./JobOrderEditModal";
import JobOrderPDF from "./JobOrderPDF";
import TrimText from "../Universal/TrimText";
import useServerPagination from "../../hooks/useServerPagination";

const JobWorkRegister = () => {
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle
  const [expandedRow, setExpandedRow] = useState(null); // Track expanded row
  const [editingJobOrder, setEditingJobOrder] = useState(null); // Track job order being edited
  const { backendUrl } = useTheme();

  const fetchJobOrders = useCallback(async (params) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${backendUrl}/api/job-orders/list`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        page: params.page || 1,
        limit: params.limit || 30,
        searchQuery: params.searchQuery || "",
        statusFilter: params.statusFilter || "",
        dateFrom: params.dateFrom || "",
        dateTo: params.dateTo || "",
        refreshKey: params.refreshKey || 0,
      },
      signal: params.signal,
    });
    return response.data;
  }, [backendUrl]);

  const {
    data: jobOrders,
    loading,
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
  } = useServerPagination({
    fetchData: fetchJobOrders,
    initialFilters: {
      statusFilter: "",
      dateFrom: "",
      dateTo: "",
      refreshKey: 0,
    },
    itemsPerPage: 30,
    preloadPages: 1,
    debounceMs: 300,
  });

  const filteredData = useMemo(() => jobOrders, [jobOrders]);

  const jobStats = useMemo(() => {
    if (meta?.summary) {
      return {
        total: meta.summary.total || totalItems,
        pending: meta.summary.pending || 0,
        inProgress: meta.summary.inProgress || 0,
        completed: meta.summary.completed || 0,
        cancelled: meta.summary.cancelled || 0,
      };
    }

    return { total: totalItems, pending: 0, inProgress: 0, completed: 0, cancelled: 0 };
  }, [meta, totalItems]);

  const currentItems = useMemo(() => filteredData, [filteredData]);

  const onPageChange = ({ selected }) => {
    handlePageChange(selected + 1);
    setExpandedRow(null); // Close expanded row when page changes
  };

  const toggleRowExpansion = (jobOrderId) => {
    setExpandedRow(expandedRow === jobOrderId ? null : jobOrderId);
  };

  const handleOpenPdf = async (jobOrder, event) => {
    event.stopPropagation();

    if (jobOrder.attachment) {
      window.open(jobOrder.attachment, "_blank", "noopener,noreferrer");
      return;
    }

    try {
      const pdfBlob = await JobOrderPDF.generatePDFBlob({
        issuer: jobOrder.issuer || {},
        vendor: jobOrder.vendorDetails || {},
        jobOrderNo: jobOrder.jobOrderNo,
        date: jobOrder.date || jobOrder.jobStartDate || "",
        jobDueDate: jobOrder.jobDueDate || jobOrder.expectedDeliveryDate || "",
        items: jobOrder.items || [],
        rawMaterials: jobOrder.rawMaterials || [],
      });

      const url = window.URL.createObjectURL(pdfBlob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => window.URL.revokeObjectURL(url), 30000);
    } catch (pdfError) {
      console.error("Failed to generate job order PDF:", pdfError);
    }
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <BriefcaseBusiness size={20} />
            <RedTextBadge label="Job Work Register" />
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
              placeholder="Search by Job Order No or Production ID..."
              value={searchQuery}
              onChange={(e) => {
                updateSearchQuery(e.target.value);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <select
                value={filters.statusFilter || ""}
                onChange={(e) => {
                  updateFilters({ statusFilter: e.target.value });
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="InProgress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Closed">Closed</option>
              </select>
              {filters.statusFilter && (
                <CircleX
                  className="h-4 w-4 cursor-pointer text-gray-400"
                  onClick={() => {
                    updateFilters({ statusFilter: "" });
                  }}
                />
              )}
            </div>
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

      <div className="stat-cards-row">
        <StatCard
          icon={<ListFilter size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Total Job Works" value={jobStats.total}
          sub="All job works" accent="border-blue-400"
        />
        <StatCard
          icon={<Clock size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="Pending" value={jobStats.pending}
          sub="Awaiting start" accent="border-orange-400"
        />
        <StatCard
          icon={<BriefcaseBusiness size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="In Progress" value={jobStats.inProgress}
          sub="Active jobs" accent="border-purple-400"
        />
        <StatCard
          icon={<CheckCircle size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Completed" value={jobStats.completed}
          sub="Finished jobs" accent="border-green-400"
        />
        <StatCard
          icon={<AlertTriangle size={16} />}
          iconBg="bg-red-50" iconColor="text-red-500"
          label="Cancelled" value={jobStats.cancelled}
          sub="Stopped jobs" accent="border-red-400"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full border-collapse border-spacing-0 text-sm">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-30">
            <tr>
              <th className="p-2 text-left font-semibold">#</th>
              <th className="p-2 text-left font-semibold">Created At</th>
              <th className="p-2 text-left font-semibold">Updated At</th>
              <th className="p-2 text-left font-semibold">Job Order No</th>
              <th className="p-2 text-left font-semibold">Production ID</th>
              <th className="p-2 text-left font-semibold">PO Number</th>
              <th className="p-2 text-left font-semibold">Manufacturing Type</th>
              <th className="p-2 text-left font-semibold">Vendor</th>
              <th className="p-2 text-left font-semibold">Start Date</th>
              <th className="p-2 text-left font-semibold">Exp. Del. Date</th>
              <th className="p-2 text-left font-semibold">Completed Date</th>
              <th className="p-2 text-left font-semibold">Status</th>
              <th className="p-2 text-left font-semibold">Pdf</th>
              <th className="p-2 text-left font-semibold">Created By</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : currentItems.length > 0 ? (
              currentItems.map((item, index) => (
                <React.Fragment key={item.jobOrderId}>
                  <tr
                    className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200 cursor-pointer"
                    onClick={() => toggleRowExpansion(item.jobOrderId)}
                  >
                    <td className="px-2 py-1">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-2 py-1">
                      {item.createdAt ? (
                        <div className="flex flex-col">
                          <span className="whitespace-nowrap">{formatDateOnly(item.createdAt)}</span>
                          <span className="text-gray-500 text-[10px] whitespace-nowrap">
                            {new Date(item.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
                          </span>
                        </div>
                      ) : "-"}
                    </td>
                    <td className="px-2 py-1">
                      {item.updatedAt ? (
                        <div className="flex flex-col">
                          <span className="whitespace-nowrap">{formatDateOnly(item.updatedAt)}</span>
                          <span className="text-gray-500 text-[10px] whitespace-nowrap">
                            {new Date(item.updatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
                          </span>
                        </div>
                      ) : "-"}
                    </td>
                    <td className="px-2 py-1">{item.jobOrderNo}</td>
                    <td className="px-2 py-1 text-blue-600 font-medium">{item.productionId || "-"}</td>
                    <td className="px-2 py-1 text-purple-600 font-medium">{item.poNumber || "-"}</td>
                    <td className="px-2 py-1">{item.manufacturingType === "inhouse" ? "Inhouse" : "Vendor"}</td>
                    <td className="px-2 py-1">{item.vendor}</td>
                    <td className="px-2 py-1">
                      {item.jobStartDate
                        ? formatDateOnly(item.jobStartDate)
                        : "-"}
                    </td>
                    <td className="px-2 py-1">
                      {item.expectedDeliveryDate
                        ? formatDateOnly(item.expectedDeliveryDate)
                        : "-"}
                    </td>
                    <td className="px-2 py-1">
                      {item.jobCompletedDate
                        ? formatDateOnly(item.jobCompletedDate)
                        : "-"}
                    </td>
                    <td className="px-2 py-1">{item.status}</td>
                    <td className="px-2 py-1">
                      <button
                        type="button"
                        className="text-blue-600 hover:text-blue-700 cursor-pointer disabled:text-gray-400"
                        onClick={(e) => handleOpenPdf(item, e)}
                        disabled={!item.attachment && (!item.items || item.items.length === 0)}
                        title={item.attachment ? "Open saved PDF" : "Generate PDF"}
                      >
                        <FileText size={14} />
                      </button>
                    </td>
                    <td className="px-2 py-1">{item.createdBy}</td>
                  </tr>
                  {expandedRow === item.jobOrderId && (
                    <tr>
                      <td colSpan="14" className="p-2">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
                          {/* Job Order Items Table */}
                          {item.items && item.items.length > 0 && (
                            <div className="mb-4">
                              <h3 className="text-xs font-semibold text-gray-700 mb-2 px-2 py-1 bg-gray-200">
                                Job Order Items (SFG Items)
                              </h3>
                              <table className="min-w-full table-auto border-collapse text-xs">
                                <thead className="bg-gray-200 text-gray-700">
                                  <tr>
                                    <th className="px-2 py-1 text-left font-medium">SKU Code</th>
                                    <th className="px-2 py-1 text-left font-medium">Item Name</th>
                                    <th className="px-2 py-1 text-left font-medium">Description</th>
                                    <th className="px-2 py-1 text-left font-medium">Type</th>
                                    <th className="px-2 py-1 text-left font-medium">UOM</th>
                                    <th className="px-2 py-1 text-left font-medium">Production Qty</th>
                                    <th className="px-2 py-1 text-left font-medium">Required Qty</th>
                                    <th className="px-2 py-1 text-left font-medium">Pending Qty</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.items.map((orderItem, idx) => (
                                    <tr
                                      key={idx}
                                      className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                      <td className="px-2 py-1">{orderItem.itemCode || orderItem.SKU_Code || "-"}</td>
                                      <td className="px-2 py-1"><TrimText text={orderItem.itemName || "-"} /></td>
                                      <td className="px-2 py-1">{orderItem.description || "-"}</td>
                                      <td className="px-2 py-1">{orderItem.category || "SFG"}</td>
                                      <td className="px-2 py-1">{orderItem.uom || "-"}</td>
                                      <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                        {orderItem.productionQty ? parseFloat(orderItem.productionQty).toFixed(3) : (orderItem.quantity ? parseFloat(orderItem.quantity).toFixed(3) : "0.000")}
                                      </td>
                                      <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                        {orderItem.requiredQty ? parseFloat(orderItem.requiredQty).toFixed(3) : "-"}
                                      </td>
                                      <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                        {orderItem.pendingQty ? parseFloat(orderItem.pendingQty).toFixed(3) : "-"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {/* Consumed Raw Materials Table */}
                          {item.rawMaterials && item.rawMaterials.length > 0 && (
                            <div>
                              <h3 className="text-xs font-semibold text-gray-700 mb-2 px-2 py-1 bg-gray-200">
                                Consumed Raw Materials
                              </h3>
                              <table className="min-w-full table-auto border-collapse text-xs">
                                <thead className="bg-gray-200 text-gray-700">
                                  <tr>
                                    <th className="px-2 py-1 text-left font-medium">#</th>
                                    <th className="px-2 py-1 text-left font-medium">SKU Code</th>
                                    <th className="px-2 py-1 text-left font-medium">Item Name</th>
                                    <th className="px-2 py-1 text-left font-medium">Description</th>
                                    <th className="px-2 py-1 text-left font-medium">HSN/SAC</th>
                                    <th className="px-2 py-1 text-left font-medium">Type</th>
                                    <th className="px-2 py-1 text-left font-medium">UOM</th>
                                    <th className="px-2 py-1 text-left font-medium">Required Qty</th>
                                    <th className="px-2 py-1 text-left font-medium">Issue Qty</th>
                                    <th className="px-2 py-1 text-left font-medium">Excess Qty</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.rawMaterials.map((rm, idx) => (
                                    <tr
                                      key={idx}
                                      className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                      <td className="px-2 py-1">{idx + 1}</td>
                                      <td className="px-2 py-1">{rm.SKU_Code || "-"}</td>
                                      <td className="px-2 py-1"><TrimText text={rm.itemName || "-"} /></td>
                                      <td className="px-2 py-1">{rm.description || "-"}</td>
                                      <td className="px-2 py-1">{rm.hsnSac || "-"}</td>
                                      <td className="px-2 py-1">{rm.type || "RM"}</td>
                                      <td className="px-2 py-1">{rm.conversionUom || rm.uom || "-"}</td>
                                      <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                        {rm.requiredQty ? parseFloat(rm.requiredQty).toFixed(3) : "-"}
                                      </td>
                                      <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                        {rm.issueQty ? parseFloat(rm.issueQty).toFixed(3) : "-"}
                                      </td>
                                      <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                        {rm.excessQty ? parseFloat(rm.excessQty).toFixed(3) : "-"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {(!item.items || item.items.length === 0) && (!item.rawMaterials || item.rawMaterials.length === 0) && (
                            <div className="p-4 text-center text-gray-500 text-xs">
                              No items or raw materials found for this job order.
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <TableNoData message="No job work records found for the selected criteria." />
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
          onPageChange={onPageChange}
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

      {/* Edit Modal */}
      {editingJobOrder && (
        <JobOrderEditModal
          jobOrder={editingJobOrder}
          setIsModalOpen={() => {
            setEditingJobOrder(null);
            updateFilters({ refreshKey: Date.now() }); // Refresh after closing modal
          }}
        />
      )}
    </div>
  );
};

export default JobWorkRegister;
