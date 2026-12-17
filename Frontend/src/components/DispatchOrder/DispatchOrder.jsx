import React, { useState, useMemo, useEffect } from "react";
import ReactPaginate from "react-paginate";
import {
  HiOutlineTruck,
  HiChevronDown,
  HiChevronRight,
} from "react-icons/hi";
import { Search, CircleX } from "lucide-react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import DispatchOrderModalNew from "./DispatchOrderModalNew";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { TableLoader, TableNoData, TableError } from "../Universal/TableLoader";
import { canAccessRoute } from "../../utils/rolePermissions";
import TrimText from "../Universal/TrimText";
import StatCard from "../Universal/StatCard";
import { Package, Truck, CheckCircle, Clock, ShoppingCart } from "lucide-react";

function DispatchOrder() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [expandedRows, setExpandedRows] = useState({});
  const [error, setError] = useState(null);
  const [dispatchOrders, setDispatchOrders] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [isNewDispatchModalOpen, setIsNewDispatchModalOpen] = useState(false);
  const [isLoadingDispatch, setIsLoadingDispatch] = useState(true);
  const [isLoadingPO, setIsLoadingPO] = useState(true);
  const itemsPerPage = 25;
  const { backendUrl } = useTheme();
  const userRole = localStorage.getItem("role");
  const canEditDispatchOrder = canAccessRoute(
    userRole,
    "/dispatch-order",
    "edit",
  );

  const token = localStorage.getItem("token");

  // Check if both data sources are loaded
  const isDataLoading = isLoadingDispatch || isLoadingPO;

  // Fetch dispatch orders
  const fetchDispatchOrders = async () => {
    setIsLoadingDispatch(true);
    try {
      if (!token) {
        throw new Error("No authentication token found");
      }
      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page: 1,
          limit: 10000,
        },
      };
      const response = await axios.get(
        `${backendUrl}/api/dispatch-orders`,
        config
      );
      console.log("Fetched dispatch orders:", response.data);
      setDispatchOrders(response.data.data.docs || []);
      setError(null);
    } catch (error) {
      console.error("Error fetching dispatch orders:", error);
      toast.error(`Failed to fetch dispatch orders: ${error.message}`);
      setDispatchOrders([]);
      setError(error.message);
    } finally {
      setIsLoadingDispatch(false);
    }
  };

  // Fetch purchase orders to get schedule quantities
  const fetchPurchaseOrders = async () => {
    setIsLoadingPO(true);
    try {
      if (!token) {
        throw new Error("No authentication token found");
      }
      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };
      const response = await axios.get(
        `${backendUrl}/api/purchaseOrders`,
        config
      );
      setPurchaseOrders(response.data || []);
    } catch (error) {
      console.error("Error fetching purchase orders:", error);
      // Don't show error toast, just log it
    } finally {
      setIsLoadingPO(false);
    }
  };

  useEffect(() => {
    fetchDispatchOrders();
    fetchPurchaseOrders();
  }, [backendUrl]);

  // Group dispatch orders by PO
  const groupedByPO = useMemo(() => {
    const grouped = {};

    const normalizeId = (value) => {
      if (!value) return "";
      if (typeof value === "string") return value;
      if (value._id) return String(value._id);
      return String(value);
    };

    const getLineKey = ({ poId, lineItemId, releaseOrderId, itemId, itemCode }) => {
      const poKey = normalizeId(poId);
      const lineKey = normalizeId(lineItemId);
      const releaseKey = normalizeId(releaseOrderId);
      const itemKey = normalizeId(itemId);

      if (lineKey) {
        return `${poKey}_${releaseKey || "main"}_${lineKey}`;
      }

      return itemKey ? `${poKey}_item_${itemKey}` : `${poKey}_code_${itemCode || ""}`;
    };

    const findItemIndexByKey = (items, targetKey) =>
      items.findIndex((item) => item.lineKey === targetKey);

    const buildPurchaseOrderLineContext = (purchaseOrder) => {
      const lineEntries = [];
      const itemIdToLineKeys = new Map();

      const addLineEntry = (item, releaseOrder = null) => {
        const itemId = item.itemId?._id || item.itemId;
        const itemCode = item.itemId?.SKU_Code || item.itemCode;
        const lineKey = getLineKey({
          poId: purchaseOrder._id,
          lineItemId: item._id,
          releaseOrderId: releaseOrder?._id || null,
          itemId,
          itemCode,
        });

        lineEntries.push({
          lineKey,
          item,
          lineItemId: item._id,
          releaseOrderId: releaseOrder?._id || null,
          itemId,
          itemCode,
          itemName: item.itemId?.itemName || item.itemName || "Not Found",
          itemType: item.itemId?.type || item.itemType || "RM",
          scheduleQty: parseFloat(item.scheduleQty) || 0,
        });

        const normalizedItemId = normalizeId(itemId);
        if (normalizedItemId) {
          const keys = itemIdToLineKeys.get(normalizedItemId) || [];
          keys.push(lineKey);
          itemIdToLineKeys.set(normalizedItemId, keys);
        }
      };

      purchaseOrder.items?.forEach((item) => addLineEntry(item, null));
      if (purchaseOrder.typeOfPO === "rc-po" && purchaseOrder.releaseOrders) {
        purchaseOrder.releaseOrders.forEach((releaseOrder) => {
          releaseOrder.items?.forEach((item) => addLineEntry(item, releaseOrder));
        });
      }

      return { lineEntries, itemIdToLineKeys };
    };

    const resolveDispatchLineKey = (poId, context, dispatchItem) => {
      const itemId = dispatchItem.itemId?._id || dispatchItem.itemId;
      const itemCode = dispatchItem.itemCode || dispatchItem.itemId?.SKU_Code;

      if (dispatchItem.lineItemId) {
        return getLineKey({
          poId,
          lineItemId: dispatchItem.lineItemId,
          releaseOrderId: dispatchItem.releaseOrderId,
          itemId,
          itemCode,
        });
      }

      const normalizedItemId = normalizeId(itemId);
      const candidateKeys = normalizedItemId
        ? context.itemIdToLineKeys.get(normalizedItemId) || []
        : [];

      if (candidateKeys.length === 1) {
        return candidateKeys[0];
      }

      return getLineKey({
        poId,
        itemId,
        itemCode,
      });
    };
    
    dispatchOrders.forEach(dispatchOrder => {
      const poId = dispatchOrder.poId?._id || dispatchOrder.poId;
      const porNo = dispatchOrder.porNo;
      const key = `${porNo}_${poId}`;
      
      if (!grouped[key]) {
        grouped[key] = {
          porNo,
          poId,
          customerName: dispatchOrder.customerName,
          customerId: dispatchOrder.customerId?._id || dispatchOrder.customerId,
          dispatchOrders: [],
          allItems: new Map(), // Map to track all items across all dispatch orders for this PO
          totalDispatchQty: 0,
        };
      }
      
      grouped[key].dispatchOrders.push(dispatchOrder);
      
      // Track items across all dispatch orders
      dispatchOrder.items?.forEach(item => {
        const itemId = item.itemId?._id || item.itemId;
        const itemCode = item.itemCode || item.itemId?.SKU_Code;
        const itemKey = getLineKey({
          poId,
          lineItemId: item.lineItemId,
          releaseOrderId: item.releaseOrderId,
          itemId,
          itemCode,
        });
        
        if (!itemKey) return; // Skip if no itemId and no itemCode
        
        if (!grouped[key].allItems.has(itemKey)) {
          grouped[key].allItems.set(itemKey, {
            lineKey: itemKey,
            lineItemId: item.lineItemId || null,
            releaseOrderId: item.releaseOrderId || null,
            itemId,
            itemCode: itemCode,
            itemName: item.itemName || item.itemId?.itemName,
            itemType: item.itemType || item.itemId?.type,
            scheduleQty: parseFloat(item.scheduleQty) || 0,
            totalDispatched: 0,
            dispatchHistory: [],
          });
        }
        
        const itemData = grouped[key].allItems.get(itemKey);
        if (itemData) {
          const dispatchQty = parseFloat(item.dispatchQty) || 0;
          itemData.totalDispatched = (itemData.totalDispatched || 0) + dispatchQty;
          grouped[key].totalDispatchQty += dispatchQty;
          itemData.dispatchHistory.push({
            dispatchOrderNo: dispatchOrder.dispatchOrderNo,
            dispatchDate: dispatchOrder.dispatchDate,
            dispatchQty: dispatchQty,
            createdAt: dispatchOrder.createdAt,
          });
        }
      });
    });
    
    // Convert Map to Array and calculate status - include ALL items from PO
    Object.keys(grouped).forEach(key => {
      const group = grouped[key];
      const rawDispatchedItemsMap = group.allItems;
      
      // Find the original PO to get ALL items
      const originalPO = purchaseOrders.find(po => 
        (po._id?.toString() === group.poId?.toString()) || 
        (po.porNo === group.porNo)
      );
      
      const allPOItems = [];
      const addedItemsKeys = new Set(); // Track which items we've already added to prevent duplicates
      let totalScheduleQty = 0;
      
      if (originalPO) {
        const context = buildPurchaseOrderLineContext(originalPO);
        const lineTotals = new Map();
        const lineDispatchHistory = new Map();
        const consumedRawDispatchKeys = new Set();

        group.dispatchOrders.forEach((dispatchOrder) => {
          dispatchOrder.items?.forEach((dispatchItem) => {
            const resolvedKey = resolveDispatchLineKey(group.poId, context, dispatchItem);
            const dispatchQty = parseFloat(dispatchItem.dispatchQty) || 0;
            const rawItemId = dispatchItem.itemId?._id || dispatchItem.itemId;
            const rawItemCode = dispatchItem.itemCode || dispatchItem.itemId?.SKU_Code;
            const rawMapKey = getLineKey({
              poId: group.poId,
              lineItemId: dispatchItem.lineItemId,
              releaseOrderId: dispatchItem.releaseOrderId,
              itemId: rawItemId,
              itemCode: rawItemCode,
            });

            lineTotals.set(resolvedKey, (lineTotals.get(resolvedKey) || 0) + dispatchQty);
            consumedRawDispatchKeys.add(rawMapKey);

            const history = lineDispatchHistory.get(resolvedKey) || [];
            history.push({
              dispatchOrderNo: dispatchOrder.dispatchOrderNo,
              dispatchDate: dispatchOrder.dispatchDate,
              dispatchQty,
              createdAt: dispatchOrder.createdAt,
            });
            lineDispatchHistory.set(resolvedKey, history);
          });
        });

        context.lineEntries.forEach((lineEntry) => {
          totalScheduleQty += lineEntry.scheduleQty;
          const existingIndex = findItemIndexByKey(allPOItems, lineEntry.lineKey);
          const matchedTotalDispatched = lineTotals.get(lineEntry.lineKey);
          const totalDispatched = matchedTotalDispatched || 0;

          if (existingIndex >= 0) {
            const existingItem = allPOItems[existingIndex];
            existingItem.scheduleQty += lineEntry.scheduleQty;
            existingItem.totalDispatched += totalDispatched;
            existingItem.pendingQty = Math.max(0, existingItem.scheduleQty - existingItem.totalDispatched);
            existingItem.isFullyDispatched = existingItem.pendingQty === 0 && existingItem.scheduleQty > 0;
            addedItemsKeys.add(lineEntry.lineKey);
            return;
          }

          const rawDispatchedItem = rawDispatchedItemsMap.get(lineEntry.lineKey);
          const itemData = {
            lineKey: lineEntry.lineKey,
            lineItemId: lineEntry.lineItemId,
            releaseOrderId: lineEntry.releaseOrderId,
            itemId: lineEntry.itemId,
            itemCode: rawDispatchedItem?.itemCode || lineEntry.itemCode || 'Not Found',
            itemName: rawDispatchedItem?.itemName || lineEntry.itemName || 'Not Found',
            itemType: rawDispatchedItem?.itemType || lineEntry.itemType || 'RM',
            scheduleQty: lineEntry.scheduleQty,
            totalDispatched,
            dispatchHistory: lineDispatchHistory.get(lineEntry.lineKey) || [],
          };

          itemData.pendingQty = Math.max(0, itemData.scheduleQty - itemData.totalDispatched);
          itemData.isFullyDispatched = itemData.pendingQty === 0 && itemData.scheduleQty > 0;

          allPOItems.push(itemData);
          addedItemsKeys.add(lineEntry.lineKey);
        });
        
        // Add any dispatched items that weren't in the original PO (e.g., items with null itemId)
        // But only if they weren't already added from the PO
        rawDispatchedItemsMap.forEach((dispatchedItem, mapKey) => {
          // Skip if we've already added this item
          if (addedItemsKeys.has(mapKey) || consumedRawDispatchKeys.has(mapKey)) {
            return;
          }
          
          // This item was dispatched but not in the original PO
          const itemData = {
            itemId: dispatchedItem.itemId,
            itemCode: dispatchedItem.itemCode || 'Not Found',
            itemName: dispatchedItem.itemName || 'Not Found',
            itemType: dispatchedItem.itemType || 'RM',
            scheduleQty: parseFloat(dispatchedItem.scheduleQty) || 0,
            totalDispatched: parseFloat(dispatchedItem.totalDispatched) || 0,
            dispatchHistory: dispatchedItem.dispatchHistory || [],
          };
          
          itemData.pendingQty = Math.max(0, itemData.scheduleQty - itemData.totalDispatched);
          itemData.isFullyDispatched = itemData.pendingQty === 0 && itemData.scheduleQty > 0;
          
          allPOItems.push(itemData);
          addedItemsKeys.add(mapKey); // Mark this item as added
        });
      } else {
        // If PO not found, use only dispatched items
        allPOItems.push(...Array.from(rawDispatchedItemsMap.values()));
        allPOItems.forEach(item => {
          item.scheduleQty = parseFloat(item.scheduleQty) || 0;
          item.totalDispatched = parseFloat(item.totalDispatched) || 0;
          totalScheduleQty += item.scheduleQty;
          item.pendingQty = Math.max(0, item.scheduleQty - item.totalDispatched);
          item.isFullyDispatched = item.pendingQty === 0 && item.scheduleQty > 0;
        });
      }
      
      group.items = allPOItems;
      group.totalScheduleQty = totalScheduleQty;
      group.isFullyDispatched =
        totalScheduleQty > 0
          ? group.totalDispatchQty >= totalScheduleQty
          : allPOItems.length > 0 && allPOItems.every(item => item.isFullyDispatched);
      group.totalDispatchOrders = group.dispatchOrders.length;
      
      // Sort dispatch orders by date (newest first)
      group.dispatchOrders.sort((a, b) => {
        const dateA = new Date(a.dispatchDate);
        const dateB = new Date(b.dispatchDate);
        return dateB - dateA;
      });
    });
    
    return Object.values(grouped);
  }, [dispatchOrders, purchaseOrders]);

  // Filter grouped orders based on search query
  const filteredGroupedOrders = useMemo(() => {
    if (!searchQuery) {
      return groupedByPO;
    }
    const lowerQuery = searchQuery.toLowerCase();
    return groupedByPO.filter(group => 
      (group.porNo || "").toLowerCase().includes(lowerQuery) ||
      (group.customerName || "").toLowerCase().includes(lowerQuery) ||
      group.dispatchOrders.some(dispatchOrderItem => 
        (dispatchOrderItem.dispatchOrderNo || "").toLowerCase().includes(lowerQuery) ||
        (dispatchOrderItem.vehicleNumber || "").toLowerCase().includes(lowerQuery) ||
        (dispatchOrderItem.driverName || "").toLowerCase().includes(lowerQuery)
      )
    );
  }, [groupedByPO, searchQuery]);

  const pageCount = Math.ceil(filteredGroupedOrders.length / itemsPerPage);
  const currentItems = useMemo(() => {
    const offset = currentPage * itemsPerPage;
    return filteredGroupedOrders.slice(offset, offset + itemsPerPage);
  }, [filteredGroupedOrders, currentPage, itemsPerPage]);

  const dispatchStats = useMemo(() => {
    const totalPORs = filteredGroupedOrders.length;
    let totalDispatchOrders = 0;
    let fullyDispatchedPORs = 0;
    let totalItemsDispatched = 0;

    filteredGroupedOrders.forEach((group) => {
      totalDispatchOrders += group.totalDispatchOrders || 0;
      if (group.isFullyDispatched) fullyDispatchedPORs += 1;
      group.dispatchOrders.forEach((order) => {
        totalItemsDispatched += (order.dispatchedItems || []).length;
      });
    });

    return {
      totalPORs,
      totalDispatchOrders,
      fullyDispatchedPORs,
      pendingPORs: totalPORs - fullyDispatchedPORs,
      totalItemsDispatched
    };
  }, [filteredGroupedOrders]);

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
  };

  // Toggle row expansion for additional details
  const toggleRowExpansion = (key) => {
    setExpandedRows((prev) => ({
      ...Object.keys(prev).reduce(
        (acc, k) => ({
          ...acc,
          [k]: false, // Collapse all other rows
        }),
        {}
      ),
      [key]: !prev[key], // Toggle the clicked row
    }));
  };

  // Fallback UI for errors
  if (error) {
    return (
      <div className="p-4 text-red-600">
        <h1 className="text-2xl font-bold mb-4">Dispatch Orders</h1>
        <p>Error: {error}</p>
        <p>Please check the console for details or try refreshing the page.</p>
      </div>
    );
  }

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-semibold text-red-600 flex items-center gap-2">
            <HiOutlineTruck size={20} />
            <RedTextBadge label="Dispatch Orders" />
          </h1>
        </div>

        <div className="w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm">
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-[400px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by POR No., Customer, Dispatch Order No., Vehicle..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
            {searchQuery && (
              <CircleX
                className="h-4 w-4 cursor-pointer text-gray-400 hover:text-gray-600"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(0);
                }}
              />
            )}
          </div>
          {canEditDispatchOrder && (
            <button
              onClick={() => setIsNewDispatchModalOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 shadow-sm transition-all text-sm w-full xl:w-auto whitespace-nowrap"
            >
              <HiOutlineTruck size={16} /> New Dispatch
            </button>
          )}
        </div>
      </div>

      <div className="stat-cards-row">
        <StatCard
          icon={<ShoppingCart size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Total PORs" value={dispatchStats.totalPORs}
          sub="Customer Orders" accent="border-blue-400"
        />
        <StatCard
          icon={<Truck size={16} />}
          iconBg="bg-indigo-50" iconColor="text-indigo-600"
          label="Total Dispatches" value={dispatchStats.totalDispatchOrders}
          sub="Deliveries sent" accent="border-indigo-400"
        />
        <StatCard
          icon={<Package size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="Items Dispatched" value={dispatchStats.totalItemsDispatched}
          sub="Individual items" accent="border-purple-400"
        />
        <StatCard
          icon={<CheckCircle size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Fully Dispatched" value={dispatchStats.fullyDispatchedPORs}
          sub="Completed orders" accent="border-green-400"
        />
        <StatCard
          icon={<Clock size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="Pending PORs" value={dispatchStats.pendingPORs}
          sub="Incomplete deliveries" accent="border-orange-400"
        />
      </div>

      {/* Main Table */}
      <div
        className="overflow-x-auto max-h-[40rem] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto text-sm whitespace-nowrap">
          <thead className="sticky top-0 z-30 bg-gray-200 text-gray-800 text-xs font-semibold">
            <tr>
              <th className="p-2 text-left font-semibold w-8"></th>
              <th className="p-2 text-left font-semibold">#</th>
              <th className="p-2 text-left font-semibold">POR No.</th>
              <th className="p-2 text-left font-semibold">Customer Name</th>
              <th className="p-2 text-left font-semibold">Total Dispatches</th>
              <th className="p-2 text-left font-semibold">Total Items</th>
              <th className="p-2 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {isDataLoading ? (
              <TableLoader />
            ) : currentItems.length > 0 ? (
              currentItems.map((group, index) => {
                const isExpanded = expandedRows[`${group.porNo}_${group.poId}`];
                
                return (
                  <React.Fragment key={`${group.porNo}_${group.poId}`}>
                    <tr
                      className={`border-b divide-x divide-gray-200 border-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200 cursor-pointer ${
                        isExpanded ? "bg-red-50" : ""
                      }`}
                      onClick={() => toggleRowExpansion(`${group.porNo}_${group.poId}`)}
                    >
                      <td className="px-2 py-1">
                        {isExpanded ? (
                          <HiChevronDown className="text-gray-600" size={16} />
                        ) : (
                          <HiChevronRight className="text-gray-600" size={16} />
                        )}
                      </td>
                      <td className="px-2 py-1">
                        {currentPage * itemsPerPage + index + 1}
                      </td>
                      <td className="px-2 py-1 font-medium">{group.porNo || "-"}</td>
                      <td className="px-2 py-1"><TrimText text={group.customerName || "-"} /></td>
                      <td className="px-2 py-1 text-purple-600">
                        {group.totalDispatchOrders || 0}
                      </td>
                      <td className="px-2 py-1 text-blue-600">
                        {group.items?.length || 0}
                      </td>
                      <td className="px-2 py-0.5">
                        <span className={`px-2 py-0.5 text-[10px] rounded font-medium ${
                          group.isFullyDispatched ? 'bg-green-100 text-green-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {group.isFullyDispatched ? 'Fully Dispatched' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={7} className="px-4 py-3 bg-gray-50">
                          <div className="space-y-4">
                            {/* Dispatch Orders List */}
                            <div>
                              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                Dispatch Orders ({group.totalDispatchOrders})
                              </h4>
                              <div className="space-y-2">
                                {group.dispatchOrders.map((dispatchOrder, doIndex) => (
                                  <div key={dispatchOrder._id} className="p-3 bg-white border border-gray-200 rounded-md">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2 text-xs">
                                      <div>
                                        <span className="font-semibold text-gray-600">Dispatch Order No.:</span>
                                        <p className="text-gray-800">{dispatchOrder.dispatchOrderNo}</p>
                                      </div>
                                      <div>
                                        <span className="font-semibold text-gray-600">Dispatch Date:</span>
                                        <p className="text-gray-800">{formatDateOnly(dispatchOrder.dispatchDate)}</p>
                                      </div>
                                      <div>
                                        <span className="font-semibold text-gray-600">Created At:</span>
                                        <p className="text-gray-800">{formatDateWithTime(dispatchOrder.createdAt)}</p>
                                      </div>
                                      <div>
                                        <span className="font-semibold text-gray-600">Vehicle:</span>
                                        <p className="text-gray-800">{dispatchOrder.vehicleNumber}</p>
                                      </div>
                                      <div>
                                        <span className="font-semibold text-gray-600">Driver:</span>
                                        <p className="text-gray-800">{dispatchOrder.driverName}</p>
                                      </div>
                                      <div>
                                        <span className="font-semibold text-gray-600">Mode:</span>
                                        <p className="text-gray-800 capitalize">{dispatchOrder.dispatchMode}</p>
                                      </div>
                                    </div>
                                    <div className="mt-2">
                                      <span className="text-xs font-semibold text-gray-600 mb-1 block">Items Dispatched:</span>
                                      <div className="overflow-x-auto">
                                        <table className="min-w-full border-collapse text-xs">
                                          <thead className="bg-gray-100">
                                            <tr>
                                              <th className="p-1 text-left font-semibold text-gray-700 border border-gray-300">S. No.</th>
                                              <th className="p-1 text-left font-semibold text-gray-700 border border-gray-300">Item Code</th>
                                              <th className="p-1 text-left font-semibold text-gray-700 border border-gray-300">Item Name</th>
                                              <th className="p-1 text-left font-semibold text-gray-700 border border-gray-300">Item Type</th>
                                              <th className="p-1 text-left font-semibold text-gray-700 border border-gray-300">Dispatch Qty</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {dispatchOrder.items && dispatchOrder.items.length > 0 ? (
                                              dispatchOrder.items.map((item, idx) => (
                                                <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50">
                                                  <td className="px-1 py-1 border border-gray-300">{idx + 1}</td>
                                                  <td className="px-1 py-1 border border-gray-300">{item.itemCode || item.itemId?.SKU_Code || "-"}</td>
                                                  <td className="px-1 py-1 border border-gray-300"><TrimText text={item.itemName || item.itemId?.itemName || "-"} /></td>
                                                  <td className="px-1 py-1 border border-gray-300">
                                                    <span className={`px-1 py-0.5 rounded text-xs ${
                                                      (item.itemType || item.itemId?.type) === 'RM' ? 'bg-orange-100 text-orange-800' :
                                                      (item.itemType || item.itemId?.type) === 'SFG' ? 'bg-blue-100 text-blue-800' :
                                                      (item.itemType || item.itemId?.type) === 'FG' ? 'bg-green-100 text-green-800' :
                                                      'bg-gray-100 text-gray-800'
                                                    }`}>
                                                      {item.itemType || item.itemId?.type || "-"}
                                                    </span>
                                                  </td>
                                                  <td className="px-1 py-1 border border-gray-300 font-semibold text-red-600">{item.dispatchQty || 0}</td>
                                                </tr>
                                              ))
                                            ) : (
                                              <tr>
                                                <td colSpan={5} className="px-1 py-2 text-center text-gray-500 border border-gray-300">No items found</td>
                                              </tr>
                                            )}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Items Summary Table */}
                            {/* <div>
                              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                Items Summary
                              </h4>
                              <div className="overflow-x-auto">
                                <table className="min-w-full border-collapse text-xs">
                                  <thead className="bg-gray-200">
                                    <tr>
                                      <th className="p-2 text-left font-semibold text-gray-800">S. No.</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Item Code</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Item Name</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Item Type</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Schedule Qty</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Total Dispatched</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Pending Qty</th>
                                      <th className="p-2 text-left font-semibold text-gray-800">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {group.items && group.items.length > 0 ? (
                                      group.items.map((item, itemIndex) => (
                                        <tr
                                          key={itemIndex}
                                          className="border-b border-gray-200 hover:bg-gray-100"
                                        >
                                          <td className="px-2 py-2">{itemIndex + 1}</td>
                                          <td className="px-2 py-2">{item.itemCode || "-"}</td>
                                          <td className="px-2 py-2"><TrimText text={item.itemName || "-"} /></td>
                                          <td className="px-2 py-2">
                                            <span className={`px-2 py-1 rounded-full text-xs ${
                                              item.itemType === 'RM' ? 'bg-orange-100 text-orange-800' :
                                              item.itemType === 'SFG' ? 'bg-blue-100 text-blue-800' :
                                              item.itemType === 'FG' ? 'bg-green-100 text-green-800' :
                                              'bg-gray-100 text-gray-800'
                                            }`}>
                                              {item.itemType || "-"}
                                            </span>
                                          </td>
                                          <td className="px-2 py-2">{item.scheduleQty || 0}</td>
                                          <td className="px-2 py-2 font-semibold text-red-600">
                                            {item.totalDispatched || 0}
                                          </td>
                                          <td className="px-2 py-2 font-semibold text-blue-600">
                                            {item.pendingQty || 0}
                                          </td>
                                          <td className="px-2 py-2">
                                            <span className={`px-2 py-1 rounded-full text-xs ${
                                              item.isFullyDispatched ? 'bg-green-100 text-green-800' :
                                              'bg-yellow-100 text-yellow-800'
                                            }`}>
                                              {item.isFullyDispatched ? 'Completed' : 'Pending'}
                                            </span>
                                          </td>
                                        </tr>
                                      ))
                                    ) : (
                                      <tr>
                                        <td colSpan={8} className="px-2 py-4 text-center text-gray-500">
                                          No items found
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div> */}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            ) : (
              <TableNoData message="No dispatch orders found." />
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700 order-1 sm:order-[0]">
          Showing{" "}
          {filteredGroupedOrders.length === 0 ? 0 : currentPage * itemsPerPage + 1} to{" "}
          {Math.min(
            currentPage * itemsPerPage + currentItems.length,
            filteredGroupedOrders.length
          )}{" "}
          of {filteredGroupedOrders.length} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={pageCount}
          onPageChange={handlePageChange}
          forcePage={currentPage}
        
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

      {canEditDispatchOrder && isNewDispatchModalOpen && (
        <DispatchOrderModalNew
          onClose={() => {
            setIsNewDispatchModalOpen(false);
          }}
          onSubmit={(dispatchData) => {
            toast.success("Dispatch order created successfully!");
            setIsNewDispatchModalOpen(false);
            fetchDispatchOrders();
            fetchPurchaseOrders();
          }}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default DispatchOrder;
