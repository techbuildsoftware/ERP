import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import AddRMModal from "./AddRMModal";
import EditRMModal from "./EditRMModal";
import {
  HiPlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineX,
} from "react-icons/hi";
import ReactPaginate from "react-paginate";
import BarLoader from "react-spinners/BarLoader";
import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import RawMaterialDetailModal from "./RawMaterialDetailModal";
import { FaFilePdf, FaSearch, FaFilter } from "react-icons/fa";
import { formatDateWithTime } from "../Universal/formatDate";
import {
  getStyleForItemStatus,
  getStyleForItemRequired,
} from "../Universal/colorStyles";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import TrimText from "../Universal/TrimText";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";

function RMMaster() {
  const [rawMaterials, setRawMaterials] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All"); // <-- ADDED: status filter state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(100);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedRM, setSelectedRM] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [modalImage, setModalImage] = useState(null);
  const { backendUrl } = useTheme();
  const navigate = useNavigate();
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle

  const userRole = localStorage.getItem("role");

  // Server-side pagination state
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 100,
    hasNextPage: false,
    hasPrevPage: false,
  });

  useEffect(() => {
    fetchRawMaterials();
  }, [backendUrl, currentPage, searchQuery, statusFilter]);

  const fetchRawMaterials = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        search: searchQuery,
        status: statusFilter,
        sortBy: "createdAt",
        sortOrder: "desc",
      });

      const response = await axios.get(
        `${backendUrl}/api/rmproducts?${params}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const sortedData = response.data.data.sort((a, b) => {
        const aIsNum = /^\d/.test(a.itemName);
        const bIsNum = /^\d/.test(b.itemName);

        if (aIsNum && !bIsNum) return -1;
        if (!aIsNum && bIsNum) return 1;

        return a.itemName.localeCompare(b.itemName, undefined, {
          numeric: true,
          sensitivity: "base",
        });
      });

      setRawMaterials(sortedData);

      setPagination(response.data.pagination);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load raw materials.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected + 1); // ReactPaginate uses 0-based indexing, our API uses 1-based
  };

  const handleDeleteRM = async (id) => {
    toast.error("You do not have persmisison to perform this action!");
    return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this raw material?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/rmproducts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRawMaterials((prev) => prev.filter((rm) => rm._id !== id));
      Swal.fire("Deleted!", "Raw material has been deleted.", "success");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Error deleting raw material."
      );
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to change the status of this Raw Material?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, change it!",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `${backendUrl}/api/rmproducts/${id}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRawMaterials((prev) =>
        prev.map((rm) => (rm._id === id ? { ...rm, status: newStatus } : rm))
      );

      toast.success("Status updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status.");
    }
  };

  const openEditModal = (rawMaterial) => {
    setSelectedRM(rawMaterial);
    setIsEditModalOpen(true);
  };

  const isImage = (url) => /\.(jpg|jpeg|png|gif)$/i.test(url);
  const isPDF = (url) => /\.pdf$/i.test(url);

  const openImageModal = (imageUrl) => {
    setModalImage(imageUrl);
  };

  const closeImageModal = () => {
    setModalImage(null);
  };

  const handleRowClick = (rm) => {
    if (window.innerWidth < 768) {
      setSelectedRM(rm);
      setIsDetailModalOpen(true);
    }
  };

  return (
    <>
      <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
          <div className="flex items-center justify-between w-full lg:w-auto">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <RedTextBadge label="Raw Materials" />{" "}
              <span className="text-sm font-semibold text-gray-500">({pagination.totalItems})</span>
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
                placeholder="Search raw materials..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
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
                      setCurrentPage(1);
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
              {userRole === "admin" && (
                <button
                  onClick={() => navigate("/add-rm")}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
                >
                  <HiPlus size={16} /> Add R.M.
                </button>
              )}
            </div>
          </div>
        </div>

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
                </th> */}
                {/* <th className="p-2 font-semibold hidden sm:table-cell">
                  Updated At
                </th> */}
                <th className="p-2 font-semibold">SKU Code</th>
                <th className="p-2 font-semibold ">Item Name</th>
                <th className="p-2 font-semibold hidden sm:table-cell ">
                  Description
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  HSN/SAC
                </th>
                {/* <th className="p-2 font-semibold hidden sm:table-cell">Type</th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Qual. Insp.
                </th> */}
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Location
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell cursor-help relative group">
                  Base Qty
                  <div className="absolute font-semibold z-10 hidden group-hover:block bg-gray-700 text-white text-xs p-2 rounded w-64 top-full mt-1 shadow-md">
                    Base Qty is used for basic purchase to stock convertion
                    factor. <br />
                    <br /> For example, <br />
                    <br />1 Kg (Base Qty) = 48 Nos (Stock Qty).
                  </div>
                </th>

                <th className="p-2 font-semibold hidden sm:table-cell">
                  Pkg Qty
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell">MOQ</th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Base Price
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Pur. Uom
                </th>
                {/* <th className="p-2 font-semibold hidden sm:table-cell">GST</th> */}
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Stock Qty
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Stock Uom
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Attachment
                </th>
                <th className="p-2 font-semibold">Status</th>
                {/* <th className="p-2 font-semibold">Created By</th> */}
                {userRole === "admin" && (
                  <th className="p-2 font-semibold text-center">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white text-[13px]">
              {isLoading ? (
                <TableLoader />
              ) : error ? (
                <TableError error={error} />
              ) : rawMaterials.length === 0 ? (
                <TableNoData message="No Raw Materials found." />
              ) : (
                rawMaterials.map((rm, index) => (
                  <tr
                    key={rm._id}
                    onClick={() => handleRowClick(rm)}
                    className="border-b divide-x text-xs text-gray-800 text-nowrap overflow-auto divide-gray-200 border-gray-200 hover:bg-red-50"
                  >
                    <td className="py-0.5 px-2">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {formatDateWithTime(rm.createdAt)}
                    </td> */}
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {formatDateWithTime(rm.updatedAt)}
                    </td> */}
                    <td className="py-0.5 px-2">{rm.SKU_Code}</td>
                    <td className="py-0.5 px-2">
                      <div className="min-w-[280px] max-w-[280px] whitespace-normal break-words">
                        {rm.itemName || "-"}
                      </div>
                    </td>

                    <td className="py-0.5 px-1 hidden sm:table-cell">
                      <div className="min-w-[280px] max-w-[280px] whitespace-normal break-words">
                        <TrimText text={rm.description || "-"} index={index} />
                      </div>
                    </td>

                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.hsnSac || "-"}
                    </td>
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.type}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded ${getStyleForItemRequired(
                          rm.qualityInspection
                        )}`}
                      >
                        {rm.qualityInspection}
                      </span>
                    </td> */}
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.location}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.baseQuantity || "-"}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.packagingQuantity || "-"}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.moq}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.basePrice || "-"}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.uom}
                    </td>
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.gstPercentage}
                    </td> */}
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.conversionQty || "-"}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.conversionUom || "-"}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {rm.file ? (
                        isPDF(rm.file) ? (
                          <a
                            href={`${backendUrl}${rm.file}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <FaFilePdf size={20} className="text-red-600" />
                          </a>
                        ) : isImage(rm.file) ? (
                          <img
                            src={`${backendUrl}${rm.file}`}
                            alt="Attachment"
                            className="object-cover cursor-pointer w-20 h-20"
                            onClick={(e) => {
                              e.stopPropagation();
                              openImageModal(`${backendUrl}${rm.file}`);
                            }}
                          />
                        ) : (
                          "-"
                        )
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="py-0.5 px-2">
                      {userRole === "admin" ? (
                        <select
                          value={rm.status}
                          onChange={(e) =>
                            handleStatusChange(rm._id, e.target.value)
                          }
                          className={`px-2 py-0.5 cursor-pointer font-semibold text-[10px] rounded ${getStyleForItemStatus(
                            rm.status
                          )}`}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      ) : (
                        rm.status
                      )}
                    </td>
                    {/* <td className="py-0.5 px-2 capitalize">
                      {rm.createdBy?.name || "-"}
                    </td> */}
                    {userRole === "admin" && (
                      <td className="py-0.5 px-2 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(rm);
                          }}
                          className="text-blue-600 cursor-pointer hover:text-blue-800 mr-2"
                        >
                          <HiOutlinePencil size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRM(rm._id);
                          }}
                          className="text-red-600 cursor-pointer hover:text-red-800"
                        >
                          <HiOutlineTrash size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
          <div className="text-xs text-gray-700 order-1 sm:order-[0]">
            Showing{" "}
            {pagination.totalItems === 0
              ? 0
              : (currentPage - 1) * itemsPerPage + 1}{" "}
            to {Math.min(currentPage * itemsPerPage, pagination.totalItems)} of{" "}
            {pagination.totalItems} entries
          </div>
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            pageCount={pagination.totalPages}
            onPageChange={handlePageChange}
            forcePage={currentPage - 1} // Convert to 0-based for ReactPaginate
          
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

        {modalImage && (
          <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
            <div className="relative bg-white p-4 rounded-lg w-10/12 sm:max-w-3xl max-h-[90vh] overflow-auto">
              <button
                onClick={closeImageModal}
                className="absolute top-2 right-2 text-gray-600 hover:text-red-800"
              >
                <HiOutlineX size={24} />
              </button>
              <img
                src={modalImage}
                alt="Full view"
                className="w-full h-auto mt-4"
              />
            </div>
          </div>
        )}

        {isEditModalOpen && (
          <EditRMModal
            rawMaterial={selectedRM}
            onClose={() => setIsEditModalOpen(false)}
            onSubmit={fetchRawMaterials}
          />
        )}

        {isDetailModalOpen && (
          <RawMaterialDetailModal
            rawMaterial={selectedRM}
            onClose={() => setIsDetailModalOpen(false)}
            onEdit={openEditModal}
            onDelete={handleDeleteRM}
            role={userRole}
            openImageModal={openImageModal}
          />
        )}

        <ToastContainer />
      </div>
    </>
  );
}

export default RMMaster;
