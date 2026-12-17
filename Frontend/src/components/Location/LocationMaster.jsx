import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import { HiPlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import ReactPaginate from "react-paginate";

import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AddLocationModal from "./AddLocationModal";
import EditLocationModal from "./EditLocationModal";
import { formatDateWithTime } from "./../Universal/formatDate";
import {
  TableLoader,
  TableError,
  TableNoData,
} from "./../Universal/TableLoader";
import { FaSearch, FaFilter } from "react-icons/fa"; // Added FaFilter import
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";

function LocationMaster() {
  const [locations, setLocations] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage] = useState(50);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null); // Track expanded row
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle
  const { backendUrl } = useTheme();

  // Fetch locations from the backend API
  useEffect(() => {
    const fetchLocations = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/locations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocations(response.data);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch locations");
      } finally {
        setIsLoading(false);
      }
    };
    fetchLocations();
  }, [backendUrl]);

  const filteredLocations = useMemo(() => {
    if (!searchQuery) return locations;
    const lowerQuery = searchQuery.toLowerCase();
    return locations.filter(
      (location) =>
        location.storeNo.toLowerCase().includes(lowerQuery) ||
        location.storeRackNo.toLowerCase().includes(lowerQuery) ||
        location.binNo.toLowerCase().includes(lowerQuery) ||
        location._id.toLowerCase().includes(lowerQuery) ||
        location.createdBy?.name.toLowerCase().includes(lowerQuery)
    );
  }, [locations, searchQuery]);

  const pageCount = Math.ceil(filteredLocations.length / itemsPerPage);
  const currentPageItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredLocations.slice(offset, offset + itemsPerPage);
  }, [filteredLocations, currentPage, itemsPerPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  const handleDeleteLocation = async (id) => {
    toast.error("You do not have persmisison to perform this action!");
    return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this location?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/locations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLocations((prev) => prev.filter((location) => location._id !== id));
      Swal.fire("Deleted!", "Location has been deleted.", "success");
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting location.");
    }
  };

  const openEditModal = (location) => {
    setSelectedLocation(location);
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
              <RedTextBadge label="Locations" />{" "}
              <span className="text-sm font-semibold text-gray-500">({locations.length})</span>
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
                placeholder="Search by Store No..."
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
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
              >
                <HiPlus size={16} /> Add Location
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-auto bg-white shadow-lg rounded-lg border border-gray-300 max-h-[calc(100vh-140px)] scrollbar-thin">
          <table className="min-w-full table-auto border-collapse text-xs">
            <thead className="bg-gray-200 text-left text-gray-800 sticky top-0 z-30">
              <tr>
                <th className="p-2 font-semibold">#</th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Created At
                </th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Updated At
                </th>
                <th className="p-2 font-semibold min-w-20">Location Id</th>
                <th className="p-2 font-semibold min-w-20">Store No.</th>
                <th className="p-2 font-semibold min-w-20" title="Store Rack No.">
                  Store R. No.
                </th>
                <th className="p-2 font-semibold min-w-20">Bin No.</th>
                <th className="p-2 font-semibold hidden sm:table-cell">
                  Created By
                </th>
                <th className="p-2 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {isLoading ? (
                <TableLoader />
              ) : error ? (
                <TableError error={error} />
              ) : currentPageItems.length === 0 ? (
                <TableNoData message="No locations found." />
              ) : (
                currentPageItems.map((location, index) => (
                  <React.Fragment key={location._id}>
                    <tr
                      onClick={() => toggleRow(location._id)}
                      className="border-b text-xs text-gray-800 border-gray-200 divide-x divide-gray-200 hover:bg-red-50 cursor-pointer"
                    >
                      <td className="px-2 p-0.5">
                        {currentPage * itemsPerPage + index + 1}
                      </td>
                      <td className="px-2 p-0.5 hidden sm:table-cell">
                        {formatDateWithTime(location?.createdAt)}
                      </td>
                      <td className="px-2 p-0.5 hidden sm:table-cell">
                        {formatDateWithTime(location.lastUpdated)}
                      </td>
                      <td className="px-2 p-0.5 uppercase">
                        {location._id.slice(-5)}
                      </td>
                      <td className="px-2 p-0.5">{location.storeNo}</td>
                      <td className="px-2 p-0.5">{location.storeRackNo}</td>
                      <td className="px-2 p-0.5">{location.binNo}</td>
                      <td className="px-2 p-0.5 hidden sm:table-cell">
                        {location.createdBy?.name || "-"}
                      </td>
                      <td className="px-2 p-0.5 text-center space-x-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(location);
                          }}
                          className="text-green-600 hover:text-green-800 text-xs"
                          title="Edit"
                        >
                          <HiOutlinePencil size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteLocation(location._id);
                          }}
                          className="text-red-600 hover:text-red-800 text-xs"
                          title="Delete"
                        >
                          <HiOutlineTrash size={16} />
                        </button>
                      </td>
                    </tr>
                    {expandedRow === location._id && (
                      <tr className="sm:hidden bg-gray-50 border-b border-gray-200">
                        <td colSpan={6} className="py-2 px-4">
                          <div className="flex flex-col gap-1 text-xs text-gray-800">
                            <div>
                              <span className="font-semibold">
                                Created At:{" "}
                              </span>
                              {formatDateWithTime(location.createdAt)}
                            </div>
                            <div>
                              <span className="font-semibold">
                                Updated At:{" "}
                              </span>
                              {formatDateWithTime(location.lastUpdated)}
                            </div>
                            <div>
                              <span className="font-semibold">
                                Created By:{" "}
                              </span>
                              {location.createdBy?.name || "-"}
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
          <div className="text-sm text-gray-700">
            Showing{" "}
            {filteredLocations.length === 0
              ? 0
              : currentPage * itemsPerPage + 1}{" "}
            to {currentPage * itemsPerPage + currentPageItems.length} of{" "}
            {filteredLocations.length} entries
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

      <ToastContainer />

      {isAddModalOpen && (
        <AddLocationModal
          onClose={() => setIsAddModalOpen(false)}
          onAdd={(newLocations) => {
            setLocations((prev) => [...prev, ...newLocations]);
          }}
        />
      )}

      {isEditModalOpen && selectedLocation && (
        <EditLocationModal
          location={selectedLocation}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={(updatedLocation) => {
            setLocations((prev) =>
              prev.map((loc) =>
                loc._id === updatedLocation._id ? updatedLocation : loc
              )
            );
          }}
        />
      )}
    </>
  );
}

export default LocationMaster;