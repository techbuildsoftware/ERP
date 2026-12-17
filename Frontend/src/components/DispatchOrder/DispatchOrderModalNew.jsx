import React, { useState, useEffect } from "react";
import { HiOutlineX } from "react-icons/hi";
import { Save, AlertCircle } from "lucide-react";
import { toast } from "react-toastify";
import { formatDateOnly } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";
import axios from "axios";
import Select from "react-select";
import Loader from "../Universal/Loader";

function DispatchOrderModalNew({ onClose, onSubmit }) {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [selectedPO, setSelectedPO] = useState(null);
  const [poItems, setPoItems] = useState([]);
  const [dispatchData, setDispatchData] = useState({
    dispatchDate: new Date().toISOString().split('T')[0],
    invoiceNo: "",
    dispatchMode: "",
    vehicleNumber: "",
    driverName: "",
    driverPhone: "",
    remarks: "",
    items: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingPOs, setLoadingPOs] = useState(false);
  const { backendUrl } = useTheme();

  const token = localStorage.getItem("token");

  // Fetch customers with pending orders
  useEffect(() => {
    const fetchCustomers = async () => {
      setLoadingCustomers(true);
      try {
        const response = await axios.get(
          `${backendUrl}/api/purchaseOrders/dispatch/customers-with-pending`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (response.data.success) {
          const customerOptions = response.data.data.map(customer => ({
            value: customer._id,
            label: customer.customerName,
            customerCode: customer.customerCode
          }));
          setCustomers(customerOptions);
        } else {
          setCustomers([]);
        }
      } catch (error) {
        console.error("Error fetching customers with pending orders:", error);
        toast.error("Failed to fetch customers with pending orders");
        setCustomers([]);
      } finally {
        setLoadingCustomers(false);
      }
    };
    fetchCustomers();
  }, [backendUrl, token]);

  // Fetch purchase orders when customer is selected
  useEffect(() => {
    if (selectedCustomer) {
      const fetchPurchaseOrders = async () => {
        setLoadingPOs(true);
        try {
          const response = await axios.get(
            `${backendUrl}/api/purchaseOrders/dispatch/pending-by-customer/${selectedCustomer.value}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          if (response.data.success) {
            setPurchaseOrders(response.data.data || []);
            setSelectedPO(null);
            setPoItems([]);
            setDispatchData(prev => ({ ...prev, items: [] }));
          }
        } catch (error) {
          console.error("Error fetching purchase orders:", error);
          toast.error("Failed to fetch purchase orders");
          setPurchaseOrders([]);
        } finally {
          setLoadingPOs(false);
        }
      };
      fetchPurchaseOrders();
    } else {
      setPurchaseOrders([]);
      setSelectedPO(null);
      setPoItems([]);
    }
  }, [selectedCustomer, backendUrl, token]);

  // Load items when PO is selected
  useEffect(() => {
    if (selectedPO) {
      const po = purchaseOrders.find(p => p._id === selectedPO.value);
      if (po && po.items) {
        // Populate item details
        const itemsWithDetails = po.items.map(item => {
          const itemId = item.itemId;
          const itemIdValue = itemId?._id || itemId;
          return {
            _id: item._id,
            itemId: itemIdValue,
            lineItemId: item.lineItemId || item._id,
            releaseOrderId: item.releaseOrderId || null,
            itemCode: itemId?.SKU_Code || itemId?.itemCode || "",
            itemName: itemId?.itemName || "",
            itemType: itemId?.type || "RM",
            scheduleQty: item.scheduleQty,
            dispatchedQty: item.dispatchedQty,
            pendingQty: item.pendingQty,
            dispatchQty: 0, // User will enter this
            ratePerUnit: item.ratePerUnit,
            lastDeliveryDate: item.lastDeliveryDate,
            batchQtyTotal: item.batchQtyTotal,
            poId: po._id,
            porNo: po.porNo
          };
        });
        setPoItems(itemsWithDetails);
        setDispatchData(prev => ({
          ...prev,
          items: itemsWithDetails.map(item => ({
            ...item,
            dispatchQty: 0
          }))
        }));
      }
    } else {
      setPoItems([]);
      setDispatchData(prev => ({ ...prev, items: [] }));
    }
  }, [selectedPO, purchaseOrders]);

  const handleInputChange = (field, value) => {
    setDispatchData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleItemQuantityChange = (itemIndex, value) => {
    const numValue = parseFloat(value) || 0;
    setDispatchData(prev => {
      const updatedItems = prev.items.map((item, index) => {
        if (index === itemIndex) {
          // Validate dispatch quantity doesn't exceed pending quantity
          const maxQty = item.pendingQty;
          return {
            ...item,
            dispatchQty: numValue > maxQty ? maxQty : numValue
          };
        }
        return item;
      });
      return { ...prev, items: updatedItems };
    });
  };

  const validateForm = () => {
    if (!selectedCustomer) {
      toast.error("Please select a customer");
      return false;
    }
    if (!selectedPO) {
      toast.error("Please select a purchase order");
      return false;
    }
    if (!dispatchData.dispatchDate) {
      toast.error("Please select dispatch date");
      return false;
    }
    
    // Check if at least one item has dispatch quantity > 0
    const hasItems = dispatchData.items.some(item => item.dispatchQty > 0);
    if (!hasItems) {
      toast.error("Please enter dispatch quantity for at least one item");
      return false;
    }

    // Validate quantities
    for (let i = 0; i < dispatchData.items.length; i++) {
      const item = dispatchData.items[i];
      if (item.dispatchQty > 0 && item.dispatchQty > item.pendingQty) {
        toast.error(`Dispatch quantity cannot exceed pending quantity for ${item.itemName}`);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const po = purchaseOrders.find(p => p._id === selectedPO.value);
      
      // Filter items that have dispatch quantity > 0
      const itemsToDispatch = dispatchData.items
        .filter(item => item.dispatchQty > 0)
        .map(item => ({
          itemId: item.itemId,
          lineItemId: item.lineItemId || item._id || null,
          releaseOrderId: item.releaseOrderId || null,
          itemCode: item.itemCode,
          itemName: item.itemName,
          itemType: item.itemType,
          scheduleQty: item.scheduleQty,
          dispatchQty: parseFloat(item.dispatchQty),
          ratePerUnit: parseFloat(item.ratePerUnit),
          lastDeliveryDate: item.lastDeliveryDate,
          batchQtyTotal: item.batchQtyTotal,
          poId: item.poId,
          porNo: item.porNo
        }));

      // Prepare the payload
      const payload = {
        dispatchDate: dispatchData.dispatchDate,
        invoiceNo: dispatchData.invoiceNo || "",
        dispatchMode: dispatchData.dispatchMode || "",
        vehicleNumber: dispatchData.vehicleNumber || "",
        driverName: dispatchData.driverName || "",
        driverPhone: dispatchData.driverPhone || "",
        remarks: dispatchData.remarks || "",
        poId: po._id,
        porNo: po.porNo,
        customerId: selectedCustomer.value,
        customerName: selectedCustomer.label,
        items: itemsToDispatch,
        createdBy: localStorage.getItem("userId"),
      };

      const response = await axios.post(
        `${backendUrl}/api/dispatch-orders`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        onSubmit(response.data.data);
      } else {
        throw new Error(response.data.message || 'Failed to create dispatch order');
      }
      
    } catch (error) {
      console.error("Error creating dispatch order:", error);
      toast.error(`Failed to create dispatch order: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelStyle = "block text-xs font-medium text-gray-600";
  const inputStyle =
    "w-full mt-0.5 px-2 py-1 border border-gray-300 rounded-sm text-xs focus:outline-none focus:ring-1 focus:ring-blue-500";

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-slate-50 rounded-md p-6 max-h-[90vh] overflow-y-auto w-full max-w-7xl relative" style={{ scrollbarWidth: "thin" }}>
        <Loader loading={isSubmitting} />
        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg font-semibold text-gray-700">Create Dispatch Order</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-700 cursor-pointer -translate-y-2">
            <HiOutlineX size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Content */}
          <div className="">
            {/* Instructions */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium">Instructions:</p>
                  <ul className="mt-1 space-y-1 text-xs">
                    <li>• Select a customer and purchase order to dispatch items</li>
                    <li>• Enter dispatch quantities for items (cannot exceed pending quantity)</li>
                    <li>• Inventory will be automatically updated based on item type (RM/SFG/FG)</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Customer and PO Selection */}
            <div className="mb-4">
              <div className="grid grid-cols-8 gap-2 py-1">
                <div className="col-span-3">
                  <label className={labelStyle}>
                    Customer <span className="text-red-600">*</span>
                  </label>
                  <Select
                    value={selectedCustomer}
                    onChange={setSelectedCustomer}
                    options={customers}
                    isLoading={loadingCustomers}
                    placeholder="Select Customer..."
                    isClearable
                    className="text-xs"
                    menuPosition="fixed"
                    styles={{
                      menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      control: (provided) => ({
                        ...provided,
                        minHeight: "28px",
                        height: "28px",
                        fontSize: "12px",
                        borderColor: "#d1d5db",
                        backgroundColor: "white",
                      }),
                      valueContainer: (provided) => ({
                        ...provided,
                        height: "28px",
                        padding: "0 6px",
                      }),
                      input: (provided) => ({ ...provided, margin: 0, fontSize: "12px" }),
                      indicatorsContainer: (provided) => ({
                        ...provided,
                        height: "28px",
                      }),
                      placeholder: (provided) => ({
                        ...provided,
                        fontSize: "12px",
                      }),
                    }}
                    menuPortalTarget={document.body}
                  />
                </div>
                <div className="col-span-3">
                  <label className={labelStyle}>
                    Purchase Order <span className="text-red-600">*</span>
                  </label>
                  <Select
                    value={selectedPO}
                    onChange={setSelectedPO}
                    options={purchaseOrders.map(po => ({
                      value: po._id,
                      label: `${po.porNo} - ${po.poOrRcNo}`
                    }))}
                    isLoading={loadingPOs}
                    placeholder={selectedCustomer ? "Select Purchase Order..." : "Select customer first"}
                    isDisabled={!selectedCustomer || loadingPOs}
                    isClearable
                    className="text-xs"
                    menuPosition="fixed"
                    styles={{
                      menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      control: (provided) => ({
                        ...provided,
                        minHeight: "28px",
                        height: "28px",
                        fontSize: "12px",
                        borderColor: "#d1d5db",
                      }),
                      valueContainer: (provided) => ({
                        ...provided,
                        height: "28px",
                        padding: "0 6px",
                      }),
                      input: (provided) => ({ ...provided, margin: 0, fontSize: "12px" }),
                      indicatorsContainer: (provided) => ({
                        ...provided,
                        height: "28px",
                      }),
                      placeholder: (provided) => ({
                        ...provided,
                        fontSize: "12px",
                      }),
                    }}
                    menuPortalTarget={document.body}
                  />
                </div>
              </div>
              {selectedPO && (
                <div className="col-span-8 mb-2 p-2 bg-gray-50 rounded-sm border border-gray-200">
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="font-medium text-gray-600">POR No.:</span>{" "}
                      <span className="text-gray-800">{purchaseOrders.find(p => p._id === selectedPO.value)?.porNo || "-"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">PO/RC No.:</span>{" "}
                      <span className="text-gray-800">{purchaseOrders.find(p => p._id === selectedPO.value)?.poOrRcNo || "-"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">PO Date:</span>{" "}
                      <span className="text-gray-800">{formatDateOnly(purchaseOrders.find(p => p._id === selectedPO.value)?.poDate) || "-"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Items:</span>{" "}
                      <span className="text-gray-800">{poItems.length}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dispatch Information */}
            {selectedPO && (
              <>
                <div className="mb-4">
                  <div className="grid grid-cols-8 gap-2 py-1">
                  <div>
                    <label className={labelStyle}>
                      Dispatch Date <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="date"
                      value={dispatchData.dispatchDate}
                      onChange={(e) => handleInputChange("dispatchDate", e.target.value)}
                      className={inputStyle}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>
                      Invoice No
                    </label>
                    <input
                      type="text"
                      value={dispatchData.invoiceNo}
                      onChange={(e) => handleInputChange("invoiceNo", e.target.value)}
                      placeholder="Enter invoice number"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>
                      Dispatch Mode
                    </label>
                    <select
                      value={dispatchData.dispatchMode}
                      onChange={(e) => handleInputChange("dispatchMode", e.target.value)}
                      className={inputStyle}
                    >
                      <option value="">Select Mode</option>
                      <option value="road">Road Transport</option>
                      <option value="rail">Rail Transport</option>
                      <option value="air">Air Transport</option>
                      <option value="sea">Sea Transport</option>
                      <option value="courier">Courier</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelStyle}>
                      Vehicle Number
                    </label>
                    <input
                      type="text"
                      value={dispatchData.vehicleNumber}
                      onChange={(e) => handleInputChange("vehicleNumber", e.target.value)}
                      placeholder="Enter vehicle number"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>
                      Driver Name
                    </label>
                    <input
                      type="text"
                      value={dispatchData.driverName}
                      onChange={(e) => handleInputChange("driverName", e.target.value)}
                      placeholder="Enter driver name"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Driver Phone</label>
                    <input
                      type="tel"
                      value={dispatchData.driverPhone}
                      onChange={(e) => handleInputChange("driverPhone", e.target.value)}
                      placeholder="Enter driver phone"
                      className={inputStyle}
                    />
                  </div>
                    <div className="col-span-6">
                      <label className={labelStyle}>Remarks</label>
                      <textarea
                        value={dispatchData.remarks}
                        onChange={(e) => handleInputChange("remarks", e.target.value)}
                        placeholder="Enter any remarks or special instructions"
                        rows="2"
                        className={inputStyle}
                      />
                    </div>
                  </div>
                </div>

                {/* Items Table */}
                <div className="mb-4">
                  <div className="overflow-x-auto rounded-md shadow-sm border border-gray-300">
                    <table className="min-w-full table-auto text-xs">
                      <thead className="text-white bg-gray-700">
                        <tr>
                          {["S. No.", "Item Code", "Item Name", "Schedule Qty", "Dispatched Qty", "Pending Qty", "Dispatch Qty", "Rate/Unit", "Total Value"].map(h => (
                            <th key={h} className="px-2 py-1 text-left font-normal">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {dispatchData.items.map((item, index) => {
                          const totalValue = ((item.dispatchQty || 0) * (item.ratePerUnit || 0));
                          return (
                            <tr key={index} className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100">
                              <td className="px-2 py-1 font-medium">{index + 1}</td>
                              <td className="px-2 py-1 font-medium">{item.itemCode}</td>
                              <td className="px-2 py-1 max-w-[200px] truncate" title={item.itemName}>
                                {item.itemName}
                              </td>
                              <td className="px-2 py-1">{item.scheduleQty || 0}</td>
                              <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                                {item.dispatchedQty || 0}
                              </td>
                              <td className="px-2 py-1 bg-blue-50 text-blue-600 font-medium">
                                {item.pendingQty || 0}
                              </td>
                              <td className="px-2 bg-green-50 text-green-600 font-medium">
                                <input
                                  type="number"
                                  min="0"
                                  max={item.pendingQty}
                                  step="0.001"
                                  value={item.dispatchQty || ""}
                                  onChange={(e) => handleItemQuantityChange(index, e.target.value)}
                                  className="w-full p-1 outline-none border-gray-300 rounded-sm text-xs"
                                  placeholder="0"
                                  disabled={isSubmitting}
                                />
                              </td>
                              <td className="px-2 py-1">₹{item.ratePerUnit || 0}</td>
                              <td className="px-2 py-1 text-green-600 font-medium">
                                ₹{totalValue.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 py-1 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-sm text-xs hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-sm text-xs hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={isSubmitting || !selectedPO}
            >
              <Save size={16} />
              {isSubmitting ? "Submitting..." : "Save & Dispatch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DispatchOrderModalNew;

