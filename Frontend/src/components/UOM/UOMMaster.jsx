import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import AddUOMModal from "./AddUOMModal";
import EditUOMModal from "./EditUOMModal";
import { HiPlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import ReactPaginate from "react-paginate";
import BarLoader from "react-spinners/BarLoader";
import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FaSearch, FaFilter } from "react-icons/fa";
import { formatDateWithTime } from "../Universal/formatDate";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";

const UOMMaster = () => {
  const [uoms, setUoms] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage] = useState(50);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUOM, setSelectedUOM] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null); // Track expanded row
  const [showFilters, setShowFilters] = useState(false);
  const { backendUrl } = useTheme();

  axios.defaults.baseURL = backendUrl;

  const userRole = localStorage.getItem("role");

  useEffect(() => {
    fetchUOMs();
  }, []);

  const fetchUOMs = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }

      const response = await axios.get("/api/uoms/uoms", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUoms(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load UOMs. Please check your authentication."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUOMs = useMemo(() => {
    if (!searchQuery) return uoms;
    const lowerQuery = searchQuery.toLowerCase();
    return uoms.filter(
      (uom) =>
        uom.unitName?.toLowerCase().includes(lowerQuery) ||
        uom.unitDescription?.toLowerCase().includes(lowerQuery)
    );
  }, [uoms, searchQuery]);

  const pageCount = Math.ceil(filteredUOMs.length / itemsPerPage);
  const currentPageItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredUOMs.slice(offset, offset + itemsPerPage);
  }, [filteredUOMs, currentPage, itemsPerPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  const handleDeleteUOM = async (id) => {
    toast.error("You do not have persmisison to perform this action!");
    return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this UOM?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }

      await axios.delete(`/api/uoms/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setUoms((prev) => prev.filter((uom) => uom._id !== id));
      Swal.fire("Deleted!", "UOM has been deleted.", "success");
    } catch (error) {
      toast.error(
        error.response?.data?.message || error.message || "Error deleting UOM."
      );
    }
  };

  const openEditModal = (uom) => {
    setSelectedUOM(uom);
    setIsEditModalOpen(true);
  };

  const toggleRow = (id) => {
    // Only allow expanding on mobile (sm breakpoint and below)
    if (window.innerWidth < 640) {
      setExpandedRow(expandedRow === id ? null : id);
    }
  };

  return (
    <>
      <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
          <div className="flex items-center justify-between w-full lg:w-auto">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <RedTextBadge label="Units of Measure" />{" "}
              <span className="text-sm font-semibold text-gray-500">({uoms.length})</span>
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
            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-500 transition-all duration-200">
              <FaSearch className="h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Unit Name or Description..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(0);
                }}
                className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
              />
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              {userRole === "admin" && (
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
                >
                  <HiPlus size={16} /> Add UOM
                </button>
              )}
            </div>
          </div>
        </div>

        <div
          className="overflow-x-auto overflow-y-auto bg-white shadow-lg rounded-lg border border-gray-300 max-h-[calc(100vh-140px)] scrollbar-thin"
          style={{ scrollbarWidth: "thin" }}
        >
          <table className="min-w-full text-nowrap table-auto border-collapse">
            <thead className="bg-gray-200 text-left text-gray-800 sticky top-0 z-30 text-xs">
              <tr>
                <th className="py-2 px-2 font-semibold">#</th>
                <th className="py-2 px-2 font-semibold hidden sm:table-cell">
                  Created At
                </th>
                <th className="py-2 px-2 font-semibold hidden sm:table-cell">
                  Updated At
                </th>
                <th className="py-2 px-2 font-semibold">Unit Name</th>
                <th className="py-2 px-2 font-semibold">Unit Description</th>
                <th className="py-2 px-2 font-semibold hidden sm:table-cell">
                  Created By
                </th>
                {userRole === "admin" && (
                  <th className="py-2 px-2 font-semibold text-center min-w-22">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white text-[13px]">
              {isLoading ? (
                <TableLoader />
              ) : error ? (
                <TableError error={error} />
              ) : currentPageItems.length === 0 ? (
                <TableNoData message="No UOMs found." />
              ) : (
                currentPageItems.map((uom, index) => (
                  <React.Fragment key={uom._id || index}>
                    <tr
                      onClick={() => toggleRow(uom._id)}
                      className="border-b divide-x text-xs text-gray-800 divide-gray-200 border-gray-200 hover:bg-red-50 cursor-pointer"
                    >
                      <td className="py-0.5 px-2">
                        {currentPage * itemsPerPage + index + 1}
                      </td>
                      <td className="py-0.5 px-2 hidden sm:table-cell">
                        {formatDateWithTime(uom.createdAt)}
                      </td>
                      <td className="py-0.5 px-2 hidden sm:table-cell">
                        {formatDateWithTime(uom.updatedAt)}
                      </td>
                      <td className="py-0.5 px-2">{uom.unitName}</td>
                      <td className="py-0.5 px-2">{uom.unitDescription}</td>
                      <td className="py-0.5 px-2 hidden sm:table-cell">
                        {uom.createdBy?.name || "-"}
                      </td>
                      {userRole === "admin" && (
                        <td className="py-0.5 px-2 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(uom);
                            }}
                            className="text-blue-600 cursor-pointer hover:text-blue-800 mr-2"
                            title="Edit"
                          >
                            <HiOutlinePencil size={16} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteUOM(uom._id);
                            }}
                            className="text-red-600 cursor-pointer hover:text-red-800"
                            title="Delete"
                          >
                            <HiOutlineTrash size={16} />
                          </button>
                        </td>
                      )}
                    </tr>
                    {expandedRow === uom._id && (
                      <tr className="sm:hidden bg-gray-50 border-b border-gray-200">
                        <td
                          colSpan={userRole === "admin" ? 6 : 5}
                          className="py-2 px-4"
                        >
                          <div className="flex flex-col gap-1 text-xs text-gray-800">
                            <div>
                              <span className="font-semibold">
                                Created At:{" "}
                              </span>
                              {formatDateWithTime(uom.createdAt)}
                            </div>
                            <div>
                              <span className="font-semibold">
                                Updated At:{" "}
                              </span>
                              {formatDateWithTime(uom.updatedAt)}
                            </div>
                            <div>
                              <span className="font-semibold">
                                Created By:{" "}
                              </span>
                              {uom.createdBy?.name || "-"}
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

        <div className="mt-4 flex flex-col sm:flex-row justify-between items-center">
          <div className="text-sm text-gray-700 mb-2 sm:mb-0">
            Showing{" "}
            {filteredUOMs.length === 0 ? 0 : currentPage * itemsPerPage + 1} to{" "}
            {Math.min(
              currentPage * itemsPerPage + itemsPerPage,
              filteredUOMs.length
            )}{" "}
            of {filteredUOMs.length} entries
          </div>
          {pageCount > 1 && (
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
          )}
        </div>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />

      {isAddModalOpen && (
        <AddUOMModal
          show={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={fetchUOMs}
        />
      )}

      {isEditModalOpen && selectedUOM && (
        <EditUOMModal
          show={isEditModalOpen}
          uom={selectedUOM}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={fetchUOMs}
        />
      )}
    </>
  );
};

export default UOMMaster;