import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, Link, useLocation } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";
import ComponentsTable from "./ComponentsTable";
import {
  FileText,
  User,
  Package,
  Boxes,
  Factory,
  Calendar,
  PauseCircle,
  PlayCircle,
  Ban,
  AlertTriangle,
  Clock,
  SquareArrowOutUpRight,
  ArrowLeft,
} from "lucide-react";
import { FaSave } from "react-icons/fa";
import { ScaleLoader } from "react-spinners";
import formatPOType from "../Universal/formatPOType";
import { useTheme } from "../../context/ThemeContext";
import getProdStatusStyles from "../Universal/getProdStatusStyles";
import { formatDateOnly } from "../Universal/formatDate";
import Loader from "../Universal/Loader";

function ProductionPlanning() {
  const { poId, itemId } = useParams();
  const location = useLocation();
  const [poData, setPoData] = useState(null);
  const [itemData, setItemData] = useState(null);
  const [isLoading, setIsLoading] = useState({
    poData: false,
    itemData: false,
  });
  const [error, setError] = useState("");
  const [productionQty, setProductionQty] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [inspectionDate, setInspectionDate] = useState("");
  const [dispatchDate, setDispatchDate] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [customerPOs, setCustomerPOs] = useState([]);
  const [isRaisePOModalOpen, setRaisePOModalOpen] = useState(false);
  const [selectedComponentForPO, setSelectedComponentForPO] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const { backendUrl } = useTheme();
  const planningParams = new URLSearchParams(location.search);
  const lineItemId = planningParams.get("lineItemId") || "";
  const releaseOrderId = planningParams.get("releaseOrderId") || "";
  
  // New state for Made to Stock allocation
  const [inventoryData, setInventoryData] = useState(null);
  const [allocatedFromStock, setAllocatedFromStock] = useState(0);
  const [isLoadingInventory, setIsLoadingInventory] = useState(false);
  
  // State for tracking on-hold and cancelled production plans
  const [hasOnHoldProduction, setHasOnHoldProduction] = useState(false);
  const [hasCancelledProduction, setHasCancelledProduction] = useState(false);
  const [statusChangeLoading, setStatusChangeLoading] = useState({});
  
  // State for bulk selection
  const [selectedPlans, setSelectedPlans] = useState([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  
  // State for job work status of each production plan
  const [jobWorkStatusMap, setJobWorkStatusMap] = useState({});

  useEffect(() => {
    const fetchPOData = async () => {
      setIsLoading((prev) => ({ ...prev, poData: true }));
      try {
        const queryParams = new URLSearchParams();
        if (lineItemId) queryParams.append("lineItemId", lineItemId);
        if (releaseOrderId) queryParams.append("releaseOrderId", releaseOrderId);
        const response = await axios.get(
          `${backendUrl}/api/purchaseOrders/${poId}/${itemId}${queryParams.toString() ? `?${queryParams.toString()}` : ""}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setPoData(response.data);
        console.log('PO Data received:', {
          porNo: response.data.porNo,
          typeOfPO: response.data.typeOfPO,
          itemCode: response.data.itemCode,
          itemName: response.data.itemName,
          type: response.data.type,
          scheduleQty: response.data.scheduleQty,
          totalProductionQty: response.data.totalProductionQty
        });
        // Use the backend's pre-calculated pendingQty for consistency with PO Pendency Report
        const initialPendingQty = parseFloat(response.data.pendingQty) || 0;
        setProductionQty(String(Math.max(0, initialPendingQty)));
        setExpectedDeliveryDate(response.data.lastDeliveryDate || "");
        
        // Check if any production plan is on hold or cancelled
        const onHoldPlan = response.data.productionPlans?.some(
          (plan) => plan.status === 'On Hold'
        );
        const cancelledPlan = response.data.productionPlans?.some(
          (plan) => plan.status === 'Cancelled'
        );
        setHasOnHoldProduction(!!onHoldPlan);
        setHasCancelledProduction(!!cancelledPlan);
        
        if (onHoldPlan) {
          toast.warning("Warning: There is an existing production plan on hold. Please resume or cancel it before creating a new plan.");
        }
        
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load PO data.");
        toast.error("Failed to load PO data.");
      } finally {
        setIsLoading((prev) => ({ ...prev, poData: false }));
      }
    };
    fetchPOData();
  }, [poId, itemId, backendUrl, lineItemId, releaseOrderId]);

  useEffect(() => {
    const fetchItemData = async () => {
      if (!poData || !poData.itemCode) return;
      setIsLoading((prev) => ({ ...prev, itemData: true }));
      try {
        let item = null;
        const headers = {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        };

        console.log('Request headers:', {
          Authorization: headers.Authorization,
          tokenExists: !!localStorage.getItem("token"),
          tokenLength: localStorage.getItem("token")?.length
        });

        console.log('Fetching item data for:', {
          itemCode: poData.itemCode,
          type: poData.type,
          typeOfPO: poData.typeOfPO
        });

        // Determine the endpoint based on poData.type
        if (poData.type === "FG") {
          console.log('Fetching FG product...');
          const response = await axios.get(`${backendUrl}/api/fgproducts/search?skuCode=${poData.itemCode}`, {
            headers,
          });
          console.log('FG API response:', {
            status: response.status,
            data: response.data?.data,
            responseStructure: Object.keys(response.data)
          });
          
          // Handle the wrapped response structure
          item = response.data?.data || null;
          console.log('FG response: Item found:', !!item);
        } else if (poData.type === "SFG") {
          console.log('Fetching SFG product...');
          const response = await axios.get(`${backendUrl}/api/sfgproducts/search?skuCode=${poData.itemCode}`, {
            headers,
          });
          console.log('SFG API response:', {
            status: response.status,
            data: response.data?.data,
            responseStructure: Object.keys(response.data)
          });
          
          // Handle the wrapped response structure
          item = response.data?.data || null;
          console.log('SFG response: Item found:', !!item);
        } else if (poData.type === "RM") {
          console.log('Fetching RM product...');
          const response = await axios.get(`${backendUrl}/api/rmproducts`, {
            headers,
          });
          // Handle the wrapped response structure
          const rmProducts = response.data?.data || response.data || [];
          item = rmProducts.find(
            (item) => item.SKU_Code === poData.itemCode
          );
          console.log('RM response:', rmProducts.length, 'items found');
        } else {
          console.log('Type not specified, trying all endpoints...');
          // Fallback: try all endpoints if type is not specified
          try {
            const response = await axios.get(`${backendUrl}/api/fgproducts/search?skuCode=${poData.itemCode}`, {
              headers,
            });
            item = response.data?.data || null;
            console.log('FG fallback response: Item found:', !!item);
          } catch (err) {
            console.log('FG search failed, trying SFG...');
            try {
              const response = await axios.get(`${backendUrl}/api/sfgproducts/search?skuCode=${poData.itemCode}`, {
                headers,
              });
              item = response.data?.data || null;
              console.log('SFG fallback response: Item found:', !!item);
            } catch (err2) {
              console.log('SFG search failed, trying RM...');
              const response = await axios.get(`${backendUrl}/api/rmproducts`, {
                headers,
              });
              const rmProducts = response.data?.data || response.data || [];
              item = rmProducts.find(
                (item) => item.SKU_Code === poData.itemCode
              );
              console.log('RM fallback response:', rmProducts.length, 'items found');
            }
          }
        }

        if (!item) {
          console.error('Item not found:', {
            itemCode: poData.itemCode,
            type: poData.type,
            typeOfPO: poData.typeOfPO
          });
          setError(
            `Item with SKU_Code ${poData.itemCode} not found in FG, SFG, or RM products. Type: ${poData.type}, PO Type: ${poData.typeOfPO}`
          );
          toast.error(`Item with SKU_Code ${poData.itemCode} not found.`);
          setItemData(null);
          setIsLoading((prev) => ({ ...prev, itemData: false }));
          return;
        }

        console.log('Item found:', {
          SKU_Code: item.SKU_Code,
          itemName: item.itemName,
          type: item.type,
          hasComponents: !!item.components,
          componentsCount: item.components ? item.components.length : 0
        });

        function sumRMQuantities(item) {
          const rmQuantities = {};
          const sfgQuantities = {};
          let idCounter = 0;

          console.log('Processing components for item:', {
            SKU_Code: item.SKU_Code,
            components: item.components,
            componentsLength: item.components ? item.components.length : 0
          });

          function processComponents(components, multiplier = 1) {
            console.log('Processing components:', {
              componentsCount: components.length,
              multiplier: multiplier,
              components: components
            });
            
            components.forEach((comp, index) => {
              const compItem = comp.consumed || comp;
              const qty = parseFloat(comp.quantity) || 0;
              const compId = comp._id || `generated-${idCounter++}`;

              console.log(`Processing component ${index}:`, {
                compItem: compItem,
                quantity: qty,
                type: compItem.type,
                SKU_Code: compItem.SKU_Code
              });

              if (compItem.type === "RM") {
                if (!rmQuantities[compItem.SKU_Code]) {
                  rmQuantities[compItem.SKU_Code] = {
                    consumed: { ...compItem },
                    quantity: 0,
                    _id: compId,
                  };
                }
                rmQuantities[compItem.SKU_Code].quantity += qty * multiplier;
                console.log('Added RM component:', {
                  SKU_Code: compItem.SKU_Code,
                  quantity: rmQuantities[compItem.SKU_Code].quantity
                });
              } else if (compItem.type === "SFG") {
                if (!sfgQuantities[compItem.SKU_Code]) {
                  sfgQuantities[compItem.SKU_Code] = {
                    consumed: { ...compItem },
                    quantity: 0,
                    _id: compId,
                  };
                }
                sfgQuantities[compItem.SKU_Code].quantity += qty * multiplier;
                console.log('Added SFG component:', {
                  SKU_Code: compItem.SKU_Code,
                  quantity: sfgQuantities[compItem.SKU_Code].quantity
                });
                if (compItem.components) {
                  processComponents(compItem.components, multiplier * qty);
                }
              } else {
                console.log('Unknown component type:', compItem.type);
              }
            });
          }

          processComponents(item.components || [], 1);
          
          const result = [
            ...Object.values(rmQuantities),
            ...Object.values(sfgQuantities),
          ].map((item) => ({
            ...item,
            quantity: item.quantity.toString(),
          }));

          console.log('Final processed components:', {
            rmQuantities: Object.keys(rmQuantities),
            sfgQuantities: Object.keys(sfgQuantities),
            result: result
          });

          return result;
        }

        // For RM items, don't process components since they don't have any
        if (item.type === 'RM') {
          console.log('Setting RM item data with empty components');
          setItemData({ ...item, components: [] });
        } else {
          const processedComponents = sumRMQuantities(item);
          console.log('Setting FG/SFG item data with processed components:', {
            itemType: item.type,
            processedComponents: processedComponents,
            processedComponentsCount: processedComponents.length
          });
          setItemData({ ...item, components: processedComponents });
        }
        setError("");
      } catch (err) {
        console.error('Error fetching item details:', {
          error: err,
          response: err.response,
          message: err.message,
          status: err.response?.status,
          data: err.response?.data
        });
        setError(err.response?.data?.message || "Failed to load item details.");
        toast.error("Failed to load item details.");
      } finally {
        setIsLoading((prev) => ({ ...prev, itemData: false }));
      }
    };
    fetchItemData();
  }, [poData, backendUrl]);

  // Fetch inventory data for FG/SFG items
  useEffect(() => {
    const fetchInventoryData = async () => {
      if (!poData || !poData.itemCode || !poData.type) return;
      
      // Only fetch inventory for FG and SFG items
      if (poData.type !== 'FG' && poData.type !== 'SFG') {
        setInventoryData(null);
        return;
      }

      setIsLoadingInventory(true);
      try {
        const headers = {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        };

        let endpoint = '';
        if (poData.type === 'FG') {
          // Find the itemId from poData
          const itemIdToFetch = poData.itemId?._id || itemId;
          endpoint = `${backendUrl}/api/fg-inventory/by-item/${itemIdToFetch}`;
        } else if (poData.type === 'SFG') {
          const itemIdToFetch = poData.itemId?._id || itemId;
          endpoint = `${backendUrl}/api/sfg-inventory/by-item/${itemIdToFetch}`;
        }

        console.log('Fetching inventory from:', endpoint);
        const response = await axios.get(endpoint, { headers });
        console.log('Inventory data received:', response.data);
        setInventoryData(response.data);
      } catch (err) {
        console.error('Error fetching inventory:', err);
        // If inventory not found, that's okay - it means no made to stock available
        setInventoryData(null);
      } finally {
        setIsLoadingInventory(false);
      }
    };

    fetchInventoryData();
  }, [poData, itemId, backendUrl]);

  // Fetch job work status for all production plans
  useEffect(() => {
    const fetchJobWorkStatus = async () => {
      if (!poData?.productionPlans || poData.productionPlans.length === 0) {
        setJobWorkStatusMap({});
        return;
      }

      const headers = {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      };

      const statusMap = {};
      
      // Fetch job work status for each production plan
      for (const plan of poData.productionPlans) {
        try {
          const response = await axios.get(
            `${backendUrl}/api/purchaseOrders/production-plan/${plan._id}/job-work-status`,
            { headers }
          );
          statusMap[plan._id] = response.data;
        } catch (err) {
          console.error(`Error fetching job work status for plan ${plan._id}:`, err);
          statusMap[plan._id] = {
            hasJobOrder: false,
            jobWorkStatus: 'Unknown',
            canHold: true,
            canCancel: true
          };
        }
      }
      
      setJobWorkStatusMap(statusMap);
    };

    fetchJobWorkStatus();
  }, [poData?.productionPlans, backendUrl]);

  const currentAllocatedQty = poData ? (parseFloat(poData.allocatedQty) || 0) : 0;
  const currentDeliveredQty = poData ? (parseFloat(poData.deliveredQty) || 0) : 0;
  // Use the backend's pre-calculated pendingQty for consistency with PO Pendency Report
  // Backend calculates: pendingQty = scheduleQty - totalProductionQty - allocatedQty - deliveredQty
  const pendingQty = poData ? (parseFloat(poData.pendingQty) || 0) : 0;
  // Max production qty should be pending qty MINUS what's being allocated from stock
  // Because allocated from stock fulfills part of the order, so less needs to be produced
  const allocatedFromStockNum = parseFloat(allocatedFromStock || 0);
  const maxAllowedQty = Math.max(0, pendingQty - allocatedFromStockNum);
  // Calculate remaining available made to stock after current allocation input
  const availableMadeToStock = inventoryData?.madeToStockQty || 0;
  const remainingMadeToStock = Math.max(0, availableMadeToStock - allocatedFromStockNum);

  const handleProductionQtyChange = (e) => {
    const value = e.target.value;
    if (value === "" || (Number(value) >= 0 && Number(value) <= maxAllowedQty)) {
      setProductionQty(value);
    } else {
      toast.error(
        `Production quantity cannot exceed ${maxAllowedQty} (pending: ${pendingQty} - allocated from stock: ${allocatedFromStockNum}).`
      );
    }
  };

  const handleAllocatedFromStockChange = (e) => {
    const value = e.target.value;
    const maxAllocatable = inventoryData?.madeToStockQty || 0;
    // Also limit by pending qty - can't allocate more than what's needed
    const maxAllowedAllocation = Math.min(maxAllocatable, pendingQty);
    
    if (value === "" || (Number(value) >= 0 && Number(value) <= maxAllowedAllocation)) {
      setAllocatedFromStock(value);
      // Auto-adjust production qty if it exceeds the new max
      const newAllocatedNum = parseFloat(value || 0);
      const newMaxProductionQty = Math.max(0, pendingQty - newAllocatedNum);
      if (parseFloat(productionQty || 0) > newMaxProductionQty) {
        setProductionQty(String(newMaxProductionQty));
      }
    } else {
      toast.error(
        `Allocated quantity cannot exceed ${maxAllowedAllocation} (min of available stock: ${maxAllocatable} and pending qty: ${pendingQty}).`
      );
    }
  };

  const handleDateChange = (setter) => (e) => {
    setter(e.target.value);
  };

  // Handle status change for existing production plans
  const handleStatusChange = async (productionPlanId, productionId, newStatus, currentStatus) => {
    // Don't allow cancelling if already cancelled (but allow resuming)
    if (currentStatus === 'Cancelled' && newStatus === 'Cancelled') {
      toast.error("This production has already been cancelled.");
      return;
    }

    // Check production activity status for informational purposes
    let hasProductionActivity = false;
    if (newStatus === 'Cancelled') {
      try {
        const checkResponse = await axios.get(
          `${backendUrl}/api/purchaseOrders/production-plan/${productionPlanId}/can-cancel`,
          {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          }
        );
        hasProductionActivity = checkResponse.data.hasProductionActivity;
      } catch (err) {
        console.error("Error checking cancel status:", err);
      }
    }

    // Determine action text based on new status
    const isResume = newStatus === 'Planned' || newStatus === 'In Progress';
    const actionText = isResume ? 'resume' : (newStatus === 'On Hold' ? 'put on hold' : 'cancel');
    
    let result;
    
    if (isResume) {
      // Simple confirmation for resume - no reason needed
      result = await Swal.fire({
        title: `Resume Production #${productionId}?`,
        text: 'This will resume the production plan and allow production to continue.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, resume it',
        cancelButtonText: 'No, go back',
        confirmButtonColor: '#22C55E',
        cancelButtonColor: '#6B7280',
      });
    } else {
      // Build message for Hold/Cancel with activity warning if applicable
      let additionalMessage = '';
      if (newStatus === 'Cancelled' && hasProductionActivity) {
        additionalMessage = '\n\n⚠️ Note: Materials have been issued or items have been inwarded. Inventory allocation will NOT be reversed. Any future production inwards will be added to "Made to Stock" quantity.';
      }
      
      // Require reason for Hold/Cancel
      result = await Swal.fire({
        title: `${newStatus === 'On Hold' ? 'Hold' : 'Cancel'} Production #${productionId}?`,
        input: 'textarea',
        inputLabel: `Reason for ${actionText}ing this production:${additionalMessage}`,
        inputPlaceholder: 'Enter your reason here...',
        showCancelButton: true,
        confirmButtonText: `Yes, ${actionText} it`,
        cancelButtonText: 'No, go back',
        confirmButtonColor: newStatus === 'On Hold' ? '#F59E0B' : '#EF4444',
        cancelButtonColor: '#6B7280',
        inputValidator: (value) => {
          if (!value) {
            return 'Please provide a reason!';
          }
        },
      });
    }

    if (!result.isConfirmed) return;

    setStatusChangeLoading(prev => ({ ...prev, [productionPlanId]: true }));
    try {
      const response = await axios.put(
        `${backendUrl}/api/purchaseOrders/production-plan/${productionPlanId}/status`,
        {
          status: newStatus,
          reason: result.value || '',
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      toast.success(response.data.message);
      
      // Refresh PO data
      const poResponse = await axios.get(
        `${backendUrl}/api/purchaseOrders/${poId}/${itemId}${lineItemId || releaseOrderId ? `?${new URLSearchParams(Object.fromEntries(Object.entries({ lineItemId, releaseOrderId }).filter(([, value]) => value))).toString()}` : ""}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setPoData(poResponse.data);
      
      // Update pending quantity
      const newPendingQty = parseFloat(poResponse.data.pendingQty) || 0;
      setProductionQty(String(Math.max(0, newPendingQty)));
      
      // Update on-hold and cancelled status
      const onHoldPlan = poResponse.data.productionPlans?.some(
        (plan) => plan.status === 'On Hold'
      );
      const cancelledPlan = poResponse.data.productionPlans?.some(
        (plan) => plan.status === 'Cancelled'
      );
      setHasOnHoldProduction(!!onHoldPlan);
      setHasCancelledProduction(!!cancelledPlan);
      
    } catch (err) {
      const errorMessage = err.response?.data?.message || `Failed to ${actionText} production`;
      toast.error(errorMessage);
    } finally {
      setStatusChangeLoading(prev => ({ ...prev, [productionPlanId]: false }));
    }
  };

  // Toggle selection of a single plan
  const togglePlanSelection = (planId) => {
    setSelectedPlans(prev => {
      if (prev.includes(planId)) {
        return prev.filter(id => id !== planId);
      } else {
        return [...prev, planId];
      }
    });
  };

  // Toggle select all (only excludes Completed - cancelled can be resumed)
  const toggleSelectAll = () => {
    const actionablePlans = poData?.productionPlans?.filter(
      plan => plan.status !== 'Completed'
    ) || [];
    
    if (selectedPlans.length === actionablePlans.length) {
      setSelectedPlans([]);
    } else {
      setSelectedPlans(actionablePlans.map(plan => plan._id));
    }
  };

  // Handle bulk status change
  const handleBulkStatusChange = async (newStatus) => {
    if (selectedPlans.length === 0) {
      toast.warning('Please select at least one production plan.');
      return;
    }

    const isResume = newStatus === 'Planned';
    const actionText = isResume ? 'resume' : (newStatus === 'On Hold' ? 'put on hold' : 'cancel');
    
    let result;
    
    if (isResume) {
      result = await Swal.fire({
        title: `Resume ${selectedPlans.length} Production Plan(s)?`,
        text: 'This will resume all selected production plans.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: `Yes, resume ${selectedPlans.length} plan(s)`,
        cancelButtonText: 'No, go back',
        confirmButtonColor: '#22C55E',
        cancelButtonColor: '#6B7280',
      });
    } else {
      result = await Swal.fire({
        title: `${newStatus === 'On Hold' ? 'Hold' : 'Cancel'} ${selectedPlans.length} Production Plan(s)?`,
        input: 'textarea',
        inputLabel: `Reason for ${actionText}ing these productions:`,
        inputPlaceholder: 'Enter your reason here...',
        showCancelButton: true,
        confirmButtonText: `Yes, ${actionText} ${selectedPlans.length} plan(s)`,
        cancelButtonText: 'No, go back',
        confirmButtonColor: newStatus === 'On Hold' ? '#F59E0B' : '#EF4444',
        cancelButtonColor: '#6B7280',
        inputValidator: (value) => {
          if (!value) {
            return 'Please provide a reason!';
          }
        },
      });
    }

    if (!result.isConfirmed) return;

    setBulkActionLoading(true);
    try {
      const response = await axios.put(
        `${backendUrl}/api/purchaseOrders/production-plan/bulk-status`,
        {
          productionPlanIds: selectedPlans,
          status: newStatus,
          reason: result.value || '',
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      toast.success(response.data.message);
      
      // Show details if there were failures
      if (response.data.failedCount > 0) {
        const failedDetails = response.data.results.failed
          .map(f => `#${f.productionId || f.id}: ${f.reason}`)
          .join('\n');
        Swal.fire({
          title: 'Some Updates Failed',
          html: `<div class="text-left text-sm">
            <p class="mb-2"><b>Success:</b> ${response.data.successCount}</p>
            <p class="mb-2"><b>Failed:</b> ${response.data.failedCount}</p>
            <div class="mt-2 p-2 bg-red-50 rounded text-red-700 max-h-40 overflow-y-auto">
              ${response.data.results.failed.map(f => `<p>#${f.productionId || f.id}: ${f.reason}</p>`).join('')}
            </div>
          </div>`,
          icon: 'warning',
          confirmButtonColor: '#1457f5',
        });
      }
      
      // Clear selection
      setSelectedPlans([]);
      
      // Refresh PO data
      const poResponse = await axios.get(
        `${backendUrl}/api/purchaseOrders/${poId}/${itemId}${lineItemId || releaseOrderId ? `?${new URLSearchParams(Object.fromEntries(Object.entries({ lineItemId, releaseOrderId }).filter(([, value]) => value))).toString()}` : ""}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setPoData(poResponse.data);
      
      // Update pending quantity
      const newPendingQty = parseFloat(poResponse.data.pendingQty) || 0;
      setProductionQty(String(Math.max(0, newPendingQty)));
      
      // Update status flags
      const onHoldPlan = poResponse.data.productionPlans?.some(
        (plan) => plan.status === 'On Hold'
      );
      const cancelledPlan = poResponse.data.productionPlans?.some(
        (plan) => plan.status === 'Cancelled'
      );
      setHasOnHoldProduction(!!onHoldPlan);
      setHasCancelledProduction(!!cancelledPlan);
      
    } catch (err) {
      const errorMessage = err.response?.data?.message || `Failed to ${actionText} productions`;
      toast.error(errorMessage);
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleSaveProduction = async () => {
    const prodQtyNum = parseFloat(productionQty || 0);
    const allocatedNum = parseFloat(allocatedFromStock || 0);
    
    // At least one of production qty or allocated from stock must be > 0
    if (prodQtyNum <= 0 && allocatedNum <= 0) {
      toast.error("Please enter a production quantity or allocate from stock.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await axios.post(
        `${backendUrl}/api/purchaseOrders/production-plan`,
        {
          poId,
          itemId,
          lineItemId,
          releaseOrderId,
          productionQty,
          startDate,
          endDate,
          inspectionDate,
          dispatchDate,
          expectedDeliveryDate,
          status: "Planned",
          allocatedFromStock: parseFloat(allocatedFromStock || 0),
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      toast.success("Production plan saved successfully!");
      setPoData(response.data.purchaseOrder);
      
      // Redirect to PO Pendency Report page after successful creation
      setTimeout(() => {
        window.location.href = '/customer-order';
      }, 1500); // Wait 1.5 seconds to show the success message
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to save production plan."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading.poData || isLoading.itemData) {
    return (
      <div className="flex justify-around items-center h-screen">
        <Loader loading={true} />
      </div>
    );
  }

  return (
    <div className="p-4 relative">
      {/* Full-screen loader overlay */}
      {isSaving && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg shadow-2xl flex flex-col items-center gap-4">
            <ScaleLoader
              color="#1457f5"
              aria-label="Saving Production Plan"
              data-testid="save-loader"
            />
            <p className="text-gray-700 font-medium text-lg">
              Saving Production Plan...
            </p>
            <p className="text-gray-500 text-sm">
              Please wait while we process your request
            </p>
          </div>
        </div>
      )}

      {/* On-Hold Production Warning Banner */}
      {hasOnHoldProduction && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-300 rounded-lg flex items-start gap-3">
          <svg className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <h3 className="text-amber-800 font-semibold text-sm">Production On Hold</h3>
            <p className="text-amber-700 text-xs mt-1">
              There is an existing production plan that is on hold for this item. 
              You can still create a new production plan, but any production inward will be 
              routed to "Made to Stock" quantity instead of regular SFG/FG stock.
            </p>
          </div>
        </div>
      )}

      <h1 className="text-xl font-semibold mb-4 flex items-center gap-2 text-gray-700">
        <Factory size={20} />
        <div className="flex items-end gap-2">
          Production Planning{" "}
          <span className="text-sm text-red-600">#{poData?.porNo}/PRD-001</span>
        </div>
        <Link
          to="/po-pendency-report"
          className="bg-gray-600 hover:bg-gray-800 text-[10px] w-fit px-3 py-1 ml-2 mt-2 rounded-full text-white flex items-center gap-0.5 font-medium transition-colors duration-200"
        >
          <ArrowLeft size={12} />
          Back
        </Link>
      </h1>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_2.5fr] mb-4 gap-2 xl:divide-x divide-gray-200 p-3 bg-white shadow-sm hover:shadow-md transition-all duration-300 rounded-xl border border-gray-200">
        <div className="grid grid-cols-2 gap-y-2 gap-x-2 xl:pr-3">
          <div className="flex items-center space-x-3 px-2">
            <div className="p-2 bg-blue-50 rounded-full">
              <FileText className="size-3 text-blue-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 tracking-wide">
                POR No.
              </label>
              <p className="text-xs font-medium text-gray-900">
                {poData?.porNo}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 px-2">
            <div>
              <p className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full mt-1">
                {poData && formatPOType(poData.typeOfPO)}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 px-2 col-span-full">
            <div className="p-2 bg-green-50 rounded-full">
              <User className="size-3 text-green-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600">
                Customer
              </label>
              <p className="text-xs font-medium text-gray-900">
                {poData?.customer}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 px-2 col-span-full">
            <div className="p-2 bg-purple-50 rounded-full">
              <Package className="size-3 text-purple-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600">
                Item
              </label>
              <p className="text-xs font-medium text-gray-900">{`${poData?.itemCode} - ${poData?.itemName}`}</p>
            </div>
          </div>

          {/* Made to Stock Section - Only show for FG/SFG items */}
          {(poData?.type === 'FG' || poData?.type === 'SFG') && inventoryData && (
            <div className="flex items-center space-x-3 px-2 col-span-full border-t border-gray-200 pt-2 mt-2">
              <div className="p-2 bg-indigo-50 rounded-full">
                <Boxes className="size-3 text-indigo-600" />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-600">
                  Available Made to Stock
                </label>
                <p className="text-xs font-medium text-indigo-900">
                  {Number(remainingMadeToStock.toFixed(4))} units {allocatedFromStockNum > 0 && `(${Number(availableMadeToStock.toFixed(4))} - ${Number(allocatedFromStockNum.toFixed(4))} allocated)`}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-2 xl:pl-4 items-start">
          <div className="flex items-center space-x-2">
            <div className="p-1 bg-orange-50 rounded-full flex-shrink-0">
              <Boxes className="size-3 text-orange-600" />
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                Production Qty
              </label>
              <input
                type="number"
                value={productionQty}
                onChange={handleProductionQtyChange}
                placeholder={`Max ${Number(maxAllowedQty.toFixed(4))}`}
                className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                min="0"
                max={maxAllowedQty}
              />
              <p className="text-[8px] text-gray-500 mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis">
                Pending: {Number(pendingQty.toFixed(4))} {allocatedFromStockNum > 0 && `- Alloc: ${Number(allocatedFromStockNum.toFixed(4))}`} = Max: {Number(maxAllowedQty.toFixed(4))}
              </p>
            </div>
          </div>

          {/* Allocated from Stock input - Only show for FG/SFG items */}
          {(poData?.type === 'FG' || poData?.type === 'SFG') && inventoryData && (
            <div className="flex items-center space-x-2">
              <div className="p-1 bg-indigo-50 rounded-full flex-shrink-0">
                <Boxes className="size-3 text-indigo-600" />
              </div>
              <div className="w-full">
                <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                  Allocate from Stock
                </label>
                <input
                  type="number"
                  value={allocatedFromStock}
                  onChange={handleAllocatedFromStockChange}
                  placeholder={`Max ${Number(Math.min(availableMadeToStock, pendingQty).toFixed(4))}`}
                  className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                  min="0"
                  max={Math.min(availableMadeToStock, pendingQty)}
                />
                <p className="text-[8px] text-gray-500 mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis">
                  Avail: {Number(availableMadeToStock.toFixed(4))} | Max: {Number(Math.min(availableMadeToStock, pendingQty).toFixed(4))}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <div className="p-1 bg-blue-50 rounded-full flex-shrink-0">
              <Calendar className="size-3 text-blue-600" />
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                Start
              </label>
              <input
                type="date"
                value={startDate}
                onChange={handleDateChange(setStartDate)}
                className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="p-1 bg-blue-50 rounded-full flex-shrink-0">
              <Calendar className="size-3 text-blue-600" />
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                End
              </label>
              <input
                type="date"
                value={endDate}
                onChange={handleDateChange(setEndDate)}
                className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="p-1 bg-blue-50 rounded-full flex-shrink-0">
              <Calendar className="size-3 text-blue-600" />
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                Inspection
              </label>
              <input
                type="date"
                value={inspectionDate}
                onChange={handleDateChange(setInspectionDate)}
                className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="p-1 bg-blue-50 rounded-full flex-shrink-0">
              <Calendar className="size-3 text-blue-600" />
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                Dispatch
              </label>
              <input
                type="date"
                value={dispatchDate}
                onChange={handleDateChange(setDispatchDate)}
                className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="p-1 bg-blue-50 rounded-full flex-shrink-0">
              <Calendar className="size-3 text-blue-600" />
            </div>
            <div className="w-full">
              <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                Expected Delivery
              </label>
              <input
                type="date"
                value={expectedDeliveryDate}
                onChange={handleDateChange(setExpectedDeliveryDate)}
                className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-[11px] px-2 py-1 rounded-md shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex flex-col justify-end w-full pt-[14px]">
            <button
              onClick={handleSaveProduction}
              disabled={isSaving || hasOnHoldProduction}
              title={hasOnHoldProduction ? "Cannot create new plan while a production is on hold. Please resume or cancel the on-hold production first." : "Save production plan"}
              className={`flex justify-center items-center gap-1.5 text-xs text-white p-1 rounded-md transition-all duration-200 shadow-sm h-[26px] ${
                isSaving || hasOnHoldProduction
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-red-600 hover:bg-red-700 hover:shadow-md cursor-pointer active:scale-95"
              }`}
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : hasOnHoldProduction ? (
                <>
                  <PauseCircle size={12} />
                  On Hold
                </>
              ) : (
                <>
                  Save
                  <FaSave size={12} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Existing Production Plans Section */}
      {poData?.productionPlans && poData.productionPlans.length > 0 && (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Clock size={16} className="text-gray-500" />
              Existing Production Plans ({poData.productionPlans.length})
              {selectedPlans.length > 0 && (
                <span className="text-blue-600 text-xs font-normal">
                  ({selectedPlans.length} selected)
                </span>
              )}
            </h2>
            
            {/* Bulk Action Buttons */}
            {selectedPlans.length > 0 && (
              <div className="flex items-center gap-2">
                {/* Resume All - only show if any selected plan is On Hold */}
                {poData.productionPlans.some(p => selectedPlans.includes(p._id) && p.status === 'On Hold') && (
                  <button
                    onClick={() => handleBulkStatusChange('Planned')}
                    disabled={bulkActionLoading}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-300 rounded-md hover:bg-green-100 transition-colors disabled:opacity-50"
                  >
                    <PlayCircle size={14} />
                    Resume All
                  </button>
                )}
                
                {/* Hold All - only show if any selected plan is Planned/In Progress */}
                {poData.productionPlans.some(p => selectedPlans.includes(p._id) && (p.status === 'Planned' || p.status === 'In Progress')) && (
                  <button
                    onClick={() => handleBulkStatusChange('On Hold')}
                    disabled={bulkActionLoading}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors disabled:opacity-50"
                  >
                    <PauseCircle size={14} />
                    Hold All
                  </button>
                )}
                
                {/* Cancel All */}
                <button
                  onClick={() => handleBulkStatusChange('Cancelled')}
                  disabled={bulkActionLoading}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-300 rounded-md hover:bg-red-100 transition-colors disabled:opacity-50"
                >
                  <Ban size={14} />
                  Cancel All
                </button>
                
                {bulkActionLoading && (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600"></div>
                )}
              </div>
            )}
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedPlans.length > 0 &&
                        selectedPlans.length === poData.productionPlans.filter(
                          p => p.status !== 'Completed'
                        ).length
                      }
                      onChange={toggleSelectAll}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                      title="Select all actionable plans"
                    />
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-600">Prod. ID</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-600">Qty</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-600">Start Date</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-600">End Date</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-600">Job Work</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-600">Status</th>
                  <th className="px-3 py-2 text-center font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {poData.productionPlans.map((plan) => (
                  <tr 
                    key={plan._id} 
                    className={`border-b border-gray-100 hover:bg-gray-50 ${selectedPlans.includes(plan._id) ? 'bg-blue-50' : ''}`}
                  >
                    <td className="px-2 py-2 text-center">
                      {plan.status !== 'Completed' ? (
                        <input
                          type="checkbox"
                          checked={selectedPlans.includes(plan._id)}
                          onChange={() => togglePlanSelection(plan._id)}
                          className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                        />
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <a
                        href={`/production-details/${plan._id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        #{plan.productionId}
                        <SquareArrowOutUpRight size={10} />
                      </a>
                    </td>
                    <td className="px-3 py-2 font-medium">{plan.productionQty}</td>
                    <td className="px-3 py-2">{plan.startDate ? formatDateOnly(plan.startDate) : '-'}</td>
                    <td className="px-3 py-2">{plan.endDate ? formatDateOnly(plan.endDate) : '-'}</td>
                    <td className="px-3 py-2">
                      {(() => {
                        const jobStatus = jobWorkStatusMap[plan._id];
                        if (!jobStatus) {
                          return <span className="text-gray-400 text-[10px]">Loading...</span>;
                        }
                        const statusColor = jobStatus.jobWorkStatus === 'Inhouse' 
                          ? 'bg-blue-50 text-blue-700 border-blue-200' 
                          : jobStatus.jobWorkStatus === 'Vendor' 
                            ? 'bg-purple-50 text-purple-700 border-purple-200' 
                            : 'bg-gray-50 text-gray-600 border-gray-200';
                        return (
                          <span className={`px-2 py-0.5 text-[10px] rounded font-medium border ${statusColor}`}
                            title={jobStatus.hasJobOrder ? `Job Order: ${jobStatus.jobOrderNo}` : 'No job order created'}>
                            {jobStatus.jobWorkStatus}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 text-[10px] rounded font-medium ${getProdStatusStyles(plan.status)}`}>
                        {plan.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {/* Buttons for Planned/In Progress status */}
                      {(plan.status === 'Planned' || plan.status === 'In Progress') && (
                        <div className="flex items-center justify-center gap-2">
                          {/* Hold Button - Only show if no job order exists */}
                          {(!jobWorkStatusMap[plan._id]?.hasJobOrder) && (
                            <button
                              onClick={() => handleStatusChange(plan._id, plan.productionId, 'On Hold', plan.status)}
                              disabled={statusChangeLoading[plan._id]}
                              className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded hover:bg-amber-100 transition-colors disabled:opacity-50"
                              title="Put this production on hold"
                            >
                              <PauseCircle size={12} />
                              Hold
                            </button>
                          )}
                          
                          {/* Cancel Button - Always shown for active statuses */}
                          <button
                            onClick={() => handleStatusChange(plan._id, plan.productionId, 'Cancelled', plan.status)}
                            disabled={statusChangeLoading[plan._id]}
                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-red-700 bg-red-50 border border-red-300 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                            title="Cancel this production"
                          >
                            <Ban size={12} />
                            Cancel
                          </button>
                        </div>
                      )}
                      
                      {/* Buttons for On Hold status */}
                      {plan.status === 'On Hold' && (
                        <div className="flex items-center gap-2">
                          {/* Resume Button */}
                          <button
                            onClick={() => handleStatusChange(plan._id, plan.productionId, 'Planned', plan.status)}
                            disabled={statusChangeLoading[plan._id]}
                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-green-700 bg-green-50 border border-green-300 rounded hover:bg-green-100 transition-colors disabled:opacity-50"
                            title="Resume this production"
                          >
                            <PlayCircle size={12} />
                            Resume
                          </button>
                          
                          {/* Cancel Button */}
                          <button
                            onClick={() => handleStatusChange(plan._id, plan.productionId, 'Cancelled', plan.status)}
                            disabled={statusChangeLoading[plan._id]}
                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-red-700 bg-red-50 border border-red-300 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                            title="Cancel this production"
                          >
                            <Ban size={12} />
                            Cancel
                          </button>
                          
                          {plan.holdReason && (
                            <span className="text-gray-500 text-[10px]" title={`Hold Reason: ${plan.holdReason}`}>
                              <AlertTriangle size={12} className="text-amber-500" />
                            </span>
                          )}
                        </div>
                      )}
                      {/* Buttons for Cancelled status - allow Resume */}
                      {plan.status === 'Cancelled' && (
                        <div className="flex items-center gap-2">
                          {/* Resume Button */}
                          <button
                            onClick={() => handleStatusChange(plan._id, plan.productionId, 'Planned', plan.status)}
                            disabled={statusChangeLoading[plan._id]}
                            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-green-700 bg-green-50 border border-green-300 rounded hover:bg-green-100 transition-colors disabled:opacity-50"
                            title="Resume this cancelled production"
                          >
                            <PlayCircle size={12} />
                            Resume
                          </button>
                          
                          {plan.cancelledReason && (
                            <span className="text-gray-500 text-[10px]" title={`Cancel Reason: ${plan.cancelledReason}`}>
                              <AlertTriangle size={12} className="text-red-500" />
                            </span>
                          )}
                        </div>
                      )}
                      {plan.status === 'Completed' && (
                        <span className="text-green-600 text-[10px]">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ComponentsTable
        fgItem={itemData}
        isLoading={isLoading.poData || isLoading.itemData}
        error={error}
        productionQty={productionQty}
      />

      <ToastContainer />
    </div>
  );
}

export default ProductionPlanning;
