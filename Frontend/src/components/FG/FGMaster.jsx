import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import {
  HiPlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineX,
  HiDocumentDownload,
  HiOutlineDocumentDownload,
  HiOutlineDocumentDuplicate,
} from "react-icons/hi";
import { FaFilePdf, FaSearch } from "react-icons/fa";
import ReactPaginate from "react-paginate";
import BarLoader from "react-spinners/BarLoader";
import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AddFGModal from "./AddFGModal";
import EditFGModal from "./EditFGModal";
import FGDetailModal from "./FGDetailModal";
import SFGNestedDetails from "./../SFG/SFGNestedDetails";
import FGBOMPDF from "./FGBOMPDF"; // New import for FG BOM PDF utility
import TrimText from "../Universal/TrimText";
import { formatDateWithTime } from "../Universal/formatDate";
import { TableLoader, TableError, TableNoData } from "../Universal/TableLoader";
import {
  getStyleForItemStatus,
  getStyleForItemRequired,
} from "../Universal/colorStyles";
import { useTheme } from "../../context/ThemeContext";
import CopyFGModal from "./CopyFGModal";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import { canAccessRoute } from "../../utils/rolePermissions";

function FGMaster() {
  const [fgItems, setFgItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);

  const [selectedFG, setSelectedFG] = useState(null);
  const [modalImage, setModalImage] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const { backendUrl } = useTheme();
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const userRole = localStorage.getItem("role");
  const canEditFgMaster = canAccessRoute(userRole, "/fg-master", "edit");
  const canDownloadFgMaster = canAccessRoute(userRole, "/fg-master", "download");
  const canDeleteFgMaster = canAccessRoute(userRole, "/fg-master", "delete");
  const searchDebounceRef = useRef(null);

  // Server-side pagination state
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 25,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Debounce search: wait 400ms after user stops typing before firing API
  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(searchDebounceRef.current);
  }, [searchQuery]);

  useEffect(() => {
    fetchFGItems();
  }, [backendUrl, currentPage, debouncedSearch, statusFilter]);

  const fetchFGItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        search: debouncedSearch,
        status: statusFilter,
        sortBy: "itemName",
        sortOrder: "asc",
      });

      const response = await axios.get(
        `${backendUrl}/api/fgproducts?${params}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Server already sorts — no client-side re-sort needed
      setFgItems(response.data.data);
      setPagination(response.data.pagination);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load FG items.");
    } finally {
      setIsLoading(false);
    }
  }, [backendUrl, currentPage, debouncedSearch, statusFilter, itemsPerPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected + 1); // ReactPaginate uses 0-based indexing, our API uses 1-based
  };

  const handleDeleteFG = async (id) => {
    toast.error("You do not have persmisison to perform this action!");
    return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this FG item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/fgproducts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFgItems((prev) => prev.filter((item) => item._id !== id));
      Swal.fire("Deleted!", "FG item has been deleted.", "success");
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting FG.");
    }
  };

  const handleDownloadBOM = async (fgItem) => {
    try {
      const blob = await FGBOMPDF.generatePDFBlob(fgItem);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `BOM_${fgItem.SKU_Code}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("FG BOM PDF downloaded successfully!");
    } catch (error) {
      toast.error("Failed to generate FG BOM PDF.");
      console.error(error);
    }
  };

  const toggleRowExpansion = (id) => {
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  const openEditModal = (fgItem) => {
    setSelectedFG(fgItem);
    setIsEditModalOpen(true);
  };

  const openCopyModal = (fgItem) => {
    setSelectedFG(fgItem);
    setIsCopyModalOpen(true);
  };

  const openImageModal = (imageUrl) => {
    setModalImage(imageUrl);
  };

  const closeImageModal = () => {
    setModalImage(null);
  };

  const isImage = (url) => /\.(jpg|jpeg|png|gif)$/i.test(url);
  const isPDF = (url) => /\.pdf$/i.test(url);

  const handleRowClick = (item) => {
    if (window.innerWidth < 640) {
      setSelectedDetail(item);
    } else {
      toggleRowExpansion(item._id);
    }
  };

  const handleToggleStatus = async (item, newStatus) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to change the status of this FG item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, change it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${backendUrl}/api/fgproducts/${item._id}`,
        { status: newStatus },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setFgItems((prev) =>
        prev.map((fg) =>
          fg._id === item._id ? { ...fg, status: response.data.status } : fg
        )
      );
      toast.success("Status updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status.");
    }
  };

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      <div className="flex flex-wrap items-center gap-3 mb-2 relative w-full">
        {/* Title */}
        <div className="flex items-center justify-between w-full sm:w-auto shrink-0">
          <h1 className="text-2xl font-bold">
            <RedTextBadge label="Finished Goods (FG)" />{" "}
            <span className="text-sm">({pagination.totalItems})</span>
          </h1>
          <FaFilter
            size={18}
            className="block sm:hidden cursor-pointer text-gray-500"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* Filters and Buttons */}
        <div
          className={`flex-1 flex flex-col sm:flex-row items-center gap-2 text-sm min-w-max ${
            showFilters ? "flex" : "hidden sm:flex"
          }`}
        >
          <div className="flex-1 flex items-center gap-2 bg-white border border-gray-300 w-full px-2 py-1.5 rounded-md shadow-sm focus-within:ring-1 focus-within:ring-red-500 transition duration-200">
            <FaSearch className="text-gray-400 text-sm shrink-0" />
            <input
              type="text"
              placeholder="Search by SKU, Item Name, etc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400 text-xs sm:text-sm"
            />
          </div>
          
          <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto overflow-x-auto no-scrollbar">
            <button
              onClick={() => {
                setStatusFilter("Active");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shadow-sm flex-1 sm:flex-none ${
                statusFilter === "Active"
                  ? "bg-green-600 text-white"
                  : "bg-green-200 text-gray-700 hover:bg-green-100"
              }`}
              title="Show Active only"
            >
              Active
            </button>
            <button
              onClick={() => {
                setStatusFilter("Inactive");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shadow-sm flex-1 sm:flex-none ${
                statusFilter === "Inactive"
                  ? "bg-red-600 text-white"
                  : "bg-red-200 text-gray-700 hover:bg-red-100"
              }`}
              title="Show Inactive only"
            >
              Inactive
            </button>
            <button
              onClick={() => {
                setStatusFilter("All");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shadow-sm flex-1 sm:flex-none ${
                statusFilter === "All"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-blue-100"
              }`}
              title="Show All"
            >
              Reset
            </button>
            {canEditFgMaster && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-3 py-1.5 text-xs bg-red-600 text-white rounded-md hover:bg-red-700 cursor-pointer focus:outline-none flex items-center justify-center gap-1 whitespace-nowrap shadow-sm flex-1 sm:flex-none"
              >
                <HiPlus size={16} /> Add FG
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div
        className="overflow-x-auto max-h-[40rem] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin"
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
              <th className="p-2 font-semibold  min-w-[70px]">SKU Code</th>
              <th className="p-2 font-semibold">Item Name</th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Description
              </th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                HSN/SAC
              </th> */}
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                Quality Insp.
              </th> */}
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                Location
              </th> */}
              {/* <th className="p-2 font-semibold hidden sm:table-cell">GST</th> */}
              {/* <th className="p-2 font-semibold hidden sm:table-cell">Type</th> */}
              <th className="p-2 font-semibold hidden sm:table-cell min-w-[70px]">
                UOM
              </th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold hidden sm:table-cell  min-w-[70px]">
                File
              </th>
              {/* <th className="p-2 font-semibold">Created By</th> */}
              <th className="p-2 font-semibold text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white">
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError error={error} />
            ) : fgItems.length === 0 ? (
              <TableNoData message="No FG items found." />
            ) : (
              fgItems.map((item, index) => (
                <React.Fragment key={item._id}>
                  <tr
                    className="border-b text-gray-800 border-gray-200 divide-x cursor-pointer divide-gray-200 hover:bg-red-50"
                    onClick={() => handleRowClick(item)}
                  >
                    <td className="py-0.5 px-2">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {formatDateWithTime(item.createdAt)}
                    </td> */}
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {formatDateWithTime(item.updatedAt)}
                    </td> */}
                    <td className="py-0.5 px-2">{item.SKU_Code}</td>
                    <td className="py-1 px-2">
                      <div className="min-w-[300px] max-w-[300px] whitespace-normal break-words">
                        <TrimText text={item.itemName} />
                      </div>
                    </td>

                    <td className="py-1 px-2 hidden sm:table-cell">
                      <div className="min-w-[300px] max-w-[300px] whitespace-normal break-words">
                        <TrimText text={item.description} index={index} />
                      </div>
                    </td>
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {item.hsnSac}
                    </td> */}
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      <span
                        className={` text-[10px] px-2 py-0.5 rounded ${getStyleForItemRequired(
                          item.qualityInspection
                        )}`}
                      >
                        {item.qualityInspection}
                      </span>
                    </td> */}
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {item.location}
                    </td> */}
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {item.gstPercentage}
                    </td> */}
                    {/* <td className="py-0.5 px-2 hidden sm:table-cell">
                      {item.type}
                    </td> */}
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {item.uom}
                    </td>
                    <td className="py-0.5 px-2">
                      {canEditFgMaster ? (
                        <select
                          value={item.status}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleToggleStatus(item, e.target.value);
                          }}
                          className={`px-2 py-0.5 cursor-pointer font-semibold text-[10px] rounded ${getStyleForItemStatus(
                            item.status
                          )}`}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      ) : (
                        <span
                          className={`px-2 py-0.5 font-semibold text-[10px] rounded ${getStyleForItemStatus(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      )}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {item.file ? (
                        isPDF(item.file) ? (
                          <a
                            href={item.file}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <FaFilePdf size={20} className="text-red-600" />
                          </a>
                        ) : isImage(item.file) ? (
                          <img
                            src={item.file}
                            alt="Attachment"
                            className="size-6 object-cover cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              openImageModal(item.file);
                            }}
                          />
                        ) : (
                          item.file
                        )
                      ) : (
                        "-"
                      )}
                    </td>
                    {/* <td className="py-0.5 px-2 capitalize">
                      {item.createdBy?.name || "-"}
                    </td> */}
                    <td className="py-0.5 space-x-2 px-2 text-center">
                      {(canEditFgMaster || canDownloadFgMaster) && (
                        <div className="flex items-center justify-center gap-2">
                          {canDownloadFgMaster && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadBOM(item);
                              }}
                              className="text-green-600 cursor-pointer hover:text-green-800"
                              title="Download BOM"
                            >
                              <HiOutlineDocumentDownload size={17} />
                            </button>
                          )}
                          {canEditFgMaster && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCopyModal(item);
                                }}
                                className="text-purple-600 cursor-pointer hover:text-purple-800"
                                title="Copy"
                              >
                                <HiOutlineDocumentDuplicate size={16} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditModal(item);
                                }}
                                className="text-blue-600 cursor-pointer hover:text-blue-800"
                                title="Edit"
                              >
                                <HiOutlinePencil size={16} />
                              </button>
                              {canDeleteFgMaster && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteFG(item._id);
                                  }}
                                  className="text-red-600 cursor-pointer hover:text-red-800"
                                  title="Delete"
                                >
                                  <HiOutlineTrash size={16} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                  {expandedRow === item._id && (
                    <tr>
                      <td colSpan={20}>
                        <div className="p-2 bg-gray-100">
                          <table className="w-full text-wrap">
                            <tbody>
                              <SFGNestedDetails item={item} quantity="-" />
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
          breakLabel={"..."}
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

      <ToastContainer />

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

      {selectedDetail && (
        <FGDetailModal
          fg={selectedDetail}
          onClose={() => setSelectedDetail(null)}
          onEdit={openEditModal}
          onDelete={handleDeleteFG}
          role={localStorage.getItem("role")}
          openImageModal={openImageModal}
        />
      )}

      {isAddModalOpen && (
        <AddFGModal
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={fetchFGItems}
        />
      )}

      {isEditModalOpen && selectedFG && (
        <EditFGModal
          fgItem={selectedFG}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={fetchFGItems}
        />
      )}

      {isCopyModalOpen && selectedFG && (
        <CopyFGModal
          fgItem={selectedFG}
          onClose={() => setIsCopyModalOpen(false)}
          onSubmit={fetchFGItems}
        />
      )}
    </div>
  );
}

export default FGMaster;
