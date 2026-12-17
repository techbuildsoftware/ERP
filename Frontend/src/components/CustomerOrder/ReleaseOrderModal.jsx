import React, { useState, useEffect } from "react";
import { HiArrowCircleDown, HiOutlineX } from "react-icons/hi";
import Select from "react-select";
import SFGNestedDetails from "../SFG/SFGNestedDetails";
import Loader from "../Universal/Loader";

const DEFAULT_SALES_CATEGORY = "LT";

const initialReleaseOrderState = {
  roNo: "",
  roCopy: [],
  items: [],
};

const getDisplayFileName = (file, fallbackLabel = "File") => {
  if (!file) return fallbackLabel;
  if (typeof file === "string") {
    const cleanUrl = file.split("?")[0];
    const segments = cleanUrl.split("/");
    return segments[segments.length - 1] || fallbackLabel;
  }
  return file.name || fallbackLabel;
};

const ReleaseOrderModal = ({ isOpen, onClose, onSubmit, availableItems, existingReleaseOrders = [], editingReleaseOrder = null, isUpdating = false }) => {
  const [roFormData, setRoFormData] = useState(initialReleaseOrderState);
  const [expandedRow, setExpandedRow] = useState({});
  const [editingExistingRO, setEditingExistingRO] = useState(null);

  // Reset form when modal opens or closes
  useEffect(() => {
    if (isOpen) {
      if (editingReleaseOrder) {
        console.log("🔄 Opening modal for editing RO:", editingReleaseOrder);
        // Pre-fill form with existing release order data
        setRoFormData({
          roNo: editingReleaseOrder.roNo || "",
          roCopy: editingReleaseOrder.roCopy || [],
          items: (editingReleaseOrder.items || []).map((item) => ({
            item: item.itemId || item.item,
            ratePerUnit: item.ratePerUnit || "",
            salesCategory: item.salesCategory || "LT",
            scheduleQty: item.scheduleQty || "",
            fAndIPerUnit: item.fAndIPerUnit || "",
            gstPerUnit: item.gstPerUnit || "",
            lastDeliveryDate: item.lastDeliveryDate || "",
            batchQtyTotal: item.batchQtyTotal || "",
            isExisting: true,
          })),
        });
        setEditingExistingRO(editingReleaseOrder._id);
        console.log("🔧 Set editingExistingRO to:", editingReleaseOrder._id);
      } else {
        console.log("🆕 Opening modal for new RO - resetting form");
        // Always reset to initial state when opening (for adding new RO)
        setRoFormData(initialReleaseOrderState);
        setEditingExistingRO(null);
        console.log("🔧 Set editingExistingRO to: null");
      }
    } else {
      // Reset when closing
      setRoFormData(initialReleaseOrderState);
      setEditingExistingRO(null);
    }
  }, [isOpen, editingReleaseOrder]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setRoFormData((prev) => ({
      ...prev,
      [name]: files ? Array.from(files) : value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = roFormData.items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    setRoFormData((prev) => ({
      ...prev,
      items: updatedItems,
    }));
  };

  const handleItemSelect = (selectedOptions) => {
    const currentItems = [...roFormData.items];
    
    selectedOptions.forEach(selectedOption => {
      // Check if this item already exists
      const existingItemIndex = currentItems.findIndex(item => 
        item.item?._id === selectedOption._id
      );
      
      if (existingItemIndex >= 0) {
        // Update existing item
        currentItems[existingItemIndex] = {
          ...currentItems[existingItemIndex],
          item: selectedOption,
          ratePerUnit: selectedOption.ratePerUnit || currentItems[existingItemIndex].ratePerUnit,
          salesCategory: selectedOption.salesCategory || currentItems[existingItemIndex].salesCategory || DEFAULT_SALES_CATEGORY,
        };
      } else {
        // Add new item
        currentItems.push({
          item: selectedOption,
          ratePerUnit: selectedOption.ratePerUnit,
          salesCategory: selectedOption.salesCategory || DEFAULT_SALES_CATEGORY,
          scheduleQty: "",
          fAndIPerUnit: "",
          gstPerUnit: "",
          lastDeliveryDate: "",
          batchQtyTotal: "",
          isExisting: false
        });
      }
    });
    
    // Remove items that are no longer selected
    const selectedIds = selectedOptions.map(option => option._id);
    const filteredItems = currentItems.filter(item => 
      selectedIds.includes(item.item?._id)
    );
    
    setRoFormData((prev) => ({
      ...prev,
      items: filteredItems,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Prevent submission if already updating
    if (isUpdating) {
      return;
    }
    
    console.log("🚀 ReleaseOrderModal handleSubmit called");
    console.log("📝 Current roFormData:", {
      roNo: roFormData.roNo,
      itemsCount: roFormData.items.length,
      items: roFormData.items.map(item => ({
        SKU_Code: item.item?.SKU_Code,
        itemName: item.item?.itemName,
        scheduleQty: item.scheduleQty,
        isExisting: item.isExisting
      }))
    });
    console.log("🔧 Editing state:", {
      editingExistingRO,
      isEditing: !!editingExistingRO
    });
    console.log("🔧 editingExistingRO type:", typeof editingExistingRO);
    console.log("🔧 editingExistingRO value:", editingExistingRO);
    
    const submitData = {
      ...roFormData,
      isEditing: !!editingExistingRO,
      existingROId: editingExistingRO
    };
    
    console.log("📤 Submitting data:", {
      roNo: submitData.roNo,
      isEditing: submitData.isEditing,
      existingROId: submitData.existingROId,
      itemsCount: submitData.items.length
    });
    
    onSubmit(submitData);
    // For adding new release orders (in AddCustomerOrder flow), close modal immediately
    // For editing (in CustomerOrder flow), parent will handle closing after successful update
    if (!editingExistingRO) {
      onClose();
    }
  };

  const toggleExpandedRow = (rowKey) => {
    setExpandedRow((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  if (!isOpen) return null;

  const labelStyle = "block text-xs text-gray-700 font-medium mb-1";
  const inputStyle =
    "w-full text-sm bg-white border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-red-500";

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-slate-50 p-6 rounded-lg w-10/12 overflow-auto max-h-[90vh] relative">
        <Loader loading={isUpdating} />
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">
            {editingExistingRO ? 'Edit Release Order' : 'Add Release Order'}
          </h2>
          <button
            onClick={onClose}
            disabled={isUpdating}
            className={`text-gray-600 hover:text-red-800 ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isUpdating ? 'Please wait while updating...' : 'Close'}
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        
        
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-2">
            <div className="grid grid-cols-[1fr_1fr_8fr] gap-2">
              <div>
                <label className={labelStyle}>
                  RO No. <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="roNo"
                  value={roFormData.roNo}
                  onChange={handleChange}
                  required
                  disabled={isUpdating}
                  className={`${inputStyle} ${isUpdating ? 'bg-white cursor-not-allowed' : ''}`}
                />
              </div>
              <div>
                <label className={labelStyle}>RO Copy</label>
                <input
                  type="file"
                  name="roCopy"
                  onChange={handleChange}
                  disabled={isUpdating}
                  className={`${inputStyle} ${isUpdating ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  multiple
                />
                {roFormData.roCopy.length > 0 && (
                  <ul className="mt-1 text-xs text-gray-600">
                    {roFormData.roCopy.map((file, index) => (
                      <li key={index}>{getDisplayFileName(file, `RO Copy ${index + 1}`)}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <label className={labelStyle}>
                  Select Items <span className="text-red-600">*</span>
                </label>
                <Select
                  isMulti
                  value={roFormData.items.map((item) => item.item)}
                  onChange={handleItemSelect}
                  options={availableItems}
                  getOptionLabel={(option) =>
                    `${option.SKU_Code || option.SKU_Code} - ${option.itemName}`
                  }
                  getOptionValue={(option) => option._id}
                  placeholder="Select Items..."
                  isSearchable
                  isDisabled={isUpdating}
                  menuPosition="fixed"
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    control: (provided, state) => ({
                      ...provided,
                      minHeight: "30px",
                      height: "30px",
                      backgroundColor: isUpdating ? "#f3f4f6" : provided.backgroundColor,
                      cursor: isUpdating ? "not-allowed" : provided.cursor,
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
            </div>
            {roFormData.items.length > 0 && (
              <div className="mt-4">
                <h4 className="text-lg font-semibold mb-2">Selected Items</h4>
                <div className="grid grid-cols-1 sm:grid-cols-[2fr_100px_100px_60px_80px_140px_100px] gap-2 rounded-sm py-2 mb-2 bg-gray-300 font-semibold text-gray-800 text-xs">
                  <span className="pl-2">Item Code & Name</span>
                  <span>Rate/Unit</span>
                  <span>F&I/Unit</span>
                  <span>GST (%)</span>
                  <span title="Scheduled Qty.">Sch. Qty</span>
                  <span title="Last Delivery Date">Last Del. Date</span>
                  <span>Batch Qty Total</span>
                </div>
                {roFormData.items.map((item, index) => (
                  <React.Fragment key={index}>
                    <div className="grid grid-cols-1 sm:grid-cols-[2fr_100px_100px_60px_80px_140px_100px] gap-2 mb-2">
                      <div>
                        <label className={`${labelStyle} sm:hidden`}>
                          Item
                        </label>
                        <input
                          type="text"
                          value={`${item.item?.SKU_Code || item.item?.skuCode || "N/A"} - ${item.item?.itemName || "N/A"}${item.isExisting ? ` (RO: ${item.roNo})` : ""}`}
                          disabled
                          className={`${inputStyle} bg-gray-100`}
                        />
                      </div>
                      <div>
                        <label className={`${labelStyle} sm:hidden`}>
                          Rate Per Unit <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.ratePerUnit}
                          disabled
                          className={`${inputStyle} bg-gray-100`}
                        />
                      </div>
                      <div>
                        <label className={`${labelStyle} sm:hidden`}>
                          F & I Per Unit <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="text"
                          name="fAndIPerUnit"
                          value={item.fAndIPerUnit}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "fAndIPerUnit",
                              e.target.value
                            )
                          }
                          required
                          disabled={isUpdating}
                          className={`${inputStyle} ${isUpdating ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
                              index,
                              "gstPerUnit",
                              e.target.value
                            )
                          }
                          required
                          disabled={isUpdating}
                          className={`${inputStyle} ${isUpdating ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
                              index,
                              "scheduleQty",
                              e.target.value
                            )
                          }
                          required
                          disabled={isUpdating}
                          className={`${inputStyle} ${isUpdating ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
                              index,
                              "lastDeliveryDate",
                              e.target.value
                            )
                          }
                          required
                          disabled={isUpdating}
                          className={`${inputStyle} ${isUpdating ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                        />
                      </div>
                      <div>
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
                              index,
                              "batchQtyTotal",
                              e.target.value
                            )
                          }
                          required
                          disabled={isUpdating}
                          className={`${inputStyle} ${isUpdating ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                        />
                      </div>
                    </div>
                    {expandedRow[index] && item.item?.type === "FG" && (
                      <div className="overflow-x-auto p-2 border rounded-md border-gray-300 mb-4">
                        <table className="w-full">
                          <tbody>
                            <SFGNestedDetails
                              item={item.item}
                              quantity={item.scheduleQty || 1}
                            />
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleExpandedRow(index)}
                        className="text-blue-600 hover:underline flex items-center gap-1 text-sm"
                      >
                        <HiArrowCircleDown size={18} />
                        {expandedRow[index] ? "Hide Details" : "Show Details"}
                      </button>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isUpdating}
                className={`px-4 py-1 bg-gray-300 text-gray-700 rounded-md ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-400'}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center gap-2 min-w-[120px] justify-center"
                disabled={roFormData.items.length === 0 || isUpdating}
              >
                {isUpdating ? (
                  "Updating..."
                ) : (
                  editingExistingRO ? 'Update RO' : 'Submit RO'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReleaseOrderModal;
