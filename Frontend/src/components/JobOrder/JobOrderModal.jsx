import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { X, Copy, FileText, Download } from "lucide-react";
import { TableNoData } from "../Universal/TableLoader";
import TrimText from "../Universal/TrimText.jsx";
import JobOrderPDF from "./JobOrderPDF";
import JobOrderIssueSlipPDF from "./JobOrderIssueSlipPDF";
import { v4 as uuidv4 } from "uuid";
import { useTheme } from "../../context/ThemeContext.jsx";
import axios from "axios";
import Loader from "../Universal/Loader.jsx";

function JobOrderModal({ setIsModalOpen, selectedItems, vendors, setVendors, setJobData }) {
  const [modalSFGData, setModalSFGData] = useState([]);
  const [modalRMData, setModalRMData] = useState([]);
  const [stockData, setStockData] = useState([]);
  const [vendorExcessData, setVendorExcessData] = useState([]);
  const [selectedSFGId, setSelectedSFGId] = useState(null); // Single-select SFG
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const inhouseVendor = {
    _id: "681dedb3cd74aa8173b8e2b1",
    vendorCode: "VEND174679185968367",
    vendorName: "BUILDSOFTWARE PVT. LTD.",
    address: "42, Tech Park Road, Whitefield",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    postalCode: "560001",
    gstin: "05AAACA1814D1ZI",
    contacts: [
      {
        contactPerson: "Mr. Rahul Sharma",
        phone: "7300730090",
        email: "contact@buildsoftware.io",
        status: "Active",
        _id: "681dedb3cd74aa8173b8e2b2",
      },
    ],
  };

  // Fetch pending quantity for a production item
  const fetchPendingQty = async (productionItemId, itemCode, fallbackRequiredQty) => {
    try {
      // Build URL with itemCode as query parameter if provided
      const url = itemCode 
        ? `${backendUrl}/api/job-orders/pending-qty/${productionItemId}?itemCode=${encodeURIComponent(itemCode)}`
        : `${backendUrl}/api/job-orders/pending-qty/${productionItemId}`;
      
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const { requiredQty, totalProductionQty, pendingQty } = response.data.data;
      // Use requiredQty from API if available, otherwise use fallback
      const actualRequiredQty = requiredQty || fallbackRequiredQty;
      const actualPendingQty = pendingQty !== undefined ? pendingQty : Math.max(0, actualRequiredQty - totalProductionQty);
      
      return {
        requiredQty: actualRequiredQty,
        totalProductionQty,
        pendingQty: actualPendingQty,
      };
    } catch (err) {
      console.error('Error fetching pending qty:', err);
      return { 
        requiredQty: fallbackRequiredQty, 
        totalProductionQty: 0, 
        pendingQty: fallbackRequiredQty 
      };
    }
  };

  // Fetch vendors when modal opens
  useEffect(() => {
    const fetchVendors = async () => {
      // If vendors are already loaded, filter them to ensure only JOB WORK vendors
      if (vendors && vendors.length > 0) {
        const jobWorkVendors = vendors.filter(
          (vendor) => vendor.natureOfBusiness && 
          vendor.natureOfBusiness.toUpperCase().trim() === "JOB WORK"
        );
        // Only update if filtering changed the list
        if (jobWorkVendors.length !== vendors.length) {
          setVendors(jobWorkVendors);
        }
        return;
      }
      
      setVendorsLoading(true);
      try {
        const response = await axios.get(`${backendUrl}/api/vendors`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Filter vendors to only include those with natureOfBusiness === "JOB WORK"
        const jobWorkVendors = (response.data || []).filter(
          (vendor) => vendor.natureOfBusiness && 
          vendor.natureOfBusiness.toUpperCase().trim() === "JOB WORK"
        );
        setVendors(jobWorkVendors);
      } catch (err) {
        toast.error("Failed to fetch vendors");
        console.error("Error fetching vendors:", err);
      } finally {
        setVendorsLoading(false);
      }
    };
    
    if (selectedItems.length > 0) {
      fetchVendors();
    }
  }, [selectedItems.length, backendUrl, token, setVendors, vendors]);

  // Initialize modal data when modal opens and vendors are loaded
  useEffect(() => {
    if (selectedItems.length > 0 && vendors && vendors.length > 0) {
      setIsInitializing(true);
      const initializeModalData = async () => {
        // Update selectedItems with vendor options based on fetched vendors
        // Show vendors that are JOB WORK AND have mappings for the item's SKU
        const updatedSelectedItems = selectedItems.map((item) => {
          const isFG = item.isFG || (item.type && item.type.toUpperCase() === "FG");
          const vendorOptions = isFG
            ? []
            : vendors
                .filter((vendor) => {
                  // Check two conditions: natureOfBusiness is JOB WORK AND has mapping for this item
                  const isJobWork = vendor.natureOfBusiness && 
                    vendor.natureOfBusiness.toUpperCase().trim() === "JOB WORK";
                  const hasMapping = vendor.mappings && 
                    vendor.mappings.some((mapping) => mapping.item.sku === item.SKU_Code);
                  return isJobWork && hasMapping;
                })
                .map((vendor) => ({
                  vendorName: vendor.vendorName,
                  vendorId: vendor._id,
                }));
          
          return {
            ...item,
            itemVendors: vendorOptions,
          };
        });

        // First, build the combined SFGs structure
        const combinedSFGs = updatedSelectedItems.reduce((acc, item) => {
          const existing = acc.find((i) => i.SKU_Code === item.SKU_Code);
          const isFGItem =
            item.isFG || (item.type && item.type.toUpperCase() === "FG");

          if (existing) {
            existing.maxQty += item.qty;
            existing.qty += item.qty;
            existing.productionItemIds = existing.productionItemIds
              ? [...existing.productionItemIds, item.productionItemId]
              : [item.productionItemId];
            existing.components = [
              ...(existing.components || []),
              ...(item.components || []),
            ];
            existing.rawMaterials = [
              ...(existing.rawMaterials || []),
              ...(item.rawMaterials || []),
            ];
            existing.isFG = existing.isFG || isFGItem;

            if (existing.itemName !== item.itemName) {
              toast.warn(
                `Items with SKU ${item.SKU_Code} have different names. Using: ${existing.itemName}`
              );
            }
            if (existing.description !== item.description) {
              toast.warn(
                `Items with SKU ${item.SKU_Code} have different descriptions. Using first encountered description.`
              );
            }
            if (existing.hsnSac !== item.hsnSac) {
              toast.warn(
                `Items with SKU ${item.SKU_Code} have different HSN/SAC codes. Using: ${existing.hsnSac}`
              );
            }
            if (existing.type !== item.type) {
              toast.warn(
                `Items with SKU ${item.SKU_Code} have different types. Using: ${existing.type}`
              );
            }
            if (existing.uom !== item.uom) {
              toast.warn(
                `Items with SKU ${item.SKU_Code} have different UOMs. Using: ${existing.uom}`
              );
            }

            if (existing.isFG) {
              existing.manufacturingType = "inhouse";
              existing.vendor = inhouseVendor.vendorName;
              existing.vendorId = inhouseVendor._id;
              existing.itemVendors = [
                {
                  vendorId: inhouseVendor._id,
                  vendorName: inhouseVendor.vendorName,
                },
              ];
            }
          } else {
            const availableVendors =
              isFGItem || !(item.itemVendors?.length > 0)
                ? []
                : item.itemVendors;

            // Don't add inhouse vendor to itemVendors - it's only shown when manufacturingType is "inhouse" (as text, not in dropdown)
            // When manufacturingType is "vendor", only show JOB WORK vendors with mappings
            
            acc.push({
              id: item._id || uuidv4(),
              SKU_Code: item.SKU_Code,
              itemName: item.itemName,
              description: item.description,
              hsnSac: item.hsnSac,
              type: item.type,
              uom: item.uom,
              maxQty: item.qty,
              requiredQty: item.qty, // Required Qty (not editable) - will be updated from API
              qty: item.qty, // Keep for backward compatibility
              productionQty: 0, // Production Qty (editable, starts at 0 - user enters how much to raise)
              pendingQty: 0, // Pending Qty (will be calculated from API - shows remaining qty that can be raised)
              vendor: isFGItem ? inhouseVendor.vendorName : "",
              vendorId: isFGItem ? inhouseVendor._id : "",
              manufacturingType: "inhouse",
              expectedDeliveryDate: "",
              itemVendors: availableVendors, // Only JOB WORK vendors with mappings, no inhouse vendor
              attachments: [],
              productionItemIds: [item.productionItemId],
              productionIId: item.productionIId, // Production ID from table (e.g., "PROD-001")
              poNo: item.poNo, // PO Number from table
              components: item.components || [],
              rawMaterials: item.rawMaterials || [],
              isFG: isFGItem,
            });
          }
          return acc;
        }, []);

        if (combinedSFGs.length === 0) {
          toast.error("No SFGs found for selected items.");
          setIsModalOpen(false);
          return;
        }

        // Fetch pending quantities for each SFG item (productionItemId + SKU_Code combination)
        // This ensures each item gets its own total raised, not shared with other items in the same production
        const pendingQtyMap = new Map();
        const requiredQtyMap = new Map();
        const totalRaisedMap = new Map(); // Track total raised so far
        
        // Create a unique key for each SFG item: productionItemId + SKU_Code
        for (const sfg of combinedSFGs) {
          const productionId = sfg.productionItemIds?.[0];
          const itemCode = sfg.SKU_Code;
          const uniqueKey = productionId && itemCode ? `${productionId}_${itemCode}` : null;
          
          if (uniqueKey && !pendingQtyMap.has(uniqueKey)) {
            try {
              const fallbackRequiredQty = sfg.requiredQty || 0;
              const pendingData = await fetchPendingQty(productionId, itemCode, fallbackRequiredQty);
              pendingQtyMap.set(uniqueKey, pendingData.pendingQty);
              requiredQtyMap.set(uniqueKey, pendingData.requiredQty);
              totalRaisedMap.set(uniqueKey, pendingData.totalProductionQty); // Store total raised for this specific item
            } catch (err) {
              console.error(`Error fetching pending qty for ${productionId} (itemCode: ${itemCode}):`, err);
            }
          }
        }

        // Update pendingQty, requiredQty, and totalRaised for each SFG
        const updatedSFGs = combinedSFGs.map(sfg => {
          const productionId = sfg.productionItemIds?.[0];
          const itemCode = sfg.SKU_Code;
          const uniqueKey = productionId && itemCode ? `${productionId}_${itemCode}` : null;
          
          if (uniqueKey && pendingQtyMap.has(uniqueKey)) {
            const totalRaised = totalRaisedMap.get(uniqueKey) || 0;
            const requiredQty = requiredQtyMap.get(uniqueKey) || sfg.requiredQty;
            const pendingQty = pendingQtyMap.get(uniqueKey);
            
            return {
              ...sfg,
              requiredQty: requiredQty,
              pendingQty: pendingQty,
              originalPendingQty: pendingQty, // Store original pendingQty - this should NOT change while typing
              totalRaised: totalRaised, // Total raised so far from all previous job orders for THIS specific item
              // If inhouse, production qty must equal pending qty and be non-editable
              productionQty: sfg.manufacturingType === "inhouse" ? pendingQty : sfg.productionQty || 0,
              qty: sfg.manufacturingType === "inhouse" ? pendingQty : (sfg.productionQty || 0),
            };
          }
          // If no data from API, set defaults
          const defaultPendingQty = sfg.requiredQty || sfg.qty;
          return {
            ...sfg,
            totalRaised: 0, // No previous job orders
            pendingQty: defaultPendingQty, // All is pending if nothing raised
            originalPendingQty: defaultPendingQty, // Store original pendingQty
            productionQty: sfg.manufacturingType === "inhouse" ? defaultPendingQty : (sfg.productionQty || 0),
            qty: sfg.manufacturingType === "inhouse" ? defaultPendingQty : (sfg.productionQty || 0),
          };
        });

        setModalSFGData(updatedSFGs);
        await Promise.all([fetchStockData(), fetchVendorExcessData()]);
        setIsInitializing(false);
      };

      initializeModalData();
    } else if (selectedItems.length > 0 && vendors && vendors.length === 0) {
      // If vendors are loaded but empty (after filtering), stop initializing
      setIsInitializing(false);
    }
  }, [selectedItems, vendors, setIsModalOpen]);

  // Fetch inventory data
  const fetchStockData = async () => {
    try {
      const response = await axios.get(`${backendUrl}/api/inventory`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      // Ensure stockData is always an array
      setStockData(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      toast.error("Failed to fetch inventory data");
      setStockData([]); // Set empty array on error
    }
  };

  // Fetch vendor excess data
  const fetchVendorExcessData = async () => {
    try {
      const response = await axios.get(
        `${backendUrl}/api/job-work-inventory/aggregated`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      // Ensure vendorExcessData is always an array
      setVendorExcessData(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      toast.error("Failed to fetch vendor excess data");
      setVendorExcessData([]); // Set empty array on error
    }
  };

  // Recalculate RM data whenever SFG data, stock data, or vendor excess data changes
  useEffect(() => {
    if (modalSFGData.length > 0) {
      const source = selectedSFGId
        ? modalSFGData.filter(s => s.id === selectedSFGId)
        : modalSFGData;
      setModalRMData(getUniqueRMs(source));
    }
  }, [modalSFGData, stockData, vendorExcessData, selectedSFGId]);

  // Extract unique RMs and their quantities based on SFG quantities
  const getUniqueRMs = (sfgData) => {
    const rmMap = new Map();

    sfgData.forEach((sfg) => {
      const sfgQty = sfg.qty;
      const vendorId = sfg.vendorId;
      const vendorName = sfg.vendor;

      const rmSources = [
        ...(Array.isArray(sfg.components) ? sfg.components : []),
        ...(Array.isArray(sfg.rawMaterials) ? sfg.rawMaterials : []),
      ];

      rmSources.forEach((component) => {
        if (component.consumed && component.consumed.type === "RM") {
          const rm = component.consumed;
          const baseQuantity = parseFloat(component.quantity || component.baseQty || 0) || 0;
          const rmQty = baseQuantity * (Number(sfgQty) || 0);
          if (rmQty <= 0) {
            return;
          }

          const existing = rmMap.get(rm.SKU_Code);

          const stockItem =
            rm.itemId && Array.isArray(stockData)
              ? stockData.find((stock) => stock.itemId?._id === rm.itemId)
              : null;
          const inHandStockQty = stockItem ? stockItem.availableQty : 0;

          const vendorExcess = Array.isArray(vendorExcessData)
            ? vendorExcessData.find(
                (excess) =>
                  excess.itemCode === rm.SKU_Code &&
                  (excess.vendorId === vendorId || excess.vendorName === vendorName)
              )
            : null;
          const vendorExcessQty = vendorExcess ? Number(vendorExcess.totalExcessQty) : 0;

          if (existing) {
            rmMap.set(rm.SKU_Code, {
              ...existing,
              requiredQty: (parseFloat(existing.requiredQty || existing.qty) + rmQty).toFixed(4),
              qty: (parseFloat(existing.qty) + rmQty).toFixed(4),
              issueQty: "0.0000",
              excessQty: "0.0000",
              productionItemIds: [
                ...new Set([
                  ...(existing.productionItemIds || []),
                  ...(sfg.productionItemIds || []),
                ]),
              ],
              vendorExcessQty: (parseFloat(existing.vendorExcessQty || 0) + vendorExcessQty).toFixed(4),
            });
          } else {
            rmMap.set(rm.SKU_Code, {
              id: rm.itemId || null,
              SKU_Code: rm.SKU_Code,
              itemName: rm.itemName,
              description: rm.description || "",
              hsnSac: rm.hsnSac || "",
              type: rm.type,
              uom: rm.uom || "unit",
              requiredQty: rmQty.toFixed(4),
              qty: rmQty.toFixed(4),
              issueQty: "0.0000",
              excessQty: "0.0000",
              baseQty: baseQuantity,
              inHandStockQty: Number(inHandStockQty),
              vendorExcessQty: vendorExcessQty.toFixed(4),
              productionItemIds: [...(sfg.productionItemIds || [])],
            });
          }
        }
      });
    });

    return Array.from(rmMap.values());
  };

  // Handle modal input changes for SFGs
  const handleModalSFGInputChange = (id, field, value) => {
    const updatedSFGData = modalSFGData.map((item) => {
      if (item.id === id) {
        if (field === "selected") {
          // Toggle selection; allow only a single selected at a time
          setSelectedSFGId((prev) => (prev === id ? null : id));
          return item;
        }
        if (field === "productionQty") {
          // Production Qty is now editable
          const newProductionQty = Number(value) || 0;
          
          if (newProductionQty < 0) {
            toast.error("Production quantity cannot be negative");
            return item;
          }
          
          // Get the original pendingQty (should not change while typing)
          // Use originalPendingQty if available, otherwise use pendingQty
          const originalPendingQty = item.originalPendingQty !== undefined 
            ? item.originalPendingQty 
            : item.pendingQty;
          
          // Validate against originalPendingQty: newProductionQty should not exceed originalPendingQty
          // originalPendingQty = requiredQty - totalRaisedQty (from all previous job orders)
          // So newProductionQty can be at most originalPendingQty
          if (newProductionQty > originalPendingQty) {
            toast.error(`Production quantity cannot exceed pending quantity (${originalPendingQty})`);
            return item;
          }
          
          // DO NOT update pendingQty while typing - it should remain as the original value
          // pendingQty will only change after the job order is saved and user comes back
          return {
            ...item,
            productionQty: newProductionQty,
            pendingQty: originalPendingQty, // Keep original pendingQty - don't change it
            originalPendingQty: originalPendingQty, // Preserve original
            qty: newProductionQty, // Keep for backward compatibility
          };
        }
        if (field === "qty") {
          if (Number(value) > item.maxQty) {
            toast.error(`Quantity cannot exceed ${item.maxQty}`);
            return { ...item, qty: item.maxQty };
          }
          return { ...item, qty: Number(value) };
        }
        if (field === "vendor") {
          if (item.isFG) {
            toast.info("FG job orders can only be raised in-house.");
            return item;
          }
          const selectedVendor = item.itemVendors.find(
            (v) => v.vendorName === value
          );
          return {
            ...item,
            vendor: value,
            vendorId: selectedVendor ? selectedVendor.vendorId : "",
          };
        }
        if (field === "manufacturingType") {
          const pendingForItem = item.originalPendingQty !== undefined 
            ? item.originalPendingQty 
            : item.pendingQty;

          if (item.isFG) {
            if (value !== "inhouse") {
              toast.info("FG job orders can only be raised in-house.");
            }
            return {
              ...item,
              manufacturingType: "inhouse",
              vendor: inhouseVendor.vendorName,
              vendorId: inhouseVendor._id,
              productionQty: pendingForItem,
              qty: pendingForItem,
            };
          }

          const nextIsInhouse = value === "inhouse";
          return {
            ...item,
            manufacturingType: value,
            vendor:
              value === "inhouse" ? inhouseVendor.vendorName : item.vendor,
            vendorId: value === "inhouse" ? inhouseVendor._id : item.vendorId,
            // If switching to inhouse, lock productionQty to pending
            productionQty: nextIsInhouse ? pendingForItem : (item.productionQty || 0),
            qty: nextIsInhouse ? pendingForItem : (item.productionQty || 0),
          };
        }
        return { ...item, [field]: value };
      }
      return item;
    });
    setModalSFGData(updatedSFGData);
    setModalRMData(getUniqueRMs(updatedSFGData));
  };

  // Handle modal input changes for RMs (Issue Qty)
  const handleModalRMInputChange = (id, field, value) => {
    const updatedRMData = modalRMData.map((item) => {
      if (item.id === id) {
        if (field === "issueQty") {
          const issueQty = Number(value) || 0;
          const requiredQty = Number(item.requiredQty || item.qty);
          // Excess Qty = Issue Qty - Required Qty (can be positive if issueQty > requiredQty)
          // If issueQty < requiredQty, excessQty will be negative, so we set it to 0
          // If issueQty > requiredQty, excessQty will be positive (the excess amount)
          const excessQty = Math.max(0, issueQty - requiredQty);
          return {
            ...item,
            requiredQty: requiredQty, // Keep requiredQty unchanged
            issueQty: issueQty.toFixed(4),
            excessQty: excessQty.toFixed(4),
          };
        }
        return { ...item, [field]: Number(value) };
      }
      return item;
    });
    setModalRMData(updatedRMData);
  };

  // Handle file uploads in modal for SFGs
  const handleModalFileUpload = async (id, files) => {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("files", file));

    try {
      const response = await axios.post(
        `${backendUrl}/api/upload`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
      const fileUrls = response.data.fileUrls;

      const updatedSFGData = modalSFGData.map((item) =>
        item.id === id
          ? {
              ...item,
              attachments: [
                ...item.attachments,
                ...Array.from(files).map((file, index) => ({
                  name: file.name,
                  url: fileUrls[index],
                })),
              ],
            }
          : item
      );
      setModalSFGData(updatedSFGData);
      toast.success("Files uploaded successfully");
    } catch (error) {
      toast.error("Failed to upload files");
    }
  };

  // Duplicate SFG item in modal
  const handleDuplicateSFGItem = (id) => {
    const updatedSFGData = [...modalSFGData];
    const index = updatedSFGData.findIndex((item) => item.id === id);
    const itemToDuplicate = { ...updatedSFGData[index], id: uuidv4() };
    updatedSFGData.splice(index + 1, 0, itemToDuplicate);
    setModalSFGData(updatedSFGData);
    setModalRMData(getUniqueRMs(updatedSFGData));
  };

  // Close modal
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalSFGData([]);
    setModalRMData([]);
    setVendorExcessData([]);
    setIsInitializing(true);
  };

  // Handle Save Job Order
  const handleSaveJobOrder = async () => {
    let validSFGs = modalSFGData.filter(
      (item) =>
        (item.productionQty || 0) > 0 &&
        item.expectedDeliveryDate &&
        (item.manufacturingType === "inhouse" || item.vendor)
    );

    // If a single SFG is selected, restrict to only that one
    if (selectedSFGId) {
      validSFGs = validSFGs.filter(item => item.id === selectedSFGId);
    }

    if (validSFGs.length === 0) {
      toast.error("No SFGs with valid quantity, delivery date, and vendor.");
      return;
    }

    const groupedSFGs = validSFGs.reduce((acc, item) => {
      const key =
        item.manufacturingType === "inhouse" ? "inhouse" : item.vendor;
      if (!acc[key]) {
        acc[key] = {
          vendor:
            item.manufacturingType === "inhouse"
              ? inhouseVendor.vendorName
              : item.vendor,
          vendorId:
            item.manufacturingType === "inhouse"
              ? inhouseVendor._id
              : item.vendorId,
          expectedDeliveryDate: item.expectedDeliveryDate,
          items: [],
        };
      }
      if (!acc[key].expectedDeliveryDate && item.expectedDeliveryDate) {
        acc[key].expectedDeliveryDate = item.expectedDeliveryDate;
      }
      acc[key].items.push({
        itemCode: item.SKU_Code,
        itemName: item.itemName,
        category: item.type,
        description: item.description,
        quantity: Number(item.productionQty || 0), // Use productionQty (user entered value)
        requiredQty: Number(item.requiredQty || item.maxQty || 0),
        productionQty: Number(item.productionQty || 0),
        pendingQty: Number(item.pendingQty || 0),
        uom: item.uom,
        attachments: item.attachments,
        productionItemId: item.productionItemIds.join(", "),
        productionIId: item.productionIId, // Production ID from table (e.g., "PROD-001")
        poNo: item.poNo, // PO Number from table
        components: (item.components || [])
          .filter((comp) => comp.consumed && comp.consumed.itemId && comp.consumed.type !== "Unknown" && comp.consumed.type) // Filter out invalid components
          .map((comp) => ({
            consumed: {
              itemId: comp.consumed.itemId,
              SKU_Code: comp.consumed.SKU_Code,
              itemName: comp.consumed.itemName,
              type: comp.consumed.type,
              quantity: comp.quantity || 0,
            },
            quantity: comp.quantity || 0,
          })),
      });
      return acc;
    }, {});

    const updatedValidSFGs = validSFGs.map((item) => {
      const key =
        item.manufacturingType === "inhouse" ? "inhouse" : item.vendor;
      return {
        ...item,
        expectedDeliveryDate: groupedSFGs[key].expectedDeliveryDate,
      };
    });

    setModalSFGData((prev) =>
      prev.map((item) => {
        const key =
          item.manufacturingType === "inhouse" ? "inhouse" : item.vendor;
        return groupedSFGs[key]
          ? {
              ...item,
              expectedDeliveryDate: groupedSFGs[key].expectedDeliveryDate,
            }
          : item;
      })
    );

    // Save vendor and inhouse job orders
    const savePromises = Object.entries(groupedSFGs)
      .map(async ([key, group]) => {
        const isInhouseGroup = key === "inhouse";
        const vendor = isInhouseGroup
          ? inhouseVendor
          : vendors.find((v) => v.vendorName === group.vendor);

        if (!vendor) {
          toast.error(`Vendor not found for ${key}`);
          return;
        }

        // Filter modalRMData to only include raw materials tied to this group's productionItemIds
        const groupProductionIds = new Set(
          (group.items || []).flatMap((it) => it.productionItemIds || [])
        );
        const groupRawMaterials = (modalRMData || []).filter((rm) => {
          const pids = rm.productionItemIds || [];
          return pids.some((pid) => groupProductionIds.has(pid));
        });

      // Derive productionId and poNumber from first item (shared within the group)
      // Use productionIId (the actual production ID string like "PROD-001") and poNo from the table
      const productionId = group.items?.[0]?.productionIId || group.items?.[0]?.productionItemId || "";
      const poNumber = group.items?.[0]?.poNo || "";
      
      console.log('[JO][Create] Extracting productionId and poNumber:', {
        productionId,
        poNumber,
        firstItem: group.items?.[0] ? {
          productionIId: group.items[0].productionIId,
          productionItemId: group.items[0].productionItemId,
          poNo: group.items[0].poNo
        } : null
      });

      const joData = {
        // jobOrderNo will be auto-generated by backend if not provided
        issuer: {
          companyName: "BUILDSOFTWARE PVT. LTD.",
          address:
            "42, Tech Park Road, Whitefield, Bengaluru",
          state: "Karnataka",
          stateCode: "560001",
          email: "purchase@buildsoftware.io",
        },
        vendor: {
          vendorId: vendor._id,
          companyName: vendor.vendorName,
          address: vendor.address,
          state: vendor.state,
          stateCode: vendor.postalCode,
          contact:
            vendor.contacts && vendor.contacts.length > 0
              ? `${vendor.contacts[0].contactPerson}, Ph.No: ${vendor.contacts[0].phone}`
              : "Mr Rahul, Ph.No: 9876500003, Mr. Amit Kumar, Ph.No.- 9876500004",
        },
        date: new Date().toLocaleDateString("en-GB"),
        jobDueDate: group.expectedDeliveryDate,
        items: group.items,
        manufacturingType: isInhouseGroup ? "inhouse" : "vendor",
        productionId, // needed for backend to link production plan
        poNumber, // needed to resolve customer and madeToStock
        // Send rawMaterials for this group
        rawMaterials: groupRawMaterials.map((rm) => ({
          itemId:
            typeof rm.id === "string" && /^[0-9a-fA-F]{24}$/.test(rm.id)
              ? rm.id
              : undefined,
          SKU_Code: rm.SKU_Code,
          itemName: rm.itemName,
          description: rm.description,
          hsnSac: rm.hsnSac,
          type: rm.type,
          uom: rm.uom,
          requiredQty: Number(rm.requiredQty || rm.qty),
          inHandStockQty: Number(rm.inHandStockQty),
          issueQty: Number(rm.issueQty || 0),
          excessQty: Number(rm.excessQty || 0),
          vendorExcessQty: Number(rm.vendorExcessQty || 0),
          productionItemIds: rm.productionItemIds,
        })),
      };

      try {
    
        console.log("[JO][Create] Payload preview:", {
          vendor: vendor.vendorName,
          manufacturingType: joData.manufacturingType,
          productionId,
          poNumber,
          itemsCount: joData.items.length,
          rawMaterialsCount: joData.rawMaterials.length,
        });
    
        const totalProductionQty = joData.items.reduce((sum, item) => sum + (item.productionQty || 0), 0);


        // Save job order to backend
        const response = await axios.post(
          `${backendUrl}/api/job-orders/create`,
          joData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        // Get the generated job order number from response
        // const generatedJobOrderNo = response.data.jobOrder?.jobOrderNo || joData.jobOrderNo;
        // const pdfData = { ...joData, jobOrderNo: generatedJobOrderNo };

        // // Generate PDF
        // const pdfBlob = await JobOrderPDF.generatePDFBlob(pdfData);
        // const url = window.URL.createObjectURL(pdfBlob);
        // const link = document.createElement("a");
        // link.href = url;
        // link.download = `JobOrder_${vendor.vendorName}_${generatedJobOrderNo}.pdf`;
        // document.body.appendChild(link);
        // link.click();
        // document.body.removeChild(link);
        // window.URL.revokeObjectURL(url);
        // toast.success(
        //   `Job Order ${generatedJobOrderNo} created and PDF generated for ${vendor.vendorName}!`
        // );
      } catch (error) {
        toast.error(
          `Failed to create Job Order for ${vendor.vendorName}: ${error.response?.data?.message || error.message}`
        );
        throw error; // Re-throw to handle in Promise.allSettled
      }
    });

    // Check if there are any groups to save
    if (savePromises.length === 0) {
      toast.warning("No items to save.");
      handleCloseModal();
      setJobData((prev) => prev.map((item) => ({ ...item, selected: false })));
      return;
    }
    
    // Wait for all job orders to be saved
    const results = await Promise.allSettled(savePromises);
    
    // Check results and show appropriate messages
    let successCount = 0;
    let errorCount = 0;
    let inhouseSuccess = false;
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successCount++;
        const groupKey = Object.keys(groupedSFGs)[index];
        if (groupKey === 'inhouse') {
          inhouseSuccess = true;
        }
      } else {
        errorCount++;
      }
    });
    
    // Show success message for inhouse job orders
    if (inhouseSuccess) {
      toast.success("Inhouse Job Order created successfully with raw materials!");
    }
    
    // Show success message for vendor job orders
    if (successCount > 0 && !inhouseSuccess) {
      toast.success(`${successCount} Job Order(s) created successfully!`);
    }
    
    if (errorCount > 0) {
      toast.error(`${errorCount} Job Order(s) failed to create.`);
    }

    // Auto-generate issue slip right after creating job order (for vendor items only)
    const hasVendorGroups = Object.keys(groupedSFGs).some((key) => key !== "inhouse");
    if (hasVendorGroups) {
      try {
        await handleGenerateIssueSlip();
      } catch (e) {
        // Non-blocking
      }
    }
    
    handleCloseModal();
    setJobData((prev) => prev.map((item) => ({ ...item, selected: false })));
  };

  // Generate Issue Slip for vendor items only
  const handleGenerateIssueSlip = async () => {
    // Check if any vendor items exist
    const sourceSFGs = selectedSFGId
      ? modalSFGData.filter(s => s.id === selectedSFGId)
      : modalSFGData;

    const vendorItems = sourceSFGs.filter(item => 
      item.manufacturingType === "vendor" && item.vendor && item.vendorId
    );

    if (vendorItems.length === 0) {
      // No vendor items to generate slips for; silently return (pure inhouse scenario)
      return;
    }

    // Group SFGs by vendor
    const groupedSFGs = sourceSFGs.reduce((acc, item) => {
      // Skip inhouse items
      if (item.manufacturingType === "inhouse") {
        return acc;
      }

      // Skip items without vendor
      if (!item.vendor || !item.vendorId) {
        return acc;
      }
      
      const key = item.vendor; // Use vendor name as key
      
      if (!acc[key]) {
        acc[key] = {
          vendor: item.vendor,
          vendorId: item.vendorId,
          manufacturingType: item.manufacturingType,
          items: [],
          expectedDeliveryDate: item.expectedDeliveryDate,
        };
      }
      
      acc[key].items.push(item);
      return acc;
    }, {});

    const vendorGroups = Object.entries(groupedSFGs);
    
    if (vendorGroups.length === 0) {
      toast.warning("No vendor items with vendor assigned. Please select vendors first.");
      return;
    }

    console.log("=== ISSUE SLIP GENERATION ===");
    console.log("Vendor Groups:", vendorGroups.length);
    console.log("Modal RM Data Count:", modalRMData.length);

    for (const [vendorName, group] of vendorGroups) {
      const vendor = vendors.find((v) => v.vendorName === group.vendor);
      
      if (!vendor) {
        toast.error(`Vendor details not found for ${vendorName}`);
        continue;
      }

      console.log(`\n--- Processing Vendor: ${vendorName} ---`);
      console.log("SFG Items for this vendor:", group.items.length);

      // Get SFG items for this vendor
      const sfgItems = group.items.map(item => ({
        SKU_Code: item.SKU_Code,
        itemName: item.itemName,
        description: item.description,
        type: item.type,
        uom: item.uom,
        qty: item.qty,
        productionQty: item.productionQty || item.qty,
      }));

      // Calculate raw materials specifically for this vendor
      // Extract RMs from SFG components for this vendor only
      const vendorRMMap = new Map();
      
      group.items.forEach((sfg) => {
        const sfgQty = parseFloat(sfg.productionQty || sfg.qty);
        
        (sfg.components || []).forEach((component) => {
          if (component.consumed && component.consumed.type === "RM") {
            const rm = component.consumed;
            const rmQty = parseFloat(component.quantity) * sfgQty;
            const existing = vendorRMMap.get(rm.SKU_Code);
            
            // Find stock data
            const stockItem = Array.isArray(stockData)
              ? stockData.find((stock) => stock.itemId?._id === rm.itemId)
              : null;
            const inHandStockQty = stockItem ? stockItem.availableQty : 0;

            // Find vendor excess data for this specific vendor
            const vendorExcess = Array.isArray(vendorExcessData)
              ? vendorExcessData.find(
                  (excess) =>
                    excess.itemCode === rm.SKU_Code &&
                    (excess.vendorId === group.vendorId || excess.vendorName === group.vendor)
                )
              : null;
            const vendorExcessQty = vendorExcess ? Number(vendorExcess.totalExcessQty) : 0;
            // At job order creation time, issue qty must be 0 in the slip
            const adjustedIssueQty = 0;

            if (existing) {
              vendorRMMap.set(rm.SKU_Code, {
                ...existing,
                requiredQty: (parseFloat(existing.requiredQty) + rmQty).toFixed(4),
                issueQty: (parseFloat(existing.issueQty) + adjustedIssueQty).toFixed(4),
                vendorExcessQty: (parseFloat(existing.vendorExcessQty) + vendorExcessQty).toFixed(4),
              });
            } else {
              vendorRMMap.set(rm.SKU_Code, {
                SKU_Code: rm.SKU_Code,
                itemName: rm.itemName,
                description: rm.description,
                type: rm.type,
                hsnSac: rm.hsnSac,
                uom: rm.uom,
                requiredQty: rmQty.toFixed(4),
                inHandStockQty: inHandStockQty,
                vendorExcessQty: vendorExcessQty.toFixed(4),
                issueQty: adjustedIssueQty.toFixed(4), // always "0.0000" at creation
                excessQty: "0.0000",
              });
            }
          }
        });
      });

      const rmItems = Array.from(vendorRMMap.values());

      console.log("Raw Materials for slip:", rmItems.length);

      if (rmItems.length === 0) {
        toast.warning(`No raw materials found for vendor ${vendor.vendorName}. The vendor's SFG items may not have raw material components defined.`);
        // Still generate the slip with SFG items only
      }

      try {
        // Generate Issue Slip PDF
        console.log("Generating PDF for vendor:", vendor.vendorName);
        console.log("RM Items count:", rmItems.length);
        
        const pdfBlob = await JobOrderIssueSlipPDF.generateIssueSlipPDF(
          {
            vendorName: vendor.vendorName,
            vendorCode: vendor.vendorCode,
            address: vendor.address,
            city: vendor.city,
            state: vendor.state,
            gstin: vendor.gstin,
            contacts: vendor.contacts,
            expectedDeliveryDate: group.expectedDeliveryDate,
          },
          sfgItems,
          rmItems
        );

        if (!pdfBlob) {
          throw new Error("PDF blob is null or undefined");
        }

        // Download PDF
        const url = window.URL.createObjectURL(pdfBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Issue_Slip_${vendor.vendorName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(link);
        link.click();
        // Small delay before removing to ensure download starts
        setTimeout(() => {
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        }, 100);
        
        toast.success(`Issue slip generated for ${vendor.vendorName}!`);
      } catch (error) {
        toast.error(`Failed to generate issue slip for ${vendor.vendorName}: ${error.message}`);
        console.error("Issue slip generation error:", error);
        console.error("Error stack:", error.stack);
      }
    }

    // Show message if there were inhouse items
    const hasInhouseItems = modalSFGData.some(item => item.manufacturingType === "inhouse");
    if (hasInhouseItems && vendorItems.length > 0) {
      toast.info("Issue slips are only generated for vendor items (not inhouse).");
    }

    console.log("=== ISSUE SLIP GENERATION COMPLETE ===\n");
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50">
      <div
        className="bg-slate-50 rounded-lg p-6 w-11/12 max-h-[90vh] overflow-y-auto relative"
        style={{ scrollbarWidth: "thin" }}
      >
        <Loader loading={vendorsLoading || isInitializing} />
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Job Order Details for {selectedItems.length} items</h2>
          <button onClick={handleCloseModal} disabled={vendorsLoading || isInitializing}>
            <X size={20} />
          </button>
        </div>

        {/* SFG Table */}
        <h3 className="text-sm font-semibold mb-2">SFG Items</h3>
        <div className="overflow-x-auto bg-white shadow rounded-md border border-gray-300 mb-4 max-h-[20rem]">
          <table className="min-w-full table-auto border-collapse text-[11px]">
            <thead className="bg-gray-700 text-nowrap text-left text-white sticky top-0 z-10">
              <tr>
                {[
                  "Select",
                  "#",
                  "SKU Code",
                  "Item Name",
                  "Description",
                  "HSN/SAC",
                  "Type",
                  "Uom",
                  "Required Qty",
                  "Total Raised",
                  "Production Qty",
                  "Pending",
                  "Manufacturing",
                  "Vendor",
                  "Exp. Del. Date",
                  "Attach.",
                  "Action",
                ].map((header) => (
                  <th key={header} className="px-2 py-1 font-normal">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modalSFGData.map((item, index) => (
                <tr
                  key={`sfg-${item.id}-${index}`}
                  className="border-b divide-x divide-gray-300 text-gray-700 border-gray-300 bg-white hover:bg-gray-50"
                >
                  <td className="px-2 py-0.5 text-center">
                    <input
                      type="checkbox"
                      checked={selectedSFGId === item.id}
                      onChange={() => handleModalSFGInputChange(item.id, "selected", !item.selected)}
                      title="Select exactly one SFG to include; others will be disabled and excluded from payload"
                    />
                  </td>
                  <td className="px-2 py-0.5">{index + 1}</td>
                  <td className="px-2 py-0.5 font-medium text-gray-800">
                    {item.SKU_Code}
                  </td>
                  <td className="px-2 py-0.5 min-w-36">
                    {<TrimText text={item.itemName} maxLen={10} />}
                  </td>
                  <td className="px-2 py-0.5 min-w-36">
                    {<TrimText text={item.description} maxLen={10} />}
                  </td>
                  <td className="px-2 py-0.5">{item.hsnSac}</td>
                  <td className="px-2 py-0.5">{item.type}</td>
                  <td className="px-2 py-0.5">{item.uom}</td>
                  <td className="px-2 py-0.5 font-semibold">{item.requiredQty || item.maxQty || item.qty}</td>
                  <td className="px-2 py-0.5 font-semibold text-green-600">
                    {item.totalRaised !== undefined ? parseFloat(item.totalRaised).toFixed(3) : "0.000"}
                  </td>
                  <td className="px-2 py-0.5">
                    <input
                      type="number"
                      value={item.productionQty !== undefined ? item.productionQty : 0}
                      onChange={(e) =>
                        handleModalSFGInputChange(
                          item.id,
                          "productionQty",
                          e.target.value
                        )
                      }
                      className={`w-full ${
                        item.manufacturingType === "inhouse"
                          ? "bg-gray-100 cursor-not-allowed text-gray-500"
                          : (selectedSFGId
                              ? (selectedSFGId !== item.id
                                  ? "bg-gray-100 cursor-not-allowed text-gray-500"
                                  : "bg-gray-50 cursor-pointer text-blue-600")
                              : "bg-gray-100 cursor-not-allowed text-gray-500")
                      } font-medium border-gray-200 focus:outline-none text-[11px] px-2 py-0.5 rounded`}
                      min="0"
                      step="0.0001"
                      max={item.originalPendingQty !== undefined ? item.originalPendingQty : item.pendingQty}
                      title={`Maximum allowed: ${item.originalPendingQty !== undefined ? item.originalPendingQty : item.pendingQty} (Pending quantity)`}
                      disabled={item.manufacturingType === "inhouse" || (selectedSFGId ? selectedSFGId !== item.id : true)}
                    />
                  </td>
                  <td className="px-2 py-0.5 font-semibold text-orange-600">
                    {item.pendingQty !== undefined ? parseFloat(item.pendingQty).toFixed(3) : "0.000"}
                  </td>
                  <td className="px-1">
                    <select
                      value={item.manufacturingType}
                      onChange={(e) =>
                        handleModalSFGInputChange(
                          item.id,
                          "manufacturingType",
                          e.target.value
                        )
                      }
                      className={`w-full ${
                        item.isFG || (selectedSFGId ? selectedSFGId !== item.id : true)
                          ? "bg-gray-100 cursor-not-allowed text-gray-500"
                          : "bg-gray-50 cursor-pointer"
                      } border-gray-200 focus:outline-none text-[11px] px-1 py-0.5`}
                      disabled={item.isFG || (selectedSFGId ? selectedSFGId !== item.id : true)}
                    >
                      <option value="inhouse">Inhouse</option>
                      {!item.isFG && <option value="vendor">Vendor</option>}
                    </select>
                  </td>
                  <td className="">
                    {item.manufacturingType === "vendor" ? (
                      <select
                        value={item.vendor}
                        onChange={(e) =>
                          handleModalSFGInputChange(
                            item.id,
                            "vendor",
                            e.target.value
                          )
                        }
                        className={`w-full ${
                          selectedSFGId ? (selectedSFGId !== item.id ? "bg-gray-100 cursor-not-allowed text-gray-500" : "bg-gray-50 cursor-pointer") : "bg-gray-100 cursor-not-allowed text-gray-500"
                        } border-gray-200 focus:outline-none text-[11px] px-2 py-0.5`}
                        disabled={selectedSFGId ? selectedSFGId !== item.id : true}
                      >
                        <option value="">Select Vendor</option>
                        {(item.itemVendors || []).map((vendor) => (
                          <option
                            key={vendor.vendorId}
                            value={vendor.vendorName}
                          >
                            {vendor.vendorName}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="px-2 text-[11px]">
                        {item.isFG
                          ? `${inhouseVendor.vendorName} (FG Inhouse)`
                          : inhouseVendor.vendorName}
                      </p>
                    )}
                  </td>
                  <td className="">
                    <input
                      type="date"
                      value={item.expectedDeliveryDate}
                      onChange={(e) =>
                        handleModalSFGInputChange(
                          item.id,
                          "expectedDeliveryDate",
                          e.target.value
                        )
                      }
                      className={`w-full ${selectedSFGId && selectedSFGId !== item.id ? "bg-gray-100 cursor-not-allowed text-gray-500" : "bg-gray-50 cursor-pointer"} border-gray-200 focus:outline-none text-[11px] px-2 py-1`}
                      disabled={selectedSFGId && selectedSFGId !== item.id}
                    />
                  </td>
                  <td className="">
                    <input
                      type="file"
                      multiple
                      onChange={(e) =>
                        handleModalFileUpload(item.id, e.target.files)
                      }
                      className={`w-full ${selectedSFGId && selectedSFGId !== item.id ? "bg-gray-100 cursor-not-allowed text-gray-500" : "bg-gray-50 cursor-pointer"} border-gray-200 focus:outline-none text-[11px] px-2 py-0.5`}
                      disabled={selectedSFGId && selectedSFGId !== item.id}
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <div className="flex items-center justify-center">
                      <button
                        onClick={() => handleDuplicateSFGItem(item.id)}
                        className={`text-[11px] ${selectedSFGId && selectedSFGId !== item.id ? "text-gray-400 cursor-not-allowed" : "text-gray-600 hover:underline"}`}
                        disabled={selectedSFGId && selectedSFGId !== item.id}
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* RM Table */}
        {selectedSFGId && (
        <>
        <h3 className="text-sm font-semibold mb-2">Required Raw Materials</h3>
        <div
          className="overflow-x-auto bg-white shadow rounded-md border border-gray-300 mb-4 max-h-[40rem]"
          style={{ scrollbarWidth: "thin" }}
        >
          <table className="min-w-full table-auto border-collapse text-[11px]">
            <thead className="bg-gray-700 text-nowrap text-[11px] text-left text-white sticky top-0 z-10">
              <tr>
                {[
                  "#",
                  "SKU Code",
                  "Item Name",
                  "Description",
                  "HSN/SAC",
                  "Type",
                  "Uom",
                  "Required Qty",
                  "In-Hand Qty",
                  "Vendor Excess Qty",
                  "Issue Qty",
                  "Excess Qty",
                ].map((header) => (
                  <th key={header} className="px-2 py-1 font-normal">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modalRMData.length === 0 ? (
                <TableNoData message="No raw materials required." />
              ) : (
                modalRMData.map((item, index) => (
                  <tr
                    key={`rm-${item.id || item.SKU_Code}-${index}`}
                    className="text-[11px] border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-gray-50"
                  >
                    <td className="px-2 py-0.5">{index + 1}</td>
                    <td className="px-2 py-0.5 font-bold text-gray-800">
                      {item.SKU_Code}
                    </td>
                    <td className="px-2 py-0.5 min-w-64">
                      {<TrimText text={item.itemName} maxLen={30} />}
                    </td>
                    <td className="px-2 py-0.5">
                      {<TrimText text={item.description} maxLen={30} />}
                    </td>
                    <td className="px-2 py-0.5">{item.hsnSac}</td>
                    <td className="px-2 py-0.5">{item.type}</td>
                    <td className="px-2 py-0.5">{item.uom}</td>
                    <td className="px-2 py-0.5 font-semibold">{item.requiredQty || item.qty}</td>
                    <td className="px-2 py-0.5">{item.inHandStockQty}</td>
                    <td className="px-2 py-0.5">{item.vendorExcessQty}</td>
                    <td className="min-w-20">
                      <input
                        type="number"
                        value={item.issueQty || 0}
                        readOnly
                        disabled
                        className="w-full bg-gray-100 cursor-not-allowed text-gray-500 font-medium border-gray-200 focus:outline-none text-[11px] px-2 py-0.5 rounded"
                        min="0"
                        step="0.0001"
                        title="Issue Qty is 0 when raising job order. Materials will be issued from the edit modal."
                      />
                    </td>
                    <td className="px-2 py-0.5 font-semibold text-orange-600">
                      {item.excessQty || 0}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </>
        )}

        <div className="mt-4 flex justify-end gap-3">
          <button
            onClick={handleGenerateIssueSlip}
            className="bg-blue-600 flex items-center gap-2 text-xs text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-all duration-300 cursor-pointer"
          >
            Generate Issue Slip
            <Download size={16} />
          </button>
          <button
            onClick={handleSaveJobOrder}
            className="bg-red-600 flex items-center gap-2 text-xs text-white px-4 py-2 rounded-md hover:bg-red-700 transition-all duration-300 cursor-pointer"
          >
            Generate Job Order
            <FileText size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default JobOrderModal;
