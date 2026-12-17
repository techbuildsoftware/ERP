import React, { useState, useEffect, useMemo } from "react";
import { Search, PackageCheck, SquarePen, RefreshCw, FileText } from "lucide-react";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader, TableError } from "../Universal/TableLoader";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ReactPaginate from "react-paginate";
import IQCModal from "./IQCModal";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import ReturnChallanPDF from "../Stock/ReturnChallanPDF";
import { useLocation } from "react-router-dom";

const IQC = () => {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialStatus = searchParams.get("status") || "All";
  
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [expandedRows, setExpandedRows] = useState({});
  const [modalData, setModalData] = useState(null);
  const [iqcData, setIqcData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const itemsPerPage = 25;

  // Fetch IQC data from API
  const fetchIqcData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${backendUrl}/api/iqc`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIqcData(response.data);
    } catch (err) {
      console.error("Error fetching IQC data:", err);
      setError(err.message || "Failed to fetch IQC data");
      toast.error("Failed to fetch IQC data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIqcData();
  }, [backendUrl, token]);

  // Toggle row expansion
  const toggleRow = (grnNo) => {
    setExpandedRows((prev) => ({
      ...prev,
      [grnNo]: !prev[grnNo],
    }));
  };

  // Handle modal actions
  const openModal = (inward) => {
    setModalData({
      ...inward,
      items: inward.items.map((item) => ({ ...item })),
    });
  };

  const closeModal = () => {
    setModalData(null);
  };

  // Handle save from modal
  const handleSave = (updatedInward) => {
    setIqcData((prevData) =>
      prevData.map((inward) =>
        inward._id === updatedInward._id ? updatedInward : inward
      )
    );
    // Refresh data to ensure we have the latest
    fetchIqcData();
  };

  // Filter data
  const filteredData = useMemo(() => {
    return iqcData.filter(
      (item) =>
        (item.grnNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.supplier?.companyName
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase())) &&
        (statusFilter === "All" || item.status === statusFilter) &&
        (!dateFrom || (item.receivedAt && item.receivedAt.split("T")[0] >= dateFrom)) &&
        (!dateTo || (item.receivedAt && item.receivedAt.split("T")[0] <= dateTo))
    );
  }, [searchQuery, statusFilter, dateFrom, dateTo, iqcData]);

  // Pagination logic
  const pageCount = Math.ceil(filteredData.length / itemsPerPage);
  const offset = currentPage * itemsPerPage;
  const currentItems = useMemo(() => {
    return filteredData.slice(offset, offset + itemsPerPage);
  }, [filteredData, currentPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRows({}); // Collapse all rows when changing pages
  };

  // Removed early loading return

  // Removed early error return

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <PackageCheck size={20} />
            <RedTextBadge label="Incoming Quality Control (IQC)" />
          </h1>
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={fetchIqcData}
              className="p-1.5 text-gray-600 hover:text-blue-600 transition"
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
            <FaFilter
              size={18}
              className="cursor-pointer"
              onClick={() => setShowFilters(!showFilters)}
            />
          </div>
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
              placeholder="Search by GRN No, PO No, or Supplier..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setExpandedRows({});
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            {["All", "Pending", "Approved", "Partially Approved", "Rejected"].map(
              (tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setStatusFilter(tab);
                    setCurrentPage(0);
                    setExpandedRows({});
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition shadow-sm whitespace-nowrap ${
                    statusFilter === tab
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
            <button
              onClick={fetchIqcData}
              className="hidden lg:flex p-1.5 ml-1 text-gray-600 hover:text-blue-600 transition bg-gray-100 hover:bg-gray-200 rounded-md border border-gray-200 shadow-sm"
              title="Refresh"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-300 scrollbar-thin">
        <table className="min-w-full table-auto border-collapse text-xs">
          <thead className="bg-gray-200 text-gray-800 text-xs text-left">
            <tr>
              {[
                "#",
                "Received At",
                "GRN No.",
                "GRN Type",
                "Invoice No.",
                "Invoice Date",
                "Supplier Name",
                "PO No.",
                "Status",
                "Return Challan",
                "Action",
              ].map((header) => (
                <th key={header} className="p-2 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="11" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="11" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableError message={error} />
                  </div>
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <TableNoData message="No IQC records found for inspection." />
            ) : (
              currentItems.map((item, index) => (
                <React.Fragment key={item._id || item.grnNo}>
                  <tr
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-red-50 cursor-pointer"
                    onClick={() => toggleRow(item.grnNo)}
                  >
                    <td className="px-2 py-1">{index + offset + 1}</td>
                    <td className="px-2 py-1 text-nowrap">
                      {formatDateWithTime(item.receivedAt)}
                    </td>
                    <td className="px-2 py-1">{item.grnNo}</td>
                    <td className="px-2 py-1">{item.grnType}</td>
                    <td className="px-2 py-1">{item.invoiceNo}</td>
                    <td className="px-2 py-1 text-nowrap">
                      {formatDateOnly(item.invoiceDate)}
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={item.supplier?.companyName || "-"} maxLen={20} />
                    </td>
                    <td className="px-2 py-1">{item.poNumber}</td>
                    <td className="px-2 py-1">
                      <span
                        className={`${
                          item.status === "Approved"
                            ? "text-green-600"
                            : item.status === "Rejected"
                            ? "text-red-600"
                            : item.status === "Partially Approved"
                            ? "text-blue-600"
                            : "text-yellow-600"
                        } font-medium`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-2 py-1">
                      {item.returnChallanId ? (
                        <div className="flex items-center gap-2">
                          <span className="text-red-600 font-medium">
                            {item.returnChallanId.challanNo || "Created"}
                          </span>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                // Fetch full return challan data
                                const response = await axios.get(
                                  `${backendUrl}/api/return-challans/${item.returnChallanId._id}`,
                                  { headers: { Authorization: `Bearer ${token}` } }
                                );
                                const pdfBlob = await ReturnChallanPDF.generatePDFBlob(response.data);
                                const url = window.URL.createObjectURL(pdfBlob);
                                const link = document.createElement("a");
                                link.href = url;
                                link.download = `ReturnChallan_${item.returnChallanId.challanNo}.pdf`;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                                window.URL.revokeObjectURL(url);
                                toast.success("PDF downloaded successfully!");
                              } catch (error) {
                                console.error("Error generating PDF:", error);
                                toast.error("Failed to download PDF");
                              }
                            }}
                            className="text-blue-600 hover:text-blue-800"
                            title="Download Return Challan PDF"
                          >
                            <FileText size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal(item);
                        }}
                        className="text-red-600 hover:text-red-700 transition"
                      >
                        <SquarePen size={14} />
                      </button>
                    </td>
                  </tr>
                  {expandedRows[item.grnNo] && (
                    <tr>
                      <td colSpan="12" className="p-2">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
                          <table className="min-w-full table-auto border-collapse text-xs">
                            <thead className="bg-gray-200 text-gray-700">
                              <tr>
                                {[
                                  "#",
                                  "SKU Code",
                                  "Item Name",
                                  "Description",
                                  "HSN/SAC",
                                  "Type",
                                  "Stock UOM",
                                  "Inspection Qty (Nos)",
                                  "Approved Qty",
                                  "Rejected Qty",
                                  "Inspection Status",
                                ].map((header) => (
                                  <th
                                    key={header}
                                    className="p-2 font-medium text-left"
                                  >
                                    {header}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {item.items.map((subItem, subIndex) => {
                                const inspectionQty = subItem.inspectionQty || subItem.receiveStock || 0;
                                const rejectedQty = subItem.rejectedQty || 0;
                                const approvedQty = subItem.approvedQty || (inspectionQty - rejectedQty);
                                
                                return (
                                  <tr
                                    key={subItem.SKU_Code}
                                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                  >
                                    <td className="px-2 py-1">{subIndex + 1}</td>
                                    <td className="px-2 py-1">
                                      {subItem.SKU_Code}
                                    </td>
                                    <td className="px-2 py-1 min-w-64">
                                      <TrimText
                                        text={subItem.itemName}
                                        maxLen={30}
                                      />
                                    </td>
                                    <td className="px-2 py-1">
                                      <TrimText
                                        text={subItem.description || "-"}
                                        maxLen={30}
                                      />
                                    </td>
                                    <td className="px-2 py-1">
                                      {subItem.hsnSac || "-"}
                                    </td>
                                    <td className="px-2 py-1">{subItem.type}</td>
                                    <td className="px-2 py-1">{subItem.stockUom || subItem.conversionUom || "Nos"}</td>
                                    <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                      {inspectionQty.toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                      {approvedQty.toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                                      {rejectedQty.toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1">
                                      <span
                                        className={`${
                                          subItem.inspectionStatus === "Approved"
                                            ? "text-green-600"
                                            : subItem.inspectionStatus ===
                                              "Rejected"
                                            ? "text-red-600"
                                            : subItem.inspectionStatus === "Partially Approved"
                                            ? "text-blue-600"
                                            : "text-yellow-600"
                                        } font-medium`}
                                      >
                                        {subItem.inspectionStatus}
                                        {subItem.rejectionReason &&
                                          ` (${subItem.rejectionReason})`}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filteredData.length > 0 && (
        <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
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
      )}

      {modalData && (
        <IQCModal inward={modalData} onClose={closeModal} onSave={handleSave} />
      )}

      <ToastContainer />
    </div>
  );
};

export default IQC;