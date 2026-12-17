import React, { useState, useCallback, useRef, useEffect } from "react";  
import { toast } from "react-toastify";
import { HiOutlineX, HiExclamation, HiCheck, HiTrash } from "react-icons/hi";
import { FaSearch } from "react-icons/fa";
import TrimText from "../Universal/TrimText";
import { TableNoData } from "../Universal/TableLoader";

function ConsumableIndentForm({ backendUrl, token, onSuccess }) {
  const [purpose, setPurpose] = useState("");
  const [department, setDepartment] = useState("");
  const [remarks, setRemarks] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Debounce timer ref
  const searchTimerRef = useRef(null);
  const dropdownRef = useRef(null);

  // Search for items
  const searchItems = useCallback(
    async (query) => {
      if (!query.trim() || query.trim().length < 2) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        const response = await fetch(
          `${backendUrl}/api/consumable-indent/items?search=${encodeURIComponent(
            query
          )}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch items");
        }

        const data = await response.json();
        // Filter out already selected items
        const filteredData = data.filter(
          (item) =>
            !selectedItems.some((selected) => selected._id === item._id)
        );
        setSearchResults(filteredData);
      } catch (error) {
        console.error("Error searching items:", error);
        toast.error("Failed to search items");
      } finally {
        setIsSearching(false);
      }
    },
    [backendUrl, token, selectedItems]
  );

  // Debounced search handler
  const handleSearchChange = useCallback(
    (query) => {
      setSearchQuery(query);

      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }

      if (!query.trim() || query.trim().length < 2) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      searchTimerRef.current = setTimeout(() => {
        searchItems(query);
        setShowDropdown(true);
      }, 500);
    },
    [searchItems]
  );

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Add item to selected list
  const handleSelectItem = (item) => {
    if ((item.pendingIndentQty || 0) > 0) {
      const indentNos = item.pendingIndentNos?.length
        ? ` (${item.pendingIndentNos.join(", ")})`
        : "";
      toast.error(
        `Already indent qty ${Number(item.pendingIndentQty).toFixed(2)} exists for ${item.SKU_Code}${indentNos}. Complete it before creating a new indent.`
      );
      return;
    }

    const newItem = {
      ...item,
      itemId: item._id,
      indentQty: 1,
      remarks: "",
    };
    setSelectedItems((prev) => [...prev, newItem]);
    setSearchQuery("");
    setShowDropdown(false);
    setSearchResults([]);
  };

  // Remove item from selected list
  const handleRemoveItem = (index) => {
    setSelectedItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Update indent quantity for an item
  const handleQtyChange = (index, value) => {
    const qty = parseFloat(value) || 0;
    setSelectedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, indentQty: qty } : item))
    );
  };

  // Update remarks for an item
  const handleItemRemarksChange = (index, value) => {
    setSelectedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, remarks: value } : item))
    );
  };

  // Clear form
  const clearForm = () => {
    setPurpose("");
    setDepartment("");
    setRemarks("");
    setSelectedItems([]);
    setSearchQuery("");
    setSearchResults([]);
  };

  // Handle submit
  const handleSubmit = () => {
    if (selectedItems.length === 0) {
      toast.error("Please add at least one item");
      return;
    }

    const invalidItems = selectedItems.filter(
      (item) => !item.indentQty || item.indentQty <= 0
    );
    if (invalidItems.length > 0) {
      toast.error("All items must have a valid indent quantity greater than 0");
      return;
    }

    const duplicatePendingItems = selectedItems.filter(
      (item) => (item.pendingIndentQty || 0) > 0
    );
    if (duplicatePendingItems.length > 0) {
      toast.error(
        `Complete existing indent first for ${duplicatePendingItems[0].SKU_Code}.`
      );
      return;
    }

    setShowConfirmDialog(true);
  };

  // Confirm and submit
  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setShowConfirmDialog(false);

    try {
      const payload = {
        purpose,
        department,
        remarks,
        items: selectedItems.map((item) => ({
          itemId: item.itemId || item._id,
          indentQty: item.indentQty,
          remarks: item.remarks || "",
        })),
      };

      const response = await fetch(`${backendUrl}/api/consumable-indent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create indent");
      }

      clearForm();
      onSuccess && onSuccess();
    } catch (error) {
      console.error("Error creating indent:", error);
      toast.error(error.message || "Failed to create indent");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
      {/* Header Information */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div ref={dropdownRef}>
          <label className="block text-xs font-semibold tracking-wide text-gray-600 mb-1 uppercase">
            Search & Add Items <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="flex items-center">
              <FaSearch className="absolute left-2 text-gray-400" size={10} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by SKU code or Item name..."
                className="w-full pl-7 pr-2 py-1.5 border border-gray-200 bg-gray-50 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
              />
              {isSearching && (
                <div className="absolute right-2">
                  <div className="animate-spin h-3 w-3 border-2 border-red-500 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>

            {/* Search Results Dropdown */}
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-sm shadow-lg max-h-48 overflow-y-auto">
                {searchResults.map((item) => {
                  const hasPendingIndent = (item.pendingIndentQty || 0) > 0;
                  return (
                  <div
                    key={item._id}
                    onClick={() => handleSelectItem(item)}
                    className={`px-2 py-1 border-b border-gray-100 last:border-b-0 text-xs ${
                      hasPendingIndent
                        ? "cursor-not-allowed bg-amber-50/70 hover:bg-amber-50"
                        : "hover:bg-gray-100 cursor-pointer"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-medium text-gray-800">
                          {item.SKU_Code}
                        </span>
                        <span className="text-gray-500 ml-2">
                          {item.itemName}
                        </span>
                      </div>
                      <div className="text-right text-xs">
                        <span className="text-gray-600 mr-2">
                          Phy: <span className="font-medium">{item.physicalQty?.toFixed(2)}</span>
                        </span>
                        <span className="text-blue-600 mr-2">
                          MIP: <span className="font-medium">{item.mipQty?.toFixed(2)}</span>
                        </span>
                        <span className="text-green-600">
                          Avl: <span className="font-medium">{item.availableQty?.toFixed(2)}</span>
                        </span>
                        <span className={`ml-2 ${hasPendingIndent ? "text-amber-700" : "text-gray-500"}`}>
                          Already: <span className="font-medium">{Number(item.pendingIndentQty || 0).toFixed(2)}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}

            {showDropdown && searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-sm shadow-lg p-2 text-center text-gray-500 text-xs">
                No items found
              </div>
            )}
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold tracking-wide text-gray-600 mb-1 uppercase">
            Purpose
          </label>
          <input
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Enter purpose..."
            className="w-full px-2.5 py-1.5 border border-gray-200 bg-gray-50 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold tracking-wide text-gray-600 mb-1 uppercase">
            Department
          </label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Enter department..."
            className="w-full px-2.5 py-1.5 border border-gray-200 bg-gray-50 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold tracking-wide text-gray-600 mb-1 uppercase">
            Remarks
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter remarks..."
            className="w-full px-2.5 py-1.5 border border-gray-200 bg-gray-50 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-red-400 focus:bg-white transition-all shadow-sm"
          />
        </div>
      </div>

      {/* Selected Items Table */}
      <div className="mb-4">
        <h3 className="text-xs font-bold tracking-wide text-gray-700 mb-2 uppercase flex items-center gap-1.5">
          <span className="bg-red-100 text-red-600 px-1.5 rounded-md">{selectedItems.length}</span> Selected Items
        </h3>
        <div className="overflow-x-auto rounded-xl shadow-sm border border-gray-100">
          <table className="min-w-full table-auto text-xs bg-white">
            <thead className="bg-gray-50/80 text-gray-500 uppercase text-[10px] tracking-wider font-semibold border-b border-gray-100">
              <tr>
                {["#", "SKU Code", "Item Name", "UOM", "Physical Qty", "MIP Qty", "Available Qty", "Already Indent Qty", "Indent Qty", "Remarks", "Action"].map(
                  (header) => (
                    <th key={header} className="px-3 py-2 text-left">
                      {header}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {selectedItems.length > 0 ? (
                selectedItems.map((item, index) => (
                  <tr
                    key={item._id || index}
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100"
                  >
                    <td className="px-2 py-1">{index + 1}</td>
                    <td className="px-2 py-1 font-medium">{item.SKU_Code}</td>
                    <td className="px-2 py-1">
                      <TrimText text={item.itemName} maxLen={25} />
                    </td>
                    <td className="px-2 py-1">{item.conversionUom || item.uom}</td>
                    <td className="px-2 py-1 text-gray-600">
                      {item.physicalQty?.toFixed(2) || "0.00"}
                    </td>
                    <td className="px-2 py-1 text-blue-600">
                      {item.mipQty?.toFixed(2) || "0.00"}
                    </td>
                    <td className="px-2 py-1 text-green-600 font-medium">
                      {item.availableQty?.toFixed(2) || "0.00"}
                    </td>
                    <td className="px-2 py-1 text-amber-700 font-medium">
                      {Number(item.pendingIndentQty || 0).toFixed(2)}
                    </td>
                    <td className="px-2 py-1 bg-green-50">
                      <input
                        type="number"
                        min="0"
                        step="0.001"
                        value={item.indentQty}
                        onChange={(e) => handleQtyChange(index, e.target.value)}
                        className="w-16 px-1 py-0.5 text-xs text-center border-2 border-green-500 rounded-sm focus:outline-none focus:ring-1 focus:ring-green-500 bg-white"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="text"
                        value={item.remarks || ""}
                        onChange={(e) => handleItemRemarksChange(index, e.target.value)}
                        placeholder="Remarks..."
                        className="w-24 px-1 py-0.5 text-xs border border-gray-300 rounded-sm focus:outline-none focus:ring-1 focus:ring-red-500"
                      />
                    </td>
                    <td className="px-2 py-1 text-center">
                      <button
                        onClick={() => handleRemoveItem(index)}
                        className="p-0.5 text-red-500 hover:bg-red-100 rounded cursor-pointer"
                        title="Remove"
                      >
                        <HiTrash size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <TableNoData message="No items added. Search and select items above." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 mt-2">
        <button
          onClick={clearForm}
          disabled={isSubmitting}
          className="px-4 py-1.5 text-xs bg-gray-100 text-gray-600 font-medium rounded-lg hover:bg-gray-200 transition-all focus:outline-none focus:ring-2 focus:ring-gray-300"
        >
          Clear
        </button>
        <button
          onClick={handleSubmit}
          disabled={isSubmitting || selectedItems.length === 0}
          className="px-4 py-1.5 text-xs bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          <HiCheck size={14} />
          {isSubmitting ? "Creating..." : "Create Indent"}
        </button>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-md p-3 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-gray-800">
                Confirm Consumable Indent
              </h2>
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <div className="mb-3">
              <div className="p-2 bg-yellow-50 border border-yellow-200 rounded-sm mb-2">
                <div className="flex items-start gap-2">
                  <HiExclamation className="text-yellow-600 mt-0.5" size={14} />
                  <div className="text-xs text-yellow-800">
                    <strong>Note:</strong> This will create an indent for{" "}
                    {selectedItems.length} item(s) and allocate the quantities
                    in inventory.
                  </div>
                </div>
              </div>

              <div className="p-2 bg-blue-50 border border-blue-200 rounded-sm text-xs">
                <p className="text-blue-800 mb-1">
                  <strong>Total Items:</strong> {selectedItems.length}
                </p>
                <p className="text-blue-800">
                  <strong>Total Indent Qty:</strong>{" "}
                  {selectedItems
                    .reduce((sum, item) => sum + (item.indentQty || 0), 0)
                    .toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded-sm hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={isSubmitting}
                className="px-3 py-1 text-xs bg-green-600 text-white rounded-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
              >
                <HiCheck size={12} />
                {isSubmitting ? "Creating..." : "Confirm & Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ConsumableIndentForm;
