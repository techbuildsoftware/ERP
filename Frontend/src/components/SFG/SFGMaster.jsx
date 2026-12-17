import React, { useState, useEffect, useMemo } from "react";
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
import { FaDownload, FaFilePdf, FaSearch } from "react-icons/fa";
import ReactPaginate from "react-paginate";
import BarLoader from "react-spinners/BarLoader";
import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AddSFGModal from "./AddSFGModal";
import EditSFGModal from "./EditSFGModal";
import SFGDetailModal from "./SFGDetailModal";
import SFGNestedDetails from "./SFGNestedDetails";
import SFGBOMPDF from "./SFGBOMPDF"; // New import for BOM PDF utility
import TrimText from "../Universal/TrimText";
import { formatDateWithTime } from "../Universal/formatDate";
import { TableLoader, TableError, TableNoData } from "../Universal/TableLoader";
import Loader from "../Universal/Loader";
import {
  getStyleForItemStatus,
  getStyleForItemRequired,
} from "../Universal/colorStyles";
import { MdOutlineDownloadForOffline } from "react-icons/md";
import { IoIosDownload } from "react-icons/io";
import { useTheme } from "../../context/ThemeContext";
import CopySFGModal from "./CopySFGModal";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import { canAccessRoute } from "../../utils/rolePermissions";

function SFGMaster() {
  const [sfgItems, setSfgItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false); // New state for copy modal

  const [selectedSFG, setSelectedSFG] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [modalImage, setModalImage] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const userRole = localStorage.getItem("role");
  const canEditSfgMaster = canAccessRoute(userRole, "/sfg-master", "edit");
  const canDownloadSfgMaster = canAccessRoute(
    userRole,
    "/sfg-master",
    "download",
  );
  const canDeleteSfgMaster = canAccessRoute(userRole, "/sfg-master", "delete");
  const { backendUrl } = useTheme();
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false); // Toggle for mobile filters

  // Server-side pagination state
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 30,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 1000); // 500ms delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchSFGItems();
  }, [backendUrl, currentPage, debouncedSearchQuery, statusFilter]);

  const fetchSFGItems = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        search: debouncedSearchQuery,
        status: statusFilter,
        sortBy: "createdAt",
        sortOrder: "desc",
      });

      const response = await axios.get(
        `${backendUrl}/api/sfgproducts?${params}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Sort like RM Master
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

      setSfgItems(sortedData);

      setPagination(response.data.pagination);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load SFG items.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected + 1); // ReactPaginate uses 0-based indexing, our API uses 1-based
  };

  const handleDeleteSFG = async (id) => {
    toast.error("You do not have permission to perform this action!");
    return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this SFG item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/sfgproducts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSfgItems((prev) => prev.filter((item) => item._id !== id));
      Swal.fire("Deleted!", "SFG item has been deleted.", "success");
    } catch (error) {
      toast.error(error.response?.data?.message || "Error deleting SFG item.");
    }
  };

  const handleDownloadBOM = async (sfgItem) => {
    try {
      const blob = await SFGBOMPDF.generatePDFBlob(sfgItem);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `BOM_${sfgItem.SKU_Code}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("BOM PDF downloaded successfully!");
    } catch (error) {
      toast.error("Failed to generate BOM PDF.");
      console.error(error);
    }
  };

  const toggleRowExpansion = (id) => {
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  const openEditModal = (sfgItem) => {
    setSelectedSFG(sfgItem);
    setIsEditModalOpen(true);
  };

  const openCopyModal = (sfgItem) => {
    setSelectedSFG(sfgItem);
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
      text: "Do you want to change the status of this SFG item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, change it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${backendUrl}/api/sfgproducts/${item._id}`,
        { status: newStatus },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSfgItems((prev) =>
        prev.map((sfg) =>
          sfg._id === item._id ? { ...sfg, status: response.data.status } : sfg
        )
      );
      toast.success("Status updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status.");
    }
  };

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <RedTextBadge label="Semi Finished Goods (SFG)" />{" "}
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
              placeholder="Search by SKU, Item Name, etc..."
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
            {canEditSfgMaster && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
              >
                <HiPlus size={16} /> Add SFG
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
              <th className="p-2 font-semibold">SKU Code</th>
              <th className="p-2 font-semibold">Item Name</th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Description
              </th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">
                HSN/SAC
              </th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Quality Insp.
              </th>
              <th className="p-2 font-semibold hidden sm:table-cell">
                Location
              </th> */}
              <th
                className="p-2 font-semibold hidden sm:table-cell min-w-[60px]"
                title="Base Price"
              >
                BP
              </th>
              {/* <th className="p-2 font-semibold hidden sm:table-cell">GST %</th>
              <th className="p-2 font-semibold hidden sm:table-cell">MOQ</th>
              <th className="p-2 font-semibold hidden sm:table-cell">Type</th> */}
              <th className="p-2 font-semibold hidden sm:table-cell min-w-[60px]">
                UOM
              </th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold hidden min-w-[60px] sm:table-cell">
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
            ) : sfgItems.length === 0 ? (
              <TableNoData message="No SFG items found." />
            ) : (
              sfgItems.map((item, index) => (
                <React.Fragment key={item._id}>
                  <tr
                    className="border-b text-gray-800 border-gray-200 divide-x cursor-pointer divide-gray-200 hover:bg-red-50"
                    onClick={() => handleRowClick(item)}
                  >
                    <td className="py-1 px-2">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    {/* <td className="py-1 px-2 hidden sm:table-cell">
                      {formatDateWithTime(item.createdAt)}
                    </td>
                    <td className="py-1 px-2 hidden sm:table-cell">
                      {formatDateWithTime(item.updatedAt)}
                    </td> */}
                    <td className="py-1 px-2">{item.SKU_Code}</td>
                    <td className="py-1 px-2">
                      <div className="min-w-[350px] max-w-[350px] whitespace-normal break-words">
                        {item.itemName}
                      </div>
                    </td>

                    <td className="py-1 px-2 hidden sm:table-cell">
                      <div className="min-w-[350px] max-w-[350px] whitespace-normal break-words">
                        <TrimText text={item.description} index={index} />
                      </div>
                    </td>

                    {/* <td className="py-1 px-2 hidden sm:table-cell">
                      {item.hsnSac}
                    </td>
                    <td className="py-1 px-2 hidden sm:table-cell">
                      <span
                        className={` text-[10px] px-2 py-0.5 rounded ${getStyleForItemRequired(
                          item.qualityInspection
                        )}`}
                      >
                        {item.qualityInspection}
                      </span>
                    </td>
                    <td className="py-1 px-2 hidden sm:table-cell">
                      {item.location}
                    </td> */}
                    <td className="py-1 px-2 hidden sm:table-cell">
                      {item?.basePrice}
                    </td>
                    {/* <td className="py-1 px-2 hidden sm:table-cell">
                      {item.gstPercentage}
                    </td>
                    <td className="py-1 px-2 hidden sm:table-cell">
                      {item.moq}
                    </td>
                    <td className="py-1 px-2 hidden sm:table-cell">
                      {item.type}
                    </td> */}
                    <td className="py-1 px-2 hidden sm:table-cell">
                      {item.uom}
                    </td>
                    <td className="py-1 px-2">
                      {canEditSfgMaster ? (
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
                    <td className="py-1 px-2 hidden sm:table-cell">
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
                    {/* <td className="py-1 px-2 capitalize">
                      {item.createdBy?.name || "-"}
                    </td> */}
                    <td className="px-2 py-1 text-nowrap text-center">
                      {(canEditSfgMaster || canDownloadSfgMaster) && (
                        <div className="flex items-center justify-center gap-2">
                          {canDownloadSfgMaster && (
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
                          {canEditSfgMaster && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCopyModal(item);
                                }}
                                className="text-purple-600 cursor-pointer hover:text-purple-800"
                                title="Copy SFG"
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
                              {canDeleteSfgMaster && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSFG(item._id);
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
                          <table className="w-full">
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
        <SFGDetailModal
          sfg={selectedDetail}
          onClose={() => setSelectedDetail(null)}
          onEdit={openEditModal}
          onDelete={handleDeleteSFG}
          role={userRole}
          openImageModal={openImageModal}
        />
      )}

      {isAddModalOpen && (
        <AddSFGModal
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={fetchSFGItems}
        />
      )}

      {isEditModalOpen && selectedSFG && (
        <EditSFGModal
          sfgItem={selectedSFG}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={fetchSFGItems}
        />
      )}

      {isCopyModalOpen && selectedSFG && (
        <CopySFGModal
          sfgItem={selectedSFG}
          onClose={() => setIsCopyModalOpen(false)}
          onSubmit={fetchSFGItems}
        />
      )}
    </div>
  );
}

export default SFGMaster;
