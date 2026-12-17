import React, { useState, useMemo } from "react";
import ReactPaginate from "react-paginate";
import { Search, Calendar, CircleX, FileText } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { FaBoxOpen, FaFilter } from "react-icons/fa"; // Added FaFilter import
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import RedTextBadge from "../Universal/RedTextBadge";

const JobWorkMaterialIssueRegister = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle
  const itemsPerPage = 25;

  // Dummy data based on Item Wise tab from MaterialIssuedList
  const dummyData = [
    {
      issueId: "MI-2025-007",
      jobOrderId: "PO-007/PRD-001",
      issuedAt: "2025-06-10T09:00:00Z",
      SKU_Code: "RM-366",
      itemName: "SMC Meter Box - 450MM X 375MM X 200MM for HTTV Meter",
      description: "X",
      type: "RM",
      hsnSac: "",
      uom: "Nos",
      location: "Store 1st Floor",
      requiredQty: 1.0,
      issuedTillDate: 0.0,
      issueQty: 0.0,
      pendingQty: 1.0,
      lastIssuedDate: "2025-06-10",
      status: "Pending",
      isAdditional: false,
    },
    {
      issueId: "MI-2025-007",
      jobOrderId: "PO-007/PRD-001",
      issuedAt: "2025-06-09T09:00:00Z",
      SKU_Code: "SFG-012",
      itemName: "LT CT 50/5A-0.5-5VA-WPL-3KA-SFG",
      description: "Resin Cast, Indoor LT CT of Ratio 50/5A, Class-0.5, 5 VA",
      type: "SFG",
      hsnSac: "123456",
      uom: "Nos",
      location: "Store 1st Floor",
      requiredQty: 4.0,
      issuedTillDate: 2.0,
      issueQty: 1.0,
      pendingQty: 1.0,
      lastIssuedDate: "2025-06-09",
      status: "In Progress",
      isAdditional: false,
    },
    {
      issueId: "MI-2025-007",
      jobOrderId: "PO-007/PRD-001",
      issuedAt: "2025-06-06T10:00:00Z",
      SKU_Code: "RM-1065",
      itemName: "PVC TIE 150MM WHITE",
      description: "100 Nos / Pkt.",
      type: "RM",
      hsnSac: "3917",
      uom: "Nos",
      location: "Store 1st Floor",
      requiredQty: 4.0,
      issuedTillDate: 2.0,
      issueQty: 2.0,
      pendingQty: 0.0,
      lastIssuedDate: "2025-06-06",
      status: "Completed",
      isAdditional: true,
    },
  ];

  // Filter data
  const filteredData = useMemo(() => {
    return dummyData.filter(
      (item) =>
        (item.issueId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.jobOrderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.SKU_Code.toLowerCase().includes(searchQuery.toLowerCase())) &&
        (statusFilter === "" || item.status === statusFilter) &&
        (!dateFrom || item.issuedAt.split("T")[0] >= dateFrom) &&
        (!dateTo || item.issuedAt.split("T")[0] <= dateTo)
    );
  }, [searchQuery, statusFilter, dateFrom, dateTo]);

  // Pagination logic
  const pageCount = Math.ceil(filteredData.length / itemsPerPage);
  const currentItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredData.slice(offset, offset + itemsPerPage);
  }, [filteredData, currentPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FaBoxOpen size={20} />
            <RedTextBadge label="Job Work Material Issue Register" />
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
              placeholder="Search by Issue ID, Job Order ID, or SKU Code..."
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
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(0);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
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

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
            <tr>
              <th className="p-2 text-left font-semibold">#</th>
              <th className="p-2 text-left font-semibold">Issue ID</th>
              <th className="p-2 text-left font-semibold">Job Order ID</th>
              <th className="p-2 text-left font-semibold">SKU Code</th>
              <th className="p-2 text-left font-semibold">Item Name</th>
              <th className="p-2 text-left font-semibold">Description</th>
              <th className="p-2 text-left font-semibold">Type</th>
              <th className="p-2 text-left font-semibold">UOM</th>
              <th className="p-2 text-left font-semibold">Req. Qty</th>
              <th className="p-2 text-left font-semibold">Issued Qty</th>
              <th className="p-2 text-left font-semibold">Pending Qty</th>
              <th className="p-2 text-left font-semibold">Issued At</th>
              <th className="p-2 text-left font-semibold">Last Issued</th>
              <th className="p-2 text-left font-semibold">Status</th>
              <th className="p-2 text-left font-semibold">Item Type</th>
            </tr>
          </thead>
          <tbody>
            {currentItems.length > 0 ? (
              currentItems.map((item, index) => (
                <tr
                  key={`${item.issueId}-${item.SKU_Code}`}
                  className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200"
                >
                  <td className="px-2 py-1">
                    {currentPage * itemsPerPage + index + 1}
                  </td>
                  <td className="px-2 py-1">{item.issueId}</td>
                  <td className="px-2 py-1">{item.jobOrderId}</td>
                  <td className="px-2 py-1">{item.SKU_Code}</td>
                  <td className="px-2 py-1">
                    <TrimText text={item.itemName} maxLen={30} />
                  </td>
                  <td className="px-2 py-1">
                    <TrimText text={item.description || "-"} maxLen={30} />
                  </td>
                  <td className="px-2 py-1">{item.type}</td>
                  <td className="px-2 py-1">{item.uom}</td>
                  <td className="px-2 py-1">{item.requiredQty.toFixed(3)}</td>
                  <td className="px-2 py-1">{item.issueQty.toFixed(3)}</td>
                  <td className="px-2 py-1">{item.pendingQty.toFixed(3)}</td>
                  <td className="px-2 py-1 text-nowrap">
                    {formatDateWithTime(item.issuedAt)}
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {item.lastIssuedDate
                      ? formatDateOnly(item.lastIssuedDate)
                      : "-"}
                  </td>
                  <td className="px-2 py-1">{item.status}</td>
                  <td className="px-2 py-1">
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        item.isAdditional
                          ? "bg-blue-100 text-blue-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {item.isAdditional ? "Additional" : "BOM"}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <TableNoData message="No material issue records found for the selected criteria." />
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

export default JobWorkMaterialIssueRegister;