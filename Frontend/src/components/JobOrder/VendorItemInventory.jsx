import React, { useState, useMemo, useEffect } from 'react';
import ReactPaginate from 'react-paginate';
import { Search, Calendar, FileText, RotateCcw, X, AlertTriangle } from 'lucide-react';
import { TableError, TableLoader, TableNoData } from '../Universal/TableLoader';
import { FaWarehouse, FaFilter } from 'react-icons/fa';
import { formatDateWithTime } from '../Universal/formatDate';
import axios from 'axios';
import { useTheme } from '../../context/ThemeContext';
import RedTextBadge from '../Universal/RedTextBadge';
import { toast, ToastContainer } from 'react-toastify';

const VendorItemInventory = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [itemFilter, setItemFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [inventoryData, setInventoryData] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [returnDialog, setReturnDialog] = useState({
    isOpen: false,
    vendorName: '',
    itemCode: '',
    itemName: '',
    totalExcessQty: 0,
  });
  const [isReturning, setIsReturning] = useState(false);
  const { backendUrl } = useTheme();
  const itemsPerPage = 25;

  // Fetch vendors and aggregated inventory data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem('token');
        const [vendorsResponse, inventoryResponse] = await Promise.all([
          axios.get(`${backendUrl}/api/vendors`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${backendUrl}/api/job-work-inventory/aggregated`, {
            headers: { Authorization: `Bearer ${token}` },
            params: {
            //   searchQuery,
              vendorName: vendorFilter || undefined,
              itemCode: itemFilter || undefined,
            },
          }),
        ]);

        setVendors(vendorsResponse.data);
        // Filter out items where totalExcessQty is 0
        const filteredData = inventoryResponse.data.filter(item => (item.totalExcessQty || 0) > 0);
        setInventoryData(filteredData);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch inventory data');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [backendUrl, searchQuery, vendorFilter, itemFilter]);

  // Filter inventory data based on search query
  const filteredInventoryData = useMemo(() => {
    let filtered = inventoryData;
    
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.itemCode?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return filtered;
  }, [inventoryData, searchQuery]);

  // Get unique item codes for filter
  const uniqueItemCodes = useMemo(() => {
    const codes = [...new Set(filteredInventoryData.map((item) => item.itemCode))];
    return codes.map((code) => ({
      itemCode: code,
      itemName: filteredInventoryData.find((item) => item.itemCode === code)?.itemName || '',
    }));
  }, [filteredInventoryData]);

  // Pagination
  const pageCount = Math.ceil(filteredInventoryData.length / itemsPerPage);
  const currentItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredInventoryData.slice(offset, offset + itemsPerPage);
  }, [filteredInventoryData, currentPage]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  // Open return confirmation dialog
  const handleReturnClick = (item) => {
    setReturnDialog({
      isOpen: true,
      vendorName: item.vendorName,
      itemCode: item.itemCode,
      itemName: item.itemName,
      totalExcessQty: item.totalExcessQty || 0,
    });
  };

  // Cancel return dialog
  const handleCancelReturn = () => {
    setReturnDialog({
      isOpen: false,
      vendorName: '',
      itemCode: '',
      itemName: '',
      totalExcessQty: 0,
    });
  };

  // Confirm and execute return
  const handleConfirmReturn = async () => {
    setIsReturning(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${backendUrl}/api/job-work-inventory/return-to-stock`,
        {
          vendorName: returnDialog.vendorName,
          itemCode: returnDialog.itemCode,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(response.data.message || 'Excess quantity returned to stock successfully!');
      
      // Close dialog and refresh data
      handleCancelReturn();
      
      // Refresh inventory data
      const inventoryResponse = await axios.get(`${backendUrl}/api/job-work-inventory/aggregated`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          vendorName: vendorFilter || undefined,
          itemCode: itemFilter || undefined,
        },
      });
      const filteredData = inventoryResponse.data.filter(item => (item.totalExcessQty || 0) > 0);
      setInventoryData(filteredData);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to return excess quantity to stock');
    } finally {
      setIsReturning(false);
    }
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FaWarehouse size={20} />
            <RedTextBadge label="Vendor Excess Item Inventory" />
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
              placeholder="Search by Item Code..."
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
                value={vendorFilter}
                onChange={(e) => {
                  setVendorFilter(e.target.value);
                  setCurrentPage(0);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              >
                <option value="">All Vendors</option>
                {vendors.map((vendor) => (
                  <option key={vendor._id} value={vendor.vendorName}>
                    {vendor.vendorName}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <select
                value={itemFilter}
                onChange={(e) => {
                  setItemFilter(e.target.value);
                  setCurrentPage(0);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              >
                <option value="">All Items</option>
                {uniqueItemCodes.map((item) => (
                  <option key={item.itemCode} value={item.itemCode}>
                    {item.itemCode} - {item.itemName}
                  </option>
                ))}
              </select>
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
              <th className="p-2 text-left font-semibold">Vendor</th>
              <th className="p-2 text-left font-semibold">Item Code</th>
              <th className="p-2 text-left font-semibold">Item Name</th>
              <th className="p-2 text-left font-semibold">Total Excess Qty</th>
              <th className="p-2 text-left font-semibold">Last Updated</th>
              <th className="p-2 text-center font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : currentItems.length === 0 ? (
              <TableNoData message="No inventory records found for the selected criteria." />
            ) : (
              currentItems.map((item, index) => (
                <tr
                  key={index}
                  className="border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200"
                >
                  <td className="px-2 py-1">
                    {currentPage * itemsPerPage + index + 1}
                  </td>
                  <td className="px-2 py-1">{item.vendorName}</td>
                  <td className="px-2 py-1">{item.itemCode}</td>
                  <td className="px-2 py-1">{item.itemName}</td>
                  <td className="px-2 py-1">{parseFloat(item.totalExcessQty || 0).toFixed(2)}</td>
                  <td className="px-2 py-1 text-nowrap">
                    {formatDateWithTime(item.lastUpdated)}
                  </td>
                  <td className="px-2 py-1 text-center">
                    <button
                      onClick={() => handleReturnClick(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-green-600 hover:bg-green-700 rounded-md shadow-sm transition-all duration-200"
                      title="Return to Available Stock"
                    >
                      <RotateCcw size={12} />
                      Return
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <div>
          Showing{' '}
          {filteredInventoryData.length === 0 ? 0 : currentPage * itemsPerPage + 1} to{' '}
          {currentPage * itemsPerPage + currentItems.length} of{' '}
          {filteredInventoryData.length} entries
        </div>
        <ReactPaginate
          previousLabel={'Prev'}
          nextLabel={'Next'}
          breakLabel={'...'}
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

      {/* Return Confirmation Dialog */}
      {returnDialog.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-5 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <AlertTriangle className="text-yellow-500" size={22} />
                Confirm Return to Stock
              </h2>
              <button
                onClick={handleCancelReturn}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-5">
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
                <p className="text-sm text-yellow-800">
                  <strong>Warning:</strong> This action will transfer all excess quantity from the vendor back to the main available stock.
                </p>
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                <p className="text-sm text-blue-800">
                  <strong>Vendor:</strong> {returnDialog.vendorName}
                </p>
                <p className="text-sm text-blue-800">
                  <strong>Item Code:</strong> {returnDialog.itemCode}
                </p>
                <p className="text-sm text-blue-800">
                  <strong>Item Name:</strong> {returnDialog.itemName}
                </p>
                <p className="text-sm text-green-700 font-semibold">
                  <strong>Quantity to Return:</strong>{' '}
                  <span className="font-mono text-base">
                    {parseFloat(returnDialog.totalExcessQty).toFixed(2)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={handleCancelReturn}
                disabled={isReturning}
                className="px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReturn}
                disabled={isReturning}
                className="px-4 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isReturning ? (
                  <>
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                    Processing...
                  </>
                ) : (
                  <>
                    <RotateCcw size={14} />
                    Confirm Return
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer />
    </div>
  );
};

export default VendorItemInventory;