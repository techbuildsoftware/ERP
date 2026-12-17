import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Select from "react-select";
import {
  HiOutlineTrash,
  HiOutlineX,
  HiArrowCircleDown,
  HiDocumentText,
} from "react-icons/hi";
import { FaPlus, FaFilePdf } from "react-icons/fa";
import SFGNestedDetails from "./../SFG/SFGNestedDetails";
import ReleaseOrderModal from "./ReleaseOrderModal";
import ViewReleaseOrdersModal from "./ViewReleaseOrdersModal";
import { useTheme } from "../../context/ThemeContext";
import TabSelector from "../Universal/TabSelector";

const VALID_SALES_CATEGORIES = ["LT", "HT", "COPPER", "OTHERS"];
const DEFAULT_SALES_CATEGORY = "LT";

const normalizeSalesCategory = (value) =>
  VALID_SALES_CATEGORIES.includes(value) ? value : DEFAULT_SALES_CATEGORY;

const getCustomerId = (customer) => customer?._id || customer?.value || customer || "";

export const initialPurchaseOrderState = {
  porNo: "",
  customer: null,
  enquiryRegistrationNo: "",
  typeOfPO: "single-po",
  poOrRcNo: "",
  poDate: "",
  poOrRcValue: "",
  rcValidity: "",
  pbgNo: "",
  pbgSecurityAmt: "",
  warrentyPeriod: "",
  ldConditions: "",
  linkPOCopy: [],
  linkTS_DRG_GTP: [],
  remarks: "",
  lastUpdated: new Date().toISOString().slice(0, 10),
  items: [
    {
      itemId: null,
      ratePerUnit: "",
      roNo: "",
      roCopy: [],
      scheduleQty: "",
      fAndIPerUnit: "",
      gstPerUnit: "",
      lastDeliveryDate: "",
      batchQtyTotal: "",
      salesCategory: DEFAULT_SALES_CATEGORY,
    },
  ],
  releaseOrders: [],
};

export const initialItemState = {
  itemId: null,
  ratePerUnit: "",
  roNo: "",
  roCopy: [],
  scheduleQty: "",
  fAndIPerUnit: "",
  gstPerUnit: "",
  lastDeliveryDate: "",
  batchQtyTotal: "",
  salesCategory: DEFAULT_SALES_CATEGORY,
};

function AddCustomerOrderModal({
  onClose,
  onSubmit,
  purchaseOrder,
  isEdit = false,
}) {
  const [formData, setFormData] = useState(
    isEdit && purchaseOrder
      ? {
          ...purchaseOrder,
          customer: purchaseOrder.customer || null,
          linkPOCopy: purchaseOrder.linkPOCopy || [],
          linkTS_DRG_GTP: purchaseOrder.linkTS_DRG_GTP || [],
          items: (purchaseOrder.items || []).map((item) => ({
            ...item,
            itemId: item.itemId,
            roCopy: item.roCopy || [],
          })),
          releaseOrders: purchaseOrder.releaseOrders || [],
        }
      : initialPurchaseOrderState
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableItems, setAvailableItems] = useState([]);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [activeTab, setActiveTab] = useState(
    isEdit && purchaseOrder ? purchaseOrder.typeOfPO : "single-po"
  );
  const [roModalOpen, setRoModalOpen] = useState(false);
  const [viewRoModalOpen, setViewRoModalOpen] = useState(false);
  const { backendUrl } = useTheme();
  const backendOrigin = backendUrl.replace(/\/api\/?$/, "");

  const normalizeFileUrl = (file) => {
    if (!file || typeof file !== "string") return "#";
    if (/^https?:\/\//i.test(file) || /^blob:/i.test(file)) return file;
    if (file.startsWith("/")) return `${backendOrigin}${file}`;
    return `${backendOrigin}/${file}`;
  };

  // Function to get next POR number from backend
  const generateNextPORNumber = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${backendUrl}/api/purchaseOrders/last-por-number`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // backend returns { lastPorNo, nextPorNo }
      const next = response?.data?.nextPorNo;
      if (next && typeof next === 'string') return next;

      // fallback to PO-1000 if backend doesn't return expected value
      return 'PO-1000';
    } catch (error) {
      console.error('Error fetching last POR number:', error);
      // Fallback to PO-1000 if API fails
      return 'PO-1000';
    }
  };

  // Function to initialize POR number
  const initializePORNumber = async () => {
    if (!isEdit && !formData.porNo) {
      const porNumber = await generateNextPORNumber();
      setFormData((prev) => ({
        ...prev,
        porNo: porNumber,
      }));
    }
  };

  // Fetch customers on mount
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem("token");
        const customersResponse = await axios.get(`${backendUrl}/api/customers`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        
        // Format customers for react-select
        const formattedCustomers = customersResponse.data.map((customer) => ({
          ...customer,
          value: customer._id,
          label: `${customer.customerName} (${customer.customerCode})`
        }));
        
        setAvailableCustomers(formattedCustomers);
        
        // If in edit mode and customer exists but not formatted, format it
        if (isEdit && purchaseOrder?.customer && !formData.customer?.value) {
          const customerId = typeof purchaseOrder.customer === 'string' 
            ? purchaseOrder.customer 
            : purchaseOrder.customer._id || purchaseOrder.customer;
          
          const matchedCustomer = formattedCustomers.find(
            c => c._id === customerId || c.value === customerId
          );
          
          if (matchedCustomer) {
            setFormData((prev) => ({
              ...prev,
              customer: matchedCustomer
            }));
          }
        }
      } catch (error) {
        toast.error("Failed to fetch customers");
        setAvailableCustomers([]);
      }
    };

    fetchCustomers();
    initializePORNumber();
  }, [isEdit, backendUrl, purchaseOrder]);

  // Fetch customer mapped items when customer is selected or on edit mode
  useEffect(() => {
    const fetchCustomerItemsOnly = async () => {
      if (!formData.customer?.value) {
        setAvailableItems([]);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(
          `${backendUrl}/api/items/customer/${formData.customer.value}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (response.data.success) {
          setAvailableItems(response.data.data);
        } else {
          setAvailableItems([]);
        }
      } catch (error) {
        console.error("Failed to fetch customer items:", error);
        toast.error("Failed to fetch customer items");
        setAvailableItems([]);
      }
    };

    const fetchCustomerItems = async () => {
      // In edit mode, preserve existing items and add customer mapped items
      if (isEdit && formData.items && formData.items.length > 0) {
        try {
          // First, fetch all items to get details of existing items
          const token = localStorage.getItem("token");
          const allItemsResponse = await axios.get(`${backendUrl}/api/items`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          
          let existingItemIds = [];
          if (formData.items) {
            existingItemIds = formData.items
              .map(item => item.itemId?._id || item.itemId)
              .filter(id => id);
          }
          
          // Get all available items
          const allItems = allItemsResponse.data.success ? allItemsResponse.data.data : [];
          
          // Get customer mapped items if customer is selected
          let customerMappedItems = [];
          if (formData.customer?.value) {
            try {
              const customerItemsResponse = await axios.get(
                `${backendUrl}/api/items/customer/${formData.customer.value}`,
                {
                  headers: { Authorization: `Bearer ${token}` },
                }
              );
              customerMappedItems = customerItemsResponse.data.success 
                ? customerItemsResponse.data.data 
                : [];
            } catch (error) {
              console.error("Failed to fetch customer items:", error);
            }
          }
          
          // Combine: existing items + customer mapped items (avoid duplicates)
          const existingItemsMap = new Map();
          allItems.forEach(item => {
            if (existingItemIds.includes(item.value || item._id)) {
              existingItemsMap.set(item.value || item._id, item);
            }
          });
          
          const customerItemsMap = new Map();
          customerMappedItems.forEach(item => {
            customerItemsMap.set(item.value || item._id, item);
          });
          
          // Merge both maps (customer items take priority for duplicates)
          const mergedItems = [
            ...Array.from(existingItemsMap.values()),
            ...Array.from(customerItemsMap.values()).filter(
              item => !existingItemsMap.has(item.value || item._id)
            )
          ];
          
          setAvailableItems(mergedItems);
        } catch (error) {
          console.error("Failed to fetch items:", error);
          // Fallback: if error, just fetch customer items
          if (formData.customer?.value) {
            await fetchCustomerItemsOnly();
          }
        }
      } else if (formData.customer?.value) {
        // Normal flow: just fetch customer mapped items
        fetchCustomerItemsOnly();
      } else {
        setAvailableItems([]);
      }
    };

    fetchCustomerItems();
  }, [formData.customer, backendUrl, isEdit, formData.items]);

  const handleTabChange = async (poType) => {
    if (isEdit) return;
    setActiveTab(poType);
    const porNumber = await generateNextPORNumber();
    setFormData({
      ...initialPurchaseOrderState,
      typeOfPO: poType,
      porNo: porNumber,
    });
  };

  const handlePOChange = (e) => {
    const { name, value, files } = e.target;
    // For warranty period, only allow numeric values without decimals
    if (name === "warrentyPeriod") {
      // Remove any non-numeric characters and decimals
      const numericValue = value.replace(/[^0-9]/g, '');
      setFormData((prev) => ({
        ...prev,
        [name]: numericValue,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: files ? Array.from(files) : value,
      }));
    }
  };

  const handleCustomerChange = (selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      customer: selectedOption,
    }));
  };

  const handleItemChange = (itemIndex, field, value) => {
    const updatedItems = formData.items.map((item, i) =>
      i === itemIndex ? { ...item, [field]: value } : item
    );
    setFormData((prev) => ({
      ...prev,
      items: updatedItems,
    }));
  };

  const addItemRow = () => {
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, { ...initialItemState }],
    }));
  };

  const removeItemRow = (itemIndex) => {
    if (formData.items.length === 1) return;
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== itemIndex),
    }));
  };

  const handleAddReleaseOrder = (roData) => {
    console.log("🎯 AddCustomerOrder handleAddReleaseOrder called");
    console.log("📥 Received roData:", {
      roNo: roData.roNo,
      isEditing: roData.isEditing,
      existingROId: roData.existingROId,
      itemsCount: roData.items?.length || 0,
      roCopy: roData.roCopy,
      fullData: roData
    });
    
    // Validate that we have required data
    if (!roData.roNo || !roData.items || roData.items.length === 0) {
      console.error("❌ Invalid release order data:", roData);
      toast.error("Release order must have RO No. and at least one item");
      return;
    }
    
    setFormData((prev) => {
      console.log("🔍 Before update - releaseOrders:", prev.releaseOrders?.map(ro => ({
        _id: ro._id,
        roNo: ro.roNo,
        itemsCount: ro.items?.length || 0
      })));
      
      let updatedReleaseOrders = [...(prev.releaseOrders || [])];
      
      // If editing an existing RO, update it; otherwise add as new
      if (roData.isEditing && roData.existingROId) {
        // Update existing release order
        const existingIndex = updatedReleaseOrders.findIndex(
          ro => ro._id === roData.existingROId || 
                (typeof ro === 'object' && ro._id && ro._id.toString() === roData.existingROId?.toString())
        );
        
        if (existingIndex >= 0) {
          console.log("🔄 Updating existing RO at index:", existingIndex);
          updatedReleaseOrders[existingIndex] = roData;
        } else {
          console.log("⚠️ Existing RO not found, adding as new");
          updatedReleaseOrders.push(roData);
        }
      } else {
        // Add new release order
        console.log("➕ Adding new release order");
        updatedReleaseOrders.push(roData);
      }
      
      console.log("✅ Final releaseOrders after merge:", updatedReleaseOrders.map(ro => ({
        _id: ro._id,
        roNo: ro.roNo,
        itemsCount: ro.items?.length || 0
      })));
      
      return {
        ...prev,
        releaseOrders: updatedReleaseOrders
      };
    });
  };

  // const formatOptionLabel = (option) =>
  //   `${option.SKU_Code || option.SKU_Code} - ${option.itemName} - ${
  //     option.description
  //   } - ${option.hsnSac} - ${option.type} - ${option.uom}`;

  const formatOptionLabel = (option) =>
    `${option.SKU_Code || option.SKU_Code} - ${option.itemName} - ${
      option.type
    } - ${option.conversionUom || option.uom}`;

  const formatCustomerLabel = (option) => option.customerName;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const config = {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      };

      const customerId = getCustomerId(formData.customer);
      if (!customerId) {
        toast.error("Please select customer before saving customer order.");
        return;
      }

      const submitData = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (key === "items") {
          const itemsPayload = value.map((item) => ({
            itemId: item.itemId?._id || item.itemId || "",
            ratePerUnit: item.ratePerUnit,
            salesCategory: normalizeSalesCategory(item.salesCategory),
            ...(activeTab !== "rc-po" && {
              roNo: item.roNo || "",
              roCopy: item.roCopy || [],
              scheduleQty: item.scheduleQty,
              fAndIPerUnit: item.fAndIPerUnit,
              gstPerUnit: item.gstPerUnit,
              lastDeliveryDate: item.lastDeliveryDate,
              batchQtyTotal: item.batchQtyTotal,
            }),
          }));
          submitData.append(
            `purchaseOrder[${key}]`,
            JSON.stringify(itemsPayload)
          );
        } else if (key === "releaseOrders") {
          // Only send NEW release orders (those without _id) or ones being edited
          // Existing ones are already in the database and will be preserved
          const newReleaseOrders = value.filter(ro => 
            !ro._id || ro.isEditing // Include if no _id (new) or if editing
          );
          
          console.log("🔍 Filtering release orders to send:", {
            total: value.length,
            new: newReleaseOrders.length,
            existing: value.length - newReleaseOrders.length
          });
          
          const roPayload = newReleaseOrders.map((ro, index) => {
            if (ro.roCopy && Array.isArray(ro.roCopy)) {
              // Filter out file strings (from database) and only include actual File objects
              const fileObjects = ro.roCopy.filter(file => file instanceof File);
              fileObjects.forEach((file, fileIndex) => {
                submitData.append(
                  `purchaseOrder[releaseOrders][${index}][roCopy]`,
                  file
                );
              });
            }
            return {
              roNo: ro.roNo || "",
              roCopy: ro.roCopy || [],
              isEditing: ro.isEditing || false,
              existingROId: ro.existingROId || ro._id || null,
              items: ro.items.map((item) => {
                // Handle both structures: item.item._id (from modal) or item.itemId (from database)
                const itemId = item.item?._id || item.itemId?._id || item.itemId || "";
                return {
                  itemId: itemId,
                  ratePerUnit: item.ratePerUnit || "",
                  salesCategory: normalizeSalesCategory(item.salesCategory),
                  scheduleQty: item.scheduleQty || "",
                  fAndIPerUnit: item.fAndIPerUnit || "",
                  gstPerUnit: item.gstPerUnit || "",
                  lastDeliveryDate: item.lastDeliveryDate || "",
                  batchQtyTotal: item.batchQtyTotal || "",
                };
              }).filter(item => item.itemId), // Filter out items without valid itemId
            };
          }).filter((ro) => ro.roNo && ro.items.length > 0); // Only include ROs with items
          
          console.log("📤 Sending roPayload to backend:", roPayload.map(ro => ({
            roNo: ro.roNo,
            itemsCount: ro.items?.length || 0,
            isEditing: ro.isEditing,
            existingROId: ro.existingROId,
            itemIds: ro.items.map(i => i.itemId)
          })));
          submitData.append(`purchaseOrder[${key}]`, JSON.stringify(roPayload));
        } else if (key === "linkPOCopy" && Array.isArray(value)) {
          value.forEach((file) => {
            submitData.append(`purchaseOrder[${key}]`, file);
          });
        } else if (key === "linkTS_DRG_GTP" && Array.isArray(value)) {
          value.forEach((file) => {
            submitData.append(`purchaseOrder[${key}]`, file);
          });
        } else if (key !== "customer") {
          submitData.append(`purchaseOrder[${key}]`, value);
        } else if (key === "customer" && value) {
          submitData.append(`purchaseOrder[${key}]`, customerId);
        }
      });

      if (isEdit) {
        await axios.put(
          `${backendUrl}/api/purchaseOrders/${formData._id}`,
          submitData,
          config
        );
        toast.success("Customer Order updated successfully!");
      } else {
        await axios.post(
          `${backendUrl}/api/purchaseOrders`,
          submitData,
          config
        );
        toast.success("Customer Order added successfully!");
      }

      onSubmit && onSubmit();
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          `Error ${isEdit ? "updating" : "adding"} customer order.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelStyle = "block text-[11px] text-gray-700 font-medium mb-0.5";
  const inputStyle =
    "w-full text-xs h-[28px] bg-white border border-gray-300 rounded-md px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-red-500";


  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-4 rounded-2xl shadow-2xl w-full max-w-7xl overflow-auto max-h-[95vh] border border-gray-100">
        <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            {isEdit ? "Edit Customer Order" : "Add Customer Order"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="flex mb-3 relative">
            <div className="flex justify-center z-10 w-full sm:w-auto">
              <TabSelector
                tabs={[
                  { id: "single-po", label: "Single PO" },
                  { id: "scatter-po", label: "Scatter PO" },
                  { id: "rc-po", label: "Rate Contract PO" },
                ]}
                activeTab={activeTab}
                onTabChange={(id) => {
                  if (!isEdit) handleTabChange(id);
                }}
              />
            </div>
            {isEdit && <div className="absolute inset-0 bg-white/50 z-20 cursor-not-allowed"></div>}
          </div>
          <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100 mb-3">
            <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
              <div>
                <label className={labelStyle}>
                  POR No. <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="porNo"
                  value={formData.porNo}
                  disabled
                  required
                  className={`${inputStyle} bg-gray-200 cursor-not-allowed`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelStyle}>
                  Customer Name <span className="text-red-600">*</span>
                </label>
                <Select
                  value={formData.customer}
                  onChange={handleCustomerChange}
                  options={availableCustomers}
                  placeholder="Select Customer..."
                  isSearchable
                  required
                  className="text-sm bg-white"
                  menuPosition="fixed"
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    control: (provided) => ({
                      ...provided,
                      minHeight: "28px",
                      height: "28px",
                    }),
                    valueContainer: (provided) => ({
                      ...provided,
                      height: "28px",
                      padding: "0 6px",
                    }),
                    input: (provided) => ({ ...provided, margin: 0 }),
                    indicatorsContainer: (provided) => ({
                      ...provided,
                      height: "28px",
                    }),
                  }}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  Enquiry Registration No{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="enquiryRegistrationNo"
                  value={formData.enquiryRegistrationNo}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  Type of PO <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={
                    activeTab === "single-po"
                      ? "Single PO"
                      : activeTab === "scatter-po"
                      ? "Scatter PO"
                      : "Rate Contract PO"
                  }
                  disabled
                  required
                  className={`${inputStyle} bg-gray-100`}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  {activeTab === "rc-po" ? "RC No." : "PO No."}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="poOrRcNo"
                  value={formData.poOrRcNo}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  {activeTab === "rc-po" ? "RC Value" : "PO Basic Amount"}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="poOrRcValue"
                  value={formData.poOrRcValue}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  PO Date <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  name="poDate"
                  value={formData.poDate}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              {activeTab === "rc-po" && (
                <div>
                  <label className={labelStyle}>
                    RC Validity <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="date"
                    name="rcValidity"
                    required
                    value={formData.rcValidity}
                    onChange={handlePOChange}
                    className={inputStyle}
                  />
                </div>
              )}
              <div>
                <label className={labelStyle}>
                  PBG No. <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="pbgNo"
                  required
                  value={formData.pbgNo}
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  PBG/Security Amt <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="pbgSecurityAmt"
                  required
                  value={formData.pbgSecurityAmt}
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>
                  Warranty Period (Months) <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="warrentyPeriod"
                  required
                  value={formData.warrentyPeriod}
                  onChange={handlePOChange}
                  placeholder="e.g. 12"
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>LD Conditions</label>
                <input
                  type="text"
                  name="ldConditions"
                  value={formData.ldConditions}
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Link PO Copy</label>
                <input
                  type="file"
                  name="linkPOCopy"
                  onChange={handlePOChange}
                  className={inputStyle}
                  multiple
                />
              </div>
              <div>
                <label className={labelStyle}>Link to TS, DRG and GTP</label>
                <input
                  type="file"
                  name="linkTS_DRG_GTP"
                  onChange={handlePOChange}
                  className={inputStyle}
                  multiple
                />
              </div>

              {/* Render Existing Files spanning all columns */}
              {(formData.linkPOCopy.length > 0 || formData.linkTS_DRG_GTP.length > 0) && (
                <div className="sm:col-span-8 flex flex-col gap-2 mt-1 mb-2 text-xs text-gray-700 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                  {formData.linkPOCopy.length > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-800 whitespace-nowrap">Existing PO Files:</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {formData.linkPOCopy.map((file, index) => file ? (
                          <a
                            key={index}
                            href={typeof file === 'string' ? normalizeFileUrl(file) : '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-red-600 hover:text-red-700 bg-white border border-red-100 px-2.5 py-1 rounded shadow-sm flex items-center gap-1.5 hover:shadow-md transition-shadow"
                          >
                            <FaFilePdf size={14} className="shrink-0" />
                            <span className="truncate max-w-[300px]">{typeof file === 'string' ? file.split('/').pop() : file.name}</span>
                          </a>
                        ) : null)}
                      </div>
                    </div>
                  )}
                  {formData.linkTS_DRG_GTP.length > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-800 whitespace-nowrap">Existing TS/DRG/GTP Files:</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {formData.linkTS_DRG_GTP.map((file, index) => file ? (
                          <a
                            key={index}
                            href={typeof file === 'string' ? normalizeFileUrl(file) : '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-red-600 hover:text-red-700 bg-white border border-red-100 px-2.5 py-1 rounded shadow-sm flex items-center gap-1.5 hover:shadow-md transition-shadow"
                          >
                            <FaFilePdf size={14} className="shrink-0" />
                            <span className="truncate max-w-[300px]">{typeof file === 'string' ? file.split('/').pop() : file.name}</span>
                          </a>
                        ) : null)}
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="sm:col-span-8">
                <label className={labelStyle}>Remarks</label>
                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handlePOChange}
                  rows="2"
                  className={inputStyle}
                />
              </div>
            </div>
            <div className="mt-4 border-t border-gray-100 pt-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold tracking-wide text-gray-700 uppercase flex items-center gap-1.5">
                  <span className="bg-red-100 text-red-600 px-1.5 rounded-md">{formData.items.length}</span> Items
                </h3>
              </div>
              <div
                className={`hidden sm:grid ${
                  activeTab === "rc-po"
                    ? "sm:grid-cols-[2fr_100px_140px]"
                    : "sm:grid-cols-[2fr_100px_100px_60px_80px_140px_100px_140px]"
                } gap-1.5 rounded-t-xl py-2 mb-1.5 bg-gray-100/80 text-gray-600 uppercase text-[10px] tracking-wider font-bold border-b border-gray-200`}
              >
                <span className="pl-2">
                  Item Name <span className="text-red-600">*</span>
                </span>
                <span>
                  Rate/Unit <span className="text-red-600">*</span>
                </span>
                <span>
                  Sales Category <span className="text-red-600">*</span>
                </span>
                {activeTab !== "rc-po" && (
                  <>
                    <span>
                      F&I/Unit <span className="text-red-600">*</span>
                    </span>
                    <span>
                      GST (%) <span className="text-red-600">*</span>
                    </span>
                    <span title="Scheduled Qty.">
                      Sch. Qty <span className="text-red-600">*</span>
                    </span>
                    <span title="Last Delivery Date">
                      Last Del. Date <span className="text-red-600">*</span>
                    </span>
                    <span>
                      Batch Qty Total <span className="text-red-600">*</span>
                    </span>
                  </>
                )}
              </div>
              {formData.items.map((item, itemIndex) => (
                <React.Fragment key={itemIndex}>
                  <div
                    className={`grid grid-cols-1 ${
                      activeTab === "rc-po"
                        ? "sm:grid-cols-[2fr_100px_140px]"
                        : "sm:grid-cols-[2fr_100px_100px_60px_80px_140px_100px_140px]"
                    } gap-1.5 mb-2 border sm:border-0 p-2 sm:p-0 rounded`}
                  >
                    <div>
                      <label className={`${labelStyle} sm:hidden`}>Item</label>
                      <Select
                        value={item.itemId}
                        onChange={(selectedOption) =>
                          handleItemChange(itemIndex, "itemId", selectedOption)
                        }
                        options={availableItems}
                        getOptionLabel={formatOptionLabel}
                        getOptionValue={(option) => option._id}
                        placeholder="Select Item..."
                        isSearchable
                        className="text-sm bg-white"
                        menuPosition="fixed"
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                          control: (provided) => ({
                            ...provided,
                            minHeight: "28px",
                            height: "28px",
                          }),
                          valueContainer: (provided) => ({
                            ...provided,
                            height: "28px",
                            padding: "0 6px",
                          }),
                          singleValue: (provided) => ({
                            ...provided,
                            fontSize: "0.75rem",
                          }),
                          input: (provided) => ({
                            ...provided,
                            margin: 0,
                            fontSize: "0.75rem",
                          }),
                          placeholder: (provided) => ({
                            ...provided,
                            fontSize: "0.75rem",
                          }),
                          indicatorsContainer: (provided) => ({
                            ...provided,
                            height: "28px",
                          }),
                        }}
                      />
                    </div>
                    <div>
                      <label className={`${labelStyle} sm:hidden`}>
                        Rate Per Unit <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        name="ratePerUnit"
                        value={item.ratePerUnit}
                        onChange={(e) =>
                          handleItemChange(
                            itemIndex,
                            "ratePerUnit",
                            e.target.value
                          )
                        }
                        placeholder="Rate Per Unit"
                        required
                        className={inputStyle}
                      />
                    </div>
                    {/* Sales Category - Merged Action Button for RC-PO */}
                    <div className={activeTab === 'rc-po' ? 'flex items-center gap-1' : ''}>
                      <div className="w-full">
                        <label className={`${labelStyle} sm:hidden`}>
                            Sales Category <span className="text-red-600">*</span>
                        </label>
                        <select
                            name="salesCategory"
                            value={item.salesCategory}
                            onChange={(e) =>
                            handleItemChange(
                                itemIndex,
                                "salesCategory",
                                e.target.value
                            )
                            }
                            required
                            className={inputStyle}
                        >
                            <option value="">Select Category</option>
                            <option value="LT">LT</option>
                            <option value="HT">HT</option>
                            <option value="COPPER">COPPER</option>
                            <option value="OTHERS">OTHERS</option>
                        </select>
                      </div>
                      {activeTab === 'rc-po' && formData.items.length > 1 && (
                         <button
                           type="button"
                           onClick={() => removeItemRow(itemIndex)}
                           className="text-red-600 hover:text-red-800 p-1"
                           title="Remove Item"
                         >
                           <HiOutlineTrash size={18} />
                         </button>
                      )}
                    </div>

                    {activeTab !== "rc-po" && (
                      <>
                        <div>
                          <label className={`${labelStyle} sm:hidden`}>
                            F & I Per Unit{" "}
                            <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="text"
                            name="fAndIPerUnit"
                            value={item.fAndIPerUnit}
                            onChange={(e) =>
                              handleItemChange(
                                itemIndex,
                                "fAndIPerUnit",
                                e.target.value
                              )
                            }
                            placeholder="F & I Per Unit"
                            required
                            className={inputStyle}
                          />
                        </div>
                        <div>
                          <label className={`${labelStyle} sm:hidden`}>
                            GST (%) <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="text"
                            name="gstPerUnit"
                            value={item.gstPerUnit}
                            onChange={(e) =>
                              handleItemChange(
                                itemIndex,
                                "gstPerUnit",
                                e.target.value
                              )
                            }
                            placeholder="GST (%)"
                            required
                            className={inputStyle}
                          />
                        </div>
                        <div>
                          <label className={`${labelStyle} sm:hidden`}>
                            Schedule Qty <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="number"
                            name="scheduleQty"
                            value={item.scheduleQty}
                            onChange={(e) =>
                              handleItemChange(
                                itemIndex,
                                "scheduleQty",
                                e.target.value
                              )
                            }
                            placeholder="Schedule Qty"
                            required
                            className={inputStyle}
                          />
                        </div>
                        <div>
                          <label className={`${labelStyle} sm:hidden`}>
                            Last Delivery Date{" "}
                            <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="date"
                            name="lastDeliveryDate"
                            value={item.lastDeliveryDate}
                            onChange={(e) =>
                              handleItemChange(
                                itemIndex,
                                "lastDeliveryDate",
                                e.target.value
                              )
                            }
                            required
                            className={inputStyle}
                          />
                        </div>
                        {/* Batch Qty - Merged Action Button for Single/Scatter PO */}
                        <div className="flex items-center gap-1">
                           <div className="w-full">
                            <label className={`${labelStyle} sm:hidden`}>
                                Batch Qty Total{" "}
                                <span className="text-red-600">*</span>
                            </label>
                            <input
                                type="number"
                                name="batchQtyTotal"
                                value={item.batchQtyTotal}
                                onChange={(e) =>
                                handleItemChange(
                                    itemIndex,
                                    "batchQtyTotal",
                                    e.target.value
                                )
                                }
                                placeholder="Batch Qty Total"
                                required
                                className={inputStyle}
                            />
                          </div>
                          {formData.items.length > 1 && (
                            <button
                                type="button"
                                onClick={() => removeItemRow(itemIndex)}
                                className="text-red-600 hover:text-red-800 p-1"
                                title="Remove Item"
                            >
                                <HiOutlineTrash size={18} />
                            </button>
                            )}
                        </div>
                      </>
                    )}
                  </div>
                </React.Fragment>
              ))}
              </div>
              
              <div className="mt-4 flex justify-start">
                <button
                  type="button"
                  onClick={addItemRow}
                  className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 border border-blue-200 shadow-sm"
                >
                  <FaPlus size={12} /> Add Item
                </button>
                {activeTab === "rc-po" && (
                    <div className="flex gap-2 ml-2">
                      <button
                        type="button"
                        onClick={() => setRoModalOpen(true)}
                        className="px-3 py-1 flex items-center gap-1 bg-teal-600 text-white rounded-md hover:bg-teal-700"
                      >
                        <FaPlus size={16} /> Release Order
                      </button>
                    </div>
                  )}
                </div>
            </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium text-sm"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium text-sm shadow-sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : isEdit ? "Update" : "Submit"}
            </button>
          </div>
        </form>
        {activeTab === "rc-po" && (
          <>
            <ReleaseOrderModal
              isOpen={roModalOpen}
              onClose={() => setRoModalOpen(false)}
              onSubmit={handleAddReleaseOrder}
              availableItems={(() => {
                // Get all items from the form - show ALL items regardless of whether they have release orders
                const allItems = formData.items.map((item) => ({
                  ...item.itemId,
                  ratePerUnit: item.ratePerUnit,
                  salesCategory: item.salesCategory,
                }));
                
                console.log("🔍 Showing all items for Release Order:", {
                  totalItems: allItems.length
                });
                
                return allItems;
              })()}
              existingReleaseOrders={formData.releaseOrders || []}
            />
            <ViewReleaseOrdersModal
              isOpen={viewRoModalOpen}
              onClose={() => setViewRoModalOpen(false)}
              releaseOrders={formData.releaseOrders || []}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default AddCustomerOrderModal;
