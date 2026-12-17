import React, { useState, useEffect } from "react";
import { HiOutlineX, HiOutlineTruck } from "react-icons/hi";
import { toast } from "react-toastify";
import { formatDateOnly } from "../Universal/formatDate";
import { formatDateOnly } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";
import Loader from "../Universal/Loader";

function DispatchOrderModal({ onClose, onSubmit, poData, selectedItems }) {
  const [dispatchData, setDispatchData] = useState({
    dispatchDate: new Date().toISOString().split('T')[0],
    dispatchMode: "",
    vehicleNumber: "",
    driverName: "",
    driverPhone: "",
    remarks: "",
    items: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { backendUrl } = useTheme();

  // Initialize dispatch data with selected items
  useEffect(() => {
    if (selectedItems && selectedItems.length > 0) {
      const itemsData = selectedItems.map(item => ({
        itemId: item.item._id,
        lineItemId: item.item.lineItemId || item.item._id || null,
        releaseOrderId: item.item.releaseOrderId || null,
        itemCode: item.item.itemId?.SKU_Code || "",
        itemName: item.item.itemId?.itemName || "",
        itemType: item.item.itemId?.type || "RM",
        scheduleQty: item.item.scheduleQty || 0,
        dispatchQty: item.item.scheduleQty || 0, // Pre-fill with schedule quantity
        ratePerUnit: item.item.ratePerUnit || 0,
        lastDeliveryDate: item.item.lastDeliveryDate || "",
        batchQtyTotal: item.item.batchQtyTotal || 0,
        poId: item.poId,
        porNo: item.po.porNo || ""
      }));

      setDispatchData(prev => ({
        ...prev,
        items: itemsData
      }));
    }
  }, [selectedItems]);

  const handleInputChange = (field, value) => {
    setDispatchData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleItemQuantityChange = (itemIndex, field, value) => {
    setDispatchData(prev => ({
      ...prev,
      items: prev.items.map((item, index) => 
        index === itemIndex 
          ? { ...item, [field]: value }
          : item
      )
    }));
  };

  const validateForm = () => {
    if (!dispatchData.dispatchDate) {
      toast.error("Please select dispatch date");
      return false;
    }
    if (!dispatchData.dispatchMode) {
      toast.error("Please select dispatch mode");
      return false;
    }
    if (!dispatchData.vehicleNumber) {
      toast.error("Please enter vehicle number");
      return false;
    }
    if (!dispatchData.driverName) {
      toast.error("Please enter driver name");
      return false;
    }
    if (dispatchData.items.length === 0) {
      toast.error("No items selected for dispatch");
      return false;
    }
    
    // Validate quantities
    for (let i = 0; i < dispatchData.items.length; i++) {
      const item = dispatchData.items[i];
      if (item.dispatchQty <= 0) {
        toast.error(`Please enter valid dispatch quantity for ${item.itemName}`);
        return false;
      }
      if (item.dispatchQty > item.scheduleQty) {
        toast.error(`Dispatch quantity cannot exceed schedule quantity for ${item.itemName}`);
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
      // Prepare the payload
      const payload = {
        dispatchDate: dispatchData.dispatchDate,
        dispatchMode: dispatchData.dispatchMode,
        vehicleNumber: dispatchData.vehicleNumber,
        driverName: dispatchData.driverName,
        driverPhone: dispatchData.driverPhone,
        remarks: dispatchData.remarks,
        poId: poData.po._id,
        porNo: poData.po.porNo,
        customerId: poData.po.customer?._id,
        customerName: poData.po.customer?.customerName,
        items: dispatchData.items.map(item => ({
          itemId: item.itemId,
          lineItemId: item.lineItemId || null,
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
        })),
        createdBy: localStorage.getItem("userId"),
        createdAt: new Date().toISOString()
      };

      console.log("DISPATCH ORDER PAYLOAD:", JSON.stringify(payload, null, 2));

      const token = localStorage.getItem("token");
      const response = await fetch(`${backendUrl}/api/dispatch-orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create dispatch order');
      }

      const result = await response.json();

      toast.success("Dispatch order created successfully!");
      onSubmit(result.data);
      
    } catch (error) {
      console.error("Error creating dispatch order:", error);
      toast.error(`Failed to create dispatch order: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelStyle = "block text-xs text-gray-700 font-medium mb-1";
  const inputStyle =
    "w-full text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-red-500";

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg w-11/12 overflow-auto max-h-[90vh] relative">
        <Loader loading={isSubmitting} />
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">
            Create Dispatch Order
          </h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-2 rounded-md mb-6">
            {/* PO Information */}
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <h3 className="text-lg underline underline-offset-4 font-semibold mb-3">
                Purchase Order Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                <div>
                  <label className={labelStyle}>POR No.</label>
                  <input
                    type="text"
                    value={poData?.po?.porNo || "-"}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Customer</label>
                  <input
                    type="text"
                    value={poData?.po?.customer?.customerName || "-"}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PO Type</label>
                  <input
                    type="text"
                    value={poData?.po?.typeOfPO || "-"}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PO/RC No.</label>
                  <input
                    type="text"
                    value={poData?.po?.poOrRcNo || "-"}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PO Date</label>
                  <input
                    type="text"
                    value={formatDateOnly(poData?.po?.poDate) || "-"}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Total RM Items</label>
                  <input
                    type="text"
                    value={dispatchData.items.length}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
              </div>
            </div>

            {/* Dispatch Information */}
            <div className="mb-4">
              <h3 className="text-lg underline underline-offset-4 font-semibold mb-3">
                Dispatch Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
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
                    Dispatch Mode <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={dispatchData.dispatchMode}
                    onChange={(e) => handleInputChange("dispatchMode", e.target.value)}
                    className={inputStyle}
                    required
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
                    Vehicle Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={dispatchData.vehicleNumber}
                    onChange={(e) => handleInputChange("vehicleNumber", e.target.value)}
                    placeholder="Enter vehicle number"
                    className={inputStyle}
                    required
                  />
                </div>
                <div>
                  <label className={labelStyle}>
                    Driver Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={dispatchData.driverName}
                    onChange={(e) => handleInputChange("driverName", e.target.value)}
                    placeholder="Enter driver name"
                    className={inputStyle}
                    required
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
                <div className="sm:col-span-6">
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
            <div className="mt-4">
              <h4 className="text-lg underline underline-offset-4 font-semibold mb-2">
                Items to Dispatch
              </h4>
              <div
                className="hidden sm:grid sm:grid-cols-[50px_100px_2fr_80px_80px_100px_100px_100px] gap-2 rounded-sm py-2 mb-2 bg-gray-300 font-semibold text-gray-800 text-xs"
              >
                <span className="pl-2">S. No.</span>
                <span>Item Code</span>
                <span>Item Name</span>
                <span>Type</span>
                <span>Schedule Qty</span>
                <span>Dispatch Qty</span>
                <span>Rate/Unit</span>
                <span>Total Value</span>
              </div>
              {dispatchData.items.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 sm:grid-cols-[50px_100px_2fr_80px_80px_100px_100px_100px] gap-2 mb-4 sm:mb-2 border sm:border-0 p-2 sm:p-0 rounded"
                >
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>S. No.</label>
                    <div className="flex items-center h-8 text-sm">{index + 1}</div>
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>Item Code</label>
                    <div className="flex items-center h-8 text-sm">{item.itemCode}</div>
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>Item Name</label>
                    <div className="flex items-center h-8 text-sm">{item.itemName}</div>
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>Type</label>
                    <div className="flex items-center h-8">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                        {item.itemType}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>Schedule Qty</label>
                    <div className="flex items-center h-8 text-sm">{item.scheduleQty}</div>
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      Dispatch Qty <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={item.scheduleQty}
                      value={item.dispatchQty}
                      onChange={(e) => handleItemQuantityChange(index, "dispatchQty", parseFloat(e.target.value) || 0)}
                      className={inputStyle}
                      required
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>Rate/Unit</label>
                    <div className="flex items-center h-8 text-sm">₹{item.ratePerUnit}</div>
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>Total Value</label>
                    <div className="flex items-center h-8 text-sm font-medium">
                      ₹{(item.dispatchQty * item.ratePerUnit).toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <h3 className="text-lg underline underline-offset-4 font-semibold mb-3">
                Dispatch Summary
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className={labelStyle}>Total Items</label>
                  <input
                    type="text"
                    value={dispatchData.items.length}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Total Quantity</label>
                  <input
                    type="text"
                    value={dispatchData.items.reduce((sum, item) => sum + (item.dispatchQty || 0), 0)}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Total Value</label>
                  <input
                    type="text"
                    value={`₹${dispatchData.items.reduce((sum, item) => 
                      sum + ((item.dispatchQty || 0) * (item.ratePerUnit || 0)), 0
                    ).toFixed(2)}`}
                    disabled
                    className={`${inputStyle} bg-gray-100 cursor-not-allowed`}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DispatchOrderModal;
