import React, { useState, useEffect, useMemo } from "react";
import { Search, FileText, RefreshCw, Eye, Truck } from "lucide-react";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader, TableError } from "../Universal/TableLoader";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ReactPaginate from "react-paginate";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import ReturnChallanPDF from "../Stock/ReturnChallanPDF";

const ReturnChallan = () => {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [expandedRows, setExpandedRows] = useState({});
  const [challanData, setChallanData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const itemsPerPage = 25;

  // Fetch Return Challan data from API
  const fetchChallanData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${backendUrl}/api/return-challans`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setChallanData(response.data);
    } catch (err) {
      console.error("Error fetching Return Challan data:", err);
      setError(err.message || "Failed to fetch Return Challan data");
      toast.error("Failed to fetch Return Challan data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallanData();
  }, [backendUrl, token]);

  // Toggle row expansion
  const toggleRow = (challanNo) => {
    setExpandedRows((prev) => ({
      ...prev,
      [challanNo]: !prev[challanNo],
    }));
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case "Replaced":
      case "Returned":
        return "text-green-600";
      case "Partially Replaced":
      case "Partially Returned":
        return "text-blue-600";
      case "Closed":
        return "text-gray-600";
      case "Pending":
      default:
        return "text-yellow-600";
    }
  };

  // Filter data
  const filteredData = useMemo(() => {
    return challanData.filter(
      (item) =>
        (item.challanNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.grnNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.poNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.vendor?.companyName
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase())) &&
        (statusFilter === "All" || item.status === statusFilter) &&
        (!dateFrom || (item.createdAt && item.createdAt.split("T")[0] >= dateFrom)) &&
        (!dateTo || (item.createdAt && item.createdAt.split("T")[0] <= dateTo))
    );
  }, [searchQuery, statusFilter, dateFrom, dateTo, challanData]);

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

  if (loading) {
    return (
      <div className="sm:p-2 p-2 min-h-screen">
        <TableLoader message="Loading Return Challans..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="sm:p-2 p-2 min-h-screen">
        <TableError message={error} />
      </div>
    );
  }

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Truck size={20} />
            <RedTextBadge label="Return Challans" />
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchChallanData}
              className="p-1.5 text-gray-500 hover:text-blue-600 transition"
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
            <FaFilter
              size={18}
              className="block lg:hidden cursor-pointer"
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
              placeholder="Search by Challan No, GRN No, PO No, or Vendor..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setExpandedRows({});
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-1.5">
            {["All", "Pending", "Partially Returned", "Returned", "Partially Replaced", "Replaced", "Closed"].map(
              (tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setStatusFilter(tab);
                    setCurrentPage(0);
                    setExpandedRows({});
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition whitespace-nowrap shadow-sm ${
                    statusFilter === tab
                      ? "bg-blue-600 text-white shadow-blue-500/30"
                      : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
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
                "Created At",
                "Challan No.",
                "GRN No.",
                "Invoice No.",
                "PO No.",
                "Vendor Name",
                "Total Rej. Qty",
                "Status",
                "Action",
              ].map((header) => (
                <th key={header} className="p-2 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.length === 0 ? (
              <TableNoData message="No Return Challans found." />
            ) : (
              currentItems.map((item, index) => (
                <React.Fragment key={item._id || item.challanNo}>
                  <tr
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-red-50 cursor-pointer"
                    onClick={() => toggleRow(item.challanNo)}
                  >
                    <td className="px-2 py-1">{index + offset + 1}</td>
                    <td className="px-2 py-1 text-nowrap">
                      {formatDateWithTime(item.createdAt)}
                    </td>
                    <td className="px-2 py-1 font-medium text-red-600">{item.challanNo}</td>
                    <td className="px-2 py-1">{item.grnNo}</td>
                    <td className="px-2 py-1">{item.invoiceNo}</td>
                    <td className="px-2 py-1">{item.poNumber}</td>
                    <td className="px-2 py-1">
                      <TrimText text={item.vendor?.companyName || "-"} maxLen={20} />
                    </td>
                    <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                      {(item.totalRejectedQty || 0).toFixed(3)}
                    </td>
                    <td className="px-2 py-1">
                      <span className={`${getStatusColor(item.status)} font-medium`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              const pdfBlob = await ReturnChallanPDF.generatePDFBlob(item);
                              const url = window.URL.createObjectURL(pdfBlob);
                              const link = document.createElement("a");
                              link.href = url;
                              link.download = `ReturnChallan_${item.challanNo}.pdf`;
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
                          title="Download PDF"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleRow(item.challanNo);
                          }}
                          className="text-gray-600 hover:text-gray-800 transition"
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedRows[item.challanNo] && (
                    <tr>
                      <td colSpan="10" className="p-2">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-hidden">
                          {/* Vendor Details */}
                          <div className="bg-gray-100 p-2 border-b border-gray-300">
                            <h4 className="font-semibold text-gray-700 mb-1">Vendor Details</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                              <div><span className="text-gray-500">Code:</span> {item.vendor?.vendorCode || "-"}</div>
                              <div><span className="text-gray-500">Name:</span> {item.vendor?.companyName || "-"}</div>
                              <div><span className="text-gray-500">GSTIN:</span> {item.vendor?.gstin || "-"}</div>
                              <div><span className="text-gray-500">Contact:</span> {item.vendor?.contactNumber || "-"}</div>
                            </div>
                          </div>
                          
                          {/* Items Table */}
                          <div className="overflow-x-auto">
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
                                    "Rejected Qty",
                                    "Returned Qty",
                                    "Replaced Qty",
                                    "Rejection Reason",
                                    "Status",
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
                                {item.items?.map((subItem, subIndex) => (
                                  <tr
                                    key={subItem.SKU_Code}
                                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                  >
                                    <td className="px-2 py-1">{subIndex + 1}</td>
                                    <td className="px-2 py-1">
                                      {subItem.SKU_Code}
                                    </td>
                                    <td className="px-2 py-1 min-w-48">
                                      <TrimText
                                        text={subItem.itemName}
                                        maxLen={25}
                                      />
                                    </td>
                                    <td className="px-2 py-1">
                                      <TrimText
                                        text={subItem.description || "-"}
                                        maxLen={20}
                                      />
                                    </td>
                                    <td className="px-2 py-1">
                                      {subItem.hsnSac || "-"}
                                    </td>
                                    <td className="px-2 py-1">{subItem.type}</td>
                                    <td className="px-2 py-1">{subItem.stockUom || "Nos"}</td>
                                    <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                                      {(subItem.rejectedQty || 0).toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                      {(subItem.returnedQty || 0).toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                      {(subItem.replacedQty || 0).toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 min-w-32">
                                      <TrimText
                                        text={subItem.rejectionReason || "-"}
                                        maxLen={20}
                                      />
                                    </td>
                                    <td className="px-2 py-1">
                                      <span className={`${getStatusColor(subItem.status)} font-medium`}>
                                        {subItem.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          
                          {/* Remarks */}
                          {item.remarks && (
                            <div className="bg-gray-50 p-2 border-t border-gray-300">
                              <span className="text-gray-500 text-xs">Remarks:</span> {item.remarks}
                            </div>
                          )}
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

      <ToastContainer />
    </div>
  );
};

export default ReturnChallan;
