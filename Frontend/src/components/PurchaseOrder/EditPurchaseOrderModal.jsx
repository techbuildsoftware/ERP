import React, { useState, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { HiOutlineTrash, HiOutlineX } from "react-icons/hi";
import { FaPlus } from "react-icons/fa";
// Assuming initialItemState is exported from AddPurchaseOrderModal file or defined here:
export const initialItemState = {
  itemName: "",
  ratePerUnit: "",
  fAndIPerUnit: "",
  gstPerUnit: "",
  scheduleQty: "",
  lastDeliveryDate: "",
  batchQtyTotal: "",
};

function EditPurchaseOrderModal({ purchaseOrder, onClose }) {
  // Initialize state from the provided purchase order
  const [poData, setPoData] = useState({ ...purchaseOrder });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // When purchaseOrder changes, update local state.
  useEffect(() => {
    setPoData({ ...purchaseOrder });
  }, [purchaseOrder]);

  // Handle changes in any PO field.
  const handlePOChange = (e) => {
    const { name, value, files } = e.target;
    setPoData((prev) => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
  };

  // === Item Handlers for the Purchase Order ===
  const handleItemChange = (e, itemIndex) => {
    const { name, value } = e.target;
    const updatedItems = poData.items.map((item, i) =>
      i === itemIndex ? { ...item, [name]: value } : item
    );
    setPoData((prev) => ({ ...prev, items: updatedItems }));
  };

  const addItemRow = () => {
    setPoData((prev) => ({
      ...prev,
      items: [...prev.items, { ...initialItemState }],
    }));
  };

  const removeItemRow = (itemIndex) => {
    setPoData((prev) => {
      if (prev.items.length === 1) return prev;
      const updatedItems = prev.items.filter((_, i) => i !== itemIndex);
      return { ...prev, items: updatedItems };
    });
  };

  // Handle form submission by updating the purchase order via API.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      // Prepare FormData to handle file uploads.
      const formData = new FormData();
      Object.entries(poData).forEach(([key, value]) => {
        if (key === "items") {
          formData.append("items", JSON.stringify(value));
        } else if (
          (key === "linkPOCopy" || key === "linkTS_DRG_GTP") &&
          value
        ) {
          formData.append(key, value);
        } else {
          formData.append(key, value);
        }
      });
      // Update the purchase order using its id (assumes poData.id exists).
      await axios.put(`/api/purchaseOrders/${poData.id}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      toast.success("Purchase Order updated successfully!");
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error updating purchase order."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Shared styles for labels and inputs.
  const labelStyle = "block text-xs text-gray-700 font-medium mb-1";
  const inputStyle =
    "w-full text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-red-500";

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg w-11/12 overflow-auto max-h-[90vh]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Edit Purchase Order</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="border p-4 rounded-md mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
              <div>
                <label className={labelStyle}>POR No.</label>
                <input
                  type="text"
                  name="porNo"
                  value={poData.porNo}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Customer Code</label>
                <input
                  type="text"
                  name="customerCode"
                  value={poData.customerCode}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Customer Name</label>
                <input
                  type="text"
                  name="customerName"
                  value={poData.customerName}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Enquiry Registration No</label>
                <input
                  type="text"
                  name="enquiryRegistrationNo"
                  value={poData.enquiryRegistrationNo}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Type of PO</label>
                <input
                  type="text"
                  name="typeOfPO"
                  value={poData.typeOfPO}
                  onChange={handlePOChange}
                  placeholder='e.g. "RC/PO against RC"'
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Select RC No.</label>
                <input
                  type="text"
                  name="selectedRCNo"
                  value={poData.selectedRCNo}
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>PO No. / RC No.</label>
                <input
                  type="text"
                  name="poOrRcNo"
                  value={poData.poOrRcNo}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>PO Date</label>
                <input
                  type="date"
                  name="poDate"
                  value={poData.poDate}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>PO/RC Value</label>
                <input
                  type="text"
                  name="poOrRcValue"
                  value={poData.poOrRcValue}
                  onChange={handlePOChange}
                  required
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>RC Validity</label>
                <input
                  type="text"
                  name="rcValidity"
                  value={poData.rcValidity}
                  onChange={handlePOChange}
                  placeholder="e.g. 30 days"
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>pbG No.</label>
                <input
                  type="text"
                  name="pbgNo"
                  value={poData.pbgNo}
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>PBG/ Security Amt</label>
                <input
                  type="text"
                  name="pbgSecurityAmt"
                  value={poData.pbgSecurityAmt}
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>Warrenty Period</label>
                <input
                  type="text"
                  name="warrentyPeriod"
                  value={poData.warrentyPeriod}
                  onChange={handlePOChange}
                  placeholder="e.g. 1 Year"
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={labelStyle}>LD Conditions</label>
                <input
                  type="text"
                  name="ldConditions"
                  value={poData.ldConditions}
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
                />
              </div>
              <div>
                <label className={labelStyle}>Link to TS, DRG and GTP</label>
                <input
                  type="file"
                  name="linkTS_DRG_GTP"
                  onChange={handlePOChange}
                  className={inputStyle}
                />
              </div>
              <div className="sm:col-span-8">
                <label className={labelStyle}>Remarks</label>
                <textarea
                  name="remarks"
                  value={poData.remarks}
                  onChange={handlePOChange}
                  rows="2"
                  className={inputStyle}
                />
              </div>
            </div>
            {/* Items Section */}
            <div className="mt-4">
              <h4 className="text-lg underline underline-offset-4 font-semibold mb-2">
                Items
              </h4>
              {/* Header row for items */}
              <div className="hidden sm:grid grid-cols-1 sm:grid-cols-[repeat(10,_1fr)_20px] rounded-sm py-2 mb-2 bg-gray-300 font-semibold text-gray-800 text-xs">
                <span className="sm:col-span-4 pl-2">Item Name</span>
                <span>Rate Per Unit</span>
                <span>F &amp; I Per Unit</span>
                <span>GST Per Unit</span>
                <span>Schedule Qty</span>
                <span>Last Delivery Date</span>
                <span>Batch Qty Total</span>
                <span>&nbsp;</span>
              </div>
              {poData.items.map((item, itemIndex) => (
                <div
                  key={itemIndex}
                  className="grid grid-cols-1 items-center justify-center sm:grid-cols-[repeat(10,_1fr)_20px] gap-2 mb-4 sm:mb-2 border sm:border-0 p-2 sm:p-0 rounded"
                >
                  <div className="sm:col-span-4">
                    <label className={`${labelStyle} sm:hidden`}>
                      Item Name
                    </label>
                    <input
                      type="text"
                      name="itemName"
                      value={item.itemName}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      placeholder="Item Name..."
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      Rate Per Unit
                    </label>
                    <input
                      type="text"
                      name="ratePerUnit"
                      value={item.ratePerUnit}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      placeholder="Rate Per Unit"
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      F &amp; I Per Unit
                    </label>
                    <input
                      type="text"
                      name="fAndIPerUnit"
                      value={item.fAndIPerUnit}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      placeholder="F &amp; I Per Unit"
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      GST Per Unit
                    </label>
                    <input
                      type="text"
                      name="gstPerUnit"
                      value={item.gstPerUnit}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      placeholder="GST Per Unit"
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      Schedule Qty
                    </label>
                    <input
                      type="number"
                      name="scheduleQty"
                      value={item.scheduleQty}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      placeholder="Schedule Qty"
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      Last Delivery Date
                    </label>
                    <input
                      type="date"
                      name="lastDeliveryDate"
                      value={item.lastDeliveryDate}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={`${labelStyle} sm:hidden`}>
                      Batch Qty Total
                    </label>
                    <input
                      type="number"
                      name="batchQtyTotal"
                      value={item.batchQtyTotal}
                      onChange={(e) => handleItemChange(e, itemIndex)}
                      placeholder="Batch Qty Total"
                      required
                      className={inputStyle}
                    />
                  </div>
                  {poData.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItemRow(itemIndex)}
                      className="text-red-600 flex justify-center hover:underline text-sm"
                    >
                      <HiOutlineTrash size={18} />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={addItemRow}
                  className="px-3 py-1 flex items-center gap-1 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <FaPlus size={16} /> Add Item
                </button>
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
              {isSubmitting ? "Submitting..." : "Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditPurchaseOrderModal;
