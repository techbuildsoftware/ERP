import React, { useState, useEffect } from "react";
import {
  Search,
  Package,
} from "lucide-react";
import { formatDateWithTime } from "../Universal/formatDate";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader, TableError } from "../Universal/TableLoader";
import { toast, ToastContainer } from "react-toastify";
import ReactPaginate from "react-paginate";
import { useTheme } from "../../context/ThemeContext";
import { FaFilter } from "react-icons/fa";
import RedTextBadge from "../Universal/RedTextBadge";
import axios from "axios";

const SFGInventory = () => {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [sfgInventoryData, setSfgInventoryData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 25;

  useEffect(() => {
    const fetchSFGInventory = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await axios.get(`${backendUrl}/api/sfg-inventory`, {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            page: currentPage + 1,
            limit: itemsPerPage,
            searchQuery: searchQuery,
            sortField: "updatedAt",
            sortOrder: "desc",
          },
        });
        setSfgInventoryData(response.data.data || []);
        setTotalPages(response.data.pagination?.totalPages || 0);
        setTotalItems(response.data.pagination?.totalItems || 0);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch SFG Inventory");
        toast.error(`Failed to fetch SFG Inventory: ${err.message}`);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSFGInventory();
  }, [backendUrl, token, currentPage, searchQuery]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Package size={20} />
            <RedTextBadge label="Sub-Assembly Stock" />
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
              placeholder="Search by SKU Code or Item Name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full table-auto text-sm">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold">
            <tr>
              <th className="px-2 py-1 text-left font-semibold">#</th>
              <th className="px-2 py-1 text-left font-semibold">SKU Code</th>
              <th className="px-2 py-1 text-left font-semibold">Item Name</th>
              <th className="px-2 py-1 text-left font-semibold">Description</th>
              <th className="px-2 py-1 text-left font-semibold">HSN/SAC</th>
              <th className="px-2 py-1 text-left font-semibold">Type</th>
              <th className="px-2 py-1 text-left font-semibold">UOM</th>
              <th className="px-2 py-1 text-left font-semibold">SFG Stock Qty</th>
              <th className="px-2 py-1 text-left font-semibold">Made to Stock Qty</th>
              <th className="px-2 py-1 text-left font-semibold">Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : sfgInventoryData.length > 0 ? (
              sfgInventoryData.map((item, index) => (
                <tr
                  key={item._id}
                  className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200"
                >
                  <td className="px-2 py-1">{currentPage * itemsPerPage + index + 1}</td>
                  <td className="px-2 py-1">{item.SKU_Code || "-"}</td>
                  <td className="px-2 py-1">
                    <TrimText text={item.itemName || "-"} maxLen={30} />
                  </td>
                  <td className="px-2 py-1">
                    <TrimText text={item.description || "-"} maxLen={30} />
                  </td>
                  <td className="px-2 py-1">{item.hsnSac || "-"}</td>
                  <td className="px-2 py-1">{item.type || "SFG"}</td>
                  <td className="px-2 py-1">{item.uom || "-"}</td>
                  <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                    {item.sfgStockQty ? parseFloat(item.sfgStockQty).toFixed(3) : "0.000"}
                  </td>
                  <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                    {item.madeToStockQty ? parseFloat(item.madeToStockQty).toFixed(3) : "0.000"}
                  </td>
                  <td className="px-2 py-1 text-nowrap">
                    {item.updatedAt ? formatDateWithTime(item.updatedAt) : "-"}
                  </td>
                </tr>
              ))
            ) : (
              <TableNoData message="No SFG inventory records found for the selected criteria." />
            )}
          </tbody>
        </table>
      </div>

      {sfgInventoryData.length > 0 && (
        <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
          <div>
            Showing {totalItems === 0 ? 0 : currentPage * itemsPerPage + 1} to{" "}
            {Math.min((currentPage + 1) * itemsPerPage, totalItems)} of {totalItems} entries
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

      <ToastContainer />
    </div>
  );
};

export default SFGInventory;

