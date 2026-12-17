import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  HiPlus,
  HiOutlineDownload,
  HiOutlinePencil,
  HiOutlineTrash,
} from "react-icons/hi";
import ReactPaginate from "react-paginate";

import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AddVendorModal from "./AddVendor/AddVendorModal";
import EditVendorModal from "./EditVendorModal";
import { VendorExpandedDetails, VendorNestedDetails } from "./VendorDetails";
import { FaSearch } from "react-icons/fa";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { formatDateWithTime } from "../Universal/formatDate";
import { getStyleForItemStatus } from "../Universal/colorStyles";
import TrimText from "../Universal/TrimText";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import { canAccessRoute } from "../../utils/rolePermissions";

function VendorMaster() {
  const { backendUrl } = useTheme();
  const [vendors, setVendors] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage] = useState(100);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const userRole = localStorage.getItem("role");
  const canEditVendorMaster = canAccessRoute(
    userRole,
    "/vendor-master",
    "edit",
  );
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false); // Toggle for mobile filters

  useEffect(() => {
    const fetchVendors = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/vendors`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVendors(response.data);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch vendors");
      } finally {
        setIsLoading(false);
      }
    };
    fetchVendors();
  }, [backendUrl]);

  const filteredVendors = useMemo(() => {
    let list = vendors;

    // Apply search
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      list = vendors.filter((vendor) => {
        return (
          vendor.vendorName?.toLowerCase().includes(lowerQuery) ||
          vendor.vendorCode?.toLowerCase().includes(lowerQuery) ||
          vendor.natureOfBusiness?.toLowerCase().includes(lowerQuery) ||
          vendor.address?.toLowerCase().includes(lowerQuery) ||
          vendor.city?.toLowerCase().includes(lowerQuery) ||
          vendor.state?.toLowerCase().includes(lowerQuery) ||
          vendor.country?.toLowerCase().includes(lowerQuery) ||
          vendor.postalCode?.toString().toLowerCase().includes(lowerQuery) ||
          vendor.gstin?.toLowerCase().includes(lowerQuery) ||
          vendor.createdBy?.name?.toLowerCase().includes(lowerQuery)
        );
      });
    }

    // Apply status filter
    if (statusFilter !== "All") {
      list = list.filter(
        (vendor) =>
          (vendor.status || "").toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // Always sort alphabetically by Vendor Name
    return [...list].sort((a, b) =>
      (a.vendorName || "").localeCompare(b.vendorName || "", undefined, {
        sensitivity: "base",
      })
    );
  }, [vendors, searchQuery, statusFilter]);

  const pageCount = Math.ceil(filteredVendors.length / itemsPerPage);
  const currentPageItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredVendors.slice(offset, offset + itemsPerPage);
  }, [filteredVendors, currentPage, itemsPerPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRow(null); // Close expanded row on page change
  };

  const handleDeleteVendor = async (id) => {
    toast.error("You do not have persmisison to perform this action!");
    return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this vendor?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/vendors/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVendors((prev) => prev.filter((vendor) => vendor._id !== id));
      Swal.fire("Deleted!", "Vendor has been deleted.", "success");
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting vendor.");
    }
  };

  const toggleRowExpansion = (id) => {
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  const openEditModal = (vendor) => {
    setSelectedVendor(vendor);
    setIsEditModalOpen(true);
  };

  const handleExportVendors = () => {
    if (!vendors.length) {
      toast.error("No vendor data available to export.");
      return;
    }

    const mainColumns = [
      { key: "vendorName", label: "Vendor Name" },
      { key: "email", label: "Vendor Email" },
      { key: "natureOfBusiness", label: "Nature of Business" },
      { key: "address", label: "Address" },
      { key: "country", label: "Country" },
      { key: "state", label: "State" },
      { key: "city", label: "City" },
      { key: "postalCode", label: "Postal Code" },
      { key: "gstin", label: "GSTIN" },
      { key: "factoryAddress", label: "Factory/Store Address" },
      { key: "factoryCountry", label: "Factory Country" },
      { key: "factoryState", label: "Factory State" },
      { key: "factoryCity", label: "Factory City" },
      { key: "factoryPostalCode", label: "Factory Postal Code" },
      { key: "bankName", label: "Bank Name" },
      { key: "branch", label: "Branch" },
      { key: "accountNo", label: "Account No." },
      { key: "ifscCode", label: "IFSC Code" },
      { key: "priceTerms", label: "Price Terms" },
      { key: "paymentTerms", label: "Payment Terms" },
    ];

    const sortedVendors = [...vendors].sort((a, b) =>
      (a.vendorName || "").localeCompare(b.vendorName || "", undefined, {
        sensitivity: "base",
      })
    );

    const mainSheetData = [
      mainColumns.map((column) => column.label),
      ...sortedVendors.map((vendor) =>
        mainColumns.map((column) => vendor[column.key] ?? "")
      ),
    ];

    const contactSheetData = [
      [
        "Vendor Code",
        "Vendor Name",
        "Contact Person",
        "Designation",
        "Phone",
        "Email",
        "Information",
        "Status",
      ],
      ...sortedVendors.flatMap((vendor) => {
        if (!Array.isArray(vendor.contacts) || vendor.contacts.length === 0) {
          return [];
        }

        return vendor.contacts.map((contact) => [
          vendor.vendorCode || "",
          vendor.vendorName || "",
          contact.contactPerson || "",
          contact.designation || "",
          contact.phone || "",
          contact.email || "",
          contact.information || "",
          contact.status || "",
        ]);
      }),
    ];

    const mappingSheetData = [
      [
        "Vendor Code",
        "Vendor Name",
        "SKU Code",
        "Item Name",
        "Description",
        "HSN Code",
        "Type",
        "UOM",
        "Lead Time",
        "MOQ Qty",
        "MOQ UOM",
        "Rate",
        "Preference Index",
        "Status",
      ],
      ...sortedVendors.flatMap((vendor) => {
        if (!Array.isArray(vendor.mappings) || vendor.mappings.length === 0) {
          return [];
        }

        return vendor.mappings.map((mapping) => [
          vendor.vendorCode || "",
          vendor.vendorName || "",
          mapping.item?.sku || "",
          mapping.item?.label || "",
          mapping.item?.description || "",
          mapping.item?.hsnSac || "",
          mapping.item?.type || "",
          mapping.item?.uom || "",
          mapping.leadTime || "",
          mapping.moqQty || "",
          mapping.moqUom || "",
          mapping.rate ?? "",
          mapping.preferenceIndex || "",
          mapping.status || "",
        ]);
      }),
    ];

    const workbook = XLSX.utils.book_new();
    const mainSheet = XLSX.utils.aoa_to_sheet(mainSheetData);
    const contactSheet = XLSX.utils.aoa_to_sheet(contactSheetData);
    const mappingSheet = XLSX.utils.aoa_to_sheet(mappingSheetData);

    mainSheet["!cols"] = [
      { wch: 28 },
      { wch: 28 },
      { wch: 20 },
      { wch: 34 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 14 },
      { wch: 18 },
      { wch: 34 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 24 },
    ];

    contactSheet["!cols"] = [
      { wch: 14 },
      { wch: 28 },
      { wch: 22 },
      { wch: 18 },
      { wch: 16 },
      { wch: 28 },
      { wch: 18 },
      { wch: 12 },
    ];

    mappingSheet["!cols"] = [
      { wch: 14 },
      { wch: 28 },
      { wch: 14 },
      { wch: 28 },
      { wch: 32 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 16 },
      { wch: 12 },
    ];

    XLSX.utils.book_append_sheet(workbook, mainSheet, "Vendor Master");
    XLSX.utils.book_append_sheet(workbook, contactSheet, "Contact Persons");
    XLSX.utils.book_append_sheet(workbook, mappingSheet, "Raw Materials");

    const today = new Date().toISOString().split("T")[0];
    XLSX.writeFile(workbook, `vendor_master_${today}.xlsx`);

    toast.success("Vendor master exported successfully.");
  };

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <RedTextBadge label="Suppliers " />{" "}
            <span className="text-sm font-semibold text-gray-500">({vendors.length})</span>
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
              placeholder="Search by Vendor Code or Name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Tabs */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200">
              {["Active", "Inactive", "All"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setStatusFilter(tab);
                    setCurrentPage(0);
                    setExpandedRow(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    statusFilter === tab
                      ? tab === "Active"
                        ? "bg-green-600 text-white shadow-sm"
                        : tab === "Inactive"
                        ? "bg-red-600 text-white shadow-sm"
                        : "bg-blue-600 text-white shadow-sm"
                      : "text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {tab === "All" ? "Reset" : tab}
                </button>
              ))}
            </div>

            {/* Action Buttons */}
            {canEditVendorMaster && (
              <button
                onClick={handleExportVendors}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition shadow-sm whitespace-nowrap"
              >
                <HiOutlineDownload size={14} /> Export
              </button>
            )}
            {canEditVendorMaster && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
              >
                <HiPlus size={16} /> Add Vendor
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
              <th className="p-2 font-semibold tracking-wide">#</th>
              {/* <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Created At
              </th>
              <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Updated At
              </th> */}
              <th className="p-2 font-semibold tracking-wide">Vendor Code</th>
              <th className="p-2 font-semibold tracking-wide">Vendor Name</th>
              <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Nature of Business
              </th>
              {/* <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Address
              </th> */}
              <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                City
              </th>
              {/* <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                State
              </th>
              <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Country
              </th>
              <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Postal Code
              </th> */}
              <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                GSTIN
              </th>
              <th className="p-2 font-semibold tracking-wide">Status</th>
              {/* <th className="p-2 font-semibold tracking-wide hidden sm:table-cell">
                Created By
              </th> */}
              <th className="p-2 font-semibold tracking-wide text-center">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white">
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError error={error} />
            ) : currentPageItems.length === 0 ? (
              <TableNoData message="No vendors found." />
            ) : (
              currentPageItems.map((vendor, index) => (
                <React.Fragment key={vendor._id}>
                  <tr
                    className={`${
                      expandedRow === vendor._id ? "bg-red-50" : "hover:bg-red-50"
                    } border-b text-nowrap text-xs border-gray-200 divide-x divide-gray-200 cursor-pointer`}
                    onClick={() => toggleRowExpansion(vendor._id)}
                  >
                    <td className="px-2 py-1">
                      {currentPage * itemsPerPage + index + 1}
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {formatDateWithTime(vendor.createdAt)}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {formatDateWithTime(vendor.updatedAt)}
                    </td> */}
                    <td className="px-2 py-1 uppercase">
                      {vendor.vendorCode}
                    </td>
                    <td className="px-2 py-1">
                      {<TrimText text={vendor.vendorName} />}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {<TrimText text={vendor.natureOfBusiness} />}
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {<TrimText text={vendor.address} />}
                    </td> */}
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {vendor.city}
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {vendor.state}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {vendor.country}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {vendor.postalCode}
                    </td> */}
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {vendor.gstin}
                    </td>
                    <td className="px-2 py-1">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded ${getStyleForItemStatus(
                          vendor.status
                        )}`}
                      >
                        {vendor.status}
                      </span>
                    </td>
                    {/* <td className="px-2 py-1 hidden sm:table-cell">
                      {vendor.createdBy?.name || "-"}
                    </td> */}
                    <td className="px-2 py-1 text-center space-x-1">
                      {canEditVendorMaster && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(vendor);
                            }}
                            className="text-green-600 hover:text-green-800 text-xs"
                          >
                            <HiOutlinePencil size={16} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteVendor(vendor._id);
                            }}
                            className="text-red-600 hover:text-red-800 text-xs"
                          >
                            <HiOutlineTrash size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                  {expandedRow === vendor._id && (
                    <tr className="">
                      <td colSpan={20}>
                        <div className="p-2 bg-gray-100">
                          <div className="hidden sm:block">
                            <div className="mt-4 sm:mt-0 sm:border sm:p-2 rounded-md border-gray-300">
                              <VendorExpandedDetails vendor={vendor} />
                              <VendorNestedDetails vendor={vendor} />
                            </div>
                          </div>
                          <div className="block sm:hidden">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <strong>S. No.:</strong>{" "}
                                {currentPage * itemsPerPage + index + 1}
                              </div>
                              <div>
                                <strong>Created At:</strong>{" "}
                                {formatDateWithTime(vendor.createdAt)}
                              </div>
                              <div>
                                <strong>Updated At:</strong>{" "}
                                {formatDateWithTime(vendor.updatedAt)}
                              </div>
                              <div>
                                <strong>Nature of Business:</strong>{" "}
                                {vendor.natureOfBusiness}
                              </div>
                              <div>
                                <strong>Address:</strong> {vendor.address}
                              </div>
                              <div>
                                <strong>City:</strong> {vendor.city}
                              </div>
                              <div>
                                <strong>State:</strong> {vendor.state}
                              </div>
                              <div>
                                <strong>Country:</strong> {vendor.country}
                              </div>
                              <div>
                                <strong>Postal Code:</strong>{" "}
                                {vendor.postalCode}
                              </div>
                              <div>
                                <strong>GSTIN:</strong> {vendor.gstin}
                              </div>
                              <div>
                                <strong>Created By:</strong>{" "}
                                {vendor.createdBy?.name || "-"}
                              </div>
                            </div>
                            <div className="mt-4 sm:mt-0 sm:border sm:p-2 rounded-md border-gray-300">
                              <VendorExpandedDetails vendor={vendor} />
                              <VendorNestedDetails vendor={vendor} />
                            </div>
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
          {filteredVendors.length === 0
            ? 0
            : currentPage * itemsPerPage + 1}{" "}
          to {currentPage * itemsPerPage + currentPageItems.length} of{" "}
          {filteredVendors.length} entries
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
        <AddVendorModal
          show={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={(newVendors) => {
            setVendors((prev) => [...prev, ...newVendors]);
          }}
        />
      )}

      {isEditModalOpen && selectedVendor && (
        <EditVendorModal
          show={isEditModalOpen}
          vendor={selectedVendor}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={(updatedVendor) => {
            setVendors((prev) =>
              prev.map((v) => (v._id === updatedVendor._id ? updatedVendor : v))
            );
          }}
        />
      )}
    </div>
  );
}

export default VendorMaster;
