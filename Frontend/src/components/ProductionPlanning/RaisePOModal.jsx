import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { CircleX, ShoppingBag } from "lucide-react";
import mockInventory from "./mockInventory";
import useLockBodyScroll from "../../hooks/useLockBodyScroll";
import { useTheme } from "../../context/ThemeContext";

const RaisePOModal = ({
  isOpen,
  onClose,
  fgItem,
  productionQty,
  poId,
  itemId,
}) => {
  // Use the custom hook to lock body scroll when modal is open
  useLockBodyScroll(isOpen);

  const [vendor, setVendor] = useState(null);
  const [quantity, setQuantity] = useState(0);
  const { backendUrl } = useTheme();

  // Placeholder function for in-hand quantity (mocked for now)
  const getInHandQty = (SKU_Code) => {
    return mockInventory[SKU_Code] || 0;
  };

  // Handle save PO
  const handleSavePO = async () => {
    const shortItems =
      fgItem?.components?.filter((component) => {
        const item = component.consumed || component;
        const requiredQty =
          (parseFloat(component.quantity) || 1) *
          (parseFloat(productionQty) || 0);
        const inHandQty = getInHandQty(item.SKU_Code || item.SKU_Code);
        return inHandQty < requiredQty;
      }) || [];

    if (shortItems.length === 0) {
      toast.info("No short items to plan for.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${backendUrl}/api/purchaseOrders/raise-po`,
        {
          poId,
          itemId,
          productionQty,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("PO and Job Order planned successfully!");
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to plan PO and Job Order."
      );
    }
  };

  const shortItems =
    fgItem?.components?.filter((component) => {
      const item = component.consumed || component;
      const requiredQty =
        (parseFloat(component.quantity) || 1) *
        (parseFloat(productionQty) || 0);
      const inHandQty = getInHandQty(item.SKU_Code || item.SKU_Code);
      return inHandQty < requiredQty;
    }) || [];

  return (
    <div className="fixed inset-0 bg-black/50 flex sm:items-center justify-center backdrop-blur-xs z-50">
      <div
        className="bg-white rounded-lg p-3 w-11/12 sm:max-w-4xl max-h-[90vh] overflow-y-auto mt-8 sm:mt-0"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="flex justify-between items-baseline mb-4">
          <h2 className="text-sm sm:text-xl font-semibold flex items-center gap-2 text-red-700">
            <ShoppingBag size={20} />
            PO and Job Order for Short Items
          </h2>
          <button
            onClick={onClose}
            className="text-gray-600 rounded-md hover:text-gray-700 transition cursor-pointer"
          >
            <CircleX size={20} />
          </button>
        </div>
        <div className="mb-4 flex justify-center">
          <div className="w-[90%] border-b border-gray-300"></div>
        </div>
        {shortItems.length === 0 ? (
          <p className="text-gray-600">No short items to plan for.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-gray-300 shadow-md">
            <table className="min-w-full table-auto border-collapse text-sm">
              <thead className="bg-gray-700 text-xs text-left text-white">
                <tr>
                  <th className="p-2 font-normal">SKU Code</th>
                  <th className="p-2 font-normal min-w-64">Item Name</th>
                  <th className="p-2 font-normal">Type</th>
                  <th className="p-2 font-normal">Req. Qty</th>
                  <th className="p-2 font-normal">In Hand Qty</th>
                  <th className="p-2 font-normal">Short. Qty</th>
                  <th className="p-2 font-normal">Planning Type</th>
                </tr>
              </thead>
              <tbody>
                {shortItems.map((component, index) => {
                  const item = component.consumed || component;
                  const requiredQty =
                    (parseFloat(component.quantity) || 1) *
                    (parseFloat(productionQty) || 0);
                  const inHandQty = getInHandQty(
                    item.SKU_Code || item.SKU_Code
                  );
                  const shortageQty = (requiredQty - inHandQty).toFixed(4);

                  return (
                    <tr
                      key={`${item._id || item.SKU_Code}-${index}`}
                      className="bg-white hover:bg-gray-50 text-xs border-b border-gray-200"
                    >
                      <td className="px-2 py-1">
                        {item.SKU_Code || item.SKU_Code}
                      </td>
                      <td className="px-2 py-1">{item.itemName}</td>
                      <td className="px-2 py-1">{item.type}</td>
                      <td className="px-2 py-1">{requiredQty.toFixed(4)}</td>
                      <td className="px-2 py-1">{inHandQty.toFixed(4)}</td>
                      <td className="px-2 py-1">{shortageQty}</td>
                      <td className="px-2 py-1">
                        {item.type === "SFG" ? "Job Order" : "Purchase Order"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-2 py-1 text-sm rounded-md hover:bg-gray-700 transition cursor-pointer"
          >
            Cancel
          </button>
          {/* <button
            onClick={handleSavePO}
            className="bg-red-600 text-white px-2 py-1 text-sm rounded-md hover:bg-red-700 transition cursor-pointer"
          >
            Save
          </button> */}
        </div>
      </div>
    </div>
  );
};

export default RaisePOModal;
