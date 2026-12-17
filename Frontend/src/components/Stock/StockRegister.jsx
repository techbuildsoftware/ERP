import React, { useState, useEffect, useMemo, useCallback } from "react";
import ReactPaginate from "react-paginate";
import { useTheme } from "../../context/ThemeContext";
import AddOpeningStock from "./AddOpeningStock";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import GreenBadge from "../Universal/GreenBadge";
import YellowBadge from "../Universal/YellowBadge";
import useServerPagination from "../../hooks/useServerPagination";
import { HiOutlineX } from "react-icons/hi";
import { toast, ToastContainer } from "react-toastify";
import TrimText from "../Universal/TrimText";
import { formatDateWithTime } from "../Universal/formatDate";
import BlueBadge from "../Universal/BlueBadge";
import * as XLSX from "xlsx";
import { FaFileExcel } from "react-icons/fa";
import StatCard from "../Universal/StatCard";
import { Package, Layers, BarChart2, TrendingUp, AlertTriangle, IndianRupee } from "lucide-react";
import TabSelector from "../Universal/TabSelector";

function StockRegister() {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [mipModalOpen, setMipModalOpen] = useState(false);
  const [mipBreakdownLoading, setMipBreakdownLoading] = useState(false);
  const [mipBreakdownError, setMipBreakdownError] = useState("");
  const [selectedMipItem, setSelectedMipItem] = useState(null);
  const [mipBreakdownData, setMipBreakdownData] = useState(null);
  const [activeTab, setActiveTab] = useState("all"); // "all" or "excess"
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    itemId: null,
    itemName: "",
    excessQty: 0,
    inventoryId: null
  });
  const [isTransferring, setIsTransferring] = useState(false);
  const SFG_ITEMS_PER_PAGE = 17;
  const [sfgStockData, setSfgStockData] = useState([]);
  const [sfgLoading, setSfgLoading] = useState(false);
  const [sfgError, setSfgError] = useState(null);
  const [sfgPage, setSfgPage] = useState(1);
  const [sfgTotalPages, setSfgTotalPages] = useState(0);
  const [sfgTotalItems, setSfgTotalItems] = useState(0);
  const [sfgSummary, setSfgSummary] = useState(null);
  const [sfgSearchQuery, setSfgSearchQuery] = useState("");
  const FG_ITEMS_PER_PAGE = 17;
  const [fgStockData, setFgStockData] = useState([]);
  const [fgLoading, setFgLoading] = useState(false);
  const [fgError, setFgError] = useState(null);
  const [fgPage, setFgPage] = useState(1);
  const [fgTotalPages, setFgTotalPages] = useState(0);
  const [fgTotalItems, setFgTotalItems] = useState(0);
  const [fgSummary, setFgSummary] = useState(null);
  const [fgSearchQuery, setFgSearchQuery] = useState("");
  const [exporting, setExporting] = useState(false);
  const [pendingAmt, setPendingAmt] = useState(0);

  useEffect(() => {
    const fetchPendingAmt = async () => {
      if (!token) return;
      try {
        const response = await fetch(`${backendUrl}/api/inventory/purchase-orders/pendency-report?limit=1`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const result = await response.json();
        setPendingAmt(result.meta?.summary?.pendingAmt || 0);
      } catch (error) {
        console.error("Error fetching pending amt:", error);
      }
    };
    fetchPendingAmt();
  }, [backendUrl, token]);

  // Fetch function for server-side pagination
  const fetchStockData = useCallback(async (params) => {
    const queryParams = new URLSearchParams();

    // Add pagination params
    queryParams.append('page', params.page || 1);
    queryParams.append('limit', params.limit || 100);

    // Add search and filter params
    if (params.searchQuery) queryParams.append('searchQuery', params.searchQuery);
    // Send filterType and filterUom even if empty, so backend can handle "All Types" and "All UOMs"
    if (params.filterType !== undefined) queryParams.append('filterType', params.filterType || '');
    if (params.filterUom !== undefined) queryParams.append('filterUom', params.filterUom || '');
    if (params.filterFromDate) queryParams.append('filterFromDate', params.filterFromDate);
    if (params.filterToDate) queryParams.append('filterToDate', params.filterToDate);

    // Add sorting params
    queryParams.append('sortField', params.sortField || 'updatedAt');
    queryParams.append('sortOrder', params.sortOrder || 'desc');
    queryParams.append('excludeType', 'SFG');

    const response = await fetch(`${backendUrl}/api/inventory?${queryParams}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      signal: params.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    return await response.json();
  }, [backendUrl, token]);

  // Use server pagination hook
  const {
    data: stockData,
    loading,
    error,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    meta,
    filters,
    searchQuery,
    handlePageChange,
    updateFilters,
    updateSearchQuery,
    resetPagination,
    preloadedPages,
    preloadingPages
  } = useServerPagination({
    fetchData: fetchStockData,
    initialFilters: {
      filterType: '',
      filterUom: '',
      filterFromDate: '',
      filterToDate: ''
    },
    itemsPerPage: 100,
    preloadPages: 2,
    debounceMs: 300
  });

  // Get unique types and UOMs for filter dropdowns
  const [uniqueTypes, setUniqueTypes] = useState([]);
  const [uniqueUoms, setUniqueUoms] = useState([]);

  // Fetch filter options
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const response = await fetch(`${backendUrl}/api/inventory/filter-options?excludeType=SFG`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // Backend returns { types: [...], uoms: [...] }
          const types = data.types || [];
          const uoms = data.uoms || [];
          setUniqueTypes(types);
          setUniqueUoms(uoms);
        }
      } catch (err) {
        console.error("Error fetching filter options:", err);
      }
    };

    fetchFilterOptions();
  }, [backendUrl, token]);

  // Handle filter changes
  const handleFilterChange = useCallback((filterName, value) => {
    updateFilters({ [filterName]: value });
  }, [updateFilters]);

  // Handle search change
  const handleSearchChange = useCallback((value) => {
    updateSearchQuery(value);
  }, [updateSearchQuery]);

  // Reset all filters
  const resetFilters = useCallback(() => {
    updateFilters({
      filterType: '',
      filterUom: '',
      filterFromDate: '',
      filterToDate: ''
    });
    updateSearchQuery('');
    resetPagination();
  }, [updateFilters, updateSearchQuery, resetPagination]);

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toISOString().split("T")[0]; // Format as YYYY-MM-DD
  };

  const normalizeExportNumber = (value, decimals = 2) => {
    const numericValue = Number(value || 0);
    const safeValue = Math.abs(numericValue) < 1e-9 ? 0 : numericValue;
    return Number(safeValue.toFixed(decimals));
  };

  const formatQuantity = (value) => normalizeExportNumber(value, 2).toFixed(2);

  const applyWorksheetNumberFormat = (worksheet, columnLetters = []) => {
    const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1");

    columnLetters.forEach((columnLetter) => {
      const columnIndex = XLSX.utils.decode_col(columnLetter);

      for (let rowIndex = 2; rowIndex <= range.e.r; rowIndex += 1) {
        const cellAddress = XLSX.utils.encode_cell({ r: rowIndex, c: columnIndex });
        const cell = worksheet[cellAddress];

        if (!cell) {
          continue;
        }

        const numericValue = Number(cell.v || 0);
        const safeValue = Math.abs(numericValue) < 1e-9 ? 0 : numericValue;

        cell.t = "n";
        cell.v = Number(safeValue.toFixed(2));
        cell.z = "0.00";
      }
    });
  };

  // Filter data based on active tab
  const filteredStockData = useMemo(() => {
    if (activeTab === "excess") {
      return stockData.filter(item => item.excessQty !== undefined && Number(item.excessQty) > 0);
    }
    return stockData;
  }, [stockData, activeTab]);

  const handleSfgSearchChange = useCallback((value) => {
    setSfgSearchQuery(value);
    setSfgPage(1);
  }, []);

  const handleSfgPageChange = useCallback(({ selected }) => {
    setSfgPage(selected + 1);
  }, []);

  const handleFgSearchChange = useCallback((value) => {
    setFgSearchQuery(value);
    setFgPage(1);
  }, []);

  const handleFgPageChange = useCallback(({ selected }) => {
    setFgPage(selected + 1);
  }, []);

  useEffect(() => {
    if (activeTab !== "sfg") {
      return;
    }

    const controller = new AbortController();
    const fetchSfgStock = async () => {
      setSfgLoading(true);
      setSfgError(null);

      try {
        const params = new URLSearchParams();
        params.append("page", sfgPage);
        params.append("limit", SFG_ITEMS_PER_PAGE);
        params.append("sortField", "updatedAt");
        params.append("sortOrder", "desc");
        if (sfgSearchQuery) {
          params.append("searchQuery", sfgSearchQuery);
        }

        const response = await fetch(`${backendUrl}/api/sfg-inventory?${params}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const result = await response.json();
        const payload = Array.isArray(result.data) ? result.data : [];
        setSfgStockData(payload);
        setSfgTotalPages(result.pagination?.totalPages || 0);
        setSfgTotalItems(result.pagination?.totalItems || 0);
        setSfgSummary(result.summary || null);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error fetching SFG stock:", error);
          setSfgError(error.message || "Failed to load SFG stock.");
          setSfgSummary(null);
        }
      } finally {
        setSfgLoading(false);
      }
    };

    fetchSfgStock();

    return () => {
      controller.abort();
    };
  }, [activeTab, backendUrl, token, sfgPage, sfgSearchQuery, SFG_ITEMS_PER_PAGE]);

  useEffect(() => {
    if (activeTab !== "fg") {
      return;
    }

    const controller = new AbortController();
    const fetchFgStock = async () => {
      setFgLoading(true);
      setFgError(null);

      try {
        const params = new URLSearchParams();
        params.append("page", fgPage);
        params.append("limit", FG_ITEMS_PER_PAGE);
        params.append("sortField", "updatedAt");
        params.append("sortOrder", "desc");
        if (fgSearchQuery) {
          params.append("searchQuery", fgSearchQuery);
        }

        const response = await fetch(`${backendUrl}/api/fg-inventory?${params}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const result = await response.json();
        const payload = Array.isArray(result.data) ? result.data : [];
        setFgStockData(payload);
        setFgTotalPages(result.pagination?.totalPages || 0);
        setFgTotalItems(result.pagination?.totalItems || 0);
        setFgSummary(result.summary || null);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error fetching FG stock:", error);
          setFgError(error.message || "Failed to load FG stock.");
          setFgSummary(null);
        }
      } finally {
        setFgLoading(false);
      }
    };

    fetchFgStock();

    return () => {
      controller.abort();
    };
  }, [activeTab, backendUrl, token, fgPage, fgSearchQuery, FG_ITEMS_PER_PAGE]);

  // Handle return to physical button click
  const handleReturnToPhysical = useCallback((item) => {
    setConfirmDialog({
      isOpen: true,
      itemId: item.itemId?._id || item.itemId,
      itemName: item.itemId?.itemName || item.itemId?.SKU_Code || "Unknown",
      excessQty: item.excessQty || 0,
      inventoryId: item._id
    });
  }, []);

  // Handle confirmation and transfer excessQty to physicalQty
  const handleConfirmTransfer = useCallback(async () => {
    setIsTransferring(true);
    try {
      const { inventoryId, itemName, excessQty } = confirmDialog;

      // Call the backend route to transfer excess quantity to physical quantity
      const response = await fetch(`${backendUrl}/api/inventory/transfer-excess-to-physical`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          inventoryId: inventoryId
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to transfer excess quantity: ${response.status}`);
      }

      await response.json();

      // Close dialog first
      setConfirmDialog({ isOpen: false, itemId: null, itemName: "", excessQty: 0, inventoryId: null });

      // Show success message
      toast.success(
        `Successfully transferred ${Number(excessQty).toFixed(2)} excess quantity to physical quantity for ${itemName}`
      );

      // Reset pagination to refresh data (goes to page 1)
      resetPagination();

      // Force refresh by triggering a filter update (which will cause a refetch)
      // This ensures the data is refreshed immediately
      const currentFilterType = filters.filterType || '';
      updateFilters({ filterType: currentFilterType === '' ? ' ' : '' });
      setTimeout(() => {
        updateFilters({ filterType: currentFilterType });
      }, 50);
    } catch (error) {
      console.error("Error transferring excess quantity:", error);
      toast.error(`Failed to transfer excess quantity: ${error.message}`);
    } finally {
      setIsTransferring(false);
    }
  }, [confirmDialog, backendUrl, token, resetPagination, updateFilters, filters]);

  // Close confirmation dialog
  const handleCloseDialog = useCallback(() => {
    setConfirmDialog({ isOpen: false, itemId: null, itemName: "", excessQty: 0, inventoryId: null });
  }, []);

  // Refresh data when modal closes
  const handleStockAdded = useCallback(() => {
    // Reset to first page and refresh data
    resetPagination();
    setSfgPage(1);
    setFgPage(1);
  }, [resetPagination]);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const queryParams = new URLSearchParams();
      // Add standard filters
      if (searchQuery) queryParams.append('searchQuery', searchQuery);

      let url = "";
      let exportType = "";

      if (activeTab === "all") {
        url = `${backendUrl}/api/inventory`;
        exportType = "RM";
        queryParams.append('page', '1');
        queryParams.append('limit', '100000');
        queryParams.append('sortField', 'updatedAt');
        queryParams.append('sortOrder', 'desc');
        if (filters.filterType) queryParams.append('filterType', filters.filterType);
        if (filters.filterUom) queryParams.append('filterUom', filters.filterUom);
        if (filters.filterFromDate) queryParams.append('filterFromDate', filters.filterFromDate);
        if (filters.filterToDate) queryParams.append('filterToDate', filters.filterToDate);
        queryParams.append('excludeType', 'SFG');
      } else if (activeTab === "sfg") {
        url = `${backendUrl}/api/sfg-inventory/export-excel`;
        exportType = "SFG";
      } else if (activeTab === "fg") {
        url = `${backendUrl}/api/fg-inventory/export-excel`;
        exportType = "FG";
      } else {
        // Fallback or do nothing for other tabs
        setExporting(false);
        return;
      }

      const response = await fetch(`${url}?${queryParams}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Export failed: ${response.status}`);
      }

      const data = await response.json();
      const exportData = Array.isArray(data?.data) ? data.data : (data.data || data); // Handle paginated and legacy shapes

      if (!exportData || exportData.length === 0) {
        toast.warning("No data to export.");
        setExporting(false);
        return;
      }

      let formattedData = [];
      let headerTitle = "Stock Summary";
      let cols = [];
      let mergedCells = [];

      if (exportType === "RM") {
        headerTitle = "Stock Summary - RM";
        formattedData = exportData.map(item => {
          const physicalQty = normalizeExportNumber(item.physicalQty, 2);
          const wipQty = normalizeExportNumber(item.materialIssueQty, 2); // WIP
          const excessQty = normalizeExportNumber(item.excessQty, 2);
          const jobWorkQty = normalizeExportNumber(item.jobOrderQty, 2); // Job Work Qty
          const rejectedQty = normalizeExportNumber(item.rejectedQty, 2);
          const damagedQty = normalizeExportNumber(item.damagedQty, 2);
          const lostQty = normalizeExportNumber(item.lostQty, 2);
          const conversionQty = Number(item.itemId?.conversionQty) || 0;
          const baseQuantity = Number(item.itemId?.baseQuantity) || 0;
          const rate = Number(item.itemId?.basePrice) || 0;

          // RM inventory quantities are already stored in stock UOM.
          // Convert the stock-unit quantity into purchase/base-unit value using the same ratio as inward conversion.
          const stockUnitRate =
            conversionQty > 0 ? (baseQuantity || 1) / conversionQty * rate : 0;
          const stockValue = normalizeExportNumber(
            (physicalQty + wipQty + jobWorkQty) * stockUnitRate,
            2
          );

          return {
            "Item Code": item.itemId?.SKU_Code || "-",
            "Item Name": item.itemId?.itemName || "-",
            "Stock UoM": item.itemId?.conversionUom || "-",
            "Stock Qty": physicalQty,
            "WIP": wipQty,
            "Excess": excessQty,
            "Job Work Qty": jobWorkQty,
            "Rejected": rejectedQty,
            "Damaged": damagedQty,
            "Lost": lostQty,
            "Stock Value": stockValue
          };
        });

        mergedCells.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }); // A1:C1
        mergedCells.push({ s: { r: 0, c: 3 }, e: { r: 0, c: 10 } }); // D1:K1

        cols = [
          { wch: 15 }, // Item Code
          { wch: 30 }, // Item Name
          { wch: 10 }, // UoM
          { wch: 12 }, // Stock Qty
          { wch: 10 }, // WIP
          { wch: 10 }, // Excess
          { wch: 12 }, // Job Work
          { wch: 10 }, // Rejected
          { wch: 10 }, // Damaged
          { wch: 10 }, // Lost
          { wch: 15 }  // Stock Value
        ];

      } else if (exportType === "SFG") {
        headerTitle = "Stock Summary - SFG";
        formattedData = exportData.map(item => {
          const sfgStock = item.sfgStockQty || 0;
          const madeToStock = item.madeToStockQty || 0;
          const totalStock = sfgStock + madeToStock;
          const price = item.basePrice || 0;
          const stockVal = totalStock * price;

          return {
            "SKU Code": item.SKU_Code || "-",
            "Item Name": item.itemName || "-",
            "Description": item.description || "-",
            "HSN/SAC": item.hsnSac || "-",
            "Type": item.type || "SFG",
            "UOM": item.uom || "-",
            "Price": price ? Number(price).toFixed(2) : "0.00",
            "SFG Stock Qty": sfgStock,
            "Made To Stock Qty": madeToStock,
            "Total Stock": totalStock,
            "Stock Value": stockVal
          }
        });

        mergedCells.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }); // Title Header

        cols = [
          { wch: 15 }, // SKU Code
          { wch: 30 }, // Item Name
          { wch: 40 }, // Description
          { wch: 15 }, // HSN/SAC
          { wch: 10 }, // Type
          { wch: 10 }, // UOM
          { wch: 12 }, // Price
          { wch: 15 }, // SFG Stock Qty
          { wch: 18 }, // Made To Stock Qty
          { wch: 15 }, // Total Stock
          { wch: 15 }  // Stock Value
        ];

      } else if (exportType === "FG") {
        headerTitle = "Stock Summary - FG";
        formattedData = exportData.map(item => ({
          "SKU Code": item.SKU_Code || "-",
          "Item Name": item.itemName || "-",
          "Description": item.description || "-",
          "HSN/SAC": item.hsnSac || "-",
          "Type": item.type || "FG",
          "UOM": item.uom || "-",
          "FG Stock Qty": item.fgStockQty || 0,
          "Made To Stock Qty": item.madeToStockQty || 0
        }));

        mergedCells.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }); // Title Header

        cols = [
          { wch: 15 }, // SKU Code
          { wch: 30 }, // Item Name
          { wch: 40 }, // Description
          { wch: 15 }, // HSN/SAC
          { wch: 10 }, // Type
          { wch: 10 }, // UOM
          { wch: 15 }, // FG Stock Qty
          { wch: 18 }  // Made To Stock Qty
        ];
      }

      // Sort data alphabetically by Item Name
      formattedData.sort((a, b) => {
        const nameA = a["Item Name"] ? String(a["Item Name"]).toLowerCase() : "";
        const nameB = b["Item Name"] ? String(b["Item Name"]).toLowerCase() : "";
        return nameA.localeCompare(nameB);
      });

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(formattedData, { origin: "A2" });

      const today = new Date().toLocaleDateString();
      XLSX.utils.sheet_add_aoa(ws, [
        [headerTitle, "", "", `Todays Date: ${today}`]
      ], { origin: "A1" });

      if (!ws['!merges']) ws['!merges'] = [];
      mergedCells.forEach(merge => ws['!merges'].push(merge));

      ws['!cols'] = cols;

      if (exportType === "RM") {
        applyWorksheetNumberFormat(ws, ["D", "E", "F", "G", "H", "I", "J", "K"]);
      }

      XLSX.utils.book_append_sheet(wb, ws, `Stock Register ${exportType}`);
      XLSX.writeFile(wb, `Stock_Register_${exportType}_${new Date().toISOString().split('T')[0]}.xlsx`);

      toast.success("Export completed successfully!");

    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export stock data.");
    } finally {
      setExporting(false);
    }
  }, [backendUrl, token, searchQuery, filters, activeTab]);

  const handleOpenMipBreakdown = useCallback(async (item) => {
    if (!item?._id) {
      return;
    }

    setSelectedMipItem(item);
    setMipBreakdownLoading(true);
    setMipBreakdownError("");
    setMipBreakdownData(null);
    setMipModalOpen(true);

    try {
      const response = await fetch(`${backendUrl}/api/inventory/mip-breakdown/${item._id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      setMipBreakdownData(data);
    } catch (error) {
      console.error("Error fetching MIP breakdown:", error);
      setMipBreakdownError(error.message || "Failed to fetch MIP breakdown");
    } finally {
      setMipBreakdownLoading(false);
    }
  }, [backendUrl, token]);

  const closeMipModal = useCallback(() => {
    setMipModalOpen(false);
    setMipBreakdownError("");
    setMipBreakdownData(null);
    setSelectedMipItem(null);
  }, []);

  // Stats for cards
  const stockStats = useMemo(() => {
    const summary = meta?.summary;

    if (summary) {
      return {
        totalItems: Number(summary.totalItems || 0),
        positiveStock: Number(summary.positiveStock || 0),
        zeroStock: Number(summary.zeroStock || 0),
        excessItems: Number(summary.excessItems || 0),
        totalValue: new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0
        }).format(Number(summary.totalValue || 0)),
      };
    }

    const allItems = stockData || [];
    const totalValue = allItems.reduce(
      (sum, d) => {
        const availableQty = Number(d.availableQty || 0);
        const basePrice = Number(d.itemId?.basePrice || 0);
        const baseQuantity = Number(d.itemId?.baseQuantity || 0);
        const conversionQty = Number(d.itemId?.conversionQty || 0);
        const purchaseUom = String(d.itemId?.uom || "").trim().toLowerCase();
        const stockUom = String(d.itemId?.conversionUom || "").trim().toLowerCase();

        let stockUnitRate = basePrice;
        if (
          purchaseUom &&
          stockUom &&
          purchaseUom !== stockUom &&
          baseQuantity > 0 &&
          conversionQty > 0
        ) {
          stockUnitRate = (basePrice * baseQuantity) / conversionQty;
        }

        return sum + (availableQty * stockUnitRate);
      },
      0
    );
    const excessItems = allItems.filter((d) => (d.excessQty || 0) > 0);
    return {
      totalItems: allItems.length,
      positiveStock: allItems.filter((d) => (d.availableQty || 0) > 0).length,
      zeroStock: allItems.filter((d) => (d.availableQty || 0) <= 0).length,
      excessItems: excessItems.length,
      totalValue: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalValue),
    };
  }, [stockData, meta]);

  const sfgStockStats = useMemo(() => {
    if (sfgSummary) {
      return {
        uniqueProducts: Number(sfgSummary.uniqueProducts || sfgTotalItems || 0),
        sfgStockCount: Number(sfgSummary.sfgStockQty || 0).toFixed(3),
        madeToStockCount: Number(sfgSummary.madeToStockQty || 0).toFixed(3),
        totalStockCount: Number(sfgSummary.totalStockQty || 0).toFixed(3),
        stockValueCount: new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(Number(sfgSummary.stockValue || 0)),
      };
    }

    const allItems = sfgStockData || [];
    return {
      uniqueProducts: sfgTotalItems,
      sfgStockCount: allItems.reduce((sum, d) => sum + Number(d.sfgStockQty || 0), 0).toFixed(3),
      madeToStockCount: allItems.reduce((sum, d) => sum + Number(d.madeToStockQty || 0), 0).toFixed(3),
      totalStockCount: allItems.reduce((sum, d) => sum + Number(d.sfgStockQty || 0) + Number(d.madeToStockQty || 0), 0).toFixed(3),
      stockValueCount: new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(
        allItems.reduce(
          (sum, d) =>
            sum + ((Number(d.sfgStockQty || 0) + Number(d.madeToStockQty || 0)) * Number(d.basePrice || 0)),
          0
        )
      ),
    };
  }, [sfgStockData, sfgSummary, sfgTotalItems]);

  const fgStockStats = useMemo(() => {
    if (fgSummary) {
      return {
        uniqueProducts: Number(fgSummary.uniqueProducts || fgTotalItems || 0),
        fgStockCount: Number(fgSummary.fgStockQty || 0).toFixed(3),
        madeToStockCount: Number(fgSummary.madeToStockQty || 0).toFixed(3),
        totalStockCount: Number(fgSummary.totalStockQty || 0).toFixed(3),
      };
    }

    const allItems = fgStockData || [];
    return {
      uniqueProducts: fgTotalItems,
      fgStockCount: allItems.reduce((sum, d) => sum + Number(d.fgStockQty || 0), 0).toFixed(3),
      madeToStockCount: allItems.reduce((sum, d) => sum + Number(d.madeToStockQty || 0), 0).toFixed(3),
      totalStockCount: allItems.reduce((sum, d) => sum + Number(d.fgStockQty || 0) + Number(d.madeToStockQty || 0), 0).toFixed(3),
    };
  }, [fgStockData, fgSummary, fgTotalItems]);

  const excessStockStats = useMemo(() => {
    const summary = meta?.summary;
    if (summary) {
      return {
        totalItems: Number(summary.excessItems || 0),
        totalExcessQty: Number(summary.totalExcessQty || 0),
        totalExcessValue: new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0
        }).format(Number(summary.totalExcessValue || 0)),
        totalPhysicalQty: Number(summary.totalExcessPhysicalQty || 0),
        totalWipQty: Number(summary.totalExcessWipQty || 0),
      };
    }

    const allItems = filteredStockData || [];
    let totalExcessQty = 0;
    let totalExcessValue = 0;
    let totalPhysicalQty = 0;
    let totalWipQty = 0;

    allItems.forEach(d => {
      const excess = Number(d.excessQty || 0);
      totalExcessQty += excess;
      totalPhysicalQty += Number(d.physicalQty || 0);
      totalWipQty += Number(d.materialIssueQty || 0);

      const basePrice = Number(d.itemId?.basePrice || 0);
      const baseQuantity = Number(d.itemId?.baseQuantity || 0);
      const conversionQty = Number(d.itemId?.conversionQty || 0);
      const purchaseUom = String(d.itemId?.uom || "").trim().toLowerCase();
      const stockUom = String(d.itemId?.conversionUom || "").trim().toLowerCase();

      let stockUnitRate = basePrice;
      if (
        purchaseUom &&
        stockUom &&
        purchaseUom !== stockUom &&
        baseQuantity > 0 &&
        conversionQty > 0
      ) {
        stockUnitRate = (basePrice * baseQuantity) / conversionQty;
      }

      totalExcessValue += (excess * stockUnitRate);
    });

    return {
      totalItems: allItems.length,
      totalExcessQty: totalExcessQty,
      totalPhysicalQty: totalPhysicalQty,
      totalWipQty: totalWipQty,
      totalExcessValue: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalExcessValue),
    };
  }, [filteredStockData, meta]);

  return (
    <div className="sm:p-2 p-2 flex flex-col overflow-hidden" style={{ height: "calc(100vh - 64px)" }}>
      <div className="flex flex-nowrap items-center gap-1.5 mb-2 relative text-xs w-full">
        {/* Title */}
        <div className="flex items-center shrink-0">
          <h1 className="text-lg font-semibold">
            <RedTextBadge label="Stock Ledger" />
          </h1>
          <FaFilter
            size={14}
            className="block xl:hidden cursor-pointer ml-1.5"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* TabSelector */}
        <div className="flex-shrink-0">
          <TabSelector
            tabs={[
              { id: "all", label: "All Stock" },
              { id: "sfg", label: "SFG Stock" },
              { id: "fg", label: "FG Stock" },
              { id: "excess", label: "Excess Qty" },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </div>

        {/* Filters Section */}
        <div
          className={`flex-1 flex flex-nowrap items-center gap-1.5 min-w-max ${showFilters ? "flex" : "hidden xl:flex"
            }`}
        >
          {activeTab === "sfg" ? (
            <input
              type="text"
              placeholder="Search SFG by SKU or Item Name..."
              value={sfgSearchQuery}
              onChange={(e) => handleSfgSearchChange(e.target.value)}
              className="flex-1 w-full min-w-[180px] px-1.5 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
            />
          ) : activeTab === "fg" ? (
            <input
              type="text"
              placeholder="Search FG by SKU or Item Name..."
              value={fgSearchQuery}
              onChange={(e) => handleFgSearchChange(e.target.value)}
              className="flex-1 w-full min-w-[180px] px-1.5 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
            />
          ) : (
            <div className="flex flex-1 flex-nowrap items-center gap-1.5 min-w-max w-full">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="flex-1 w-full px-1.5 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
              />
              <select
                value={filters.filterType || ''}
                onChange={(e) => handleFilterChange('filterType', e.target.value)}
                className="w-[90px] px-1 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
              >
                <option value="">All Types</option>
                {uniqueTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <select
                value={filters.filterUom || ''}
                onChange={(e) => handleFilterChange('filterUom', e.target.value)}
                className="w-[90px] px-1 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
              >
                <option value="">All UOMs</option>
                {uniqueUoms.map((uom) => (
                  <option key={uom} value={uom}>
                    {uom}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={filters.filterFromDate}
                onChange={(e) => handleFilterChange('filterFromDate', e.target.value)}
                className="w-[110px] px-1 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
                title="From Date"
              />
              <input
                type="date"
                value={filters.filterToDate}
                onChange={(e) => handleFilterChange('filterToDate', e.target.value)}
                className="w-[110px] px-1 py-1 border border-gray-300 bg-white rounded shadow-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all duration-200 text-xs"
                title="To Date"
              />
              <button
                onClick={resetFilters}
                className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 cursor-pointer focus:outline-none shrink-0"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        {/* Export Button */}
        <div className={`shrink-0 ml-auto ${showFilters ? "block" : "hidden xl:block"}`}>
          {(activeTab === "all" || activeTab === "sfg" || activeTab === "fg") && (
            <button
              onClick={handleExport}
              disabled={exporting}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-semibold text-white bg-green-600 rounded hover:bg-green-700 focus:outline-none transition-colors whitespace-nowrap shadow-sm ${exporting ? "opacity-70 cursor-not-allowed" : ""
                }`}
            >
              <FaFileExcel size={12} />
              {exporting ? "Exporting..." : "Export Excel"}
            </button>
          )}
        </div>
      </div>

      {/* ── Stat Cards ── */}
      {activeTab === "all" && (
        <div className="stat-cards-row">
          <StatCard
            icon={<Package size={16} />}
            iconBg="bg-blue-50" iconColor="text-blue-600"
            label="Total RM Items" value={stockStats.totalItems}
            sub="In stock register" accent="border-blue-400"
          />
          <StatCard
            icon={<Layers size={16} />}
            iconBg="bg-green-50" iconColor="text-green-600"
            label="Positive Stock" value={stockStats.positiveStock}
            sub="Items in stock" accent="border-green-400"
          />
          <StatCard
            icon={<AlertTriangle size={16} />}
            iconBg="bg-orange-50" iconColor="text-orange-500"
            label="Excess Stock" value={stockStats.excessItems}
            sub="Over-stocked items" accent="border-orange-400"
          />
          <StatCard
            icon={<BarChart2 size={16} />}
            iconBg="bg-purple-50" iconColor="text-purple-600"
            label="Est. Stock Value" value={stockStats.totalValue}
            sub="Based on item price" accent="border-purple-400"
          />
          <StatCard
            icon={<IndianRupee size={16} />}
            iconBg="bg-red-50" iconColor="text-red-500"
            label="PENDING AMT"
            value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(pendingAmt)}
            sub="Awaiting value" accent="border-red-400"
          />
          <StatCard
            icon={<AlertTriangle size={16} />}
            iconBg="bg-red-50" iconColor="text-red-500"
            label="Zero/Neg Stock" value={stockStats.zeroStock}
            sub="Needs replenishment" accent="border-red-400"
          />
        </div>
      )}

      {activeTab === "sfg" && (
        <div className="stat-cards-row">
          <StatCard
            icon={<Package size={16} />}
            iconBg="bg-blue-50" iconColor="text-blue-600"
            label="Unique Products" value={sfgStockStats.uniqueProducts}
            sub="Total SFG Items" accent="border-blue-400"
          />
          <StatCard
            icon={<Layers size={16} />}
            iconBg="bg-green-50" iconColor="text-green-600"
            label="SFG Stock Qty" value={sfgStockStats.sfgStockCount}
            sub="Items with stock" accent="border-green-400"
          />
          <StatCard
            icon={<TrendingUp size={16} />}
            iconBg="bg-indigo-50" iconColor="text-indigo-600"
            label="Made to Stock" value={sfgStockStats.madeToStockCount}
            sub="Items in production" accent="border-indigo-400"
          />
          <StatCard
            icon={<BarChart2 size={16} />}
            iconBg="bg-purple-50" iconColor="text-purple-600"
            label="Total Stock" value={sfgStockStats.totalStockCount}
            sub="Items with any stock" accent="border-purple-400"
          />
          <StatCard
            icon={<BarChart2 size={16} />}
            iconBg="bg-orange-50" iconColor="text-orange-500"
            label="Stock Value " value={sfgStockStats.stockValueCount}
            sub="Items with value" accent="border-orange-400"
          />
        </div>
      )}

      {activeTab === "fg" && (
        <div className="stat-cards-row">
          <StatCard
            icon={<Package size={16} />}
            iconBg="bg-blue-50" iconColor="text-blue-600"
            label="Unique Products" value={fgStockStats.uniqueProducts}
            sub="Total FG Items" accent="border-blue-400"
          />
          <StatCard
            icon={<Layers size={16} />}
            iconBg="bg-green-50" iconColor="text-green-600"
            label="FG Stock Qty" value={fgStockStats.fgStockCount}
            sub="Items with stock" accent="border-green-400"
          />
          <StatCard
            icon={<TrendingUp size={16} />}
            iconBg="bg-indigo-50" iconColor="text-indigo-600"
            label="Made to Stock" value={fgStockStats.madeToStockCount}
            sub="Items in production" accent="border-indigo-400"
          />
          <StatCard
            icon={<BarChart2 size={16} />}
            iconBg="bg-purple-50" iconColor="text-purple-600"
            label="Total Stock" value={fgStockStats.totalStockCount}
            sub="Items with any stock" accent="border-purple-400"
          />
        </div>
      )}

      {activeTab === "excess" && (
        <div className="stat-cards-row">
          <StatCard
            icon={<AlertTriangle size={16} />}
            iconBg="bg-orange-50" iconColor="text-orange-500"
            label="Items with Excess" value={excessStockStats.totalItems}
            sub="Over-stocked items" accent="border-orange-400"
          />
          <StatCard
            icon={<Layers size={16} />}
            iconBg="bg-red-50" iconColor="text-red-500"
            label="Total Excess Qty" value={excessStockStats.totalExcessQty.toFixed(2)}
            sub="Total quantity" accent="border-red-400"
          />
          <StatCard
            icon={<BarChart2 size={16} />}
            iconBg="bg-purple-50" iconColor="text-purple-600"
            label="Excess Value" value={excessStockStats.totalExcessValue}
            sub="Est. value of excess" accent="border-purple-400"
          />
          <StatCard
            icon={<Package size={16} />}
            iconBg="bg-blue-50" iconColor="text-blue-600"
            label="Physical Qty" value={excessStockStats.totalPhysicalQty.toFixed(2)}
            sub="For excess items" accent="border-blue-400"
          />
          <StatCard
            icon={<TrendingUp size={16} />}
            iconBg="bg-indigo-50" iconColor="text-indigo-600"
            label="WIP Qty" value={excessStockStats.totalWipQty.toFixed(2)}
            sub="For excess items" accent="border-indigo-400"
          />
        </div>
      )}

      {/* Table Section */}
      <div className="flex-1 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden overflow-x-auto overflow-y-auto scrollbar-thin min-h-0">
        {activeTab === "sfg" ? (
          <table key="sfg-table" className="w-full min-w-max table-auto animate-in fade-in duration-300">
            <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-30 shadow-sm whitespace-nowrap">
              <tr>
                <th className="px-2 py-2 text-left font-semibold w-[60px] min-w-[60px] sm:sticky sm:left-0 bg-gray-200 sm:z-30">S. No.</th>
                <th className="px-2 py-2 text-left font-semibold w-[100px] min-w-[100px] sm:sticky sm:left-[60px] bg-gray-200 sm:z-30">SKU Code</th>
                <th className="px-2 py-2 text-left font-semibold w-[190px] min-w-[190px] sm:sticky sm:left-[160px] bg-gray-200 sm:z-30">Item Name</th>
                <th className="px-2 py-2 text-left font-semibold w-[240px] min-w-[240px] sm:sticky sm:left-[350px] bg-gray-200 sm:z-30">Description</th>
                <th className="px-2 py-2 text-left font-semibold w-[80px]">HSN/SAC</th>
                <th className="px-2 py-2 text-left font-semibold w-[45px]">Type</th>
                <th className="px-2 py-2 text-left font-semibold w-[45px]">UOM</th>
                <th className="px-2 py-2 text-left font-semibold w-[60px]">Price</th>
                <th className="px-2 py-2 text-left font-semibold w-[70px] whitespace-normal leading-tight">SFG Stock Qty</th>
                <th className="px-2 py-2 text-left font-semibold w-[70px] whitespace-normal leading-tight">Made to Stock Qty</th>
                <th className="px-2 py-2 text-left font-semibold w-[70px]">Total Stock</th>
                <th className="px-2 py-2 text-left font-semibold w-[75px]">Stock Value</th>
                <th className="px-2 py-2 text-left font-semibold w-[75px] whitespace-normal leading-tight">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sfgLoading ? (
                <TableLoader />
              ) : sfgError ? (
                <TableError error={sfgError} />
              ) : sfgStockData.length > 0 ? (
                sfgStockData.map((item, index) => (
                  <tr
                    key={item._id || `${item.SKU_Code}-${index}`}
                    className="hover:bg-gray-50 divide-x divide-gray-200 transition-colors text-xs"
                  >
                    <td className="px-1 py-1 sm:sticky sm:left-0 bg-white sm:z-10 w-[60px] min-w-[60px]">
                      {(sfgPage - 1) * SFG_ITEMS_PER_PAGE + index + 1}
                    </td>
                    <td className="px-1 py-1 sm:sticky sm:left-[60px] bg-white sm:z-10 w-[100px] min-w-[100px] whitespace-normal break-words">{item.SKU_Code || "-"}</td>
                    <td className="px-1 py-1 sm:sticky sm:left-[160px] bg-white sm:z-10 w-[190px] min-w-[190px]">
                      <TrimText text={item.itemName || "-"} />
                    </td>
                    <td className="px-1 py-1 sm:sticky sm:left-[350px] bg-white sm:z-10 w-[240px] min-w-[240px]">
                      <TrimText text={item.description || "-"} />
                    </td>
                    <td className="px-1 py-1 w-[80px]">{item.hsnSac || "-"}</td>
                    <td className="px-1 py-1 w-[60px]">{item.type || "SFG"}</td>
                    <td className="px-1 py-1">{item.uom || "-"}</td>
                    <td className="px-1 py-1">
                      ₹ {item.basePrice ? Number(item.basePrice).toFixed(2) : "0.00"}
                    </td>
                    <td className="px-1 py-1 text-green-600 font-semibold">
                      {item.sfgStockQty !== undefined && item.sfgStockQty !== null
                        ? Number(item.sfgStockQty).toFixed(3)
                        : "0.000"}
                    </td>
                    <td className="px-1 py-1 text-blue-600 font-semibold">
                      {item.madeToStockQty !== undefined && item.madeToStockQty !== null
                        ? Number(item.madeToStockQty).toFixed(3)
                        : "0.000"}
                    </td>
                    <td className="px-1 py-1 font-semibold">
                      {((item.sfgStockQty || 0) + (item.madeToStockQty || 0)).toFixed(3)}
                    </td>
                    <td className="px-1 py-1 font-semibold">
                      ₹ {(((item.sfgStockQty || 0) + (item.madeToStockQty || 0)) * (item.basePrice || 0)).toFixed(2)}
                    </td>
                    <td className="px-1 py-1 whitespace-nowrap">
                      {item.updatedAt ? formatDateWithTime(item.updatedAt) : "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <TableNoData message="No SFG stock records found." />
              )}
            </tbody>
          </table>
        ) : activeTab === "fg" ? (
          <table key="fg-table" className="w-full min-w-max table-auto animate-in fade-in duration-300">
            <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-30 shadow-sm whitespace-nowrap">
              <tr>
                <th className="px-2 py-2 text-left font-semibold w-[60px] min-w-[60px] sm:sticky sm:left-0 bg-gray-200 sm:z-30">S. No.</th>
                <th className="px-2 py-2 text-left font-semibold w-[100px] min-w-[100px] sm:sticky sm:left-[60px] bg-gray-200 sm:z-30">SKU Code</th>
                <th className="px-2 py-2 text-left font-semibold w-[190px] min-w-[190px] sm:sticky sm:left-[160px] bg-gray-200 sm:z-30">Item Name</th>
                <th className="px-2 py-2 text-left font-semibold w-[240px] min-w-[240px] sm:sticky sm:left-[350px] bg-gray-200 sm:z-30">Description</th>
                <th className="px-2 py-2 text-left font-semibold w-[80px]">HSN/SAC</th>
                <th className="px-2 py-2 text-left font-semibold w-[45px]">Type</th>
                <th className="px-2 py-2 text-left font-semibold w-[45px]">UOM</th>
                <th className="px-2 py-2 text-left font-semibold w-[70px] whitespace-normal leading-tight">FG Stock Qty</th>
                <th className="px-2 py-2 text-left font-semibold w-[70px] whitespace-normal leading-tight">Made to Stock Qty</th>
                <th className="px-2 py-2 text-left font-semibold w-[75px] whitespace-normal leading-tight">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {fgLoading ? (
                <TableLoader />
              ) : fgError ? (
                <TableError error={fgError} />
              ) : fgStockData.length > 0 ? (
                fgStockData.map((item, index) => (
                  <tr
                    key={item._id || `${item.SKU_Code}-${index}`}
                    className="hover:bg-gray-50 divide-x divide-gray-200 transition-colors text-xs"
                  >
                    <td className="px-1 py-1 sm:sticky sm:left-0 bg-white sm:z-10 w-[60px] min-w-[60px]">
                      {(fgPage - 1) * FG_ITEMS_PER_PAGE + index + 1}
                    </td>
                    <td className="px-1 py-1 sm:sticky sm:left-[60px] bg-white sm:z-10 w-[100px] min-w-[100px] whitespace-normal break-words">{item.SKU_Code || "-"}</td>
                    <td className="px-1 py-1 sm:sticky sm:left-[160px] bg-white sm:z-10 w-[190px] min-w-[190px]">
                      <TrimText text={item.itemName || "-"} />
                    </td>
                    <td className="px-1 py-1 sm:sticky sm:left-[350px] bg-white sm:z-10 w-[240px] min-w-[240px]">
                      <TrimText text={item.description || "-"} />
                    </td>
                    <td className="px-1 py-1 w-[80px]">{item.hsnSac || "-"}</td>
                    <td className="px-1 py-1 w-[60px]">{item.type || "FG"}</td>
                    <td className="px-1 py-1">{item.uom || "-"}</td>
                    <td className="px-1 py-1 text-green-600 font-semibold">
                      {item.fgStockQty !== undefined && item.fgStockQty !== null
                        ? Number(item.fgStockQty).toFixed(3)
                        : "0.000"}
                    </td>
                    <td className="px-1 py-1 text-blue-600 font-semibold">
                      {item.madeToStockQty !== undefined && item.madeToStockQty !== null
                        ? Number(item.madeToStockQty).toFixed(3)
                        : "0.000"}
                    </td>
                    <td className="px-1 py-1 whitespace-nowrap">
                      {item.updatedAt ? formatDateWithTime(item.updatedAt) : "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <TableNoData message="No FG stock records found." />
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full table-fixed">
            <thead className="bg-gray-300 text-gray-800 font-semibold text-xs border-b border-gray-200 sticky top-0 z-30">
              <tr>
                <th className="p-1 text-left font-semibold w-[60px] min-w-[60px] sm:sticky sm:left-0 bg-gray-300 sm:z-30">
                  S. No.
                </th>
                <th className="p-1 text-left font-semibold w-[100px] min-w-[100px] sm:sticky sm:left-[60px] bg-gray-300 sm:z-30">
                  Item Code
                </th>
                <th className="p-1 text-left font-semibold w-[190px] min-w-[190px] sm:sticky sm:left-[160px] bg-gray-300 sm:z-30">
                  Name
                </th>
                <th className="p-1 text-left font-semibold w-[240px] min-w-[240px] sm:sticky sm:left-[350px] bg-gray-300 sm:z-30">
                  Description
                </th>
                <th className="p-1 text-left font-semibold w-[80px]">
                  HSN/SAC
                </th>
                <th className="p-1 text-left font-semibold w-[45px]">
                  Type
                </th>
                <th className="p-1 text-left font-semibold w-[50px]">
                  Pur. UOM
                </th>
                <th className="p-1 text-left font-semibold w-20">
                  Reorder Level
                </th>
                <th className="p-1 text-left font-semibold w-16">MOQ</th>
                <th className="p-1 text-left font-semibold w-22">
                  Pack. Qty
                </th>
                <th className="p-1 text-left font-semibold w-18">Phy. Qty</th>
                <th className="p-1 text-left font-semibold w-20">MIP Qty</th>
                <th className="p-1 text-left font-semibold w-21">
                  Alloc. Qty
                </th>
                <th className="p-1 text-left font-semibold w-12">
                  Stk. UOM
                </th>
                <th className="p-1 text-center font-semibold w-22">Avail. Stock</th>
                <th className="p-1 text-left font-semibold w-16">WIP Qty</th>
                <th className="p-1 text-left font-semibold w-16">Excess Qty</th>
                {activeTab === "excess" && (
                  <th className="p-1 text-left font-semibold w-24">Return to Physical</th>
                )}
                {activeTab !== "excess" && (
                  <>
                    <th className="p-1 text-left font-semibold w-20">Rej. Qty</th>
                    <th className="p-1 text-left font-semibold w-20">Damaged Qty</th>
                    <th className="p-1 text-left font-semibold w-15">Lost Qty</th>
                    <th className="p-1 text-left font-semibold w-20">
                      Opening Qty
                    </th>
                    <th className="p-1 text-left font-semibold w-22">
                      Opening Date
                    </th>
                    <th className="p-1 text-left font-semibold w-22">
                      JW Stock
                    </th>
                    {/* <th className="p-1 text-left font-semibold w-22">
                      Vendor Excess Qty
                    </th> */}
                  </>
                )}
                <th className="p-1 text-left font-semibold w-[75px]">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <TableLoader />
              ) : error ? (
                <TableError error={error} />
              ) : filteredStockData.length > 0 ? (
                filteredStockData.map((item, i) => (
                  <tr
                    key={item._id}
                    className="hover:bg-gray-50 divide-x divide-gray-200 transition-colors"
                  >
                    <td className="px-1 py-1 sm:sticky sm:left-0 bg-gray-50 sm:z-10 w-[60px] min-w-[60px]">
                      {(currentPage - 1) * itemsPerPage + i + 1}
                    </td>
                    <td className="px-1 py-1 sm:sticky sm:left-[60px] bg-gray-50 sm:z-10 w-[100px] min-w-[100px] whitespace-normal break-words">
                      {item.itemId?.SKU_Code || "-"}
                    </td>
                    <td className="px-1 py-1 font-normal sm:sticky sm:left-[160px] bg-gray-50 sm:z-10 w-[190px] min-w-[190px]">
                      <TrimText text={item.itemId?.itemName || "-"} />
                    </td>
                    <td className="px-1 py-1 sm:sticky sm:left-[350px] bg-gray-50 sm:z-10 w-[240px] min-w-[240px]">
                      <TrimText text={item.itemId?.description || "-"} />
                    </td>
                    <td className="px-1 py-1 w-[80px]">
                      {item.itemId?.hsnSac || "-"}
                    </td>
                    <td className="px-1 py-1 w-[60px]">
                      {item.itemId?.type || "-"}
                    </td>
                    <td className="px-1 py-1 w-[60px]">
                      {item.itemId?.uom || "-"}
                    </td>
                    <td className="px-1 py-1 text-blue-600 font-bold">
                      {item.itemId?.reorderLevel !== undefined ? Number(item.itemId.reorderLevel).toFixed(2) : "-"}
                    </td>
                    <td className="px-1 py-1 text-purple-600">
                      {item.itemId?.moq !== undefined ? Number(item.itemId.moq).toFixed(2) : "-"}
                    </td>
                    <td className="px-1 py-1 text-yellow-600">
                      {item.itemId?.packagingQuantity !== undefined ? Number(item.itemId.packagingQuantity).toFixed(2) : "-"}
                    </td>
                    <td className="px-1 py-1 text-green-600">
                      {item.physicalQty !== undefined ? Number(item.physicalQty).toFixed(2) : "-"}
                    </td>
                    <td className="px-1 py-1 text-green-600">
                      {item.mipQty !== undefined ? (
                        <button
                          type="button"
                          onClick={() => handleOpenMipBreakdown(item)}
                          className="underline underline-offset-2 hover:text-green-700 cursor-pointer"
                          title="Click to view MIP source breakdown"
                        >
                          {Number(item.mipQty).toFixed(2)}
                        </button>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-1 py-1 text-indigo-600">
                      {item.allocatedQty !== undefined
                        ? Number(item.allocatedQty).toFixed(2)
                        : "-"}
                    </td>
                    <td className="px-1 py-1">
                      {item.itemId?.conversionUom || "-"}
                    </td>
                    <td className="px-1 py-1 text-center">
                      {item.availableQty !== undefined ? (
                        <GreenBadge label={Number(item.availableQty).toFixed(2)} />
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-1 py-1 text-orange-500">
                      {item.materialIssueQty !== undefined ? Number(item.materialIssueQty).toFixed(2) : "-"}
                    </td>
                    <td className="px-1 py-1 text-orange-500">
                      {item.excessQty !== undefined ? (
                        <YellowBadge label={Number(item.excessQty).toFixed(2)} />
                      ) : (
                        "-"
                      )}
                    </td>
                    {activeTab === "excess" && (
                      <td className="px-1 py-1">
                        <button
                          onClick={() => handleReturnToPhysical(item)}
                          className="px-3 py-1 text-xs bg-blue-500 text-white rounded-md hover:bg-blue-600 cursor-pointer focus:outline-none transition-colors"
                        >
                          Return
                        </button>
                      </td>
                    )}
                    {activeTab !== "excess" && (
                      <>
                        <td className="px-1 py-1 text-red-500">
                          {item.rejectedQty !== undefined ? Number(item.rejectedQty).toFixed(2) : "-"}
                        </td>
                        <td className="px-1 py-1 text-red-700">
                          {item.damagedQty !== undefined ? Number(item.damagedQty).toFixed(2) : "-"}
                        </td>
                        <td className="px-1 py-1 text-red-900">
                          {item.lostQty !== undefined ? Number(item.lostQty).toFixed(2) : "-"}
                        </td>
                        <td className="px-1 py-1 text-purple-600 font-medium">
                          {item.requiredOpeningQty !== undefined && item.requiredOpeningQty > 0
                            ? Number(item.requiredOpeningQty).toFixed(2)
                            : "-"}
                        </td>
                        <td className="px-1 py-1 text-purple-500">
                          {item.openingDate ? formatDate(item.openingDate) : "-"}
                        </td>
                        <td className="px-1 py-1 text-blue-700">
                          {(() => {
                            const jwStock = Number(item.jobWorkStock || 0);
                            const vendorExcess = Number(item.vendorExcessQty || 0);
                            const combined = jwStock + vendorExcess;
                            return combined > 0 ? (
                              <BlueBadge label={combined.toFixed(2)} />
                            ) : (
                              "-"
                            );
                          })()}
                        </td>
                        {/* <td className="px-1 py-1 text-orange-600 font-medium">
                          {item.vendorExcessQty !== undefined && item.vendorExcessQty > 0
                            ? Number(item.vendorExcessQty).toFixed(2)
                            : "-"}
                        </td> */}
                      </>
                    )}
                    <td className="px-1 py-1">{formatDate(item.updatedAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={activeTab === "excess" ? 19 : 25} className="text-center py-4">
                    {activeTab === "excess"
                      ? "No items with excess quantity found."
                      : "No stock items found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Section */}
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700 order-1 sm:order-[0]">
          {activeTab === "excess" ? (
            <>
              Showing {filteredStockData.length > 0 ? 1 : 0} to {filteredStockData.length} of {filteredStockData.length} entries
              {filteredStockData.length !== stockData.length && (
                <span className="ml-2 text-gray-500">
                  (filtered from {totalItems} total)
                </span>
              )}
            </>
          ) : activeTab === "sfg" ? (
            <>
              Showing {sfgTotalItems > 0 ? (sfgPage - 1) * SFG_ITEMS_PER_PAGE + 1 : 0} to{" "}
              {Math.min(sfgPage * SFG_ITEMS_PER_PAGE, sfgTotalItems)} of {sfgTotalItems} entries
            </>
          ) : activeTab === "fg" ? (
            <>
              Showing {fgTotalItems > 0 ? (fgPage - 1) * FG_ITEMS_PER_PAGE + 1 : 0} to{" "}
              {Math.min(fgPage * FG_ITEMS_PER_PAGE, fgTotalItems)} of {fgTotalItems} entries
            </>
          ) : (
            <>
              Showing {totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
              {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
            </>
          )}
          {activeTab === "all" && (
            <>
              {preloadedPages.length > 0 && (
                <span className="ml-2 text-green-600">
                  (Preloaded: {preloadedPages.join(', ')})
                </span>
              )}
              {preloadingPages.length > 0 && (
                <span className="ml-2 text-blue-600">
                  (Loading: {preloadingPages.join(', ')})
                </span>
              )}
            </>
          )}
        </div>
        {activeTab === "all" && (
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={totalPages}
            onPageChange={({ selected }) => {
              const newPage = selected + 1;
              if (newPage !== currentPage) {
                handlePageChange(newPage);
              }
            }}
            forcePage={currentPage - 1}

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
        {activeTab === "sfg" && (
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={sfgTotalPages}
            onPageChange={handleSfgPageChange}
            forcePage={Math.max(sfgPage - 1, 0)}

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
        {activeTab === "fg" && (
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
            pageCount={fgTotalPages}
            onPageChange={handleFgPageChange}
            forcePage={Math.max(fgPage - 1, 0)}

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

      {/* Add Opening Stock Modal */}
      <AddOpeningStock
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onStockAdded={handleStockAdded}
      />

      {/* Confirmation Dialog for Return to Physical */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="bg-white rounded-md p-3 max-w-md w-full mx-4 shadow-xl">
            {/* Header */}
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-semibold text-gray-700">
                Confirm Return to Physical
              </h2>
              <button
                onClick={handleCloseDialog}
                disabled={isTransferring}
                className="text-gray-600 hover:text-gray-700 cursor-pointer -translate-y-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <HiOutlineX size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="mb-4">
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 mb-2">
                  <span className="font-medium">Item:</span> {confirmDialog.itemName}
                </p>
                <p className="text-sm text-blue-800">
                  <span className="font-medium">Excess Quantity:</span>{" "}
                  <span className="font-semibold text-orange-600">
                    {Number(confirmDialog.excessQty).toFixed(2)}
                  </span>
                </p>
              </div>
              <p className="text-sm text-gray-700">
                Are you sure you want to transfer this excess quantity to physical quantity?
                This will add the excess quantity to physical quantity and set excess quantity to 0.
              </p>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2">
              <button
                onClick={handleCloseDialog}
                disabled={isTransferring}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-sm text-xs hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmTransfer}
                disabled={isTransferring}
                className="px-4 py-2 bg-blue-500 text-white rounded-sm text-xs hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isTransferring ? "Transferring..." : "Yes, Transfer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {mipModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-2">
          <div className="bg-white rounded-md shadow-xl w-full max-w-5xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-200">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">MIP Quantity Breakdown</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {mipBreakdownData?.item?.skuCode || selectedMipItem?.itemId?.SKU_Code || "-"} - {mipBreakdownData?.item?.itemName || selectedMipItem?.itemId?.itemName || "-"}
                </p>
              </div>
              <button
                onClick={closeMipModal}
                className="text-gray-600 hover:text-gray-800 cursor-pointer"
                aria-label="Close"
              >
                <HiOutlineX size={20} />
              </button>
            </div>

            <div className="p-4 overflow-auto max-h-[78vh]">
              {mipBreakdownLoading ? (
                <div className="text-sm text-gray-600">Loading MIP breakdown...</div>
              ) : mipBreakdownError ? (
                <div className="text-sm text-red-600">{mipBreakdownError}</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-3">
                    <div className="border border-gray-200 rounded p-2 bg-gray-50">
                      <p className="text-xs text-gray-500">Current MIP Qty</p>
                      <p className="text-sm font-semibold text-gray-800">
                        {formatQuantity(mipBreakdownData?.summary?.currentMipQty)}
                      </p>
                    </div>
                    <div className="border border-gray-200 rounded p-2 bg-gray-50">
                      <p className="text-xs text-gray-500">Pending MIP from Open POs</p>
                      <p className="text-sm font-semibold text-gray-800">
                        {formatQuantity(mipBreakdownData?.summary?.totalFromSources)}
                      </p>
                    </div>
                    <div className="border border-gray-200 rounded p-2 bg-gray-50">
                      <p className="text-xs text-gray-500">MIP Difference</p>
                      <p className={`text-sm font-semibold ${Number(mipBreakdownData?.summary?.difference || 0) === 0 ? "text-green-700" : "text-orange-700"}`}>
                        {formatQuantity(mipBreakdownData?.summary?.difference)}
                      </p>
                    </div>
                    <div className="border border-gray-200 rounded p-2 bg-gray-50">
                      <p className="text-xs text-gray-500">Next Expected Delivery</p>
                      <p className="text-sm font-semibold text-gray-800">
                        {mipBreakdownData?.summary?.nextExpectedDeliveryDate
                          ? formatDate(mipBreakdownData.summary.nextExpectedDeliveryDate)
                          : "-"}
                      </p>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-100 text-gray-700">
                        <tr>
                          <th className="px-2 py-2 text-left">PO Number</th>
                          <th className="px-2 py-2 text-left">Vendor</th>
                          <th className="px-2 py-2 text-left">PO Status</th>
                          <th className="px-2 py-2 text-left">Expected Delivery</th>
                          <th className="px-2 py-2 text-right">Planned MIP Qty</th>
                          <th className="px-2 py-2 text-right">Received Stock</th>
                          <th className="px-2 py-2 text-right">Pending MIP Qty</th>
                          <th className="px-2 py-2 text-left">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.isArray(mipBreakdownData?.sources) && mipBreakdownData.sources.length > 0 ? (
                          mipBreakdownData.sources.map((row, idx) => (
                            <tr key={`${row.poNumber}-${idx}`} className="border-t border-gray-100 hover:bg-gray-50">
                              <td className="px-2 py-2">{row.poNumber || "-"}</td>
                              <td className="px-2 py-2">{row.vendorName || "-"}</td>
                              <td className="px-2 py-2">{row.poStatus || "-"}</td>
                              <td className="px-2 py-2">{row.lastDeliveryDate ? formatDate(row.lastDeliveryDate) : "-"}</td>
                              <td className="px-2 py-2 text-right">{formatQuantity(row.suggestedMipStock)}</td>
                              <td className="px-2 py-2 text-right">{formatQuantity(row.inwardedStock)}</td>
                              <td className="px-2 py-2 text-right font-semibold text-green-700">{formatQuantity(row.pendingMipStock)}</td>
                              <td className="px-2 py-2">{row.createdAt ? formatDate(row.createdAt) : "-"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={8} className="px-2 py-4 text-center text-gray-500">
                              No active MIP source entries found for this item.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ToastContainer />
    </div>
  );
}

export default StockRegister;
