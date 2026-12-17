import React, { useState, useEffect } from "react";
import { HiOutlineX } from "react-icons/hi";
import { toast } from "react-toastify";
import axios from "axios";
import { TableNoData } from "../Universal/TableLoader";
import TrimText from "../Universal/TrimText";
import { v4 as uuidv4 } from "uuid";
import MaterialInwardPDF from "./MaterialInwardPDF";
import { useTheme } from "../../context/ThemeContext";
import Swal from "sweetalert2";

const MaterialInwardModal = ({ onClose, inwardData = null }) => {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  const isEditMode = !!inwardData;
  const [grnType, setGrnType] = useState(inwardData?.grnType || "Purchase");
  const [invoiceNo, setInvoiceNo] = useState(inwardData?.invoiceNo || "");
  const [invoiceDate, setInvoiceDate] = useState(inwardData?.invoiceDate || "");
  const [supplier, setSupplier] = useState(
    inwardData?.supplier || {
      vendorId: "",
      companyName: "",
      address: "",
      gstin: "",
      state: "",
      stateCode: "",
      internalId: "",
    }
  );
  const [poNumber, setPoNumber] = useState(inwardData?.poNumber || "");
  const [poStatus, setPoStatus] = useState(inwardData?.poStatus || "Open");
  const [items, setItems] = useState(inwardData?.items || []);
  const [rmData, setRmData] = useState(inwardData?.consumedRawMaterials || []);
  const [grnNo, setGrnNo] = useState(inwardData?.grnNo || "");
  const [vendors, setVendors] = useState([]);
  const [transportVendors, setTransportVendors] = useState([]);
  const [selectedTransport, setSelectedTransport] = useState(inwardData?.transport || "");
  const [orders, setOrders] = useState({ purchaseOrderPlannings: [], jobOrders: [] });
  const [materialInwards, setMaterialInwards] = useState([]);
  const [returnChallans, setReturnChallans] = useState([]); // For Challan GRN type
  const [selectedChallan, setSelectedChallan] = useState(null); // Selected return challan
  const isQuantityLocked = poStatus === "Closed" || poStatus === "Cancelled";

  // Fetch vendors and orders
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch MaterialInward records to check PO statuses
        const inwardResponse = await axios.get(`${backendUrl}/api/material-inward`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const allMaterialInwards = inwardResponse.data || [];
        setMaterialInwards(allMaterialInwards);

        // Create a map of PO numbers to their MaterialInward records
        const poInwardMap = new Map();
        allMaterialInwards.forEach((inward) => {
          const poNum = inward.poNumber;
          const grnType = inward.grnType;
          const key = `${grnType}_${poNum}`;
          if (!poInwardMap.has(key)) {
            poInwardMap.set(key, []);
          }
          poInwardMap.get(key).push(inward);
        });

        // Hide only when a PO/JO is explicitly terminally closed, not just because one GRN was completed.
        const hasTerminalClose = (poNumber, grnType) => {
          const key = `${grnType}_${poNumber}`;
          const inwardRecords = poInwardMap.get(key) || [];
          return inwardRecords.some(
            (inward) =>
              inward.poStatus === "Closed" ||
              inward.poStatus === "Cancelled" ||
              inward.poStatus === "Short Closed"
          );
        };

        const response = await axios.get(`${backendUrl}/api/material-inward/orders/material`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const { purchaseOrderPlannings, jobOrders } = response.data;

        // Keep orders that still have pending items unless they were explicitly short closed/closed/cancelled.
        const filteredPOs = purchaseOrderPlannings.filter((po) => {
          const hasPendingItems = (po.items || []).some(
            (item) => (item.pendingQty || 0) > 0 || (item.pendingStock || 0) > 0
          );
          return hasPendingItems && !hasTerminalClose(po.purchaseOrderNo, "Purchase");
        });

        const filteredJOs = jobOrders.filter((jo) => {
          const hasPendingItems = (jo.items || []).some(
            (item) => (item.pendingQty || 0) > 0
          );
          return hasPendingItems && !hasTerminalClose(jo.jobOrderNo, "Job Work");
        });

        // Extract unique vendors from filtered orders only
        const vendorMap = new Map();
        filteredPOs.forEach((po) => {
          if (po.vendor) {
            const vendorKey = po.vendor._id || po.vendor.vendorName || uuidv4();
            const vendor = {
              vendorId: po.vendor._id || null,
              companyName: po.vendor.vendorName || "Unknown Vendor",
              address: po.vendor.address || "",
              gstin: po.vendor.gstin || "",
              state: po.vendor.state || "",
              stateCode: po.vendor.stateCode || "",
              internalId: vendorKey,
            };
            vendorMap.set(vendorKey, vendor);
          }
        });
        filteredJOs.forEach((jo) => {
          if (jo.vendor) {
            const vendorKey = jo.vendor.vendorId?._id || jo.vendor._id || jo.vendor.companyName || uuidv4();
            const existingVendor = vendorMap.get(vendorKey);
            const vendor = {
              vendorId: jo.vendor.vendorId?._id || null,
              companyName: jo.vendor.companyName || jo.vendor.vendorName || "Unknown Vendor",
              address: jo.vendor.address || "",
              gstin: jo.vendor.gstin || "",
              state: jo.vendor.state || "",
              stateCode: jo.vendor.stateCode || "",
              internalId: vendorKey,
            };
            // Merge vendor data, prioritizing job order's companyName if available
            if (existingVendor) {
              vendorMap.set(vendorKey, {
                ...existingVendor,
                companyName: vendor.companyName !== "Unknown Vendor" ? vendor.companyName : existingVendor.companyName,
                address: vendor.address || existingVendor.address,
                gstin: vendor.gstin || existingVendor.gstin,
                state: vendor.state || existingVendor.state,
                stateCode: vendor.stateCode || existingVendor.stateCode,
              });
            } else {
              vendorMap.set(vendorKey, vendor);
            }
          }
        });
        const vendorList = Array.from(vendorMap.values());
        // Sort vendors alphabetically by companyName
        vendorList.sort((a, b) => {
          const nameA = (a.companyName || "").toLowerCase();
          const nameB = (b.companyName || "").toLowerCase();
          return nameA.localeCompare(nameB);
        });
        setVendors(vendorList);
        setOrders({ purchaseOrderPlannings: filteredPOs, jobOrders: filteredJOs });
        console.log('Vendors:', vendorList);
        console.log('Orders:', { purchaseOrderPlannings: filteredPOs, jobOrders: filteredJOs });
        
        // Fetch transport vendors
        const transportResponse = await axios.get(`${backendUrl}/api/vendors`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const transportVendorsList = transportResponse.data.filter(
          vendor => vendor.natureOfBusiness && vendor.natureOfBusiness.toLowerCase().includes('transport')
        );
        setTransportVendors(transportVendorsList);
        console.log('Transport Vendors:', transportVendorsList);

        // Fetch pending return challans for Challan GRN type (from both IQC and Stock Reconciliation)
        try {
          // Fetch IQC return challans
          const iqcChallanResponse = await axios.get(`${backendUrl}/api/return-challans/pending/for-inward`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          
          // Fetch Stock Reconciliation return challans
          let srcChallans = [];
          try {
            const srcChallanResponse = await axios.get(`${backendUrl}/api/stock-reconciliation/return-challans/pending/for-inward`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            srcChallans = (srcChallanResponse.data || []).map(challan => ({
              ...challan,
              source: 'StockReconciliation'
            }));
          } catch (srcError) {
            console.log('No stock reconciliation return challans or endpoint not available:', srcError.message);
          }
          
          // Combine both sources and mark the source
          const iqcChallans = (iqcChallanResponse.data || []).map(challan => ({
            ...challan,
            source: 'IQC'
          }));
          
          const allChallans = [...iqcChallans, ...srcChallans];
          setReturnChallans(allChallans);
          console.log('Return Challans (IQC + Stock Reconciliation):', allChallans);
        } catch (challanError) {
          console.error('Failed to fetch return challans:', challanError);
        }
      } catch (error) {
        toast.error(`Failed to fetch orders: ${error.message}`);
      }
    };
    if (!isEditMode) {
      fetchData();
    } else {
      // In edit mode, still fetch transport vendors
      const fetchTransportVendors = async () => {
        try {
          const transportResponse = await axios.get(`${backendUrl}/api/vendors`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const transportVendorsList = transportResponse.data.filter(
            vendor => vendor.natureOfBusiness && vendor.natureOfBusiness.toLowerCase().includes('transport')
          );
          setTransportVendors(transportVendorsList);
        } catch (error) {
          console.error('Failed to fetch transport vendors:', error);
        }
      };
      fetchTransportVendors();
    }
  }, [backendUrl, token, isEditMode]);

  const getStockPerPurchaseUnit = (item = {}) => {
    const balanceQty = Number(item.balanceQty) || 0;
    const balanceStock = Number(item.balanceStock) || 0;
    if (balanceQty > 0 && balanceStock > 0) {
      return balanceStock / balanceQty;
    }

    const packagingQuantity = Number(item.packagingQuantity) || 0;
    const suggestedMipStock = Number(item.suggestedMipStock) || 0;
    if (packagingQuantity > 0 && suggestedMipStock > 0) {
      return suggestedMipStock / packagingQuantity;
    }

    const baseQuantity = Number(item.baseQuantity) || 0;
    const conversionQty = Number(item.conversionQty) || 0;
    if (baseQuantity > 0 && conversionQty > 0) {
      return conversionQty / baseQuantity;
    }

    return 1;
  };

  // Calculate stock quantity for Purchase GRN (from purchase UOM to stock UOM)
  const calculateStockQty = (qty, item = {}) => {
    return (Number(qty) || 0) * getStockPerPurchaseUnit(item);
  };

  // Calculate consumed raw materials for Job Work GRN
  const calculateConsumedRMs = (sfgItems, useBalanceQty = false) => {
    const rmMap = new Map();

    sfgItems.forEach((item) => {
      if (item.type === "SFG") {
        const sfgQty = useBalanceQty ? item.balanceQty : item.receiveQty;
        if (sfgQty > 0) {
          (item.components || []).forEach((component) => {
            if (component.consumed.type === "RM") {
              const rm = component.consumed;
              const rmQty = parseFloat(component.quantity) * sfgQty;
              const existing = rmMap.get(rm.SKU_Code);

              if (existing) {
                rmMap.set(rm.SKU_Code, {
                  ...existing,
                  qty: (parseFloat(existing.qty) + rmQty).toFixed(4),
                });
              } else {
                rmMap.set(rm.SKU_Code, {
                  itemId: rm.itemId,
                  SKU_Code: rm.SKU_Code,
                  itemName: rm.itemName,
                  description: rm.description || "",
                  hsnSac: rm.hsnSac || "",
                  type: rm.type,
                  uom: rm.uom || "",
                  qty: rmQty.toFixed(4),
                });
              }
            }
          });
        }
      }
    });

    return Array.from(rmMap.values());
  };

  // Fetch items when PO Number changes or in edit mode
  // Note: For Challan GRN type, items are set directly when challan is selected, so skip this useEffect
useEffect(() => {
  // Skip for Challan type - items are populated when challan is selected
  if (grnType === "Challan") {
    return;
  }
  
  if (isEditMode) {
    const updatedItems = inwardData.items.map((item) => ({
      ...item,
      receiveQty: item.receiveQty || 0,
      pendingQty: item.pendingQty, // Use pendingQty from MaterialInward
      originalPendingQty: item.pendingQty, // Store original pendingQty
      ...(grnType === "Purchase" && {
        baseQuantity: item.baseQuantity || 1,
        conversionQty: item.conversionQty || 1,
        conversionUom: item.conversionUom || "",
        balanceStock: item.balanceStock || calculateStockQty(item.balanceQty, item),
        receiveStock: item.receiveStock || calculateStockQty(item.receiveQty || 0, item),
        pendingStock: item.pendingStock || calculateStockQty(item.pendingQty, item),
        originalPendingStock: item.pendingStock || calculateStockQty(item.pendingQty, item),
        lastPurchaseRate: item.lastPurchaseRate || 0,
        gstPercentage: item.gstPercentage || 0,
        totalPrice: item.totalPrice || 0,
      }),
    }));
    setItems(updatedItems);
    if (grnType === "Job Work") {
      setRmData(
        calculateConsumedRMs(updatedItems, poStatus === "Short Closed")
      );
    }
  } else if (poNumber) {
    const selectedOrder =
      grnType === "Purchase"
        ? orders.purchaseOrderPlannings.find((order) => order.purchaseOrderNo === poNumber)
        : orders.jobOrders.find((order) => order.jobOrderNo === poNumber);
    if (selectedOrder && selectedOrder.items) {
      const updatedItems = selectedOrder.items.map((item) => ({
        SKU_Code: item.SKU_Code || item.itemCode,
        itemName: item.itemName,
        description: item.description || "",
        hsnSac: item.hsnSac || "",
        type: item.type || (grnType === "Purchase" ? "RM" : "SFG"),
        uom: item.uom,
        ...(grnType === "Purchase" && {
          packagingQuantity: item.quantity,
          baseQuantity: item.baseQuantity || 1,
          conversionQty: item.conversionQty || 1,
          conversionUom: item.conversionUom || "",
          balanceStock: item.suggestedMipStock || calculateStockQty(item.quantity, item),
          receiveStock: 0,
          pendingStock: item.pendingStock || (item.suggestedMipStock || 0),
          originalPendingStock: item.pendingStock || (item.suggestedMipStock || 0), // Store original pending stock
          suggestedMipStock: item.suggestedMipStock || 0,
          lastPurchaseRate: item.lastPurchaseRate || 0,
          gstPercentage: item.gstPercentage || 0,
          totalPrice: item.totalPrice || 0,
        }),
        balanceQty: grnType === "Job Work" ? item.originalQty : item.quantity, // Use originalQty for Job Work
        receiveQty: 0, // Always start with 0, will be updated based on status
        pendingQty: item.pendingQty, // Use pendingQty from API
        originalPendingQty: item.pendingQty, // Store original pendingQty
        components: item.components || [],
        itemId: item.itemId,
      }));
      setItems(updatedItems);
      if (grnType === "Job Work") {
        setRmData(
          calculateConsumedRMs(updatedItems, poStatus === "Short Closed")
        );
      }
    } else {
      setItems([]);
      setRmData([]);
    }
  } else {
    setItems([]);
    setRmData([]);
  }
}, [poNumber, isEditMode, inwardData, grnType, poStatus, orders]);

  // Recalculate RM data for Job Work
  useEffect(() => {
    if (grnType === "Job Work" && poNumber !== "") {
      setRmData(calculateConsumedRMs(items, poStatus === "Short Closed"));
    }
  }, [items, grnType, poNumber, poStatus]);

  // Handle Receive Purchase Qty change for Purchase GRN
  const handleReceivePurchaseQtyChange = (index, value) => {
    if (isQuantityLocked) {
      toast.error(
        "Cannot modify receive quantity when PO Status is Closed/Cancelled."
      );
      return;
    }
    const updatedItems = [...items];
    const item = updatedItems[index];
    const receiveQty = parseFloat(value) || 0;

    // Calculate receiveStock from receiveQty (convert purchase UOM to stock UOM)
    const receiveStock = calculateStockQty(receiveQty, item);

    // Allow over-receipt and stop pending at zero once the PO quantity is covered.
    const pendingQty = Math.max(
      0,
      receiveQty === 0 ? item.originalPendingQty : item.originalPendingQty - receiveQty
    );
    
    // Calculate pendingStock from pendingQty
    const pendingStock = Math.max(0, (Number(item.originalPendingStock) || 0) - receiveStock);

    updatedItems[index] = {
      ...item,
      receiveStock,
      receiveQty,
      pendingStock,
      pendingQty,
    };
    setItems(updatedItems);
  };

  // Handle Receive Qty change for Job Work GRN
  const handleReceiveQtyChange = (index, value) => {
    if (isQuantityLocked) {
      toast.error(
        "Cannot modify receive quantity when PO Status is Closed/Cancelled."
      );
      return;
    }
    const updatedItems = [...items];
    const item = updatedItems[index];
    const receiveQty = parseFloat(value) || 0;

    if (receiveQty > item.originalPendingQty) {
      toast.error(`Receive Quantity cannot be greater than Pending Qty (${item.originalPendingQty}).`);
      return;
    }

    updatedItems[index] = {
      ...item,
      receiveQty,
      pendingQty: receiveQty === 0 ? item.originalPendingQty : item.originalPendingQty - receiveQty,
    };
    setItems(updatedItems);
  };

  // Handle Receive Rejected Qty change for Challan GRN (replacement from vendor)
  // Note: Only rejected items can be inwarded for replacement, not damaged/scrap items
  const handleChallanReceiveRejectedQtyChange = (index, value) => {
    const updatedItems = [...items];
    const item = updatedItems[index];
    const receiveRejectedQty = parseFloat(value) || 0;
    const maxRejectedQty = item.rejectedQty || 0;

    if (receiveRejectedQty > maxRejectedQty) {
      toast.error(`Receive Rejected Qty cannot exceed ${maxRejectedQty.toFixed(3)}.`);
      return;
    }

    // Total qty is just the rejected qty now (no damaged qty for inward)
    const totalReceiveQty = receiveRejectedQty;
    const totalPendingQty = item.rejectedQty || 0;

    updatedItems[index] = {
      ...item,
      receiveRejectedQty,
      receiveQty: totalReceiveQty,
      pendingQty: totalPendingQty - totalReceiveQty,
    };
    setItems(updatedItems);
  };

  // Handle Receive Damaged Qty change for Challan GRN (replacement from vendor)
  const handleChallanReceiveDamagedQtyChange = (index, value) => {
    const updatedItems = [...items];
    const item = updatedItems[index];
    const receiveDamagedQty = parseFloat(value) || 0;
    const maxDamagedQty = item.damagedQty || 0;

    if (receiveDamagedQty > maxDamagedQty) {
      toast.error(`Receive Damaged Qty cannot exceed ${maxDamagedQty.toFixed(3)}.`);
      return;
    }

    const receiveRejectedQty = item.receiveRejectedQty || 0;
    const totalReceiveQty = receiveRejectedQty + receiveDamagedQty;
    const totalPendingQty = (item.rejectedQty || 0) + (item.damagedQty || 0);

    updatedItems[index] = {
      ...item,
      receiveDamagedQty,
      receiveQty: totalReceiveQty,
      pendingQty: totalPendingQty - totalReceiveQty,
    };
    setItems(updatedItems);
  };

  // Handle PO Status change
  const handlePoStatusChange = (value) => {
    setPoStatus(value);
    if (value === "Closed" || value === "Cancelled") {
      const updatedItems = items.map((item) => ({
        ...item,
        receiveQty: 0,
        pendingQty: item.originalPendingQty,
        ...(grnType === "Purchase" && {
          receiveStock: 0,
          pendingStock: item.originalPendingStock || 0,
        }),
      }));
      setItems(updatedItems);
    } else if (poStatus === "Closed" || poStatus === "Cancelled") {
      const updatedItems = items.map((item) => ({
        ...item,
        receiveQty: 0,
        pendingQty: item.originalPendingQty,
        ...(grnType === "Purchase" && {
          receiveStock: 0,
          pendingStock: item.originalPendingStock || 0,
        }),
      }));
      setItems(updatedItems);
    }
  };

  // Handle form submission
const handleSubmit = async (e) => {
  e.preventDefault();
  
  // For Challan GRN type, check selectedChallan instead of poNumber
  const hasValidPO = grnType === "Challan" ? !!selectedChallan : !!poNumber;
  
  if (
    items.length === 0 ||
    !hasValidPO ||
    !invoiceNo ||
    !invoiceDate
  ) {
    toast.error(
      "Please fill all required fields and select at least one item."
    );
    return;
  }

  const isTerminalClose = poStatus === "Closed" || poStatus === "Cancelled";

  if (!isTerminalClose) {
    const hasValidItems = items.some((item) => (item.receiveQty || 0) > 0);
    if (!hasValidItems) {
      toast.error(`At least one item must have a non-zero receive quantity.`);
      return;
    }
  }

  const exceededPurchaseItems =
    grnType === "Purchase"
      ? items.filter(
          (item) =>
            Number(item.receiveQty || 0) > Number(item.originalPendingQty || 0)
        )
      : [];

  if (exceededPurchaseItems.length > 0) {
    const result = await Swal.fire({
      title: "Exceeded Inward Qty",
      html: `You are inwarding more than pending qty for <strong>${exceededPurchaseItems.length}</strong> item(s).<br/>Do you want to continue?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Continue",
      cancelButtonText: "Cancel",
      reverseButtons: true,
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#d33",
    });

    if (!result.isConfirmed) {
      return;
    }
  }

  const payload = {
    ...(isEditMode && { grnNo }), // Only include grnNo when editing
    grnType,
    invoiceNo,
    invoiceDate,
    supplier: {
      vendorId: supplier.vendorId || null,
      companyName: supplier.companyName,
      address: supplier.address,
      gstin: supplier.gstin,
      state: supplier.state,
      stateCode: supplier.stateCode,
    },
    poNumber,
    poStatus,
    transport: selectedTransport,
    ...(grnType === "Challan" && selectedChallan && { returnChallanId: selectedChallan._id }),
    items:
      isTerminalClose
        ? items.map((item) => ({
            itemId: item.itemId,
            SKU_Code: item.SKU_Code,
            itemName: item.itemName,
            description: item.description || "",
            hsnSac: item.hsnSac || "",
            type: item.type,
            uom: item.uom,
            ...(grnType === "Purchase" && {
              packagingQuantity: item.packagingQuantity,
              balanceStock: item.balanceStock,
              receiveStock: item.receiveStock, // Use calculated receiveStock
              pendingStock: item.pendingStock, // Use calculated pendingStock
              conversionUom: item.conversionUom,
              conversionQty: item.conversionQty,
              baseQuantity: item.baseQuantity,
              lastPurchaseRate: item.lastPurchaseRate || 0,
              gstPercentage: item.gstPercentage || 0,
              totalPrice: item.totalPrice || 0,
            }),
            originalQty: item.balanceQty, // Include originalQty
            balanceQty: item.balanceQty,
            receiveQty: item.receiveQty, // Use updated receiveQty
            pendingQty: item.pendingQty, // Use updated pendingQty
            components: item.components || [],
          }))
        : items
            .filter((item) => (item.receiveQty || 0) > 0)
            .map((item) => ({
              itemId: item.itemId,
              SKU_Code: item.SKU_Code,
              itemName: item.itemName,
              description: item.description || "",
              hsnSac: item.hsnSac || "",
              type: item.type,
              uom: item.uom,
              ...(grnType === "Purchase" && {
                packagingQuantity: item.packagingQuantity,
                balanceStock: item.balanceStock,
                receiveStock: item.receiveStock,
                pendingStock: item.pendingStock,
                conversionUom: item.conversionUom,
                conversionQty: item.conversionQty,
                baseQuantity: item.baseQuantity,
                lastPurchaseRate: item.lastPurchaseRate || 0,
                gstPercentage: item.gstPercentage || 0,
                totalPrice: item.totalPrice || 0,
              }),
              ...(grnType === "Challan" && {
                receiveRejectedQty: item.receiveRejectedQty || 0,
                receiveDamagedQty: item.receiveDamagedQty || 0,
                rejectedQty: item.rejectedQty || 0,
                damagedQty: item.damagedQty || 0,
              }),
              originalQty: item.balanceQty, // Include originalQty
              balanceQty: item.balanceQty,
              receiveQty: item.receiveQty,
              pendingQty: item.pendingQty,
              components: item.components || [],
            })),
    consumedRawMaterials:
      grnType === "Job Work" ? calculateConsumedRMs(items, poStatus === "Short Closed") : [],
  };

  try {
    let response;
    if (isEditMode) {
      response = await axios.patch(
        `${backendUrl}/api/material-inward/${inwardData._id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(
        grnNo
          ? `Material Inward ${grnNo} updated successfully!`
          : `PO ${poNumber} updated successfully without GRN generation!`
      );
    } else {
      response = await axios.post(`${backendUrl}/api/material-inward`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const generatedGRNNo = response.data.materialInward?.grnNo || grnNo;
      setGrnNo(generatedGRNNo); // Update the local state with the generated GRN
      if (generatedGRNNo) {
        toast.success(`Material Inward ${generatedGRNNo} created successfully!`);
      } else {
        toast.success(`PO ${poNumber} ${poStatus.toLowerCase()} successfully without GRN generation!`);
      }
    }

    try {
      const finalGRNNo = response.data.materialInward?.grnNo || grnNo;
      if (finalGRNNo) {
        const pdfBlob = await MaterialInwardPDF.generatePDFBlob({
          ...payload,
          grnNo: finalGRNNo,
          receivedAt: response.data.materialInward?.receivedAt,
          transport: response.data.materialInward?.transport || payload.transport
        });
        const url = window.URL.createObjectURL(pdfBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `MaterialInward_${finalGRNNo}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (pdfError) {
      console.error("PDF generation failed:", pdfError);
      toast.error("Failed to generate PDF, but Material Inward was saved successfully.");
    }
    
    // Close modal after successful creation/update
    handleClose();
  } catch (error) {
    toast.error(
      `Failed to ${isEditMode ? "update" : "save"} Material Inward: ${
        error.response?.data?.message || error.message
      }`
    );
  }
};

  // Handle modal close
  const handleClose = () => {
    setGrnType("Purchase");
    setInvoiceNo("");
    setInvoiceDate("");
    setSupplier({
      vendorId: "",
      companyName: "",
      address: "",
      gstin: "",
      state: "",
      stateCode: "",
      internalId: "",
    });
    setPoNumber("");
    setPoStatus("Open");
    setItems([]);
    setRmData([]);
    setSelectedTransport("");
    setSelectedChallan(null);
    onClose();
  };

  // Helper function to extract numeric part from PO number for sorting
  const extractNumericPart = (poNumber) => {
    if (!poNumber) return 0;
    // Extract the last numeric part (e.g., "PO/IS/037" -> 37)
    const match = poNumber.match(/(\d+)$/);
    return match ? parseInt(match[1], 10) : 0;
  };

  // Filter and sort orders based on GRN type and supplier
  const filteredOrders = supplier.internalId
    ? grnType === "Purchase"
      ? orders.purchaseOrderPlannings
          .filter((po) => {
            const vendorKey = po.vendor?._id || po.vendor?.vendorName;
            return vendorKey === supplier.internalId || po.vendor?.vendorName === supplier.companyName;
          })
          .map((po) => ({ poNo: po.purchaseOrderNo, type: "Purchase" }))
          .sort((a, b) => {
            // Sort by numeric part of PO number
            const numA = extractNumericPart(a.poNo);
            const numB = extractNumericPart(b.poNo);
            return numA - numB;
          })
      : orders.jobOrders
          .filter((jo) => {
            const vendorKey = jo.vendor?.vendorId?._id || jo.vendor?._id || jo.vendor?.companyName;
            return vendorKey === supplier.internalId || jo.vendor?.companyName === supplier.companyName;
          })
          .map((jo) => ({ joNo: jo.jobOrderNo, type: "Job Work" }))
          .sort((a, b) => {
            // Sort by numeric part of JO number
            const numA = extractNumericPart(a.joNo);
            const numB = extractNumericPart(b.joNo);
            return numA - numB;
          })
    : [];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div
        className="bg-slate-100 rounded-md p-6 max-h-[90vh] overflow-y-auto w-full max-w-7xl"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg font-semibold text-gray-700">
            {isEditMode ? "Edit Material Inward" : "Create Material Inward"}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-600 hover:text-gray-700 cursor-pointer -translate-y-2"
          >
            <HiOutlineX size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-8 gap-2 py-1 mb-4">
            <div>
              <label className="block text-xs font-medium text-gray-600">
                GRN No.
              </label>
              <input
                type="text"
                value={grnNo || (isEditMode ? "" : "Auto-generated")}
                readOnly
                placeholder={isEditMode ? "" : "Auto-generated"}
                className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">
                GRN Type
              </label>
              <select
                value={grnType}
                onChange={(e) => {
                  setGrnType(e.target.value);
                  setPoNumber("");
                  setItems([]);
                  setRmData([]);
                  setSelectedChallan(null);
                  setSupplier({
                    vendorId: "",
                    companyName: "",
                    address: "",
                    gstin: "",
                    state: "",
                    stateCode: "",
                    internalId: "",
                  });
                  if (
                    poStatus === "Short Closed" &&
                    e.target.value !== "Job Work"
                  ) {
                    setPoStatus("Open");
                  }
                  // For Challan type, set default PO status
                  if (e.target.value === "Challan") {
                    setPoStatus("Open");
                  }
                }}
                className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                disabled={isEditMode}
              >
                <option value="Purchase">Purchase</option>
                <option value="Job Work">Job Work</option>
                <option value="Challan">Challan (Return Replacement)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">
                Invoice No.
              </label>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">
                Invoice Date
              </label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                required
              />
            </div>
           
            <div>
              <label className="block text-xs font-medium text-gray-600">
                {grnType === "Challan" ? "Return Challan" : "Supplier"}
              </label>
              {isEditMode ? (
                <input
                  type="text"
                  value={grnType === "Challan" ? selectedChallan?.challanNo || "" : supplier.companyName}
                  readOnly
                  className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                />
              ) : grnType === "Challan" ? (
                <select
                  value={selectedChallan?._id || ""}
                  onChange={(e) => {
                    const challan = returnChallans.find(
                      (c) => c._id === e.target.value
                    );
                    setSelectedChallan(challan || null);
                    if (challan) {
                      setSupplier({
                        vendorId: challan.vendor?.vendorId || null,
                        companyName: challan.vendor?.companyName || "",
                        address: challan.vendor?.address || "",
                        gstin: challan.vendor?.gstin || "",
                        state: challan.vendor?.state || "",
                        stateCode: challan.vendor?.stateCode || "",
                        internalId: challan.vendor?.vendorId || "",
                      });
                      setPoNumber(challan.poNumber || challan.challanNo || "");
                      // Populate items from challan
                      const challanItems = (challan.items || []).map((item) => {
                        const totalReturnQty = (item.rejectedQty || 0) + (item.damagedQty || 0);
                        const pendingReplace = item.pendingReplaceQty || totalReturnQty;
                        return {
                          itemId: item.itemId,
                          SKU_Code: item.SKU_Code,
                          itemName: item.itemName,
                          description: item.description || "",
                          hsnSac: item.hsnSac || "",
                          type: item.type,
                          uom: item.uom,
                          stockUom: item.stockUom || "Nos",
                          pendingReplaceQty: pendingReplace,
                          balanceQty: pendingReplace,
                          receiveQty: 0,
                          receiveRejectedQty: 0,
                          receiveDamagedQty: 0,
                          pendingQty: pendingReplace,
                          originalPendingQty: pendingReplace,
                          rejectedQty: item.rejectedQty || 0,
                          damagedQty: item.damagedQty || 0,
                          rejectionReason: item.rejectionReason,
                        };
                      });
                      setItems(challanItems);
                    } else {
                      setSupplier({
                        vendorId: "",
                        companyName: "",
                        address: "",
                        gstin: "",
                        state: "",
                        stateCode: "",
                        internalId: "",
                      });
                      setPoNumber("");
                      setItems([]);
                    }
                  }}
                  className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                  required
                >
                  <option value="">Select Return Challan</option>
                  {returnChallans.map((challan) => (
                    <option key={challan._id} value={challan._id}>
                      [{challan.source === 'StockReconciliation' ? 'SRC' : 'IQC'}] {challan.challanNo} - {challan.vendor?.companyName} ({challan.items?.length || 0} items)
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={supplier.internalId || ""}
                  onChange={(e) => {
                    const selectedVendor = vendors.find(
                      (v) => v.internalId === e.target.value
                    );
                    setSupplier({
                      vendorId: selectedVendor?.vendorId || null,
                      companyName: selectedVendor?.companyName || "",
                      address: selectedVendor?.address || "",
                      gstin: selectedVendor?.gstin || "",
                      state: selectedVendor?.state || "",
                      stateCode: selectedVendor?.stateCode || "",
                      internalId: selectedVendor?.internalId || "",
                    });
                    setPoNumber("");
                    setItems([]);
                    setRmData([]);
                  }}
                  className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                  required
                >
                  <option value="">Select Supplier</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.internalId} value={vendor.internalId}>
                      {vendor.companyName}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">
                {grnType === "Challan" ? "Original PO/GRN" : "PO Number"}
              </label>
              {isEditMode || grnType === "Challan" ? (
                <input
                  type="text"
                  value={poNumber}
                  readOnly
                  className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                  placeholder={grnType === "Challan" ? "Auto-filled from challan" : ""}
                />
              ) : (
                <select
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
                  required
                  disabled={!supplier.internalId}
                >
                  <option value="">Select PO</option>
                  {filteredOrders.map((po) => (
                    <option key={po.poNo || po.joNo} value={po.poNo || po.joNo}>
                      {po.poNo || po.joNo}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">
                Transport
              </label>
              <select
                value={selectedTransport}
                onChange={(e) => setSelectedTransport(e.target.value)}
                className="w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white"
              >
                <option value="">Select Transport</option>
                {transportVendors.map((vendor) => (
                  <option key={vendor._id} value={vendor._id}>
                    {vendor.vendorName} - {vendor.vendorCode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">
                PO Status
              </label>
              <select
                value={poStatus}
                onChange={(e) => handlePoStatusChange(e.target.value)}
                className={`w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs bg-white ${
                  isEditMode ? "bg-gray-100 cursor-not-allowed" : ""
                }`}
                required
                disabled={isEditMode}
              >
                {isEditMode ? (
                  // When editing: Show Open, Short Closed, Completed
                  <>
                    <option value="Open">Open</option>
                    <option value="Short Closed">Short Closed</option>
                    {/* <option value="Completed">Completed</option> */}
                    <option value="Closed">Closed/Cancelled</option>
                  </>
                ) : (
                  // When creating: Show Open, Completed, Closed/Cancelled
                  <>
                    <option value="Open">Open</option>
                    <option value="Short Closed">Short Closed</option>
                    {/* <option value="Completed">Completed</option> */}
                    <option value="Closed">Closed/Cancelled</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-4">
            <h3 className="text-xs font-semibold text-gray-700 mb-2">Items</h3>
            {items.length > 0 ? (
              <div className="overflow-x-auto rounded-md shadow-sm border border-gray-300">
                <table className="min-w-full table-auto text-xs">
                  <thead className="text-white bg-gray-700">
                    <tr>
                      {[
                        "SKU Code",
                        "Item Name",
                        "Description",
                        "HSN/SAC",
                        "Type",
                        "Uom",
                        ...(grnType === "Purchase" ? ["PckQty"] : []),
                        ...(grnType === "Purchase" ? ["Bal. Stk"] : []),
                        ...(grnType === "Challan" ? ["Rej. Qty", "Reason"] : []),
                        ...(grnType !== "Challan" ? ["Balance Purch. Qty"] : []),
                        ...(grnType === "Challan" ? ["Rcv. Rej."] : [grnType === "Purchase" ? "Rcv. Purch. Qty" : "Rcv. Qty"]),
                        grnType === "Challan" ? "Pending Replace" : "Pen. Purch. Qty",
                        ...(grnType === "Purchase" ? ["Pen. Stk"] : []),
                        ...(grnType === "Purchase" ? ["Rate", "GST %", "Total Price"] : []),
                      ].map((header) => (
                        <th
                          key={header}
                          className="px-2 py-1 text-left font-normal"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr
                        key={item.SKU_Code}
                        className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100"
                      >
                        <td className="px-2 py-1">{item.SKU_Code}</td>
                        <td className="px-2 py-1">
                          <TrimText text={item.itemName} maxLen={30} />
                        </td>
                        <td className="px-2 py-1">
                          <TrimText text={item.description || "-"} maxLen={30} />
                        </td>
                        <td className="px-2 py-1">{item.hsnSac || "-"}</td>
                        <td className="px-2 py-1">{item.type}</td>
                        <td className="px-2 py-1">{item.uom}</td>
                        {grnType === "Purchase" && (
                          <td className="px-2 py-1">{item.packagingQuantity}</td>
                        )}
                        {grnType === "Purchase" && (
                          <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                            {item.balanceStock?.toFixed(3) || "0.000"} {item.conversionUom || ""}
                          </td>
                        )}
                        {grnType === "Challan" && (
                          <>
                            <td className="px-2 py-1 bg-red-50 text-red-600 font-medium">
                              {(item.rejectedQty || 0).toFixed(3)}
                            </td>
                            <td className="px-2 py-1 text-gray-600 min-w-32">
                              <TrimText text={item.rejectionReason || "-"} maxLen={15} />
                            </td>
                          </>
                        )}
                        {grnType !== "Challan" && (
                          <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                            {(item.balanceQty || 0).toFixed(3)}
                          </td>
                        )}
                        {grnType === "Challan" ? (
                          <>
                            <td className="px-2 bg-red-100 border-2 border-red-400">
                              <input
                                type="number"
                                value={item.receiveRejectedQty || 0}
                                onChange={(e) =>
                                  handleChallanReceiveRejectedQtyChange(index, e.target.value)
                                }
                                className="w-16 p-1 outline-none border-2 border-red-500 rounded-sm text-xs font-semibold bg-white focus:ring-2 focus:ring-red-500"
                                min="0"
                                max={item.rejectedQty || 0}
                                step="0.001"
                              />
                            </td>
                          </>
                        ) : (
                          <td className="px-2 bg-green-100 border-2 border-green-400">
                            {grnType === "Purchase" ? (
                              <div>
                                <input
                                  type="number"
                                  value={item.receiveQty || 0}
                                  onChange={(e) =>
                                    handleReceivePurchaseQtyChange(index, e.target.value)
                                  }
                                  className="w-full p-1 outline-none border-2 border-green-500 rounded-sm text-xs font-semibold bg-white focus:ring-2 focus:ring-green-500"
                                  min="0"
                                  disabled={isQuantityLocked}
                                  step="0.001"
                                />
                                <div className="text-xs text-gray-600 mt-0.5 font-medium">
                                  Stk: {(item.receiveStock || 0).toFixed(3)} {item.conversionUom || ""}
                                </div>
                              </div>
                            ) : (
                              <input
                                type="number"
                                value={item.receiveQty}
                                onChange={(e) =>
                                  handleReceiveQtyChange(index, e.target.value)
                                }
                                className="w-full p-1 outline-none border-2 border-green-500 rounded-sm text-xs font-semibold bg-white focus:ring-2 focus:ring-green-500"
                                min="0"
                                max={item.balanceQty}
                                disabled={isQuantityLocked}
                              />
                            )}
                          </td>
                        )}
                        <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                          {(item.pendingQty || 0).toFixed(3)}
                        </td>
                        {grnType === "Purchase" && (
                          <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                            {item.pendingStock?.toFixed(3) || "0.000"} {item.conversionUom || ""}
                          </td>
                        )}
                        {grnType === "Purchase" && (
                          <>
                            <td className="px-2 py-1">
                              ₹{item.lastPurchaseRate?.toFixed(2) || "0.00"}
                            </td>
                            <td className="px-2 py-1">
                              {item.gstPercentage || 0}%
                            </td>
                            <td className="px-2 py-1 font-medium">
                              ₹{item.totalPrice?.toFixed(2) || "0.00"}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <TableNoData
                message={
                  isEditMode
                    ? "No items found for this record."
                    : "No items found for the selected PO."
                }
              />
            )}
          </div>

          {/* Consumed Raw Materials Table (Job Work Only) */}
          {grnType === "Job Work" && poNumber !== "" && (
            <div className="mb-4">
              <h3 className="text-xs font-semibold text-gray-700 mb-2">
                {poStatus === "Short Closed"
                  ? "Raw Materials to be Returned to Inventory"
                  : "Consumed Raw Materials"}
              </h3>
              <div className="overflow-x-auto rounded-md shadow-sm border border-gray-300">
                <table className="min-w-full table-auto text-xs">
                  <thead className="text-white bg-gray-700">
                    <tr>
                      {[
                        "#",
                        "SKU Code",
                        "Item Name",
                        "Description",
                        "HSN/SAC",
                        "Type",
                        "Uom",
                        poStatus === "Short Closed"
                          ? "Return Qty"
                          : "Consumed Qty",
                      ].map((header) => (
                        <th
                          key={header}
                          className="px-2 py-1 text-left font-normal"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rmData.length === 0 ? (
                      <TableNoData
                        message={
                          poStatus === "Short Closed"
                            ? "No raw materials to be returned."
                            : "No raw materials consumed."
                        }
                      />
                    ) : (
                      rmData.map((item, index) => (
                        <tr
                          key={item.SKU_Code}
                          className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100"
                        >
                          <td className="px-2 py-1">{index + 1}</td>
                          <td className="px-2 py-1">{item.SKU_Code}</td>
                          <td className="px-2 py-1">
                            <TrimText text={item.itemName} maxLen={30} />
                          </td>
                          <td className="px-2 py-1">
                            <TrimText text={item.description || "-"} maxLen={30} />
                          </td>
                          <td className="px-2 py-1">{item.hsnSac || "-"}</td>
                          <td className="px-2 py-1">{item.type}</td>
                          <td className="px-2 py-1">{item.uom}</td>
                          <td className="px-2 py-1">{item.qty}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Note */}
          {grnType === "Purchase" && (
            <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded-sm">
              <p className="text-xs text-blue-700 italic">
                <strong>Note:</strong> For Purchase GRN, material inwarding is done using Purchase quantity in the "Rcv. Purch. Qty" column. 
                You can also inward extra quantity beyond pending if the supplier sends more material. The stock quantity (Stock UOM) is automatically calculated from the Purchase quantity and will be used for inventory management.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 py-1">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-1 bg-gray-200 text-gray-700 rounded-sm text-xs hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1 bg-blue-500 text-white rounded-sm text-xs hover:bg-blue-600"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MaterialInwardModal;
