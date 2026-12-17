import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useTheme } from "../../context/ThemeContext";
import { toast, ToastContainer } from "react-toastify";
import { HiOutlineX, HiExclamation, HiCheck } from "react-icons/hi";
import { FaTruck, FaPlus } from "react-icons/fa";
import { RefreshCw, FileText, Search, Eye } from "lucide-react";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader } from "../Universal/TableLoader";
import axios from "axios";
import ReactPaginate from "react-paginate";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import ReturnChallanPDF from "./ReturnChallanPDF";

const ITEMS_PER_PAGE = 25;

function ReturnChallanTab() {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  // State for return type selection: "Rejected" or "Scrap"
  const [returnType, setReturnType] = useState("Rejected");

  // State for items with rejected/damaged qty
  const [reconciliationItems, setReconciliationItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  
  // State for creating return challan
  const [selectedItems, setSelectedItems] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [vendorSearch, setVendorSearch] = useState("");
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // State for existing return challans
  const [returnChallans, setReturnChallans] = useState([]);
  const [loadingChallans, setLoadingChallans] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(0);

  // View mode - 'create' or 'list'
  const [viewMode, setViewMode] = useState("list");

  // Fetch items with rejected/damaged qty from reconciliation history based on return type
  const fetchReconciliationItems = useCallback(async () => {
    setLoadingItems(true);
    try {
      const response = await axios.get(
        `${backendUrl}/api/stock-reconciliation/items-for-return?returnType=${returnType}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setReconciliationItems(response.data || []);
      // Clear selected items when return type changes
      setSelectedItems([]);
    } catch (error) {
      console.error("Error fetching reconciliation items:", error);
      toast.error("Failed to fetch items for return challan");
    } finally {
      setLoadingItems(false);
    }
  }, [backendUrl, token, returnType]);

  // Fetch vendors
  const fetchVendors = useCallback(async () => {
    try {
      const response = await axios.get(`${backendUrl}/api/vendors`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVendors(response.data || []);
    } catch (error) {
      console.error("Error fetching vendors:", error);
    }
  }, [backendUrl, token]);

  // Fetch existing return challans from stock reconciliation
  const fetchReturnChallans = useCallback(async () => {
    setLoadingChallans(true);
    try {
      const response = await axios.get(
        `${backendUrl}/api/stock-reconciliation/return-challans`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setReturnChallans(response.data || []);
    } catch (error) {
      console.error("Error fetching return challans:", error);
      toast.error("Failed to fetch return challans");
    } finally {
      setLoadingChallans(false);
    }
  }, [backendUrl, token]);

  useEffect(() => {
    if (viewMode === "create") {
      fetchReconciliationItems();
      // Only fetch vendors for Scrap type (general vendor selection)
      if (returnType === "Scrap") {
        fetchVendors();
      }
    } else {
      fetchReturnChallans();
    }
  }, [viewMode, fetchReconciliationItems, fetchVendors, fetchReturnChallans, returnType]);

  // Filter vendors based on search
  const filteredVendors = useMemo(() => {
    if (!vendorSearch.trim()) return vendors;
    const search = vendorSearch.toLowerCase();
    return vendors.filter(
      (v) =>
        v.vendorName?.toLowerCase().includes(search) ||
        v.vendorCode?.toLowerCase().includes(search) ||
        v.companyName?.toLowerCase().includes(search)
    );
  }, [vendors, vendorSearch]);

  // Handle vendor selection
  const handleVendorSelect = (vendor) => {
    setSelectedVendor(vendor);
    setVendorSearch(vendor.vendorName || vendor.companyName || "");
    setShowVendorDropdown(false);
  };

  // Handle item selection - for Rejected type, also track selected vendor per item
  const handleItemSelect = (item, isSelected) => {
    if (isSelected) {
      // For Rejected type, set the primary vendor if available
      const selectedVendorForItem = returnType === "Rejected" && item.primaryVendor ? item.primaryVendor : null;
      setSelectedItems([...selectedItems, { 
        ...item, 
        returnRejectedQty: returnType === "Rejected" ? (item.rejectedQty || 0) : 0,
        returnDamagedQty: returnType === "Scrap" ? (item.damagedQty || 0) : 0,
        selectedVendor: selectedVendorForItem // Vendor for this specific item (Rejected type)
      }]);
    } else {
      setSelectedItems(selectedItems.filter((i) => i.itemId !== item.itemId));
    }
  };

  // Handle vendor change for a specific item (Rejected type)
  const handleItemVendorChange = (itemId, vendorId, vendors) => {
    const vendor = vendors.find(v => v.vendorId.toString() === vendorId);
    setSelectedItems(
      selectedItems.map((item) =>
        item.itemId === itemId
          ? { ...item, selectedVendor: vendor || null }
          : item
      )
    );
  };

  // Handle rejected return qty change
  const handleReturnRejectedQtyChange = (itemId, value) => {
    const parsedValue = parseFloat(value) || 0;
    setSelectedItems(
      selectedItems.map((item) =>
        item.itemId === itemId
          ? { ...item, returnRejectedQty: Math.min(parsedValue, item.rejectedQty || 0) }
          : item
      )
    );
  };

  // Handle damaged return qty change
  const handleReturnDamagedQtyChange = (itemId, value) => {
    const parsedValue = parseFloat(value) || 0;
    setSelectedItems(
      selectedItems.map((item) =>
        item.itemId === itemId
          ? { ...item, returnDamagedQty: Math.min(parsedValue, item.damagedQty || 0) }
          : item
      )
    );
  };

  // Handle form submission
  const handleSubmit = () => {
    // For Rejected type, each item must have a vendor selected
    // For Scrap type, a general vendor must be selected
    if (returnType === "Scrap" && !selectedVendor) {
      toast.error("Please select a vendor");
      return;
    }
    if (returnType === "Rejected") {
      const itemsWithoutVendor = selectedItems.filter(item => !item.selectedVendor);
      if (itemsWithoutVendor.length > 0) {
        toast.error("Please select a vendor for all items");
        return;
      }
    }
    if (selectedItems.length === 0) {
      toast.error("Please select at least one item");
      return;
    }
    if (returnType === "Rejected" && selectedItems.some((item) => (item.returnRejectedQty || 0) <= 0)) {
      toast.error("All selected items must have a return rejected quantity greater than 0");
      return;
    }
    if (returnType === "Scrap" && selectedItems.some((item) => (item.returnDamagedQty || 0) <= 0)) {
      toast.error("All selected items must have a return damaged quantity greater than 0");
      return;
    }
    setShowConfirmDialog(true);
  };

  // Confirm and submit
  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setShowConfirmDialog(false);

    try {
      // For Rejected type, group items by vendor and create separate challans
      // For Scrap type, use the single selected vendor for all items
      if (returnType === "Rejected") {
        // Group items by vendor
        const itemsByVendor = new Map();
        for (const item of selectedItems) {
          const vendorId = item.selectedVendor?.vendorId?.toString();
          if (!vendorId) continue;
          
          if (!itemsByVendor.has(vendorId)) {
            itemsByVendor.set(vendorId, {
              vendor: item.selectedVendor,
              items: []
            });
          }
          itemsByVendor.get(vendorId).items.push(item);
        }

        // Create separate challans for each vendor
        let successCount = 0;
        for (const [vendorId, data] of itemsByVendor) {
          const payload = {
            vendorId: vendorId,
            vendor: {
              vendorId: vendorId,
              vendorCode: data.vendor.vendorCode || "",
              companyName: data.vendor.vendorName || "",
              address: data.vendor.address || "",
              gstin: data.vendor.gstin || "",
              state: data.vendor.state || "",
              stateCode: data.vendor.stateCode || "",
              contactPerson: data.vendor.contactPerson || "",
              contactNumber: data.vendor.mobileNo || "",
            },
            items: data.items.map((item) => ({
              itemId: item.itemId,
              SKU_Code: item.SKU_Code,
              itemName: item.itemName,
              description: item.description || "",
              hsnSac: item.hsnSac || "",
              type: item.type,
              uom: item.uom || "Nos",
              stockUom: item.uom || "Nos",
              rejectedQty: item.returnRejectedQty || 0,
              damagedQty: 0,
              rejectionReason: item.reason || "Stock Reconciliation - Rejected",
            })),
            remarks: remarks || `Return Type: ${returnType}`,
            source: "StockReconciliation",
            returnType: "Rejected"
          };

          const response = await axios.post(
            `${backendUrl}/api/stock-reconciliation/create-return-challan`,
            payload,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          // Generate and download PDF for each challan
          if (response.data.challan) {
            successCount++;
            try {
              const pdfBlob = await ReturnChallanPDF.generatePDFBlob(response.data.challan);
              const url = window.URL.createObjectURL(pdfBlob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `ReturnChallan_${response.data.challan.challanNo}.pdf`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.URL.revokeObjectURL(url);
            } catch (pdfError) {
              console.error("Error generating PDF:", pdfError);
            }
          }
        }
        
        toast.success(`${successCount} Return Challan(s) created successfully!`);
      } else {
        // Scrap type - single vendor for all items
        const payload = {
          vendorId: selectedVendor._id,
          vendor: {
            vendorId: selectedVendor._id,
            vendorCode: selectedVendor.vendorCode || "",
            companyName: selectedVendor.vendorName || selectedVendor.companyName || "",
            address: selectedVendor.address || "",
            gstin: selectedVendor.gstin || "",
            state: selectedVendor.state || "",
            stateCode: selectedVendor.stateCode || "",
            contactPerson: selectedVendor.contactPerson || "",
            contactNumber: selectedVendor.mobileNo || "",
          },
          items: selectedItems.map((item) => ({
            itemId: item.itemId,
            SKU_Code: item.SKU_Code,
            itemName: item.itemName,
            description: item.description || "",
            hsnSac: item.hsnSac || "",
            type: item.type,
            uom: item.uom || "Nos",
            stockUom: item.uom || "Nos",
            rejectedQty: 0,
            damagedQty: item.returnDamagedQty || 0,
            rejectionReason: item.reason || "Stock Reconciliation - Scrap",
          })),
          remarks: remarks || `Return Type: ${returnType}`,
          source: "StockReconciliation",
          returnType: "Scrap"
        };

        const response = await axios.post(
          `${backendUrl}/api/stock-reconciliation/create-return-challan`,
          payload,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        toast.success(`Return Challan ${response.data.challan?.challanNo || ""} created successfully!`);
        
        // Generate and download PDF
        if (response.data.challan) {
          try {
            const pdfBlob = await ReturnChallanPDF.generatePDFBlob(response.data.challan);
            const url = window.URL.createObjectURL(pdfBlob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `ReturnChallan_${response.data.challan.challanNo}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success("PDF downloaded successfully!");
          } catch (pdfError) {
            console.error("Error generating PDF:", pdfError);
          }
        }
      }

      // Reset form
      setSelectedItems([]);
      setSelectedVendor(null);
      setVendorSearch("");
      setRemarks("");
      setViewMode("list");
      fetchReturnChallans();
    } catch (error) {
      console.error("Error creating return challan:", error);
      toast.error(error.response?.data?.message || "Failed to create return challan");
    }
  };

  // Toggle row expansion for challan list
  const toggleRow = (challanNo) => {
    setExpandedRows((prev) => ({
      ...prev,
      [challanNo]: !prev[challanNo],
    }));
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case "Replaced":
      case "Returned":
        return "text-green-600";
      case "Partially Replaced":
      case "Partially Returned":
        return "text-blue-600";
      case "Closed":
        return "text-gray-600";
      case "Pending":
      default:
        return "text-yellow-600";
    }
  };

  // Helper function to check if a challan is scrap type
  const isScrapChallan = (item) => {
    return item.returnType === 'Scrap' || 
           item.returnType === 'Damaged' || 
           (item.totalDamagedQty > 0 && item.totalRejectedQty === 0);
  };

  // Filter return challans
  const filteredChallans = useMemo(() => {
    return returnChallans.filter((item) => {
      // Search filter
      const matchesSearch = 
        item.challanNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.vendor?.companyName?.toLowerCase().includes(searchQuery.toLowerCase());

      // Status/Type filter logic
      let matchesStatusFilter = false;
      
      if (statusFilter === "Scrap") {
        // Show only scrap challans when "Scrap" is selected
        matchesStatusFilter = isScrapChallan(item);
      } else if (statusFilter === "All") {
        // Show all non-scrap challans when "All" is selected
        matchesStatusFilter = !isScrapChallan(item);
      } else {
        // For other status filters (Pending, Partially Replaced, Replaced), exclude scrap challans and match status
        matchesStatusFilter = !isScrapChallan(item) && item.status === statusFilter;
      }

      return matchesSearch && matchesStatusFilter;
    });
  }, [returnChallans, searchQuery, statusFilter]);

  // Pagination
  const pageCount = Math.ceil(filteredChallans.length / ITEMS_PER_PAGE);
  const offset = currentPage * ITEMS_PER_PAGE;
  const currentChallans = useMemo(() => {
    return filteredChallans.slice(offset, offset + ITEMS_PER_PAGE);
  }, [filteredChallans, currentPage]);

  // Handle PDF download for existing challan
  const handleDownloadPDF = async (challan) => {
    try {
      const pdfBlob = await ReturnChallanPDF.generatePDFBlob(challan);
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ReturnChallan_${challan.challanNo}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF");
    }
  };

  // Render Create Challan Form
  const renderCreateForm = () => (
    <div className="bg-white rounded-sm shadow-sm border border-gray-200 p-2">
      <h2 className="text-sm font-semibold text-gray-800 mb-2">
        Create Return Challan from Stock Reconciliation
      </h2>

      {/* Return Type Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            Return Type <span className="text-red-500">*</span>
          </label>
          <select
            value={returnType}
            onChange={(e) => {
              setReturnType(e.target.value);
              setSelectedItems([]);
              setSelectedVendor(null);
            }}
            className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500"
          >
            <option value="Rejected">Rejected (Return to Vendor)</option>
            <option value="Scrap">Scrap (Damaged Items)</option>
          </select>
          <div className="text-[10px] text-gray-500 mt-0.5">
            {returnType === "Rejected" 
              ? "Items with rejected qty - vendor per item from master" 
              : "Items with damaged qty - select general vendor"}
          </div>
        </div>

        {/* Vendor Selection - Only for Scrap type */}
        {returnType === "Scrap" && (
          <>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Select Vendor <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedVendor?._id || ""}
                onChange={(e) => {
                  const vendor = vendors.find((v) => v._id === e.target.value);
                  setSelectedVendor(vendor || null);
                  setVendorSearch(vendor?.vendorName || "");
                }}
                className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                <option value="">-- Select Vendor from Master --</option>
                {vendors.map((vendor) => (
                  <option key={vendor._id} value={vendor._id}>
                    {vendor.vendorCode} - {vendor.vendorName} {vendor.gstin ? `(${vendor.gstin})` : ""}
                  </option>
                ))}
              </select>
              <div className="text-[10px] text-gray-500 mt-0.5">
                Total {vendors.length} vendors available
              </div>
            </div>

            {selectedVendor && (
              <div className="bg-blue-50 p-2 rounded border border-blue-200">
                <div className="text-xs text-blue-800">
                  <strong>Selected:</strong> {selectedVendor.vendorCode} - {selectedVendor.vendorName}
                </div>
                <div className="text-xs text-blue-600">
                  Address: {selectedVendor.address || "-"}
                </div>
                <div className="text-xs text-blue-600">
                  GSTIN: {selectedVendor.gstin || "-"} | State: {selectedVendor.state || "-"}
                </div>
              </div>
            )}
          </>
        )}

        {/* Info for Rejected type */}
        {returnType === "Rejected" && (
          <div className="md:col-span-2 bg-yellow-50 p-2 rounded border border-yellow-200">
            <div className="text-xs text-yellow-800">
              <strong>Note:</strong> For rejected items, select the responsible vendor for each item from the dropdown in the table below.
              Vendors are fetched from vendor master mappings.
            </div>
          </div>
        )}
      </div>

      {/* Items Table */}
      <div className="mb-3">
        <h3 className="text-xs font-semibold text-gray-700 mb-1">
          {returnType === "Rejected" 
            ? "Items with Rejected Quantity (Select items and vendor)" 
            : "Items with Damaged Quantity (Select items to include)"}
        </h3>
        {loadingItems ? (
          <TableLoader message="Loading items..." />
        ) : reconciliationItems.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm bg-gray-50 rounded">
            No items with {returnType === "Rejected" ? "rejected" : "damaged"} quantity found.
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-200 rounded max-h-80">
            <table className="min-w-full table-auto text-xs">
              <thead className="bg-gray-700 text-white sticky top-0">
                <tr>
                  <th className="px-2 py-1 text-left font-medium">Select</th>
                  {returnType === "Rejected" && (
                    <th className="px-2 py-1 text-left font-medium bg-blue-800 min-w-40">Vendor</th>
                  )}
                  <th className="px-2 py-1 text-left font-medium">SKU Code</th>
                  <th className="px-2 py-1 text-left font-medium">Item Name</th>
                  <th className="px-2 py-1 text-left font-medium">Type</th>
                  <th className="px-2 py-1 text-left font-medium">UoM</th>
                  {returnType === "Rejected" ? (
                    <>
                      <th className="px-2 py-1 text-left font-medium bg-red-800">Rejected Qty</th>
                      <th className="px-2 py-1 text-left font-medium bg-red-600">Return Qty</th>
                    </>
                  ) : (
                    <>
                      <th className="px-2 py-1 text-left font-medium bg-orange-800">Damaged Qty</th>
                      <th className="px-2 py-1 text-left font-medium bg-orange-600">Return Qty</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {reconciliationItems.map((item) => {
                  const isSelected = selectedItems.some((i) => i.itemId === item.itemId);
                  const selectedItem = selectedItems.find((i) => i.itemId === item.itemId);
                  const hasVendors = item.vendors && item.vendors.length > 0;
                  
                  return (
                    <tr
                      key={item.itemId}
                      className={`border-b border-gray-200 ${isSelected ? "bg-green-50" : "hover:bg-gray-50"}`}
                    >
                      <td className="px-2 py-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleItemSelect(item, e.target.checked)}
                          className="size-3 text-blue-600"
                        />
                      </td>
                      {returnType === "Rejected" && (
                        <td className="px-2 py-1">
                          {hasVendors ? (
                            <select
                              value={selectedItem?.selectedVendor?.vendorId?.toString() || ""}
                              onChange={(e) => handleItemVendorChange(item.itemId, e.target.value, item.vendors)}
                              disabled={!isSelected}
                              className={`w-full px-1 py-0.5 border rounded text-xs ${
                                isSelected && !selectedItem?.selectedVendor 
                                  ? "border-red-400 bg-red-50" 
                                  : "border-gray-300"
                              } disabled:bg-gray-100`}
                            >
                              <option value="">-- Select Vendor --</option>
                              {item.vendors.map((v) => (
                                <option key={v.vendorId.toString()} value={v.vendorId.toString()}>
                                  {v.vendorCode} - {v.vendorName}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-xs text-gray-400 italic">No vendor mapped</span>
                          )}
                        </td>
                      )}
                      <td className="px-2 py-1">{item.SKU_Code}</td>
                      <td className="px-2 py-1">
                        <TrimText text={item.itemName} maxLen={25} />
                      </td>
                      <td className="px-2 py-1">{item.type}</td>
                      <td className="px-2 py-1">{item.uom}</td>
                      {returnType === "Rejected" ? (
                        <>
                          <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                            {(item.rejectedQty || 0).toFixed(3)}
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="number"
                              value={selectedItem?.returnRejectedQty ?? ""}
                              onChange={(e) => handleReturnRejectedQtyChange(item.itemId, e.target.value)}
                              disabled={!isSelected}
                              min="0"
                              max={item.rejectedQty || 0}
                              step="0.001"
                              className="w-16 px-1 py-0.5 border border-red-300 rounded text-xs disabled:bg-gray-100 bg-red-50"
                              placeholder="0"
                            />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-2 py-1 bg-orange-50 text-orange-600 font-medium">
                            {(item.damagedQty || 0).toFixed(3)}
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="number"
                              value={selectedItem?.returnDamagedQty ?? ""}
                              onChange={(e) => handleReturnDamagedQtyChange(item.itemId, e.target.value)}
                              disabled={!isSelected}
                              min="0"
                              max={item.damagedQty || 0}
                              step="0.001"
                              className="w-16 px-1 py-0.5 border border-orange-300 rounded text-xs disabled:bg-gray-100 bg-orange-50"
                              placeholder="0"
                            />
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Remarks and Submit */}
      <div className="flex flex-col sm:flex-row gap-2 items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            Remarks
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter remarks..."
            className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setSelectedItems([]);
              setSelectedVendor(null);
              setVendorSearch("");
              setRemarks("");
              setViewMode("list");
            }}
            className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={
              (returnType === "Scrap" && !selectedVendor) || 
              selectedItems.length === 0 || 
              isSubmitting ||
              (returnType === "Rejected" && selectedItems.some(item => !item.selectedVendor))
            }
            className="px-4 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
          >
            <FaTruck size={10} />
            Create Return Challan
          </button>
        </div>
      </div>
    </div>
  );

  // Render Challan List
  const renderChallanList = () => (
    <div>
      {/* Header with filters */}
      <div className="flex flex-col sm:flex-row justify-between mb-2 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1 rounded-lg">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Challan No or Vendor..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="w-48 bg-transparent outline-none text-xs text-gray-700"
            />
          </div>
          {["All", "Pending", "Partially Replaced", "Replaced", "Scrap"].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setStatusFilter(tab);
                setCurrentPage(0);
              }}
              className={`px-2 py-1 text-xs rounded-md transition ${
                statusFilter === tab
                  ? tab === "Scrap"
                    ? "bg-orange-600 text-white"
                    : "bg-red-600 text-white"
                  : tab === "Scrap"
                  ? "bg-orange-100 text-orange-700 hover:bg-orange-200"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchReturnChallans}
            className="p-1.5 text-gray-600 hover:text-blue-600 transition"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={() => setViewMode("create")}
            className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition flex items-center gap-1"
          >
            <FaPlus size={10} />
            New Return Challan
          </button>
        </div>
      </div>

      {/* Challans Table */}
      {loadingChallans ? (
        <TableLoader message="Loading return challans..." />
      ) : filteredChallans.length === 0 ? (
        <div className="bg-white rounded shadow border border-gray-200 p-8 text-center">
          <TableNoData message="No return challans found from stock reconciliation." />
        </div>
      ) : (
        <div className="overflow-x-auto bg-white shadow-lg rounded-md border border-gray-300">
          <table className="min-w-full table-auto border-collapse text-xs">
            <thead className="bg-gray-200 text-gray-800 text-xs text-left">
              <tr>
                {["#", "Created At", "Challan No.", "Type", "Vendor Name", "Rej. Qty", "Dam. Qty", "Status", "PDF", "View"].map(
                  (header) => (
                    <th key={header} className="p-2 font-semibold">
                      {header}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {currentChallans.map((item, index) => (
                <React.Fragment key={item._id || item.challanNo}>
                  <tr
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-red-50 cursor-pointer"
                    onClick={() => toggleRow(item.challanNo)}
                  >
                    <td className="px-2 py-1">{index + offset + 1}</td>
                    <td className="px-2 py-1 text-nowrap">{formatDateWithTime(item.createdAt)}</td>
                    <td className="px-2 py-1 font-medium text-red-600">{item.challanNo}</td>
                    <td className="px-2 py-1">
                      <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                        item.returnType === 'Rejected' 
                          ? 'bg-red-100 text-red-700' 
                          : item.returnType === 'Scrap' || item.returnType === 'Damaged'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {item.returnType || (item.totalDamagedQty > 0 && item.totalRejectedQty === 0 ? 'Scrap' : 'Rejected')}
                      </span>
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={item.vendor?.companyName || "-"} maxLen={25} />
                    </td>
                    <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                      {(item.totalRejectedQty || 0).toFixed(3)}
                    </td>
                    <td className="px-2 py-1 bg-orange-50 text-orange-600 font-medium">
                      {(item.totalDamagedQty || 0).toFixed(3)}
                    </td>
                    <td className="px-2 py-1">
                      {(() => {
                        // Determine if this is a scrap type challan
                        const isScrap = item.returnType === 'Scrap' || 
                                        item.returnType === 'Damaged' || 
                                        ((item.totalDamagedQty || 0) > 0 && (item.totalRejectedQty || 0) === 0);
                        return (
                          <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                            isScrap
                              ? 'bg-orange-100 text-orange-700'
                              : item.status === 'Pending' 
                                ? 'bg-yellow-100 text-yellow-700'
                                : item.status === 'Replaced' || item.status === 'Closed'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-blue-100 text-blue-700'
                          }`}>
                            {isScrap ? 'Scrap' : item.status}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadPDF(item);
                        }}
                        className="text-blue-600 hover:text-blue-800"
                        title="Download PDF"
                      >
                        <FileText size={14} />
                      </button>
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRow(item.challanNo);
                        }}
                        className="text-gray-600 hover:text-gray-800"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                  {expandedRows[item.challanNo] && (
                    <tr>
                      <td colSpan="8" className="p-2">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-hidden">
                          {/* Vendor Details */}
                          <div className="bg-gray-100 p-2 border-b border-gray-300">
                            <h4 className="font-semibold text-gray-700 mb-1">Vendor Details</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                              <div>
                                <span className="text-gray-500">Code:</span> {item.vendor?.vendorCode || "-"}
                              </div>
                              <div>
                                <span className="text-gray-500">Name:</span> {item.vendor?.companyName || "-"}
                              </div>
                              <div>
                                <span className="text-gray-500">GSTIN:</span> {item.vendor?.gstin || "-"}
                              </div>
                              <div>
                                <span className="text-gray-500">Contact:</span> {item.vendor?.contactNumber || "-"}
                              </div>
                            </div>
                          </div>

                          {/* Items Table */}
                          <div className="overflow-x-auto">
                            <table className="min-w-full table-auto border-collapse text-xs">
                              <thead className="bg-gray-200 text-gray-700">
                                <tr>
                                  {[
                                    "#",
                                    "SKU Code",
                                    "Item Name",
                                    "Type",
                                    "UOM",
                                    "Rej. Qty",
                                    "Dam. Qty",
                                    "Received Qty",
                                    "Reason",
                                    "Status",
                                  ].map((header) => (
                                    <th key={header} className="p-2 font-medium text-left">
                                      {header}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {item.items?.map((subItem, subIndex) => (
                                  <tr
                                    key={subItem.SKU_Code}
                                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                  >
                                    <td className="px-2 py-1">{subIndex + 1}</td>
                                    <td className="px-2 py-1">{subItem.SKU_Code}</td>
                                    <td className="px-2 py-1 min-w-48">
                                      <TrimText text={subItem.itemName} maxLen={25} />
                                    </td>
                                    <td className="px-2 py-1">{subItem.type}</td>
                                    <td className="px-2 py-1">{subItem.stockUom || "Nos"}</td>
                                    <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                                      {(subItem.rejectedQty || 0).toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 bg-orange-50 text-orange-600 font-medium">
                                      {(subItem.damagedQty || 0).toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                      {(subItem.replacedQty || 0).toFixed(3)}
                                    </td>
                                    <td className="px-2 py-1">
                                      <TrimText text={subItem.rejectionReason || "-"} maxLen={20} />
                                    </td>
                                    <td className="px-2 py-1">
                                      <span className={`${getStatusColor(subItem.status)} font-medium`}>
                                        {subItem.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Remarks */}
                          {item.remarks && (
                            <div className="bg-gray-50 p-2 border-t border-gray-300">
                              <span className="text-gray-500 text-xs">Remarks:</span> {item.remarks}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {filteredChallans.length > 0 && (
        <div className="mt-4 flex justify-between items-center text-sm text-gray-600">
          <div>
            Showing {filteredChallans.length === 0 ? 0 : offset + 1} to{" "}
            {offset + currentChallans.length} of {filteredChallans.length} entries
          </div>
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={pageCount}
            onPageChange={({ selected }) => setCurrentPage(selected)}
          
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
    </div>
  );

  return (
    <div>
      {viewMode === "create" ? renderCreateForm() : renderChallanList()}

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-gray-800">
                Confirm Return Challan
              </h2>
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <HiOutlineX size={20} />
              </button>
            </div>

            <div className="mb-4">
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg mb-3">
                <div className="flex items-start gap-2">
                  <HiExclamation className="text-yellow-600 mt-0.5" size={18} />
                  <div className="text-sm text-yellow-800">
                    <strong>Confirm:</strong> You are about to create return challan(s) for{" "}
                    {selectedItems.length} item(s).
                    {returnType === "Rejected" ? (
                      <> Separate challans will be created for each vendor ({new Set(selectedItems.map(i => i.selectedVendor?.vendorId?.toString())).size} vendor(s)).</>
                    ) : (
                      <> All items will be sent to vendor "{selectedVendor?.vendorName || selectedVendor?.companyName}".</>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 mb-2">
                  <strong>Return Type:</strong> {returnType === "Rejected" ? "Rejected (Return to Vendor)" : "Scrap (Damaged Items)"}
                </p>
                <p className="text-sm text-blue-800 mb-2">
                  <strong>Total Items:</strong> {selectedItems.length}
                </p>
                {returnType === "Rejected" ? (
                  <p className="text-sm text-red-800">
                    <strong>Total Rejected Qty:</strong>{" "}
                    {selectedItems.reduce((sum, item) => sum + (item.returnRejectedQty || 0), 0).toFixed(3)} Nos
                  </p>
                ) : (
                  <p className="text-sm text-orange-800">
                    <strong>Total Damaged Qty:</strong>{" "}
                    {selectedItems.reduce((sum, item) => sum + (item.returnDamagedQty || 0), 0).toFixed(3)} Nos
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={isSubmitting}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting ? "Creating..." : "Create Return Challan"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer />
    </div>
  );
}

export default ReturnChallanTab;
