import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Select from "react-select";
import { HiOutlineTrash, HiOutlineX, HiArrowCircleDown } from "react-icons/hi";
import { FaPlus } from "react-icons/fa";
import SFGNestedDetails from "./../SFG/SFGNestedDetails";
import { useTheme } from "../../context/ThemeContext";

// --- Initial State for Purchase Order ---
export const initialPurchaseOrderState = {
  porNo: "", // Unique id for PO registration
  customerCode: "",
  customerName: "",
  enquiryRegistrationNo: "",
  typeOfPO: "", // e.g. "RC/PO against RC" or "Scat Delivery/ Single Delivery PO"
  selectedRCNo: "", // applicable if "RC/PO against RC"
  poOrRcNo: "",
  poDate: "",
  poOrRcValue: "",
  rcValidity: "",
  pbgNo: "",
  pbgSecurityAmt: "",
  warrentyPeriod: "",
  ldConditions: "",
  linkPOCopy: null, // file object
  linkTS_DRG_GTP: null, // file object
  remarks: "",
  lastUpdated: new Date().toISOString().slice(0, 10),
  // Items array to hold purchase order items:
  items: [
    {
      item: null, // Selected item object from API
      scheduleQty: "",
      ratePerUnit: "",
      fAndIPerUnit: "",
      gstPerUnit: "",
      lastDeliveryDate: "",
      batchQtyTotal: "",
    },
  ],
};

// --- Initial State for an Item ---
export const initialItemState = {
  item: null, // Selected item object from API
  scheduleQty: "",
  ratePerUnit: "",
  fAndIPerUnit: "",
  gstPerUnit: "",
  lastDeliveryDate: "",
  batchQtyTotal: "",
};

// --- Nested Details Component for Expandable Section ---
const ItemNestedDetails = ({ item, quantity }) => {
  if (!item || !item.components || item.components.length === 0) {
    return (
      <tr>
        <td colSpan="2" className="text-sm text-gray-500">
          No nested components available.
        </td>
      </tr>
    );
  }

  return item.components.map((comp, index) => (
    <tr key={index} className="border-t">
      <td className="px-4 py-2 text-sm">
        {comp.consumedId?.itemName || "Unknown Item"}
      </td>
      <td className="px-4 py-2 text-sm">{comp.quantity * quantity || "N/A"}</td>
    </tr>
  ));
};

function AddPurchaseOrderModal({ onClose, onSubmit }) {
  const [purchaseOrders, setPurchaseOrders] = useState([
    { ...initialPurchaseOrderState },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableItems, setAvailableItems] = useState([]);
  const [expandedRow, setExpandedRow] = useState({});
  const token = localStorage.getItem("token");
  const { backendUrl } = useTheme();

  // Fetch available items from API
  useEffect(() => {
    const fetchAvailableItems = async () => {
      try {
        const response = await axios.get(
          `${backendUrl}/api/availableComponents`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setAvailableItems(response.data);
      } catch (error) {
        toast.error("Failed to fetch items");
        setAvailableItems([]);
      }
    };

    fetchAvailableItems();
  }, [backendUrl, token]);

  // Handle changes in any PO field
  const handlePOChange = (e, poIndex) => {
    const { name, value, files } = e.target;
    const updatedPOs = purchaseOrders.map((po, index) => {
      if (index === poIndex) {
        return { ...po, [name]: files ? files[0] : value };
      }
      return po;
    });
    setPurchaseOrders(updatedPOs);
  };

  // === Item Handlers for a given Purchase Order ===
  const handleItemChange = (poIndex, itemIndex, field, value) => {
    const updatedPOs = purchaseOrders.map((po, index) => {
      if (index === poIndex) {
        const updatedItems = po.items.map((item, i) =>
          i === itemIndex ? { ...item, [field]: value } : item
        );
        return { ...po, items: updatedItems };
      }
      return po;
    });
    setPurchaseOrders(updatedPOs);
  };

  const addItemRow = (poIndex) => {
    const updatedPOs = purchaseOrders.map((po, index) => {
      if (index === poIndex) {
        return { ...po, items: [...po.items, { ...initialItemState }] };
      }
      return po;
    });
    setPurchaseOrders(updatedPOs);
  };

  const removeItemRow = (poIndex, itemIndex) => {
    const updatedPOs = purchaseOrders.map((po, index) => {
      if (index === poIndex) {
        if (po.items.length === 1) return po;
        const updatedItems = po.items.filter((_, i) => i !== itemIndex);
        return { ...po, items: updatedItems };
      }
      return po;
    });
    setPurchaseOrders(updatedPOs);
  };

  // Add new Purchase Order form
  const addPOForm = () => {
    setPurchaseOrders([...purchaseOrders, { ...initialPurchaseOrderState }]);
  };

  // Remove a Purchase Order form (if more than one exists)
  const removePOForm = (poIndex) => {
    if (purchaseOrders.length === 1) return;
    setPurchaseOrders(purchaseOrders.filter((_, index) => index !== poIndex));
  };

  // Toggle expandable row for nested details
  const toggleExpandedRow = (rowKey) => {
    setExpandedRow((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  // Format option label for react-select
  const formatOptionLabel = (option) =>
    `${option.SKU_Code} - ${option.itemName} - ${option.description} - ${option.hsnSac} - ${option.type} - ${option.uom}`;

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      purchaseOrders.forEach((po, index) => {
        Object.entries(po).forEach(([key, value]) => {
          if (key === "items") {
            const itemsPayload = value.map((item) => ({
              itemId: item.item?._id || "",
              scheduleQty: item.scheduleQty,
              ratePerUnit: item.ratePerUnit,
              fAndIPerUnit: item.fAndIPerUnit,
              gstPerUnit: item.gstPerUnit,
              lastDeliveryDate: item.lastDeliveryDate,
              batchQtyTotal: item.batchQtyTotal,
            }));
            formData.append(
              `purchaseOrders[${index}][${key}]`,
              JSON.stringify(itemsPayload)
            );
          } else if (
            (key === "linkPOCopy" || key === "linkTS_DRG_GTP") &&
            value
          ) {
            formData.append(`purchaseOrders[${index}][${key}]`, value);
          } else if (key !== "linkPOCopy" && key !== "linkTS_DRG_GTP") {
            formData.append(`purchaseOrders[${index}][${key}]`, value);
          }
        });
      });
      await axios.post("/api/purchaseOrders", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      toast.success("Customer Orders added successfully!");
      onSubmit && onSubmit();
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error adding customer orders."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Shared styles
  const labelStyle = "block text-xs text-gray-700 font-medium mb-1";
  const inputStyle =
    "w-full text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-red-500";

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg w-11/12 overflow-auto max-h-[90vh]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Add Customer Orders</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          {purchaseOrders.map((po, poIndex) => (
            <div key={poIndex} className="border p-4 rounded-md mb-6">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg text-red-700 font-semibold underline underline-offset-4">
                  Customer Order {poIndex + 1}
                </h3>
                {purchaseOrders.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePOForm(poIndex)}
                    className="text-red-600 hover:underline text-sm"
                  >
                    <HiOutlineTrash size={20} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
                <div>
                  <label className={labelStyle}>POR No.</label>
                  <input
                    type="text"
                    name="porNo"
                    value={po.porNo}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Customer Code</label>
                  <input
                    type="text"
                    name="customerCode"
                    value={po.customerCode}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Customer Name</label>
                  <input
                    type="text"
                    name="customerName"
                    value={po.customerName}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Enquiry Registration No</label>
                  <input
                    type="text"
                    name="enquiryRegistrationNo"
                    value={po.enquiryRegistrationNo}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Type of PO</label>
                  <input
                    type="text"
                    name="typeOfPO"
                    value={po.typeOfPO}
                    onChange={(e) => handlePOChange(e, poIndex)}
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
                    value={po.selectedRCNo}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PO No. / RC No.</label>
                  <input
                    type="text"
                    name="poOrRcNo"
                    value={po.poOrRcNo}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PO Date</label>
                  <input
                    type="date"
                    name="poDate"
                    value={po.poDate}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PO/RC Value</label>
                  <input
                    type="text"
                    name="poOrRcValue"
                    value={po.poOrRcValue}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    required
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>RC Validity</label>
                  <input
                    type="text"
                    name="rcValidity"
                    value={po.rcValidity}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    placeholder="e.g. 30 days"
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PBG No.</label>
                  <input
                    type="text"
                    name="pbgNo"
                    value={po.pbgNo}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>PBG/Security Amt</label>
                  <input
                    type="text"
                    name="pbgSecurityAmt"
                    value={po.pbgSecurityAmt}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Warranty Period</label>
                  <input
                    type="text"
                    name="warrentyPeriod"
                    value={po.warrentyPeriod}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    placeholder="e.g. 1 Year"
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>LD Conditions</label>
                  <input
                    type="text"
                    name="ldConditions"
                    value={po.ldConditions}
                    onChange={(e) => handlePOChange(e, poIndex)}
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Link PO Copy</label>
                  <input
                    type="file"
                    name="linkPOCopy"
                    onChange={(e) => handlePOChange(e, poIndex)}
                    className={inputStyle}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Link to TS, DRG and GTP</label>
                  <input
                    type="file"
                    name="linkTS_DRG_GTP"
                    onChange={(e) => handlePOChange(e, poIndex)}
                    className={inputStyle}
                  />
                </div>
                <div className="sm:col-span-8">
                  <label className={labelStyle}>Remarks</label>
                  <textarea
                    name="remarks"
                    value={po.remarks}
                    onChange={(e) => handlePOChange(e, poIndex)}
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

                <div className="hidden sm:grid grid-cols-[2fr_100px_100px_60px_80px_140px_100px_repeat(2,_20px)] gap-2 rounded-sm py-2 mb-2 bg-gray-300 font-semibold text-gray-800 text-xs">
                  <span className="pl-2">Item Name</span>
                  <span>Rate/Unit</span>
                  <span>F&I/Unit</span>
                  <span>GST/Unit</span>
                  <span title="Scheduled Qty.">Sch. Qty</span>
                  <span title="Last Delivery Date">Last Del. Date</span>
                  <span>Batch Qty Total</span>
                  <span></span>
                  <span></span>
                </div>

                {po.items.map((item, itemIndex) => (
                  <React.Fragment key={itemIndex}>
                    <div className="grid grid-cols-1 sm:grid-cols-[2fr_100px_100px_60px_80px_140px_100px_repeat(2,_20px)] gap-2 mb-4 sm:mb-2 border sm:border-0 p-2 sm:p-0 rounded">
                      <div>
                        <label className={`${labelStyle} sm:hidden`}>
                          Item
                        </label>
                        <Select
                          value={item.item}
                          onChange={(selectedOption) =>
                            handleItemChange(
                              poIndex,
                              itemIndex,
                              "item",
                              selectedOption
                            )
                          }
                          options={availableItems}
                          getOptionLabel={formatOptionLabel}
                          getOptionValue={(option) => option._id}
                          placeholder="Select Item..."
                          isSearchable
                          menuPosition="fixed"
                          styles={{
                            menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                            control: (provided) => ({
                              ...provided,
                              minHeight: "30px",
                              height: "30px",
                            }),
                            valueContainer: (provided) => ({
                              ...provided,
                              height: "30px",
                              padding: "0 6px",
                            }),
                            input: (provided) => ({ ...provided, margin: 0 }),
                            indicatorsContainer: (provided) => ({
                              ...provided,
                              height: "30px",
                            }),
                          }}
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
                          onChange={(e) =>
                            handleItemChange(
                              poIndex,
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
                      <div>
                        <label className={`${labelStyle} sm:hidden`}>
                          F & I Per Unit
                        </label>
                        <input
                          type="text"
                          name="fAndIPerUnit"
                          value={item.fAndIPerUnit}
                          onChange={(e) =>
                            handleItemChange(
                              poIndex,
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
                          GST Per Unit
                        </label>
                        <input
                          type="text"
                          name="gstPerUnit"
                          value={item.gstPerUnit}
                          onChange={(e) =>
                            handleItemChange(
                              poIndex,
                              itemIndex,
                              "gstPerUnit",
                              e.target.value
                            )
                          }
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
                          onChange={(e) =>
                            handleItemChange(
                              poIndex,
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
                          Last Delivery Date
                        </label>
                        <input
                          type="date"
                          name="lastDeliveryDate"
                          value={item.lastDeliveryDate}
                          onChange={(e) =>
                            handleItemChange(
                              poIndex,
                              itemIndex,
                              "lastDeliveryDate",
                              e.target.value
                            )
                          }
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
                          onChange={(e) =>
                            handleItemChange(
                              poIndex,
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
                      <div className="flex items-center justify-center">
                        {item.item && item.item.type === "SFG" && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleExpandedRow(`${poIndex}-${itemIndex}`)
                            }
                            className="text-indigo-600 hover:text-indigo-800"
                          >
                            <HiArrowCircleDown size={20} />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-center">
                        {po.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItemRow(poIndex, itemIndex)}
                            className="text-red-600 flex items-center justify-center hover:underline text-sm"
                          >
                            <HiOutlineTrash size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                    {expandedRow[`${poIndex}-${itemIndex}`] &&
                      item.item &&
                      item.item.type === "SFG" && (
                        <div className="overflow-x-auto p-2 border rounded-md border-gray-300 mb-4">
                          <table className="w-full ">
                            <tbody>
                              <SFGNestedDetails
                                item={item.item}
                                quantity={item.scheduleQty}
                              />
                            </tbody>
                          </table>
                        </div>
                      )}
                  </React.Fragment>
                ))}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => addItemRow(poIndex)}
                    className="px-3 py-1 flex items-center gap-1 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    <FaPlus size={16} /> Add Item
                  </button>
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={addPOForm}
              className="px-4 py-2 flex items-center gap-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              <FaPlus size={16} /> Add PO
            </button>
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

export default AddPurchaseOrderModal;
