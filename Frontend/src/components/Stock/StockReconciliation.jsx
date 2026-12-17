import React, { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "../../context/ThemeContext";
import { toast, ToastContainer } from "react-toastify";
import { HiOutlineX, HiExclamation } from "react-icons/hi";
import { FaHistory, FaPlus, FaTruck, FaChartBar } from "react-icons/fa";
import RedTextBadge from "../Universal/RedTextBadge";
import StockReconciliationForm from "./StockReconciliationForm";
import StockReconciliationHistory from "./StockReconciliationHistory";
import ReturnChallanTab from "./ReturnChallanTab";
import StockReportTab from "./StockReportTab";
import TabSelector from "../Universal/TabSelector";

const HISTORY_ITEMS_PER_PAGE = 15;

function StockReconciliation() {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  // State for form
  const [selectedItem, setSelectedItem] = useState(null);
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Form fields
  const [openingQty, setOpeningQty] = useState("");
  const [openingDate, setOpeningDate] = useState("");
  const [damagedQty, setDamagedQty] = useState("");
  const [lostQty, setLostQty] = useState("");
  const [rejectedQty, setRejectedQty] = useState("");
  const [remarks, setRemarks] = useState("");

  // Inventory data
  const [inventoryData, setInventoryData] = useState(null);
  const [calculatedData, setCalculatedData] = useState(null);
  const [loadingInventory, setLoadingInventory] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // History tab
  const [activeTab, setActiveTab] = useState("form");
  const [historyData, setHistoryData] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(0);
  const [historyTotalItems, setHistoryTotalItems] = useState(0);
  const [historyFromDate, setHistoryFromDate] = useState("");
  const [historyToDate, setHistoryToDate] = useState("");
  const [historyExporting, setHistoryExporting] = useState(false);

  // Debounce timer ref
  const searchTimerRef = useRef(null);

  // Search for items (API call)
  const searchItems = useCallback(async (query) => {
    if (!query.trim() || query.trim().length < 2) {
      setItems([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/items?search=${encodeURIComponent(query)}`,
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
      setItems(data);
    } catch (error) {
      console.error("Error searching items:", error);
      toast.error("Failed to search items");
    } finally {
      setIsSearching(false);
    }
  }, [backendUrl, token]);

  // Debounced search handler - only calls API after 500ms of no typing
  const handleSearchChange = useCallback((query) => {
    setSearchQuery(query);
    
    // Clear any existing timer
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    // If query is empty or too short, clear results immediately
    if (!query.trim() || query.trim().length < 2) {
      setItems([]);
      setShowDropdown(false);
      return;
    }

    // Set new debounce timer (500ms delay)
    searchTimerRef.current = setTimeout(() => {
      searchItems(query);
      setShowDropdown(true);
    }, 500);
  }, [searchItems]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  // Fetch inventory data when item is selected
  const fetchInventoryData = useCallback(async (itemId) => {
    setLoadingInventory(true);
    try {
      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/inventory/${itemId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch inventory data");
      }

      const data = await response.json();
      setInventoryData(data);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      toast.error("Failed to fetch inventory data");
    } finally {
      setLoadingInventory(false);
    }
  }, [backendUrl, token]);

  // Calculate impact
  const calculateImpact = useCallback(async () => {
    if (!selectedItem) return;

    try {
      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/calculate-impact`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            itemId: selectedItem._id,
            openingQty: openingQty !== "" ? parseFloat(openingQty) : undefined,
            openingDate: openingDate || undefined,
            damagedQty: damagedQty !== "" ? parseFloat(damagedQty) : 0,
            lostQty: lostQty !== "" ? parseFloat(lostQty) : 0,
            rejectedQty: rejectedQty !== "" ? parseFloat(rejectedQty) : 0,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to calculate impact");
      }

      const data = await response.json();
      setCalculatedData(data);
    } catch (error) {
      console.error("Error calculating impact:", error);
    }
  }, [backendUrl, token, selectedItem, openingQty, openingDate, damagedQty, lostQty, rejectedQty]);

  // Calculate impact when form fields change
  useEffect(() => {
    if (selectedItem) {
      const timer = setTimeout(() => {
        calculateImpact();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [selectedItem, openingQty, openingDate, damagedQty, lostQty, rejectedQty, calculateImpact]);

  // Handle item selection
  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setSearchQuery(`${item.SKU_Code} - ${item.itemName}`);
    setShowDropdown(false);
    fetchInventoryData(item._id);
    // Reset form fields
    setOpeningQty("");
    setOpeningDate("");
    setDamagedQty("");
    setLostQty("");
    setRejectedQty("");
    setRemarks("");
    setCalculatedData(null);
  };

  // Clear form
  const clearForm = () => {
    setSelectedItem(null);
    setSearchQuery("");
    setOpeningQty("");
    setOpeningDate("");
    setDamagedQty("");
    setLostQty("");
    setRejectedQty("");
    setRemarks("");
    setInventoryData(null);
    setCalculatedData(null);
  };

  // Handle submit
  const handleSubmit = async () => {
    if (!selectedItem) {
      toast.error("Please select an item");
      return;
    }

    // Validate at least one field has a value
    const hasOpeningData = openingQty !== "" && openingDate !== "";
    const hasAdjustments = 
      (damagedQty !== "" && parseFloat(damagedQty) > 0) ||
      (lostQty !== "" && parseFloat(lostQty) > 0) ||
      (rejectedQty !== "" && parseFloat(rejectedQty) > 0);

    if (!hasOpeningData && !hasAdjustments) {
      toast.error("Please enter opening stock with date OR adjustment quantities");
      return;
    }

    if (openingQty !== "" && openingDate === "") {
      toast.error("Please enter opening date when specifying opening quantity");
      return;
    }

    setShowConfirmDialog(true);
  };

  // Confirm and submit
  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setShowConfirmDialog(false);

    try {
      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/accept`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            itemId: selectedItem._id,
            itemType: selectedItem.itemType,
            openingQty: openingQty !== "" ? parseFloat(openingQty) : undefined,
            openingDate: openingDate || undefined,
            damagedQty: damagedQty !== "" ? parseFloat(damagedQty) : 0,
            lostQty: lostQty !== "" ? parseFloat(lostQty) : 0,
            rejectedQty: rejectedQty !== "" ? parseFloat(rejectedQty) : 0,
            remarks,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to submit reconciliation");
      }

      toast.success("Stock reconciliation accepted successfully!");
      clearForm();
      // Refresh history if on history tab
      if (activeTab === "history") {
        fetchHistory();
      }
    } catch (error) {
      console.error("Error submitting reconciliation:", error);
      toast.error(error.message || "Failed to submit reconciliation");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch history
  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const queryParams = new URLSearchParams({
        page: String(historyPage),
        limit: String(HISTORY_ITEMS_PER_PAGE),
      });

      if (historyFromDate) {
        queryParams.append("fromDate", historyFromDate);
      }

      if (historyToDate) {
        queryParams.append("toDate", historyToDate);
      }

      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/history?${queryParams.toString()}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch history");
      }

      const data = await response.json();
      setHistoryData(data.data || []);
      setHistoryTotalPages(data.totalPages || 0);
      setHistoryTotalItems(data.total || 0);
    } catch (error) {
      console.error("Error fetching history:", error);
      setHistoryError(error.message);
    } finally {
      setHistoryLoading(false);
    }
  }, [backendUrl, token, historyPage, historyFromDate, historyToDate]);

  const handleHistoryExport = useCallback(async () => {
    setHistoryExporting(true);
    try {
      const queryParams = new URLSearchParams({
        export: "csv",
      });

      if (historyFromDate) {
        queryParams.append("fromDate", historyFromDate);
      }

      if (historyToDate) {
        queryParams.append("toDate", historyToDate);
      }

      const response = await fetch(
        `${backendUrl}/api/stock-reconciliation/history?${queryParams.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to export history");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const today = new Date().toISOString().split("T")[0];
      link.href = downloadUrl;
      link.download = `stock_reconciliation_history_${today}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Error exporting reconciliation history:", error);
      toast.error("Failed to export reconciliation history");
    } finally {
      setHistoryExporting(false);
    }
  }, [backendUrl, token, historyFromDate, historyToDate]);

  const handleHistoryFromDateChange = useCallback((value) => {
    setHistoryFromDate(value);
    setHistoryPage(1);
  }, []);

  const handleHistoryToDateChange = useCallback((value) => {
    setHistoryToDate(value);
    setHistoryPage(1);
  }, []);

  // Fetch history when tab changes or page changes
  useEffect(() => {
    if (activeTab === "history") {
      fetchHistory();
    }
  }, [activeTab, historyPage, fetchHistory]);

  return (
    <div className="p-2" style={{ minHeight: "100vh" }}>
      {/* Centered Single Row Navigation */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-2 rounded-lg shadow-sm border border-gray-200 mb-2 gap-3">
        <div className="flex items-center">
          <RedTextBadge label="Stock Reconciliation" />
        </div>
        
        <div className="flex-1 flex justify-center">
          <TabSelector
            activeTab={activeTab}
            onTabChange={setActiveTab}
            tabs={[
              { id: "form", label: "New Reconciliation" },
              { id: "history", label: "History" },
              { id: "returnChallan", label: "Return Challan" },
              { id: "stockReport", label: "Stock Report" },
            ]}
          />
        </div>
        
        {/* Placeholder for right-alignment balance */}
        <div className="w-10 hidden sm:block"></div>
      </div>

      {/* Tab Content */}
      {activeTab === "form" ? (
        <StockReconciliationForm
          searchQuery={searchQuery}
          handleSearchChange={handleSearchChange}
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          items={items}
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          isSearching={isSearching}
          handleSelectItem={handleSelectItem}
          openingQty={openingQty}
          setOpeningQty={setOpeningQty}
          openingDate={openingDate}
          setOpeningDate={setOpeningDate}
          damagedQty={damagedQty}
          setDamagedQty={setDamagedQty}
          lostQty={lostQty}
          setLostQty={setLostQty}
          rejectedQty={rejectedQty}
          setRejectedQty={setRejectedQty}
          remarks={remarks}
          setRemarks={setRemarks}
          inventoryData={inventoryData}
          loadingInventory={loadingInventory}
          calculatedData={calculatedData}
          clearForm={clearForm}
          handleSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          setInventoryData={setInventoryData}
          setCalculatedData={setCalculatedData}
        />
      ) : activeTab === "stockReport" ? (
        <StockReportTab />
      ) : activeTab === "history" ? (
        <StockReconciliationHistory
          historyData={historyData}
          historyLoading={historyLoading}
          historyError={historyError}
          historyPage={historyPage}
          setHistoryPage={setHistoryPage}
          historyTotalPages={historyTotalPages}
          historyTotalItems={historyTotalItems}
          itemsPerPage={HISTORY_ITEMS_PER_PAGE}
          historyFromDate={historyFromDate}
          historyToDate={historyToDate}
          setHistoryFromDate={handleHistoryFromDateChange}
          setHistoryToDate={handleHistoryToDateChange}
          onExportCsv={handleHistoryExport}
          historyExporting={historyExporting}
        />
      ) : (
        <ReturnChallanTab />
      )}

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-gray-800">
                Confirm Stock Reconciliation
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
                    <strong>Warning:</strong> This action will update the Physical Qty in the database. 
                    Please confirm that the calculated values are correct and match the actual stock in the stores.
                  </div>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 mb-2">
                  <strong>Item:</strong> {selectedItem?.SKU_Code} - {selectedItem?.itemName}
                </p>
                {calculatedData && (
                  <>
                    <p className="text-sm text-blue-800">
                      <strong>Current Physical Qty:</strong>{" "}
                      <span className="font-mono">{Number(calculatedData.currentPhysicalQty).toFixed(3)}</span>
                    </p>
                    <p className="text-sm text-green-700">
                      <strong>New Physical Qty:</strong>{" "}
                      <span className="font-mono font-bold">{Number(calculatedData.newPhysicalQty).toFixed(3)}</span>
                    </p>
                  </>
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
                className="px-4 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting ? "Processing..." : "Yes, Accept & Update"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer />
    </div>
  );
}

export default StockReconciliation;
