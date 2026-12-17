import React, { useState, useEffect, useMemo, useCallback } from "react"; 
import axios from "axios";
import ReactPaginate from "react-paginate";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Search, FileText, ShoppingCart, AlertTriangle, TrendingDown, DollarSign, ClipboardList, UserMinus } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import PurchaseEnquiryPDF from "./PurchaseEnquiryPDF";
import calculatePurchaseAndMIP from "../Universal/calculatePurchaseAndMIP";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import Loader from "../Universal/Loader";
import EmailPermissionModal from "./EmailPermissionModal";
import useServerPagination from "../../hooks/useServerPagination";
import TrimText from "../Universal/TrimText";
import StatCard from "../Universal/StatCard";
import * as XLSX from "xlsx";
import { FaFileExcel } from "react-icons/fa";

const roundToTwoDecimals = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return 0;
  }
  return Number(numericValue.toFixed(2));
};

function PurchaseOrder() {
  const [vendors, setVendors] = useState([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [error, setError] = useState("");
  const [inventoryData, setInventoryData] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [isCreatingPO, setIsCreatingPO] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [pendingPOCreation, setPendingPOCreation] = useState(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const fetchNegativeStockItems = useCallback(
    async (params) => {
      const queryParams = new URLSearchParams();
      queryParams.append("page", params.page || 1);
      queryParams.append("limit", params.limit || 20);
      if (params.searchQuery) {
        queryParams.append("searchQuery", params.searchQuery);
      }

      const response = await fetch(
        `${backendUrl}/api/inventory/negative-stock/rm?${queryParams}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          signal: params.signal,
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      return await response.json();
    },
    [backendUrl, token]
  );

  const {
    data: stockItems,
    loading,
    error: paginationError,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    searchQuery,
    handlePageChange,
    updateSearchQuery,
  } = useServerPagination({
    fetchData: fetchNegativeStockItems,
    itemsPerPage: 25,
    preloadPages: 1,
    debounceMs: 300,
  });

  useEffect(() => {
    setError(paginationError || "");
  }, [paginationError]);

  useEffect(() => {
    setInventoryData((prev) =>
      {
        const currentStockItems = stockItems || [];
        const existingById = new Map(prev.map((item) => [item._id, item]));
        const currentItemIds = new Set(currentStockItems.map((item) => item._id));

        const preservedOffPageItems = prev.filter(
          (item) => !currentItemIds.has(item._id)
        );

        const mergedCurrentPageItems = currentStockItems.map((item) => {
          const existing = existingById.get(item._id);
          return {
            ...item,
            vendor: existing?.vendor || "",
            vendorId: existing?.vendorId || "",
            lastDeliveryDate: existing?.lastDeliveryDate || "",
            lastPurchaseRate: existing?.lastPurchaseRate || 0,
            totalPrice: existing?.totalPrice || 0,
            sendEnquiry: existing?.sendEnquiry || "No",
            suggestedQty: existing?.suggestedQty ?? null,
            suggestedMipStock: existing?.suggestedMipStock ?? null,
          };
        });

        return [...preservedOffPageItems, ...mergedCurrentPageItems];
      }
    );
  }, [stockItems]);

  useEffect(() => {
    const fetchVendors = async () => {
      const skuCodes = [...new Set(
        (stockItems || [])
          .map((item) => item?.itemId?.SKU_Code)
          .filter(Boolean)
      )];

      if (skuCodes.length === 0) {
        setVendors([]);
        return;
      }

      setVendorsLoading(true);
      try {
        const response = await axios.get(`${backendUrl}/api/vendors`, {
          params: {
            compact: true,
            skuCodes: skuCodes.join(","),
          },
          headers: { Authorization: `Bearer ${token}` },
        });
        setVendors(response.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch vendors");
      } finally {
        setVendorsLoading(false);
      }
    };

    fetchVendors();
  }, [backendUrl, token, stockItems]);

  // Process inventory data
  const processedData = useMemo(() => {
    return (stockItems || []).map((stockItem) => {
      const item =
        inventoryData.find((inventoryItem) => inventoryItem._id === stockItem._id) ||
        stockItem;
      const requiredQty = Math.abs(item.availableQty);
      const calc = calculatePurchaseAndMIP(
        requiredQty,
        item.itemId.baseQuantity,
        item.itemId.conversionQty,
        item.itemId.packagingQuantity,
        item.itemId.moq
      );

      // Debug log for conversion calculation
      console.log(`📊 Conversion for ${item.itemId.SKU_Code}:`, {
        shortageInStockUOM: requiredQty,
        stockUOM: item.itemId.conversionUom,
        purchaseUOM: item.itemId.uom,
        baseQuantity: item.itemId.baseQuantity,
        conversionQty: item.itemId.conversionQty,
        calculatedPurchaseQty: calc.suggestedPurchaseQty,
        calculatedMIPStock: calc.suggestedMIPQty,
        conversion: `1 ${item.itemId.uom} = ${(item.itemId.conversionQty / item.itemId.baseQuantity).toFixed(2)} ${item.itemId.conversionUom}`
      });

      const itemVendors = vendors
        .filter((vendor) =>
          vendor.mappings.some(
            (mapping) => mapping.item.sku === item.itemId.SKU_Code
          )
        )
        .map((vendor) => {
          const mapping = vendor.mappings.find(
            (m) => m.item.sku === item.itemId.SKU_Code
          );
          return {
            vendorName: vendor.vendorName,
            vendorId: vendor._id,
            lastPurchaseRate: mapping ? mapping.rate : 0,
            vendorState: vendor.state,
          };
        });

      return {
        ...item.itemId,
        _inventoryId: item._id,
        purchaseQty: calc.rawPurchaseQty,
        suggestedQty:
          item.suggestedQty !== null
            ? roundToTwoDecimals(item.suggestedQty)
            : roundToTwoDecimals(calc.suggestedPurchaseQty),
        suggestedMipStock:
          item.suggestedMipStock !== null
            ? item.suggestedMipStock
            : calc.suggestedMIPQty,
        vendor: item.vendor || "",
        vendorId: item.vendorId || "",
        lastDeliveryDate: item.lastDeliveryDate || "",
        availableStock: item.availableQty,
        stockUnit: item.itemId.conversionUom,
        purchaseUnit: item.itemId.uom,
        packagingQuantity: item.itemId.packagingQuantity,
        mipUnit: item.itemId.conversionUom,
        itemVendors,
        lastPurchaseRate: item.lastPurchaseRate || 0,
        totalPrice: item.totalPrice || 0,
        sendEnquiry: item.sendEnquiry || "No",
      };
    });
  }, [inventoryData, vendors]);

  // Helper function to calculate total price for an item
  const calculateTotalPrice = (
    item,
    vendorId,
    lastPurchaseRate,
    suggestedQty = null
  ) => {
    if (!vendorId || !lastPurchaseRate) return 0;

    // Use provided suggestedQty or get from processed data
    let quantity = suggestedQty;
    if (quantity === null) {
      const currentProcessedItem = processedData.find(
        (processedItem) => processedItem._inventoryId === item._id
      );
      quantity = currentProcessedItem
        ? currentProcessedItem.suggestedQty || 0
        : 0;
    }

    return quantity * lastPurchaseRate;
  };

  // Helper function to calculate suggestedMipStock when suggestedQty changes
  const calculateSuggestedMipStock = (suggestedQty, baseQuantity, conversionQty) => {
    // Safety checks for invalid or missing values
    const safeBaseQuantity = baseQuantity || 1;
    const safeConversionQty = conversionQty || 1;
    const safeSuggestedQty = suggestedQty || 0;
    
    // Calculate how many stock units per purchase unit
    // Example: If 1 KG (baseQuantity) = 3.57 NOS (conversionQty), then stockUnitPerPurchaseUnit = 3.57
    const stockUnitPerPurchaseUnit = safeConversionQty / safeBaseQuantity;
    
    // Calculate stock quantity from purchase quantity
    // Example: If we buy 765 KG and 1 KG = 3.57 NOS, we'll get 765 * 3.57 = 2730.45 NOS
    return safeSuggestedQty * stockUnitPerPurchaseUnit;
  };

  // Handle input changes using unique item ID instead of index
  const handleInputChange = (itemId, field, value) => {
    console.log(
      `🔄 Updating field "${field}" for item ID: ${itemId}, value: ${value}`
    );

    setInventoryData((prev) => {
      const updatedData = [...prev];

      // Find the item by its unique ID
      const itemIndex = updatedData.findIndex((item) => item._id === itemId);
      if (itemIndex === -1) {
        console.error(`❌ Item not found with ID: ${itemId}`);
        return prev; // Item not found, return unchanged
      }

      const currentItem = updatedData[itemIndex];
      console.log(
        `✅ Found item at index ${itemIndex}: ${currentItem.itemId.SKU_Code} - ${currentItem.itemId.itemName}`
      );

      updatedData[itemIndex][field] = value;

      // Handle suggestedQty field updates and recalculate total price and suggestedMipStock
      if (field === "suggestedQty") {
        const roundedSuggestedQty = roundToTwoDecimals(value);
        updatedData[itemIndex].suggestedQty = roundedSuggestedQty;
        console.log(
          `📊 Updated suggested quantity for ${currentItem.itemId.SKU_Code}: ${value}`
        );

        // Recalculate suggestedMipStock based on new suggestedQty
        const newSuggestedMipStock = calculateSuggestedMipStock(
          roundedSuggestedQty,
          currentItem.itemId.baseQuantity,
          currentItem.itemId.conversionQty
        );
        updatedData[itemIndex].suggestedMipStock = newSuggestedMipStock;
        console.log(`📊 Recalculated suggested MIP stock: ${newSuggestedMipStock}`);

        // Recalculate total price if vendor and rate are available
        if (currentItem.vendorId && currentItem.lastPurchaseRate) {
          const newTotalPrice = roundedSuggestedQty * currentItem.lastPurchaseRate;
          updatedData[itemIndex].totalPrice = newTotalPrice;
          console.log(`💰 Recalculated total price: ${newTotalPrice}`);
        }
      }

      if (field === "vendor") {
        console.log(
          `🏢 Processing vendor selection for ${currentItem.itemId.SKU_Code}`
        );

        // Find the vendor directly from the vendors array
        const selectedVendor = vendors.find(
          (vendor) => vendor.vendorName === value
        );

        if (selectedVendor) {
          console.log(
            `✅ Found vendor: ${selectedVendor.vendorName} (ID: ${selectedVendor._id})`
          );

          // Find the mapping for this specific item
          const itemMapping = selectedVendor.mappings.find(
            (mapping) => mapping.item.sku === currentItem.itemId.SKU_Code
          );

          const vendorId = selectedVendor._id;
          const lastPurchaseRate = itemMapping ? itemMapping.rate : 0;

          console.log(
            `💰 Setting rate: ${lastPurchaseRate} for item ${currentItem.itemId.SKU_Code}`
          );

          updatedData[itemIndex].vendorId = vendorId;
          updatedData[itemIndex].lastPurchaseRate = lastPurchaseRate;
          updatedData[itemIndex].totalPrice = calculateTotalPrice(
            currentItem,
            vendorId,
            lastPurchaseRate,
            updatedData[itemIndex].suggestedQty
          );
        } else {
          console.log(`❌ Vendor not found: ${value}`);
          updatedData[itemIndex].vendorId = "";
          updatedData[itemIndex].lastPurchaseRate = 0;
          updatedData[itemIndex].totalPrice = 0;
        }

        updatedData[itemIndex].lastDeliveryDate = ""; // Reset delivery date on vendor change

        // Update lastDeliveryDate for all items with the same vendor (only if vendor was selected)
        if (value) {
          const selectedVendorId = updatedData[itemIndex].vendorId;
          const selectedVendorName = value;
          let resetCount = 0;

          updatedData.forEach((item, i) => {
            if (
              i !== itemIndex &&
              item.vendor === selectedVendorName &&
              item.vendorId === selectedVendorId
            ) {
              item.lastDeliveryDate = "";
              resetCount++;
            }
          });

          console.log(
            `🔄 Reset delivery dates for ${resetCount} other items with vendor ${selectedVendorName}`
          );
        }
      }

      if (field === "lastDeliveryDate" && updatedData[itemIndex].vendor) {
        const currentItemVendorId = updatedData[itemIndex].vendorId;
        const currentItemVendorName = updatedData[itemIndex].vendor;
        let syncCount = 0;

        console.log(
          `📅 Syncing delivery date for vendor: ${currentItemVendorName}`
        );

        // Update delivery date for all items with the same vendor (by both ID and name for safety)
        updatedData.forEach((item, i) => {
          if (
            i !== itemIndex &&
            item.vendor === currentItemVendorName &&
            item.vendorId === currentItemVendorId
          ) {
            item.lastDeliveryDate = value;
            syncCount++;
          }
        });

        console.log(`📅 Synced delivery date with ${syncCount} other items`);
      }

      return updatedData;
    });
  };

  // Upload PDF to server
  const uploadPDF = async (pdfBlob, vendorName, purchaseOrderNo, isEnquiry) => {
    try {
      const formData = new FormData();
      formData.append(
        "file",
        pdfBlob,
        `${isEnquiry ? "Enquiry" : "PO"}_${vendorName}_${purchaseOrderNo}.pdf`
      );
      const token = localStorage.getItem("token");
      const response = await axios.post(`${backendUrl}/api/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data.fileUrls[0]; // Return the first (and only) file URL
    } catch (error) {
      throw new Error(`Failed to upload PDF: ${error.message}`);
    }
  };

  // Handle Raise PO/Enquiry
  const handleRaisePO = async () => {
    const selectedItems = processedData.filter(
      (item) => item.vendor && item.lastDeliveryDate && item.purchaseQty
    );

    if (selectedItems.length === 0) {
      toast.error(
        "No items with valid vendor, delivery date, and purchase quantity."
      );
      return;
    }

    // Store the pending PO creation data and show email modal
    setPendingPOCreation({
      selectedItems,
      vendorGroups: selectedItems.reduce((acc, item) => {
        const key = `${item.vendor}_${item.vendorId}_${item.sendEnquiry}`;
        if (!acc[key]) {
          acc[key] = {
            vendor: item.vendor,
            vendorId: item.vendorId,
            sendEnquiry: item.sendEnquiry,
            items: [],
            lastDeliveryDate: item.lastDeliveryDate,
          };
        }
        acc[key].items.push(item);
        return acc;
      }, {}),
      processedItemIds: new Set(),
    });

  // Show email permission modal
  setShowEmailModal(true);
  };

  const buildProcessedCompilationItem = useCallback((stockItem, availableVendors, existingItem = null) => {
    const item = existingItem || stockItem;
    const requiredQty = Math.abs(item.availableQty);
    const calc = calculatePurchaseAndMIP(
      requiredQty,
      item.itemId.baseQuantity,
      item.itemId.conversionQty,
      item.itemId.packagingQuantity,
      item.itemId.moq
    );

    const itemVendors = (availableVendors || [])
      .filter((vendor) =>
        vendor.mappings.some(
          (mapping) => mapping.item.sku === item.itemId.SKU_Code
        )
      )
      .map((vendor) => {
        const mapping = vendor.mappings.find(
          (m) => m.item.sku === item.itemId.SKU_Code
        );
        return {
          vendorName: vendor.vendorName,
          vendorId: vendor._id,
          lastPurchaseRate: mapping ? mapping.rate : 0,
          vendorState: vendor.state,
        };
      });

    return {
      ...item.itemId,
      _inventoryId: item._id,
      purchaseQty: calc.rawPurchaseQty,
      suggestedQty:
        item.suggestedQty !== null && item.suggestedQty !== undefined
          ? roundToTwoDecimals(item.suggestedQty)
          : roundToTwoDecimals(calc.suggestedPurchaseQty),
      suggestedMipStock:
        item.suggestedMipStock !== null && item.suggestedMipStock !== undefined
          ? item.suggestedMipStock
          : calc.suggestedMIPQty,
      vendor: item.vendor || "",
      vendorId: item.vendorId || "",
      lastDeliveryDate: item.lastDeliveryDate || "",
      availableStock: item.availableQty,
      stockUnit: item.itemId.conversionUom,
      purchaseUnit: item.itemId.uom,
      packagingQuantity: item.itemId.packagingQuantity,
      mipUnit: item.itemId.conversionUom,
      itemVendors,
      lastPurchaseRate: item.lastPurchaseRate || 0,
      totalPrice: item.totalPrice || 0,
      sendEnquiry: item.sendEnquiry || "No",
    };
  }, []);

  const handleExportExcel = async () => {
    if (isExportingExcel) {
      return;
    }

    setIsExportingExcel(true);

    try {
      const firstPageResponse = await fetchNegativeStockItems({
        page: 1,
        limit: itemsPerPage,
        searchQuery,
      });

      const firstPageData = Array.isArray(firstPageResponse?.data)
        ? firstPageResponse.data
        : [];
      const totalExportPages = Number(firstPageResponse?.totalPages || 0);

      if (firstPageData.length === 0) {
        toast.error("No compilation data available to export.");
        return;
      }

      const remainingPagePromises = [];
      for (let page = 2; page <= totalExportPages; page += 1) {
        remainingPagePromises.push(
          fetchNegativeStockItems({
            page,
            limit: itemsPerPage,
            searchQuery,
          })
        );
      }

      const remainingPageResponses = await Promise.all(remainingPagePromises);
      const allStockItems = [
        ...firstPageData,
        ...remainingPageResponses.flatMap((response) => response?.data || []),
      ];

      const allSkuCodes = [...new Set(
        allStockItems
          .map((item) => item?.itemId?.SKU_Code)
          .filter(Boolean)
      )];

      let exportVendors = vendors;
      if (allSkuCodes.length > 0) {
        const vendorResponse = await axios.get(`${backendUrl}/api/vendors`, {
          params: {
            compact: true,
            skuCodes: allSkuCodes.join(","),
          },
          headers: { Authorization: `Bearer ${token}` },
        });
        exportVendors = vendorResponse.data || [];
      }

      const existingItemById = new Map(
        inventoryData.map((item) => [item._id, item])
      );

      const processedExportData = allStockItems
        .map((stockItem) =>
          buildProcessedCompilationItem(
            stockItem,
            exportVendors,
            existingItemById.get(stockItem._id) || null
          )
        )
        .sort((a, b) => {
          const nameA = (a.itemName || "").toString().toLowerCase().trim();
          const nameB = (b.itemName || "").toString().toLowerCase().trim();

          if (nameA === nameB) {
            const skuA = (a.SKU_Code || "").toString().toLowerCase().trim();
            const skuB = (b.SKU_Code || "").toString().toLowerCase().trim();
            return skuA.localeCompare(skuB);
          }

          return nameA.localeCompare(nameB);
        });

      const exportRows = processedExportData.map((item, index) => ({
        "S. No.": index + 1,
        "SKU Code": item.SKU_Code || "-",
        "Item Name": item.itemName || "-",
        Description: item.description || "-",
        "Short Stock": Math.round(Number(item.availableStock) || 0),
        "Stock UOM": item.stockUnit || "-",
        "Purchase Qty": Number(item.purchaseQty || 0).toFixed(2),
        "Purchase UOM": item.purchaseUnit || "-",
        "Pack Qty": item.packagingQuantity || 0,
        MOQ: item.moq || 0,
        "Suggested Qty": Number(item.suggestedQty || 0).toFixed(2),
        "MIP Stock": Number(item.suggestedMipStock || 0).toFixed(2),
        "Last Purchase Rate": Number(item.lastPurchaseRate || 0).toFixed(2),
        Vendor: item.vendor || "-",
        "Last Delivery Date": item.lastDeliveryDate || "-",
        "Total Price": Number(item.totalPrice || 0).toFixed(2),
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Compilation");
      XLSX.writeFile(
        workbook,
        `material_compilation_all_sheets_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
    } catch (error) {
      console.error("Error exporting compilation data:", error);
      toast.error(`Failed to export compilation data: ${error.message}`);
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Handle actual PO creation with email permission
  const handlePOCreation = async (sendEmail = false) => {
    if (!pendingPOCreation) return;

    const { selectedItems, vendorGroups, processedItemIds } = pendingPOCreation;

    // Set loading states
    setIsCreatingPO(true);
    if (sendEmail) {
      setIsSendingEmail(true);
    }
    console.log(
      `🚀 Starting PO/Enquiry creation for ${selectedItems.length} items...`
    );

    try {
      // Process each vendor group
      await Promise.all(
        Object.entries(vendorGroups).map(async ([key, group]) => {
          const vendor = vendors.find((v) => v._id === group.vendorId);
          if (!vendor) {
            toast.error(`Vendor not found: ${group.vendor}`);
            return;
          }

          const           payload = {
            vendorId: group.vendorId,
            items: group.items.map((item) => ({
              itemId: item._id,
              SKU_Code: item.SKU_Code,
              itemName: item.itemName,
              description: item.description,
              suggestedQty: item.suggestedQty, // Purchase quantity in purchase UOM
              suggestedMipStock: item.suggestedMipStock || item.suggestedQty, // MIP stock in stock/conversion UOM
              lastPurchaseRate: item.lastPurchaseRate,
              totalPrice: item.totalPrice,
              uom: item.purchaseUnit,
              gstPercentage: item.gstPercentage,
            })),
            lastDeliveryDate: group.lastDeliveryDate,
            isEnquiry: group.sendEnquiry === "Yes",
            sendEmail: sendEmail,
          };

          try {
            // Send payload to create PO first to get the actual sequential PO number
            const token = localStorage.getItem("token");
            const response = await axios.post(
              `${backendUrl}/api/inventory/raise-po/purchase-order`,
              payload,
              {
                headers: { Authorization: `Bearer ${token}` },
              }
            );

            // Get the actual sequential PO number from the response
            const actualPONumber = response.data.purchaseOrder.enquireNo;
            
            // Use PDF data from backend which contains company details from Vertical model
            let pdfData = response.data.pdfData || {};
            
            // Update backend PDF data with supplier-specific info
            pdfData.supplier = {
              ...pdfData.supplier,
              companyName: vendor.vendorName,
              address: vendor.address,
              gstin: vendor.gstin,
              state: vendor.state,
              stateCode: vendor.stateCode,
              contact: vendor.contact,
              city: vendor.city || "Delhi", // Dynamic city with default
              pinCode: vendor.postalCode || "1100016", // Dynamic pincode with default
              country: vendor.country || "India",
              priceTerms: vendor.priceTerms || "", // Include priceTerms from vendor master
              paymentTerms: vendor.paymentTerms || "", // Include paymentTerms from vendor master
            };
            pdfData.consignee = {
              companyName: pdfData.invoiceTo.companyName,
              address: pdfData.invoiceTo.address,
              gstin: pdfData.invoiceTo.gstin,
              state: pdfData.invoiceTo.state,
              stateCode: pdfData.invoiceTo.stateCode,
              email: pdfData.invoiceTo.email,
            };
            const poId = response.data.purchaseOrder._id;

            // Update the PDF data with the actual sequential PO number
            pdfData.purchaseOrderNo = actualPONumber;

            // Generate PDF Blob with the actual sequential PO number
            const pdfBlob = await PurchaseEnquiryPDF.generatePDFBlob(
              pdfData,
              true // Keep isEnquiry parameter for backward compatibility, but status in pdfData will override
            );

            // Upload PDF to server with the actual sequential PO number
            const pdfUrl = await uploadPDF(
              pdfBlob,
              vendor.vendorName,
              actualPONumber,
              payload.isEnquiry
            );

            // Update the PO with the PDF URL and send email if requested
            const patchResponse = await axios.patch(
              `${backendUrl}/api/inventory/raise-po/purchase-order/${poId}`,
              { pdfUrl, sendEmail },
              {
                headers: { Authorization: `Bearer ${token}` },
              }
            );

            const emailSent = patchResponse.data.emailSent || false;

            // Download the PDF
            const url = window.URL.createObjectURL(pdfBlob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${payload.isEnquiry ? "Enquiry" : "PO"}_${
              vendor.vendorName
            }_${actualPONumber}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            const emailStatus = emailSent ? " and email sent" : "";
            console.log('📧 Email sending result:', {
              vendorName: vendor.vendorName,
              purchaseOrderNo: actualPONumber,
              emailSent: emailSent,
              emailResult: patchResponse.data.emailResult
            });
            
            toast.success("Enquiry Raised successfully");

            // Track processed item IDs
            group.items.forEach((item) =>
              processedItemIds.add(item._inventoryId)
            );
          } catch (error) {
            toast.error(
              `Failed to create ${payload.isEnquiry ? "Enquiry" : "PO"} for ${
                vendor.vendorName
              }: ${error.response?.data?.message || error.message}`
            );
          }
        })
      );

      // Remove processed items from inventoryData
      // setInventoryData((prev) =>
      //   prev.filter((item) => !processedItemIds.has(item._id))
      // );

      console.log(`✅ Successfully processed ${processedItemIds.size} items`);
    } catch (error) {
      console.error(`❌ Error during PO/Enquiry creation:`, error);
      toast.error(
        `Failed to create Purchase Orders/Enquiries: ${error.message}`
      );
    } finally {
      // Always reset loading states
      setIsCreatingPO(false);
      setIsSendingEmail(false);
      setPendingPOCreation(null);
      setShowEmailModal(false);
      console.log(`🏁 PO/Enquiry creation process completed`);
    }
  };

  // Handle email modal confirmation
  const handleEmailConfirm = () => {
    console.log('📧 User confirmed email sending');
    console.log('📧 Email confirmation details:', {
      vendorGroups: pendingPOCreation?.vendorGroups,
      selectedItems: pendingPOCreation?.selectedItems?.length || 0
    });
    handlePOCreation(true);
  };

  // Handle email modal cancellation
  const handleEmailCancel = () => {
    console.log('📧 User cancelled email sending');
    handlePOCreation(false);
  };

  // Handle email modal close
  const handleEmailModalClose = () => {
    setShowEmailModal(false);
    setPendingPOCreation(null);
    setIsCreatingPO(false);
    setIsSendingEmail(false);
  };

  // Filter and sort data based on search term
  const filteredData = useMemo(() => {
    const sorted = [...processedData].sort((a, b) => {
      const nameA = (a.itemName || "").toString().toLowerCase().trim();
      const nameB = (b.itemName || "").toString().toLowerCase().trim();

      // If names are equal, sort by SKU Code as secondary sort
      if (nameA === nameB) {
        const skuA = (a.SKU_Code || "").toString().toLowerCase().trim();
        const skuB = (b.SKU_Code || "").toString().toLowerCase().trim();
        return skuA.localeCompare(skuB);
      }

      return nameA.localeCompare(nameB);
    });

    return sorted;
  }, [processedData]);

  // Summary stats for stat cards
  const poStats = useMemo(() => {
    const withVendor = filteredData.filter((d) => d.vendor);
    const totalValue = withVendor.reduce((sum, d) => sum + (d.totalPrice || 0), 0);
    return {
      total: totalItems,
      withVendor: withVendor.length,
      withoutVendor: filteredData.length - withVendor.length,
      totalValue: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalValue),
    };
  }, [filteredData, totalItems]);

  return (
    <div className="p-2 relative">
      {isCreatingPO && <Loader loading={isCreatingPO} />}
      <div className={`flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-4 transition-all duration-200 ${
        showEmailModal ? 'opacity-70 pointer-events-none' : 'opacity-100'
      }`}>
        <div className="flex items-center justify-between w-full lg:w-auto">
        <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <ShoppingCart size={18} />
            <RedTextBadge label="Material Compilation Sheet" />
          </h1>
          <FaFilter
            size={16}
            className="block lg:hidden cursor-pointer"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        <div
          className={`w-full lg:w-auto flex-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 transition-all duration-200 ${
            showFilters ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center gap-2 bg-white border border-gray-200 flex-1 min-w-[240px] px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by SKU Code, Item Name, or Description"
              value={searchQuery}
              onChange={(e) => updateSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-[11px] text-gray-700 placeholder-gray-400"
            />
          </div>
          <button
            onClick={handleExportExcel}
            type="button"
            disabled={isExportingExcel}
            className={`w-full sm:w-auto flex justify-center items-center text-center gap-2 text-xs text-white px-4 py-2 rounded-md transition whitespace-nowrap ${
              isExportingExcel
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-green-600 hover:bg-green-700 cursor-pointer"
            }`}
          >
            {isExportingExcel ? "Exporting..." : "Export Excel"}
            <FaFileExcel size={14} />
          </button>
          <button
            onClick={handleRaisePO}
            disabled={isCreatingPO}
            className={`w-full sm:w-auto flex justify-center items-center text-center gap-2 text-xs text-white px-4 py-2 rounded-md transition whitespace-nowrap ${
              isCreatingPO
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-red-600 hover:bg-red-700 cursor-pointer"
            }`}
          >
              {isCreatingPO ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Creating...
              </>
            ) : (
              <>
                Raise Enquiry / PO
                <FileText size={16} />
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards-row">
        <StatCard
          icon={<AlertTriangle size={16} />}
          iconBg="bg-red-50" iconColor="text-red-500"
          label="Short Stock Items" value={totalItems}
          sub="Requiring purchase" accent="border-red-400"
        />
        <StatCard
          icon={<TrendingDown size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="Total Items" value={filteredData.length}
          sub="On current page" accent="border-orange-400"
        />
        <StatCard
          icon={<ClipboardList size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="With Vendor" value={poStats.withVendor}
          sub="Vendor assigned" accent="border-blue-400"
        />
        <StatCard
          icon={<DollarSign size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Est. PO Value" value={poStats.totalValue}
          sub="Based on rates" accent="border-green-400"
        />
        <StatCard
          icon={<UserMinus size={16} />}
          iconBg="bg-gray-50" iconColor="text-gray-600"
          label="Without Vendor" value={poStats.withoutVendor}
          sub="No vendor assigned" accent="border-gray-400"
        />
      </div>

      <div
        className={`overflow-auto max-h-[calc(100vh-240px)] bg-white shadow-lg rounded-xl border border-gray-100 transition-all duration-200 ${
          showEmailModal ? 'opacity-70 pointer-events-none' : 'opacity-100'
        }`}
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse">
          <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-40 shadow-sm">
            <tr>
              {[
                { name: "#", class: "sticky left-0 z-50 bg-gray-200 border-r border-gray-300 w-[40px] min-w-[40px]" },
                { name: "SKU Code", class: "sticky left-[40px] z-50 bg-gray-200 border-r border-gray-300 w-[90px] min-w-[90px]" },
                { name: "Item Name", class: "sticky left-[130px] z-50 bg-gray-200 border-r border-gray-300 w-[180px] min-w-[180px]" },
                { name: "Description", class: "sticky left-[310px] z-50 bg-gray-200 border-r border-gray-300 w-[200px] min-w-[200px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]" },
                { name: "Short Stk.", class: "whitespace-nowrap" },
                { name: "Stk. Uom", class: "whitespace-nowrap" },
                { name: "Pur. Qty.", class: "whitespace-nowrap" },
                { name: "Pur. Uom", class: "whitespace-nowrap" },
                { name: "Pack Qty.", class: "whitespace-nowrap" },
                { name: "MOQ", class: "whitespace-nowrap" },
                { name: "Sugg. Qty. (≥MOQ)", class: "whitespace-nowrap" },
                { name: "MIP Stock (Stk. Uom)", class: "whitespace-nowrap" },
                { name: "Last Pur. Rate", class: "whitespace-nowrap" },
                { name: "Vendor", class: "whitespace-nowrap" },
                { name: "Last Del. Date", class: "whitespace-nowrap" },
                { name: "Total Price", class: "whitespace-nowrap" },
              ].map((header, idx) => (
                <th key={idx} className={`px-2 py-2 text-left font-semibold ${header.class}`}>
                  {header.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : !filteredData || filteredData.length === 0 ? (
              <TableNoData message="No items with negative stock found." />
            ) : (
              filteredData.map((item, index) => (
                <tr
                  key={`${item._inventoryId}-${item.SKU_Code}`}
                  className="group text-xs border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-red-50"
                >
                  <td className="px-2 py-1 font-medium text-gray-700 sticky left-0 z-20 bg-white group-hover:bg-red-50 border-r border-gray-200 w-[40px] min-w-[40px]">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </td>
                  <td className="px-2 py-1 font-bold text-gray-800 sticky left-[40px] z-20 bg-white group-hover:bg-red-50 border-r border-gray-200 w-[90px] min-w-[90px] whitespace-normal break-words leading-tight">
                    {item.SKU_Code}
                  </td>
                  <td className="px-2 py-1 sticky left-[130px] z-20 bg-white group-hover:bg-red-50 border-r border-gray-200 w-[180px] min-w-[180px] whitespace-normal break-words leading-tight">
                    {item.itemName || "-"}
                  </td>
                  <td className="px-2 py-1 sticky left-[310px] z-20 bg-white group-hover:bg-red-50 border-r border-gray-200 w-[200px] min-w-[200px] whitespace-normal break-words leading-tight shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    {item.description || "-"}
                  </td>

                  <td className="px-2 py-1 font-medium text-red-600">
                    {Math.round(Number(item.availableStock) || 0)}
                  </td>
                  <td className="px-2 py-1">{item.stockUnit}</td>
                  <td className="px-2 py-1 min-w-20 text-blue-600 font-medium">
                    {Number(item.purchaseQty).toFixed(2)}
                  </td>

                  <td className="px-2 py-1">{item.purchaseUnit}</td>
                  <td className="px-2 py-1">{item.packagingQuantity}</td>
                  <td className="px-2 py-1">{item.moq}</td>
                  <td className="px-2 py-1">
                    <input
                      type="number"
                      value={Number(item.suggestedQty || 0).toFixed(2)}
                      onChange={(e) => {
                        const newQty = roundToTwoDecimals(e.target.value);
                        if (newQty >= item.moq) {
                          handleInputChange(
                            item._inventoryId,
                            "suggestedQty",
                            newQty
                          );
                        } else {
                          toast.error(
                            `Minimum Order Quantity (MOQ) is ${item.moq}. Cannot enter less than MOQ.`
                          );
                        }
                      }}
                      className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-xs px-2 text-blue-600 font-medium py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                      min={item.moq}
                      step="0.01"
                    />
                  </td>
                  <td className="px-2 py-1 text-green-600 font-medium" title="Material In Pipeline - Stock quantity you'll receive from this purchase">
                    {Number(item.suggestedMipStock).toFixed(2)}
                  </td>
                  <td className="px-2 py-1">
                    ₹{(item.lastPurchaseRate || 0).toFixed(2)}
                  </td>
                  <td className="px-2 py-1 min-w-50">
                    <select
                      value={item.vendor}
                      onChange={(e) =>
                        handleInputChange(
                          item._inventoryId,
                          "vendor",
                          e.target.value
                        )
                      }
                      className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-xs px-2 py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                    >
                      <option value="">Select Vendor</option>
                      {item.itemVendors.map((vendor) => (
                        <option key={vendor.vendorId} value={vendor.vendorName}>
                          {vendor.vendorName}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex items-center space-x-2">
                      <input
                        type="date"
                        value={item.lastDeliveryDate}
                        onChange={(e) =>
                          handleInputChange(
                            item._inventoryId,
                            "lastDeliveryDate",
                            e.target.value
                          )
                        }
                        disabled={!item.vendor}
                        className="w-full bg-gray-50 border border-gray-200 focus:outline-none text-xs px-2 py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 disabled:bg-gray-200 disabled:cursor-not-allowed"
                      />
                    </div>
                  </td>
                  <td className="px-2 py-1">
                    ₹{(item.totalPrice || 0).toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700">
          Showing {totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
          {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
          {vendorsLoading && <span className="ml-2 text-blue-600">(Loading vendors...)</span>}
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={totalPages}
          onPageChange={({ selected }) => handlePageChange(selected + 1)}
          forcePage={Math.max(currentPage - 1, 0)}
        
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

      <ToastContainer />
      
      {/* Email Permission Modal */}
      <EmailPermissionModal
        isOpen={showEmailModal}
        onClose={handleEmailModalClose}
        onConfirm={handleEmailConfirm}
        onCancel={handleEmailCancel}
        vendorName={pendingPOCreation?.vendorGroups ? 
          Object.values(pendingPOCreation.vendorGroups).map(group => group.vendor).join(', ') : 
          'Supplier'
        }
        itemCount={pendingPOCreation?.selectedItems?.length || 0}
        isSendingEmail={isSendingEmail}
        isSubmitting={isCreatingPO && !isSendingEmail}
      />
    </div>
  );
}

export default PurchaseOrder;
