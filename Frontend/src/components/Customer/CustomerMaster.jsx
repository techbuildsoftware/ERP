import React, { useState, useEffect, useMemo } from "react"; 
import axios from "axios";
import { HiPlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import ReactPaginate from "react-paginate";

import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AddCustomerModal from "./AddCustomer/AddCustomerModal";
import EditCustomerModal from "./EditCustomerModal";
import {
  CustomerContactDetails,
  CustomerDeliveryLocations,
  CustomerExpandedDetails,
  CustomerItemsMapping,
} from "./CustomerDetails";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { formatDateWithTime } from "../Universal/formatDate";
import { getStyleForItemStatus } from "../Universal/colorStyles";
import { FaSearch } from "react-icons/fa";
import TrimText from "../Universal/TrimText";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import { canAccessRoute } from "../../utils/rolePermissions";

function CustomerMaster() {
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage] = useState(100);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const { backendUrl } = useTheme();
  const [statusFilter, setStatusFilter] = useState("All");
  const userRole = localStorage.getItem("role") || "user";
  const canEditCustomerMaster = canAccessRoute(
    userRole,
    "/customer-master",
    "edit",
  );
  const [showFilters, setShowFilters] = useState(false); // Toggle for mobile filters

  useEffect(() => {
    fetchCustomers();
  }, [backendUrl]);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${backendUrl}/api/customers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCustomers(response.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch customers");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    let list = customers;

    // Apply search
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      list = customers.filter((customer) => {
        return (
          customer.customerName?.toLowerCase().includes(lowerQuery) ||
          customer.customerCode?.toLowerCase().includes(lowerQuery) ||
          customer.aliasName?.toLowerCase().includes(lowerQuery) ||
          customer.natureOfBusiness?.toLowerCase().includes(lowerQuery) ||
          customer.address?.toLowerCase().includes(lowerQuery) ||
          customer.city?.toLowerCase().includes(lowerQuery) ||
          customer.state?.toLowerCase().includes(lowerQuery) ||
          customer.country?.toLowerCase().includes(lowerQuery) ||
          customer.postalCode?.toString().toLowerCase().includes(lowerQuery) ||
          customer.gstin?.toLowerCase().includes(lowerQuery) ||
          customer.createdBy?.name?.toLowerCase().includes(lowerQuery)
        );
      });
    }

    // Apply status filter
    if (statusFilter !== "All") {
      list = list.filter(
        (customer) =>
          (customer.status || "").toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // Always sort by Customer Name alphabetically
    return [...list].sort((a, b) =>
      (a.customerName || "").localeCompare(b.customerName || "", undefined, {
        sensitivity: "base",
      })
    );
  }, [customers, searchQuery, statusFilter]);

  const pageCount = Math.ceil(filteredCustomers.length / itemsPerPage);
  const currentPageItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredCustomers.slice(offset, offset + itemsPerPage);
  }, [filteredCustomers, currentPage, itemsPerPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRow(null); // Close expanded row on page change
  };

  const handleDeleteCustomer = async (id) => {
    toast.error("You do not have persmisison to perform this action!");
    return;

    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this customer?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/customers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCustomers((prev) => prev.filter((customer) => customer._id !== id));
      Swal.fire("Deleted!", "Customer has been deleted.", "success");
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting customer.");
    }
  };

  const toggleRowExpansion = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const openEditModal = (customer) => {
    setSelectedCustomer(customer);
    setIsEditModalOpen(true);
  };

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <RedTextBadge label="Customers" />{" "}
            <span className="text-sm">({customers.length})</span>
          </h1>
          <FaFilter
            size={18}
            className="block lg:hidden cursor-pointer"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* Search field and Add button */}
        <div
          className={`w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm transition-all duration-200 ${
            showFilters ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-500 transition-all duration-200">
            <FaSearch className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Customer Code or Name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                setStatusFilter("Active");
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition whitespace-nowrap shadow-sm ${
                statusFilter === "Active"
                  ? "bg-green-600 text-white shadow-green-500/30"
                  : "bg-green-50 border border-green-200 text-green-700 hover:bg-green-100"
              }`}
              title="Show Active only"
            >
              Active
            </button>
            <button
              onClick={() => {
                setStatusFilter("Inactive");
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition whitespace-nowrap shadow-sm ${
                statusFilter === "Inactive"
                  ? "bg-red-600 text-white shadow-red-500/30"
                  : "bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
              }`}
              title="Show Inactive only"
            >
              Inactive
            </button>
            <button
              onClick={() => {
                setStatusFilter("All");
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition whitespace-nowrap shadow-sm ${
                statusFilter === "All"
                  ? "bg-blue-600 text-white shadow-blue-500/30"
                  : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100"
              }`}
              title="Show All"
            >
              Reset
            </button>
            {canEditCustomerMaster && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-2.5 py-1.5 text-[11px] font-medium bg-red-600 text-white rounded-md hover:bg-red-700 shadow-sm shadow-red-500/30 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <HiPlus size={14} /> Customer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div
        className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse text-sm whitespace-nowrap">
          <thead className="sticky top-0 z-30 bg-gray-200 text-nowrap text-xs text-left text-gray-800">
            <tr>
              <th className="p-2 font-semibold">#</th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                Created At
              </th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Updated At
              </th> */}
              <th className="p-2 font-semibold">Cust. Code</th>
              <th className="p-2 font-semibold">Cust. Name</th>
              <th className="p-2 font-semibold hidden sm:table-cell">Alias</th>
              <th
                className="p-2 font-semibold hidden sm:table-cell"
                title="Nature of Business"
              >
                NOB
              </th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                Address
              </th> */}
              <th className="p-2 font-semibold hidden sm:table-cell">City</th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">State</th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Country
              </th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Postal Code
              </th> */}
              <th className="p-2 font-semibold hidden sm:table-cell">GSTIN</th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold">Made to Stock</th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                Created By
              </th> */}
              <th className="p-2 font-semibold text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white">
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError error={error} />
            ) : currentPageItems.length === 0 ? (
              <TableNoData message="No customers found." />
            ) : (
              currentPageItems.map((customer, index) => (
                <React.Fragment key={customer._id}>
                  <tr
                    className={`${
                      expandedRow === customer._id
                        ? "bg-red-50"
                        : "hover:bg-red-50"
                    } border-b text-nowrap text-xs border-gray-200 divide-x divide-gray-200 cursor-pointer`}
                    onClick={() => toggleRowExpansion(customer._id)}
                  >
                    <td className="px-2 py-1">
                      {currentPage * itemsPerPage + index + 1}
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {formatDateWithTime(customer.createdAt)}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {formatDateWithTime(customer.updatedAt)}
                    </td> */}
                    <td className="px-2 py-1 uppercase">
                      {customer.customerCode}
                    </td>
                    <td className="px-2 py-1">
                      {<TrimText text={customer.customerName} />}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {<TrimText text={customer.aliasName} />}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {<TrimText text={customer.natureOfBusiness} />}
                    </td>
                    {/* <td className="px-2 py-1 text-wrap hidden sm:table-cell">
                      {<TrimText text={customer.address} />}
                    </td> */}
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {customer.city}
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {customer.state}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {customer.country}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {customer.postalCode}
                    </td> */}
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {customer.gstin}
                    </td>
                    <td className="px-2 py-1">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${getStyleForItemStatus(
                          customer.status
                        )}`}
                      >
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-2 py-1 text-center">
                      {customer.madeToStock ? (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-green-100 text-green-800 font-medium">
                          Yes
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-gray-100 text-gray-600 font-medium">
                          No
                        </span>
                      )}
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {customer.createdBy?.name || "-"}
                    </td> */}
                    <td className="px-2 py-1 text-center space-x-1">
                      {canEditCustomerMaster && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(customer);
                            }}
                            className="text-green-600 hover:text-green-800 text-xs"
                          >
                            <HiOutlinePencil size={16} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomer(customer._id);
                            }}
                            className="text-red-600 hover:text-red-800 text-xs"
                          >
                            <HiOutlineTrash size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                  {expandedRow === customer._id && (
                    <tr>
                      <td colSpan={16}>
                        <div className="p-2 bg-gray-100">
                          <div className="hidden sm:block">
                            <CustomerExpandedDetails customer={customer} />
                            <CustomerContactDetails customer={customer} />
                            <CustomerDeliveryLocations customer={customer} />
                            <CustomerItemsMapping customer={customer} />
                          </div>
                          <div className="block sm:hidden">
                            <div className="grid grid-cols-1 gap-2">
                              <div>
                                <strong>S. No.:</strong>{" "}
                                {currentPage * itemsPerPage + index + 1}
                              </div>
                              <div>
                                <strong>Created At:</strong>{" "}
                                {formatDateWithTime(customer.createdAt)}
                              </div>
                              <div>
                                <strong>Updated At:</strong>{" "}
                                {formatDateWithTime(customer.updatedAt)}
                              </div>
                              <div>
                                <strong>Alias:</strong>{" "}
                                {customer.aliasName || "-"}
                              </div>
                              <div>
                                <strong>Nature of Business:</strong>{" "}
                                {customer.natureOfBusiness || "-"}
                              </div>
                              <div>
                                <strong>Address:</strong>{" "}
                                {customer.address || "-"}
                              </div>
                              <div>
                                <strong>City:</strong> {customer.city || "-"}
                              </div>
                              <div>
                                <strong>State:</strong> {customer.state || "-"}
                              </div>
                              <div>
                                <strong>Country:</strong>{" "}
                                {customer.country || "-"}
                              </div>
                              <div>
                                <strong>Postal Code:</strong>{" "}
                                {customer.postalCode || "-"}
                              </div>
                              <div>
                                <strong>GSTIN:</strong> {customer.gstin || "-"}
                              </div>
                              <div>
                                <strong>Created By:</strong>{" "}
                                {customer.createdBy?.name || "-"}
                              </div>
                              <div>
                                <strong>Made to Stock:</strong>{" "}
                                {customer.madeToStock ? "Yes" : "No"}
                              </div>
                            </div>
                            <CustomerExpandedDetails customer={customer} />
                            <CustomerContactDetails customer={customer} />
                            <CustomerDeliveryLocations customer={customer} />
                            <CustomerItemsMapping customer={customer} />
                          </div>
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
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700 order-1 sm:order-[0]">
          Showing{" "}
          {filteredCustomers.length === 0 ? 0 : currentPage * itemsPerPage + 1}{" "}
          to {currentPage * itemsPerPage + currentPageItems.length} of{" "}
          {filteredCustomers.length} entries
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

      {isAddModalOpen && (
        <AddCustomerModal
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={fetchCustomers}
        />
      )}

      {isEditModalOpen && selectedCustomer && (
        <EditCustomerModal
          customer={selectedCustomer}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={fetchCustomers}
        />
      )}
    </div>
  );
}

export default CustomerMaster;
