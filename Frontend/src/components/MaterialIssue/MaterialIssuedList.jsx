import React, { useState, useMemo, useEffect, useCallback } from "react";
import ReactPaginate from "react-paginate";
import {
  CircleX,
  Package,
  FileText,
  Calendar,
  CircleDashed,
  CircleCheck,
  Search,
  Layers,
  Archive,
  TrendingDown,
  Activity,
} from "lucide-react";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader } from "../Universal/TableLoader";
import MaterialIssuePDF from "./MaterialIssuePDF";
import { toast, ToastContainer } from "react-toastify";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import { FaFilter } from "react-icons/fa";
import RedTextBadge from "../Universal/RedTextBadge";
import StatCard from "../Universal/StatCard";
import TabSelector from "../Universal/TabSelector";
import useServerPagination from "../../hooks/useServerPagination";

const roundQty = (value) => {
  const number = parseFloat(value) || 0;
  const rounded = Number(number.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
};

const formatQty = (value) => roundQty(value).toFixed(4);

const MaterialIssuedList = () => {
  const [activeTab, setActiveTab] = useState("Consolidated");
  const [expandedRows, setExpandedRows] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const { backendUrl } = useTheme();

  const fetchMaterialIssues = useCallback(async (params) => {
    const queryParams = new URLSearchParams();
    queryParams.append("page", params.page || 1);
    queryParams.append("limit", params.limit || 30);
    queryParams.append("view", params.view || "consolidated");
    if (params.searchQuery) queryParams.append("searchQuery", params.searchQuery);
    if (params.status) queryParams.append("status", params.status);
    if (params.dateFrom) queryParams.append("dateFrom", params.dateFrom);
    if (params.dateTo) queryParams.append("dateTo", params.dateTo);

    const response = await axios.get(
      `${backendUrl}/api/material-issues/all?${queryParams.toString()}`,
      {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        signal: params.signal,
      }
    );

    return response.data;
  }, [backendUrl]);

  const {
    data,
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
  } = useServerPagination({
    fetchData: fetchMaterialIssues,
    initialFilters: {
      view: "consolidated",
      status: "",
      dateFrom: "",
      dateTo: "",
    },
    itemsPerPage: 30,
    preloadPages: 1,
    debounceMs: 300,
  });

  useEffect(() => {
    if (error && error !== "canceled") {
      toast.error("Failed to fetch material issues: " + error);
    }
  }, [error]);

  // Summary stats
  const stats = useMemo(() => {
    if (meta?.summary) {
      return {
        totalIssues: meta.summary.totalIssues || 0,
        totalItems: meta.summary.totalItems || 0,
        completed: meta.summary.completed || 0,
        inProgress: meta.summary.inProgress || 0,
        pending: meta.summary.pending || 0,
      };
    }

    return {
      totalIssues: 0,
      totalItems: 0,
      completed: 0,
      inProgress: 0,
      pending: 0,
    };
  }, [meta]);

  const currentConsolidatedItems = activeTab === "Consolidated" ? data : [];
  const currentItemWiseItems = activeTab === "Item Wise" ? data : [];

  const getStatusIcon = (status) => {
    switch (status) {
      case "Pending": return <CircleDashed size={13} className="text-red-500" />;
      case "In Progress": return <Activity size={13} className="text-yellow-500" />;
      case "Completed": return <CircleCheck size={13} className="text-green-500" />;
      case "Issued": return <CircleCheck size={13} className="text-blue-500" />;
      default: return <CircleDashed size={13} className="text-gray-400" />;
    }
  };

  const handleDownloadPDF = async (item) => {
    try {
      const issueQuantities = [...item.components, ...item.additionalItems].reduce((acc, c) => {
        acc[c.consumed.SKU_Code] = c.issueQty || 0;
        return acc;
      }, {});
      const issuedTillDate = [...item.components, ...item.additionalItems].reduce((acc, c) => {
        acc[c.consumed.SKU_Code] = c.issuedQty || 0;
        return acc;
      }, {});
      const blob = await MaterialIssuePDF.generatePDFBlob({
        ...item,
        issueQuantities,
        issuedTillDate,
        additionalItems: item.additionalItems,
        date: new Date().toISOString(),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Material_Issue_${item.issueId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      toast.error("Failed to generate PDF: " + error.message);
    }
  };

  const toggleRowExpansion = (issueId) => {
    setExpandedRows((prev) => ({ ...prev, [issueId]: !prev[issueId] }));
  };

  // Inner sub-table component for expanded rows
  const ItemTable = ({ items, title }) => (
    <div className="mb-3">
      <h3 className="text-[11px] font-semibold text-slate-700 mb-1.5 px-1">{title}</h3>
      {items.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-gray-200 scrollbar-thin" style={{ maxHeight: "50vh" }}>
          <table className="min-w-full table-auto">
            <thead className="text-slate-700 bg-slate-100 sticky top-0 z-10">
              <tr>
                {["#","SKU Code","Item Name","Description","Type","HSN/SAC","UOM","Location","Req.Qty","ITD","Last Issue Qty","Excess Qty","Pend.Qty","Last Issued","Status"].map(h => (
                  <th key={h} className="px-2 py-1 text-left font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((component, subIndex) => (
                <tr key={component.consumed._id} className="border-b border-gray-100 divide-x divide-gray-100 text-gray-700 hover:bg-gray-50">
                  <td className="px-2 py-1">{subIndex + 1}</td>
                  <td className="px-2 py-1 font-mono text-[10px]">{component.consumed.SKU_Code}</td>
                  <td className="px-2 py-1"><TrimText text={component.consumed.itemName} maxLen={25} /></td>
                  <td className="px-2 py-1"><TrimText text={component.consumed.description || "-"} maxLen={22} /></td>
                  <td className="px-2 py-1">{component.consumed.type}</td>
                  <td className="px-2 py-1">{component.consumed.hsnSac || "-"}</td>
                  <td className="px-2 py-1">{component.consumed.uom}</td>
                  <td className="px-2 py-1">{component.consumed.location}</td>
                  <td className="px-2 py-1">{formatQty(component.quantity)}</td>
                  <td className="px-2 py-1">{formatQty(component.issuedQty)}</td>
                  <td className="px-2 py-1">{formatQty(component.issueQty)}</td>
                  <td className="px-2 py-1 text-orange-600 font-medium">{formatQty(component.excessQty)}</td>
                  <td className="px-2 py-1">{formatQty(component.pendingQty)}</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    {component.consumed.lastIssuedDate ? formatDateOnly(component.consumed.lastIssuedDate) : "-"}
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex items-center justify-center">
                      {getStatusIcon(
                        roundQty(component.issuedQty) === 0 && roundQty(component.issueQty) === 0 ? "Pending"
                          : roundQty(component.pendingQty) <= 0 ? "Completed"
                          : "In Progress"
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-[11px] text-gray-400 px-1">No {title.toLowerCase()} found.</p>
      )}
    </div>
  );

  const paginationClasses = {
    container: "flex space-x-1",
    page: "px-2.5 py-1 border border-gray-200 rounded cursor-pointer hover:bg-gray-100",
    active: "bg-red-600 text-white border-red-600",
    prev: "px-2.5 py-1 border border-gray-200 rounded cursor-pointer hover:bg-gray-100",
    next: "px-2.5 py-1 border border-gray-200 rounded cursor-pointer hover:bg-gray-100",
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      {/* ── Header + Filters ── */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Package size={20} />
            <RedTextBadge label="Mat. Issued History" />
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
              placeholder="Search by Job Order No..."
              value={searchQuery}
              onChange={(e) => updateSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-[11px] text-gray-700 placeholder-gray-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TabSelector 
              tabs={[{id: "Consolidated", label: "Consolidated"}, {id: "Item Wise", label: "Item Wise"}]} 
              activeTab={activeTab} 
              onTabChange={(id) => {
                setActiveTab(id);
                setExpandedRows({});
                updateFilters({ view: id === "Item Wise" ? "item-wise" : "consolidated" });
              }} 
            />
            {/* Status */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400">
              <select
                value={filters.status || ""}
                onChange={(e) => updateFilters({ status: e.target.value })}
                className="bg-transparent outline-none text-[11px] text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Short Closed">Short Closed</option>
                <option value="Issued">Issued</option>
              </select>
              {filters.status && (
                <CircleX className="h-3.5 w-3.5 cursor-pointer text-gray-400 shrink-0"
                  onClick={() => updateFilters({ status: "" })} />
              )}
            </div>

            {/* From date */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <input type="date" value={filters.dateFrom || ""}
                onChange={(e) => updateFilters({ dateFrom: e.target.value })}
                className="bg-transparent outline-none text-[11px] text-gray-700" />
            </div>

            {/* To date */}
            <div className="flex items-center gap-1.5 bg-white border border-gray-200 px-2.5 h-[30px] rounded-lg shadow-sm">
              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <input type="date" value={filters.dateTo || ""}
                onChange={(e) => updateFilters({ dateTo: e.target.value })}
                className="bg-transparent outline-none text-[11px] text-gray-700" />
            </div>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards-row">
        <StatCard
          icon={<Layers size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Total Issue Orders" value={stats.totalIssues}
          sub="Consolidated records" accent="border-blue-400"
        />
        <StatCard
          icon={<Archive size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="Total Items Issued" value={stats.totalItems}
          sub="Line-item history" accent="border-purple-400"
        />
        <StatCard
          icon={<CircleCheck size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Completed" value={stats.completed}
          sub="Fully issued" accent="border-green-400"
        />
        <StatCard
          icon={<Activity size={16} />}
          iconBg="bg-yellow-50" iconColor="text-yellow-600"
          label="In Progress" value={stats.inProgress}
          sub="Partial issue" accent="border-yellow-400"
        />
        <StatCard
          icon={<TrendingDown size={16} />}
          iconBg="bg-red-50" iconColor="text-red-500"
          label="Pending" value={stats.pending}
          sub="Not yet issued" accent="border-red-400"
        />
      </div>



      {/* ── Consolidated Table ── */}
      {activeTab === "Consolidated" && (
        <div>
          <div className="overflow-x-auto overflow-y-auto bg-white shadow-lg rounded-xl border border-gray-100 scrollbar-thin max-h-[calc(100vh-230px)]"
            style={{ scrollbarWidth: "thin" }}>
            <table className="min-w-full table-auto border-collapse">
              <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-10 shadow-sm">
                <tr>
                  {["#","Issued At","Issue ID","J.O./Prod.No.","SKU Code","Item Name","Type","Prod.Qty","Start Date","Exp.Del.Date","Comp.Date","Status","PDF"].map(h => (
                    <th key={h} className="px-2 py-2 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan="13" className="h-16 text-center">
                    <div className="flex justify-center items-center h-full w-full"><TableLoader /></div>
                  </td></tr>
                ) : currentConsolidatedItems.length > 0 ? (
                  currentConsolidatedItems.map((item, index) => (
                    <React.Fragment key={item._id}>
                      <tr
                        className="border-b border-gray-100 divide-x divide-gray-100 text-gray-700 hover:bg-red-50 cursor-pointer transition-colors"
                        onClick={() => toggleRowExpansion(item.issueId)}
                      >
                        <td className="px-2 py-1">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                        <td className="px-2 py-1 whitespace-nowrap">{formatDateWithTime(item.createdAt)}</td>
                        <td className="px-2 py-1 font-mono text-[10px]">{item.issueId}</td>
                        <td className="px-2 py-1 font-medium text-slate-700">{item.jobOrderNo}</td>
                        <td className="px-2 py-1 font-mono text-[10px]">{item.SKU_Code}</td>
                        <td className="px-2 py-1"><TrimText text={item.itemName} maxLen={25} /></td>
                        <td className="px-2 py-1">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            item.type === "SFG" ? "bg-indigo-50 text-indigo-700" : "bg-teal-50 text-teal-700"
                          }`}>{item.type}</span>
                        </td>
                        <td className="px-2 py-1 font-semibold">{item.productionQty}</td>
                        <td className="px-2 py-1 whitespace-nowrap">{item.startDate ? formatDateOnly(item.startDate) : "-"}</td>
                        <td className="px-2 py-1 whitespace-nowrap">{formatDateOnly(item.expectedDeliveryDate)}</td>
                        <td className="px-2 py-1 whitespace-nowrap">{item.completeDate ? formatDateOnly(item.completeDate) : "-"}</td>
                        <td className="px-2 py-1">
                          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                            item.status === "Completed" ? "bg-green-100 text-green-700"
                              : item.status === "In Progress" ? "bg-yellow-100 text-yellow-700"
                              : item.status === "Pending" ? "bg-gray-100 text-gray-600"
                              : "bg-blue-100 text-blue-700"
                          }`}>{item.status}</span>
                        </td>
                        <td className="px-2 py-1">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDownloadPDF(item); }}
                            className="text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            <FileText size={13} />
                          </button>
                        </td>
                      </tr>
                      {expandedRows[item.issueId] && (
                        <tr>
                          <td colSpan={14} className="p-3 bg-slate-50 border-b border-gray-100">
                            <div className="space-y-3">
                              <ItemTable items={item.components} title="BOM Items" />
                              <ItemTable items={item.additionalItems} title="Additional Items" />
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <TableNoData message="No issued records found for the selected criteria." />
                )}
              </tbody>
            </table>
          </div>
          {totalItems > 0 && (
            <div className="mt-3 flex justify-between items-center text-[11px] text-gray-600">
              <div>Showing {totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries</div>
              <ReactPaginate previousLabel="Prev" nextLabel="Next" breakLabel="..."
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
          )}
        </div>
      )}

      {/* ── Item Wise Table ── */}
      {activeTab === "Item Wise" && (
        <div>
          <div className="overflow-x-auto overflow-y-auto bg-white shadow-lg rounded-xl border border-gray-100 scrollbar-thin max-h-[calc(100vh-230px)]"
            style={{ scrollbarWidth: "thin" }}>
            <table className="min-w-full table-auto border-collapse">
              <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-10 shadow-sm">
                <tr>
                  {["#","Issued At","Issue ID","J.O./Prod.ID","SKU Code","Item Name","Description","Type","HSN/SAC","UOM","Location","Req.Qty","ITD","Issue Qty","Excess Qty","Pend.Qty","Last Issued","Status","Item Type"].map(h => (
                    <th key={h} className="px-2 py-2 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan="19" className="h-16 text-center">
                    <div className="flex justify-center items-center h-full w-full"><TableLoader /></div>
                  </td></tr>
                ) : currentItemWiseItems.length > 0 ? (
                  currentItemWiseItems.map((item, index) => (
                    <tr key={`${item.issueId}-${item.SKU_Code}-${item.issuedAt}`}
                      className="border-b border-gray-100 divide-x divide-gray-100 text-gray-700 hover:bg-red-50 transition-colors">
                      <td className="px-2 py-1">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                      <td className="px-2 py-1 whitespace-nowrap">{formatDateWithTime(item.issuedAt)}</td>
                      <td className="px-2 py-1 font-mono text-[10px]">{item.issueId}</td>
                      <td className="px-2 py-1 font-medium text-slate-700">{item.jobOrderNo}</td>
                      <td className="px-2 py-1 font-mono text-[10px]">{item.SKU_Code}</td>
                      <td className="px-2 py-1"><TrimText text={item.itemName} maxLen={22} /></td>
                      <td className="px-2 py-1"><TrimText text={item.description || "-"} maxLen={20} /></td>
                      <td className="px-2 py-1">{item.type}</td>
                      <td className="px-2 py-1">{item.hsnSac || "-"}</td>
                      <td className="px-2 py-1">{item.uom || "-"}</td>
                      <td className="px-2 py-1">{item.location || "-"}</td>
                      <td className="px-2 py-1">{formatQty(item.requiredQty)}</td>
                      <td className="px-2 py-1">{formatQty(item.issuedQty)}</td>
                      <td className="px-2 py-1">{formatQty(item.issueQty)}</td>
                      <td className="px-2 py-1 text-orange-600 font-medium">{formatQty(item.excessQty)}</td>
                      <td className="px-2 py-1">{formatQty(item.pendingQty)}</td>
                      <td className="px-2 py-1 whitespace-nowrap">{item.lastIssuedDate ? formatDateOnly(item.lastIssuedDate) : "-"}</td>
                      <td className="px-2 py-1">
                        <div className="flex items-center justify-center">{getStatusIcon(item.status)}</div>
                      </td>
                      <td className="px-2 py-1">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          item.isAdditional ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
                        }`}>
                          {item.isAdditional ? "Additional" : "BOM"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <TableNoData message="No issued items found for the selected criteria." />
                )}
              </tbody>
            </table>
          </div>
          {totalItems > 0 && (
            <div className="mt-3 flex justify-between items-center text-[11px] text-gray-600">
              <div>Showing {totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries</div>
              <ReactPaginate previousLabel="Prev" nextLabel="Next" breakLabel="..."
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
          )}
        </div>
      )}

      <ToastContainer />
    </div>
  );
};

export default MaterialIssuedList;
