import React, { useState, useEffect, useMemo } from "react";
import {
  CircleX,
  Package,
  FileText,
  Calendar,
  CircleDashed,
  ClockFading,
  CircleCheck,
  Search,
  ShoppingCart,
  BriefcaseBusiness,
  Clock,
} from "lucide-react";
import StatCard from "../Universal/StatCard";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader, TableError } from "../Universal/TableLoader";
import { toast, ToastContainer } from "react-toastify";
import ReactPaginate from "react-paginate";
import MaterialInwardModal from "./MaterialInwardModal";
import { HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import axios from "axios";
import MaterialInwardPDF from "./MaterialInwardPDF";
import { useTheme } from "../../context/ThemeContext";
import { FaFilter } from "react-icons/fa";
import RedTextBadge from "../Universal/RedTextBadge";
import { canAccessRoute } from "../../utils/rolePermissions";

const MaterialInward = () => {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");
  const canEditMaterialInward = canAccessRoute(
    userRole,
    "/material-inward",
    "edit",
  );
  const canDownloadMaterialInward = canAccessRoute(
    userRole,
    "/material-inward",
    "download",
  );
  const canDeleteMaterialInward = canAccessRoute(
    userRole,
    "/material-inward",
    "delete",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInward, setSelectedInward] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [materialInwards, setMaterialInwards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const itemsPerPage = 50;

  useEffect(() => {
    const fetchMaterialInwards = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${backendUrl}/api/material-inward`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMaterialInwards(response.data);
        setLoading(false);
      } catch (error) {
        setError(error.message);
        setLoading(false);
        toast.error(`Failed to fetch material inwards: ${error.message}`);
      }
    };
    fetchMaterialInwards();
  }, [backendUrl, token]);

  const filteredData = useMemo(() => {
    return materialInwards.filter(
      (item) =>
        (((item.grnNo || "").toLowerCase().includes(searchQuery.toLowerCase())) ||
          item.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.supplier.companyName
            .toLowerCase()
            .includes(searchQuery.toLowerCase())) &&
        (statusFilter === "" || item.poStatus === statusFilter) &&
        (!dateFrom || item.receivedAt.split("T")[0] >= dateFrom) &&
        (!dateTo || item.receivedAt.split("T")[0] <= dateTo)
    );
  }, [materialInwards, searchQuery, statusFilter, dateFrom, dateTo]);

  const inwardStats = useMemo(() => {
    const total = filteredData.length;
    const purchase = filteredData.filter(d => d.grnType === 'Purchase').length;
    const jobWork = filteredData.filter(d => d.grnType === 'Job Work' || d.grnType === 'JobWork').length;
    const completed = filteredData.filter(d => d.poStatus === 'Completed' || d.poStatus === 'Closed').length;
    const pending = total - completed;

    return { total, purchase, jobWork, completed, pending };
  }, [filteredData]);

  const pageCount = Math.ceil(filteredData.length / itemsPerPage);
  const offset = currentPage * itemsPerPage;
  const currentItems = useMemo(() => {
    return filteredData.slice(offset, offset + itemsPerPage);
  }, [filteredData, currentPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRow(null);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Open":
        return <CircleDashed size={14} className="text-red-500" />;
      case "Short Closed":
        return <ClockFading size={14} className="text-yellow-500" />;
      case "Completed":
        return <CircleCheck size={14} className="text-green-500" />;
      case "Closed":
        return <CircleX size={14} className="text-gray-500" />;
      default:
        return <CircleDashed size={14} className="text-red-500" />;
    }
  };

  const handleDownloadPDF = async (item) => {
    try {
      const pdfBlob = await MaterialInwardPDF.generatePDFBlob({
        grnNo: item.grnNo || "Not Generated",
        grnType: item.grnType,
        receivedAt: item.receivedAt,
        invoiceNo: item.invoiceNo,
        invoiceDate: item.invoiceDate,
        supplier: item.supplier,
        poNumber: item.poNumber,
        poStatus: item.poStatus,
        items: item.items,
        consumedRawMaterials: item.consumedRawMaterials,
        transport: item.transport,
        vertical: item.vertical || "",
      });
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `MaterialInward_${item.grnNo || item.poNumber || "Without_GRN"}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(`PDF downloaded for ${item.grnNo || item.poNumber || "material inward"}!`);
    } catch (error) {
      toast.error(`Failed to generate PDF: ${error.message}`);
    }
  };

  const handleEdit = (item) => {
    setSelectedInward(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (id, grnNo) => {
    if (window.confirm(`Are you sure you want to delete GRN ${grnNo}?`)) {
      try {
        await axios.delete(`${backendUrl}/api/material-inward/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMaterialInwards(materialInwards.filter((item) => item._id !== id));
        toast.success(`Material Inward ${grnNo} deleted successfully!`);
      } catch (error) {
        toast.error(`Failed to delete material inward: ${error.message}`);
      }
    }
  };

  const toggleRowExpansion = (itemId) => {
    setExpandedRow(expandedRow === itemId ? null : itemId);
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Package size={20} />
            <RedTextBadge label="Material Inward List" />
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
              placeholder="Search by GRN No, PO No, or Supplier..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full sm:w-auto px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(0);
                  setExpandedRow(null);
                }}
                className="w-full bg-transparent outline-none text-xs text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="Open">Open</option>
                <option value="Short Closed">Short Closed</option>
                <option value="Completed">Completed</option>
                <option value="Closed">Closed</option>
              </select>
              {statusFilter && (
                <CircleX
                  className="h-4 w-4 cursor-pointer text-gray-400"
                  onClick={() => {
                    setStatusFilter("");
                    setCurrentPage(0);
                    setExpandedRow(null);
                  }}
                />
              )}
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 w-full sm:w-auto px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(0);
                  setExpandedRow(null);
                }}
                className="w-full bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 w-full sm:w-auto px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(0);
                  setExpandedRow(null);
                }}
                className="w-full bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
            {canEditMaterialInward && (
              <button
                onClick={() => {
                  setSelectedInward(null);
                  setIsModalOpen(true);
                }}
                className="w-full sm:w-auto px-3 py-1.5 sm:px-4 sm:py-1.5 bg-blue-500 text-white rounded-lg text-xs font-semibold hover:bg-blue-600 whitespace-nowrap shadow-sm"
              >
                Inward Material
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
            <tr>
              <th className="px-2 py-1 text-left font-semibold">#</th>
              <th className="px-2 py-1 text-left font-semibold">Received At</th>
              <th className="px-2 py-1 text-left font-semibold">GRN No.</th>
              <th className="px-2 py-1 text-left font-semibold">GRN Type</th>
              <th className="px-2 py-1 text-left font-semibold">Invoice No.</th>
              <th className="px-2 py-1 text-left font-semibold">Invoice Date</th>
              <th className="px-2 py-1 text-left font-semibold">Supplier Name</th>
              <th className="px-2 py-1 text-left font-semibold">Transport</th>
              <th className="px-2 py-1 text-left font-semibold">PO No.</th>
              <th className="px-2 py-1 text-left font-semibold">Status</th>
              <th className="px-2 py-1 text-left font-semibold">PDF</th>
              <th className="px-2 py-1 text-left font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="12" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="11" className="h-16 text-center">
                  <TableError message={error} />
                </td>
              </tr>
            ) : currentItems.length > 0 ? (
              currentItems.map((item, index) => (
                <React.Fragment key={item._id}>
                  <tr
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200 cursor-pointer"
                    onClick={() => toggleRowExpansion(item._id)}
                  >
                    <td className="px-2 py-1">{index + offset + 1}</td>
                    <td className="px-2 py-1 text-nowrap">
                      {formatDateWithTime(item.receivedAt)}
                    </td>
                    <td className="px-2 py-1">{item.grnNo || "-"}</td>
                    <td className="px-2 py-1">{item.grnType}</td>
                    <td className="px-2 py-1">{item.invoiceNo}</td>
                    <td className="px-2 py-1 text-nowrap">
                      {formatDateOnly(item.invoiceDate)}
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={item.supplier.companyName} maxLen={20} />
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={item.transport?.vendorName || "-"} maxLen={20} />
                    </td>
                    <td className="px-2 py-1">{item.poNumber}</td>
                    <td className="px-2 py-1 flex items-center gap-1">
                      {getStatusIcon(item.poStatus)} {item.poStatus}
                    </td>
                    <td className="px-2 py-1">
                      {(canDownloadMaterialInward || canEditMaterialInward) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadPDF(item);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <FileText size={14} />
                        </button>
                      )}
                    </td>
                    <td className="px-2 py-1">
                      {canEditMaterialInward && (
                        <div className="flex items-center gap-1">
                          <button
                            className="text-green-600 hover:text-green-700"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(item);
                            }}
                          >
                            <HiOutlinePencil size={14} />
                          </button>
                          {canDeleteMaterialInward && (
                            <button
                              className="text-red-600 hover:text-red-800"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(item._id, item.grnNo || item.poNumber || "this record");
                              }}
                            >
                              <HiOutlineTrash size={14} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                  {expandedRow === item._id && (
                    <tr>
                      <td colSpan="12" className="p-2">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
                          <table className="min-w-full table-auto border-collapse text-xs">
                            <thead className="bg-gray-200 text-gray-700">
                              <tr>
                                {[
                                  "SKU Code",
                                  "Item Name",
                                  "Description",
                                  "HSN/SAC",
                                  "Type",
                                  "UOM",
                                  ...(item.grnType === "Purchase"
                                    ? ["Pck Qty"]
                                    : []),
                                  ...(item.grnType === "Purchase"
                                    ? ["Bal. Stk"]
                                    : []),
                                  "Balance Purch. Qty",
                                  item.grnType === "Purchase" ? "Rcv. Purch. Qty" : "Rcv. Qty",
                                  "Pen. Purch. Qty",
                                  ...(item.grnType === "Purchase"
                                    ? ["Pen. Stk"]
                                    : []),
                                  ...(item.grnType === "Purchase"
                                    ? ["Rate", "GST %", "Total Price"]
                                    : []),
                                ].map((header) => (
                                  <th
                                    key={header}
                                    className="px-2 py-1 text-left font-medium"
                                  >
                                    {header}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {item.items.map((subItem) => (
                                <tr
                                  key={subItem.SKU_Code}
                                  className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                >
                                  <td className="px-2 py-1">
                                    {subItem.SKU_Code}
                                  </td>
                                  <td className="px-2 py-1">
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
                                  <td className="px-2 py-1">{subItem.uom}</td>
                                  {item.grnType === "Purchase" && (
                                    <td className="px-2 py-1">
                                      {subItem.packagingQuantity.toFixed(3)}
                                    </td>
                                  )}
                                  {item.grnType === "Purchase" && (
                                    <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                      {subItem.balanceStock?.toFixed(3) || "0.000"} {subItem.conversionUom || ""}
                                    </td>
                                  )}
                                  <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                    {subItem.balanceQty.toFixed(3)}
                                  </td>
                                  <td className="px-2 py-1 bg-green-100 border-2 border-green-400">
                                    {item.grnType === "Purchase" ? (
                                      <div>
                                        <div className="font-semibold text-green-700">{subItem.receiveQty.toFixed(3)}</div>
                                        <div className="text-xs text-gray-600 mt-0.5 font-medium">
                                          Stk: {(subItem.receiveStock || 0).toFixed(3)} {subItem.conversionUom || ""}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="font-semibold text-green-700">{subItem.receiveQty.toFixed(3)}</div>
                                    )}
                                  </td>
                                  <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                    {subItem.pendingQty.toFixed(3)}
                                  </td>
                                  {item.grnType === "Purchase" && (
                                    <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                      {subItem.pendingStock?.toFixed(3) || "0.000"} {subItem.conversionUom || ""}
                                    </td>
                                  )}
                                  {item.grnType === "Purchase" && (
                                    <>
                                      <td className="px-2 py-1">
                                        ₹{subItem.lastPurchaseRate?.toFixed(2) || "0.00"}
                                      </td>
                                      <td className="px-2 py-1">
                                        {subItem.gstPercentage || 0}%
                                      </td>
                                      <td className="px-2 py-1 font-medium">
                                        ₹{subItem.totalPrice?.toFixed(2) || "0.00"}
                                      </td>
                                    </>
                                  )}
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
            ) : (
              <TableNoData message="No inward records found for the selected criteria." />
            )}
          </tbody>
        </table>
      </div>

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

      {isModalOpen && (
        <MaterialInwardModal
          onClose={() => {
            setIsModalOpen(false);
            setSelectedInward(null);
            // Refresh material inwards after modal close
            const fetchMaterialInwards = async () => {
              try {
                const response = await axios.get(
                  `${backendUrl}/api/material-inward`,
                  {
                    headers: { Authorization: `Bearer ${token}` },
                  }
                );
                setMaterialInwards(response.data);
              } catch (error) {
                toast.error(
                  `Failed to fetch material inwards: ${error.message}`
                );
              }
            };
            fetchMaterialInwards();
          }}
          inwardData={selectedInward}
        />
      )}

      <ToastContainer />
    </div>
  );
};

export default MaterialInward;
