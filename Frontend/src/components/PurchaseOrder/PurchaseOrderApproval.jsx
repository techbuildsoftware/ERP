import React, { useState, useMemo, useCallback } from "react";
import axios from "axios";
import ReactPaginate from "react-paginate";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Search, FileText, SquarePen, CheckCircle2, XCircle, Clock, ListFilter } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import PurchaseOrderModal from "./PurchaseOrderApprovalModal";
import { FaFilePdf } from "react-icons/fa";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import { downloadApprovedPO } from "./PurchaseOrderPDF";
import useServerPagination from "../../hooks/useServerPagination";
import TrimText from "../Universal/TrimText";
import StatCard from "../Universal/StatCard";

function PurchaseOrderApproval() {
  const [error, setError] = useState("");
  const [expandedRows, setExpandedRows] = useState({});
  const [modalData, setModalData] = useState(null);
  const [activeTab, setActiveTab] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const fetchPurchaseOrders = useCallback(
    async (params) => {
      const response = await axios.get(
        `${backendUrl}/api/inventory/purchase-orders/pending`,
        {
          params: {
            page: params.page || 1,
            limit: params.limit || 20,
            searchQuery: params.searchQuery || "",
            status: params.status || "All",
            refreshKey: params.refreshKey || 0,
          },
          headers: { Authorization: `Bearer ${token}` },
          signal: params.signal,
        }
      );
      return response.data;
    },
    [backendUrl, token]
  );

  const {
    data: purchaseOrders,
    loading,
    error: paginationError,
    meta,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    searchQuery,
    handlePageChange,
    updateFilters,
    updateSearchQuery,
  } = useServerPagination({
    fetchData: fetchPurchaseOrders,
    initialFilters: {
      status: "All",
      refreshKey: 0,
    },
    itemsPerPage: 25,
    preloadPages: 1,
    debounceMs: 300,
  });

  React.useEffect(() => {
    setError(paginationError || "");
  }, [paginationError]);

  const toggleRow = (uniqueId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [uniqueId]: !prev[uniqueId],
    }));
  };

  const handlePdfDownload = (po) => {
    window.open(po.pdfUrl, "_blank");
  };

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

  const openModal = (po) => {
    setModalData({ ...po, items: po.items.map((item) => ({ ...item })) });
  };

  const closeModal = () => {
    setModalData(null);
  };

  const handleSave = async (updatedPO) => {
    try {
      updateFilters({ refreshKey: Date.now() });
    } catch (err) {
      console.error("Failed to refresh data:", err);
    }
    if (
      updatedPO.status === "Approved" ||
      updatedPO.status === "Rejected" ||
      updatedPO.status === "Partially Approved"
    ) {
      closeModal();
    }
  };

  const filteredPOs = useMemo(() => {
    return [...purchaseOrders].sort((a, b) => {
      const dateA = new Date(a?.createdAt || 0);
      const dateB = new Date(b?.createdAt || 0);
      return dateB - dateA;
    });
  }, [purchaseOrders]);

  // Stats from totalItems metadata — approximate from loaded data since we use server pagination
  const statCounts = useMemo(() => {
    if (meta?.summary) {
      return {
        pending: meta.summary.pending || 0,
        approved: meta.summary.approved || 0,
        rejected: meta.summary.rejected || 0,
        partial: meta.summary.partial || 0,
      };
    }

    const all = purchaseOrders;
    return {
      pending: all.filter((p) => p?.status === "Pending").length,
      approved: all.filter((p) => p?.status === "Approved").length,
      rejected: all.filter((p) => p?.status === "Rejected").length,
      partial: all.filter((p) => p?.status === "Partially Approved").length,
    };
  }, [purchaseOrders, meta]);

  const STATUS_TABS = ["All", "Pending", "Partially Approved", "Approved", "Rejected"];

  return (
    <div className="p-2 min-h-screen">
      {/* ── Header + Filters ── */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <FileText size={20} />
            <RedTextBadge label="Pending Draft PO" />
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
          <div className="flex items-center gap-2 bg-white border border-gray-200 w-full xl:w-auto flex-1 min-w-[220px] px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by PO Number or Vendor Name"
              value={searchQuery}
              onChange={(e) => updateSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-[11px] text-gray-700 placeholder-gray-400"
            />
          </div>

          {/* Status tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); updateFilters({ status: tab }); }}
                className={`px-2.5 h-[30px] text-[11px] font-medium rounded-md transition whitespace-nowrap shadow-sm ${
                  activeTab === tab
                    ? "bg-blue-600 text-white shadow-blue-500/30"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards-row">
        <StatCard
          icon={<ListFilter size={16} />}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          label="Total POs"
          value={totalItems}
          sub="Draft purchase orders"
          accent="border-blue-400"
        />
        <StatCard
          icon={<Clock size={16} />}
          iconBg="bg-yellow-50"
          iconColor="text-yellow-600"
          label="Pending"
          value={statCounts.pending}
          sub="Awaiting approval"
          accent="border-yellow-400"
        />
        <StatCard
          icon={<CheckCircle2 size={16} />}
          iconBg="bg-green-50"
          iconColor="text-green-600"
          label="Approved"
          value={statCounts.approved}
          sub="Fully approved"
          accent="border-green-400"
        />
        <StatCard
          icon={<CheckCircle2 size={16} />}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
          label="Partial Approved"
          value={statCounts.partial}
          sub="Some items approved"
          accent="border-indigo-400"
        />
        <StatCard
          icon={<XCircle size={16} />}
          iconBg="bg-red-50"
          iconColor="text-red-500"
          label="Rejected"
          value={statCounts.rejected}
          sub="Declined orders"
          accent="border-red-400"
        />
      </div>

      {/* ── Table ── */}
      <div
        className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-220px)] bg-white shadow-lg rounded-xl border border-gray-100 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse whitespace-nowrap">
          <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-10 shadow-sm">
            <tr>
              {["#", "Created At", "Enquiry", "Date", "Vendor Name", "Last Delivery Date", "Total Amount", "PDF", "Enquiry Status", "Action"].map(
                (header) => (
                  <th key={header} className="px-2 py-2 text-left font-semibold">
                    {header}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : !filteredPOs || filteredPOs.length === 0 ? (
              <TableNoData message="No purchase orders found." />
            ) : (
              filteredPOs.map((po, index) => {
                const uniqueId = po.purchaseOrderNo || po.enquireNo || po._id;
                return (
                  <React.Fragment key={uniqueId}>
                    <tr
                      className={`border-b divide-x divide-gray-100 text-gray-700 border-gray-100 hover:bg-gray-50 cursor-pointer ${
                        po?.status === "Approved"
                          ? "bg-green-50"
                          : po?.status === "Rejected"
                          ? "bg-red-50"
                          : po?.status === "Partially Approved"
                          ? "bg-blue-50"
                          : "bg-white"
                      }`}
                      onClick={() => toggleRow(uniqueId)}
                    >
                      <td className="px-2 py-1">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap">
                        {formatDateWithTime(po?.createdAt)}
                      </td>
                      <td className="px-2 py-1 font-medium text-gray-700">
                        <div className="flex items-center gap-1.5">
                          <TrimText text={po?.enquireNo || "-"} maxLen={14} />
                          {isCreatedToday(po?.createdAt) && (
                            <span className="px-1.5 py-0.5 text-[9px] bg-green-100 text-green-700 rounded font-bold">
                              NEW
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap">{po?.date}</td>
                      <td className="px-2 py-1">
                        <TrimText text={po?.vendor?.vendorName || "-"} maxLen={22} />
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap">
                        {formatDateOnly(po?.lastDeliveryDate) || "Not set"}
                      </td>
                      <td className="px-2 py-1 font-semibold text-slate-700">
                        ₹{(po?.totalAmount || 0).toFixed(2)}
                      </td>
                      <td className="px-2 py-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); handlePdfDownload(po); }}
                          className="text-red-600 hover:text-red-700 transition-colors"
                        >
                          <FaFilePdf size={13} />
                        </button>
                      </td>
                      <td className="px-2 py-1">
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                          po?.status === "Approved"
                            ? "bg-green-100 text-green-700"
                            : po?.status === "Rejected"
                            ? "bg-red-100 text-red-700"
                            : po?.status === "Partially Approved"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}>
                          {po?.status}
                        </span>
                      </td>
                      <td className="px-2 py-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); openModal(po); }}
                          className="text-red-600 hover:text-red-700 transition-colors"
                        >
                          <SquarePen size={13} />
                        </button>
                      </td>
                    </tr>

                    {/* Expanded items sub-table */}
                    {expandedRows[uniqueId] && (
                      <tr>
                        <td colSpan="10" className="p-2 bg-slate-50">
                          <div className="border border-gray-200 shadow rounded-lg overflow-x-auto">
                            <table className="min-w-full border-collapse text-[11px]">
                              <thead className="bg-slate-200 text-slate-700 whitespace-nowrap">
                                <tr>
                                  {["#","SKU Code","Item Name","Desc.","HSN/SAC","Type","S.S.","Stk.Uom","Pur.Qty","Pur.Uom","S.M.Stock","Stk.Uom","Rate","Total","Status"].map(h => (
                                    <th key={h} className="px-2 py-1 text-left font-semibold">{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {po?.items.map((item, i) => (
                                  <tr key={`${item.SKU_Code}-${i}`} className="border-b divide-x divide-gray-200 border-gray-200 bg-white hover:bg-gray-50">
                                    <td className="px-2 py-1">{i + 1}</td>
                                    <td className="px-2 py-1 font-bold">{item?.SKU_Code}</td>
                                    <td className="px-2 py-1"><TrimText text={item?.itemName || "-"} maxLen={25} /></td>
                                    <td className="px-2 py-1"><TrimText text={item?.description || "-"} maxLen={20} /></td>
                                    <td className="px-2 py-1">{item?.hsnSac}</td>
                                    <td className="px-2 py-1">{item.type}</td>
                                    <td className="px-2 py-1 text-red-600">{Math.round(Number(item?.availableStock) || 0)}</td>
                                    <td className="px-2 py-1">{item?.conversionUom}</td>
                                    <td className="px-2 py-1 text-blue-600 font-medium">{item?.quantity}</td>
                                    <td className="px-2 py-1">{item.uom}</td>
                                    <td className="px-2 py-1 text-green-600 font-medium">{item?.suggestedMipStock}</td>
                                    <td className="px-2 py-1">{item?.conversionUom}</td>
                                    <td className="px-2 py-1">₹{(item?.lastPurchaseRate || 0).toFixed(2)}</td>
                                    <td className="px-2 py-1">₹{(item?.totalPrice || 0).toFixed(2)}</td>
                                    <td className="px-2 py-1">
                                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        item?.itemStatus === "Approved" ? "bg-green-100 text-green-700"
                                          : item?.itemStatus === "Rejected" ? "bg-red-100 text-red-700"
                                          : "bg-yellow-100 text-yellow-700"
                                      }`}>
                                        {item?.itemStatus}
                                        {item?.rejectionReason && ` (${item?.rejectionReason})`}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-[11px] text-gray-600">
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

      {modalData && (
        <PurchaseOrderModal
          purchaseOrder={modalData}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
      <ToastContainer />
    </div>
  );
}

export default PurchaseOrderApproval;
