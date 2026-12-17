import React, { useState, useMemo, useEffect } from "react";
import ReactPaginate from "react-paginate";
import { Search, Calendar } from "lucide-react";
import { TableNoData, TableLoader, TableError } from "../Universal/TableLoader";
import { FaCartFlatbed, FaFilter } from "react-icons/fa6";
import { formatDateOnly } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import RedTextBadge from "../Universal/RedTextBadge";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";

const JobWorkMaterialReceiptRegister = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [receiptData, setReceiptData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 25;
  const { backendUrl } = useTheme();

  useEffect(() => {
    const fetchReceiptData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/material-inward/job-work/receipt-register`, {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            page: currentPage + 1,
            limit: itemsPerPage,
            searchQuery,
            dateFrom,
            dateTo,
          },
        });
        setReceiptData(response.data.data);
        setTotalPages(response.data.totalPages);
        setTotalItems(response.data.totalItems);
        setError(null);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch material receipt data");
        setReceiptData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchReceiptData();
  }, [backendUrl, currentPage, searchQuery, dateFrom, dateTo]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRow(null); // Close expanded row when page changes
  };

  const toggleRowExpansion = (index) => {
    setExpandedRow(expandedRow === index ? null : index);
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FaCartFlatbed size={20} />
            <RedTextBadge label="Job Work Material Receipt Register" />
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
              placeholder="Search by GRN No., Job Order No., or Vendor Name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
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

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-300 scrollbar-thin">
        <table className="min-w-full border-collapse border-spacing-0 text-xs">
          <thead className="bg-gray-200 text-gray-800 text-xs text-left sticky top-0 z-30">
            <tr>
              {[
                "#",
                "Receipt Date",
                "GRN No.",
                "Job Order No.",
                "Vendor",
                "SKU Code",
                "Item Name",
                "Description",
                "HSN/SAC",
                "Type",
                "UOM",
                "Original Qty.",
                "Latest Recvd. Qty.",
                "Total Recvd. Qty.",
                "Pending Qty.",
              ].map((header) => (
                <th key={header} className="p-2 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : receiptData.length === 0 ? (
              <TableNoData message="No Job Work GRN receipt records were found for the selected criteria." />
            ) : (
              receiptData.map((item, index) => (
                <React.Fragment key={`${item.grnNo}-${item.skuCode}-${index}`}>
                  <tr
                    className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 bg-white hover:bg-red-50 cursor-pointer"
                    onClick={() => toggleRowExpansion(index)}
                  >
                    <td className="px-2 py-1">
                      {currentPage * itemsPerPage + index + 1}
                    </td>
                    <td className="px-2 py-1">
                      {formatDateOnly(new Date(item.receiptDate))}
                    </td>
                    <td className="px-2 py-1">{item.grnNo}</td>
                    <td className="px-2 py-1">{item.jobOrderNo}</td>
                    <td className="px-2 py-1">
                      <TrimText text={item.vendorName || "Inhouse"} maxLen={20} />
                    </td>
                    <td className="px-2 py-1">{item.skuCode}</td>
                    <td className="px-2 py-1 min-w-64">
                      <TrimText text={item.itemName} maxLen={30} />
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={item.description || "-"} maxLen={30} />
                    </td>
                    <td className="px-2 py-1">{item.hsnSac || "-"}</td>
                    <td className="px-2 py-1">{item.type}</td>
                    <td className="px-2 py-1">{item.uom}</td>
                    <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                      {item.originalQty ? parseFloat(item.originalQty).toFixed(3) : "0.000"}
                    </td>
                    <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                      {item.latestReceiptQty ? parseFloat(item.latestReceiptQty).toFixed(3) : "0.000"}
                    </td>
                    <td className="px-2 py-1 bg-purple-50 text-purple-600 font-medium">
                      {item.receiptQtyTillDate ? parseFloat(item.receiptQtyTillDate).toFixed(3) : "0.000"}
                    </td>
                    <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                      {item.pendingQty ? parseFloat(item.pendingQty).toFixed(3) : "0.000"}
                    </td>
                  </tr>
                  {expandedRow === index && item.consumedMaterials && item.consumedMaterials.length > 0 && (
                    <tr>
                      <td colSpan="15" className="p-2 bg-gray-50">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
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
                                <th className="px-2 py-1 text-left font-medium">Latest Consumed Qty</th>
                                <th className="px-2 py-1 text-left font-medium">Consumed Till Date</th>
                              </tr>
                            </thead>
                            <tbody>
                              {item.consumedMaterials.map((rm, idx) => (
                                <tr
                                  key={idx}
                                  className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                >
                                  <td className="px-2 py-1">{idx + 1}</td>
                                  <td className="px-2 py-1">{rm.skuCode}</td>
                                  <td className="px-2 py-1">
                                    <TrimText text={rm.itemName} maxLen={30} />
                                  </td>
                                  <td className="px-2 py-1">
                                    <TrimText text={rm.description || "-"} maxLen={30} />
                                  </td>
                                  <td className="px-2 py-1">{rm.hsnSac || "-"}</td>
                                  <td className="px-2 py-1">{rm.type}</td>
                                  <td className="px-2 py-1">{rm.uom}</td>
                                  <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                    {rm.requiredQty ? parseFloat(rm.requiredQty).toFixed(3) : "0.000"}
                                  </td>
                                  <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                    {rm.issueQty ? parseFloat(rm.issueQty).toFixed(3) : "0.000"}
                                  </td>
                                  <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                    {rm.excessQty ? parseFloat(rm.excessQty).toFixed(3) : "0.000"}
                                  </td>
                                  <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                                    {rm.latestConsumedQty ? parseFloat(rm.latestConsumedQty).toFixed(3) : "0.000"}
                                  </td>
                                  <td className="px-2 py-1 bg-purple-50 text-purple-600 font-medium">
                                    {rm.consumedQtyTillDate ? parseFloat(rm.consumedQtyTillDate).toFixed(3) : "0.000"}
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalItems > 0 && (
        <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
          <div>
            Showing {currentPage * itemsPerPage + 1} to{" "}
            {Math.min((currentPage + 1) * itemsPerPage, totalItems)} of{" "}
            {totalItems} entries
          </div>
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={totalPages}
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
    </div>
  );
};

export default JobWorkMaterialReceiptRegister;
