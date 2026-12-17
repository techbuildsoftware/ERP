import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import axios from "axios";
import TrimText from "../Universal/TrimText";
import { useTheme } from "../../context/ThemeContext";
import Loader from "../Universal/Loader";
 
function PurchaseOrderModal({ purchaseOrder, onClose, onSave }) {
  const [poRejectionReason, setPoRejectionReason] = useState(purchaseOrder.poRejectionReason || "");
  const [poVertical, setPoVertical] = useState(purchaseOrder.poVertical || "");
  const getInitialApprovalState = (item) => item.itemStatus !== "Rejected";
  const [itemRejectionReasons, setItemRejectionReasons] = useState(
    purchaseOrder.items.reduce((acc, item, index) => {
      acc[index] = item.rejectionReason || "";
      return acc;
    }, {})
  );
  const [itemApprovalStatus, setItemApprovalStatus] = useState(
    purchaseOrder.items.reduce((acc, item, index) => {
      acc[index] = getInitialApprovalState(item);
      return acc;
    }, {})
  );
  const [itemRates, setItemRates] = useState(
    purchaseOrder.items.reduce((acc, item, index) => {
      acc[index] = item.lastPurchaseRate || 0;
      return acc;
    }, {})
  );
  const [itemTotalPrices, setItemTotalPrices] = useState(
    purchaseOrder.items.reduce((acc, item, index) => {
      // Calculate total price based on lastPurchaseRate × S.P. Qty (Purchase Quantity)
      const rate = item.lastPurchaseRate || 0;
      const quantity = item.quantity || 0;
      acc[index] = rate * quantity;
      return acc;
    }, {})
  );
  const [isLoading, setIsLoading] = useState(false);
  const [verticals, setVerticals] = useState([]);
  const { backendUrl } = useTheme();

  // Fetch verticals from API
  useEffect(() => {
    const fetchVerticals = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/verticals`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVerticals(response.data);
        
        // Auto-select "BuildSoftware Pvt Ltd." as default if no vertical is currently set
        if (response.data && response.data.length > 0 && !poVertical) {
          const defaultVertical = response.data.find(
            (v) => v.verticalName === "BuildSoftware Pvt Ltd."
          );
          if (defaultVertical) {
            setPoVertical(defaultVertical.verticalName);
          } else {
            // Fallback to first vertical if default not found
            setPoVertical(response.data[0].verticalName);
          }
        }
      } catch (err) {
        console.error('Failed to fetch verticals:', err);
        // Fallback to empty array if API fails
        setVerticals([]);
      }
    };
    fetchVerticals();
  }, [backendUrl, poVertical]);

  const handleItemRejectionReasonChange = (itemIndex, reason) => {
    setItemRejectionReasons((prev) => ({
      ...prev,
      [itemIndex]: reason,
    }));
  };

  const handleCheckboxChange = (itemIndex) => {
    setItemApprovalStatus((prev) => ({
      ...prev,
      [itemIndex]: !prev[itemIndex],
    }));
  };

  const handleRateChange = (itemIndex, newRate) => {
    const rate = parseFloat(newRate) || 0;
    setItemRates((prev) => ({
      ...prev,
      [itemIndex]: rate,
    }));
    
    // Calculate new total price based on Suggested Purchase Quantity (S.P. Qty)
    const quantity = purchaseOrder.items[itemIndex].quantity || 0;
    const newTotalPrice = rate * quantity;
    setItemTotalPrices((prev) => ({
      ...prev,
      [itemIndex]: newTotalPrice,
    }));
  };

  const handleRejectAll = async () => {
    if (!poRejectionReason.trim()) {
      toast.error("Please provide a rejection reason for the purchase order");
      return;
    }

    const updatedModalData = { ...purchaseOrder };
    updatedModalData.items = updatedModalData.items.map((item) => ({
      ...item,
      itemStatus: "Rejected",
      rejectionReason: poRejectionReason,
    }));

    const newApprovalStatus = {};
    const newItemRejectionReasons = {};
    updatedModalData.items.forEach((_, index) => {
      newApprovalStatus[index] = false;
      newItemRejectionReasons[index] = poRejectionReason;
    });

    setItemApprovalStatus(newApprovalStatus);
    setItemRejectionReasons(newItemRejectionReasons);

    const payload = {
      enquireNo: purchaseOrder.enquireNo,
      status: "Rejected",
      poRejectionReason: poRejectionReason,
      poVertical: poVertical,
      items: updatedModalData.items.map((item, index) => ({
        SKU_Code: item.SKU_Code,
        approvalStatus: "Rejected",
        rejectionReason: newItemRejectionReasons[index] || poRejectionReason,
        lastPurchaseRate: itemRates[index],
        totalPrice: itemTotalPrices[index],
      })),
    };

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${backendUrl}/api/inventory/purchase-orders/approve`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success("Purchase order rejected successfully!");
      onSave(response.data.purchaseOrder);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reject purchase order");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    const hasMissingReasons = Object.entries(itemApprovalStatus).some(
      ([index, isApproved]) =>
        !isApproved &&
        !itemRejectionReasons[index]?.trim() &&
        !poRejectionReason.trim()
    );

    if (hasMissingReasons) {
      toast.error("Please provide rejection reasons for all rejected items");
      return;
    }

    const updatedModalData = { ...purchaseOrder };
    updatedModalData.items = updatedModalData.items.map((item, index) => ({
      ...item,
      itemStatus: itemApprovalStatus[index] ? "Approved" : "Rejected",
      rejectionReason: itemApprovalStatus[index]
        ? ""
        : itemRejectionReasons[index] || poRejectionReason || "",
      lastPurchaseRate: itemRates[index],
      totalPrice: itemTotalPrices[index],
    }));

    updatedModalData.poRejectionReason = poRejectionReason;
    updatedModalData.poVertical = poVertical;

    const payload = {
      enquireNo: updatedModalData.enquireNo,
      poRejectionReason: updatedModalData.poRejectionReason,
      poVertical: updatedModalData.poVertical,
      items: updatedModalData.items.map((item, index) => ({
        SKU_Code: item.SKU_Code,
        approvalStatus: itemApprovalStatus[index] ? "Approved" : "Rejected",
        rejectionReason: itemApprovalStatus[index]
          ? ""
          : itemRejectionReasons[index] || poRejectionReason || "",
        lastPurchaseRate: itemRates[index],
        totalPrice: itemTotalPrices[index],
      })),
    };

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${backendUrl}/api/inventory/purchase-orders/save`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Purchase order saved successfully!");

      onSave(response.data.purchaseOrder);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save changes");
    } finally {
      setIsLoading(false);
    }
  };

  const handleProceedWithPO = async () => {
    const hasMissingReasons = Object.entries(itemApprovalStatus).some(
      ([index, isApproved]) =>
        !isApproved &&
        !itemRejectionReasons[index]?.trim() &&
        !poRejectionReason.trim()
    );

    if (hasMissingReasons) {
      toast.error("Please provide rejection reasons for all rejected items");
      return;
    }

    const updatedModalData = { ...purchaseOrder };
    updatedModalData.items = updatedModalData.items.map((item, index) => ({
      ...item,
      itemStatus: itemApprovalStatus[index] ? "Approved" : "Rejected",
      rejectionReason: itemApprovalStatus[index]
        ? ""
        : itemRejectionReasons[index] || poRejectionReason || "",
      lastPurchaseRate: itemRates[index],
      totalPrice: itemTotalPrices[index],
    }));

    const approvedCount = updatedModalData.items.filter(
      (item) => item.itemStatus === "Approved"
    ).length;
    const rejectedCount = updatedModalData.items.filter(
      (item) => item.itemStatus === "Rejected"
    ).length;

    if (approvedCount === 0) {
      updatedModalData.status = "Rejected";
    } else if (rejectedCount === 0) {
      updatedModalData.status = "Pending";
    } else {
      updatedModalData.status = "Partially Approved";
    }
    updatedModalData.poRejectionReason = poRejectionReason;
    updatedModalData.poVertical = poVertical;

    const payload = {
      enquireNo: updatedModalData.enquireNo,
      status: updatedModalData.status,
      poRejectionReason: updatedModalData.poRejectionReason,
      poVertical: updatedModalData.poVertical,
      items: updatedModalData.items.map((item, index) => ({
        SKU_Code: item.SKU_Code,
        approvalStatus: item.itemStatus,
        rejectionReason: item.rejectionReason || "",
        lastPurchaseRate: itemRates[index],
        totalPrice: itemTotalPrices[index],
      })),
    };

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${backendUrl}/api/inventory/purchase-orders/approve`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(`Purchase order ${updatedModalData.status.toLowerCase()} successfully!`);

      onSave(response.data.purchaseOrder);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to proceed with PO");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div
        className="bg-slate-50 rounded-lg p-6 max-w-11/12 w-full max-h-[80vh] overflow-y-auto relative"
        style={{ scrollbarWidth: "thin" }}
      >
        <Loader loading={isLoading} />
        <h2 className="text-lg font-semibold mb-4">
          Manage Purchase Order: {purchaseOrder.purchaseOrderNo}
        </h2>
        {purchaseOrder.vendor?.vendorName && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Vendor:</span>
              <span className="text-sm font-semibold text-blue-800">
                {purchaseOrder.vendor.vendorName}
              </span>
            </div>
          </div>
        )}
        <div className="mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Purchase Order Rejection Reason (required for rejecting items)
              </label>
              <input
                type="text"
                value={poRejectionReason}
                onChange={(e) => setPoRejectionReason(e.target.value)}
                className="w-full bg-white border border-gray-200 focus:outline-none text-xs px-2 py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                placeholder="Enter rejection reason for entire PO"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Vertical
              </label>
              <select
                value={poVertical}
                onChange={(e) => setPoVertical(e.target.value)}
                className="w-full bg-white border border-gray-200 focus:outline-none text-xs px-2 py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              >
                <option value="">Select Vertical</option>
                {verticals.map((vertical) => (
                  <option key={vertical._id} value={vertical.verticalName}>
                    {vertical.verticalName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="mb-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Items</h3>
          <div className="overflow-x-auto rounded-md border border-gray-200 shadow-md bg-white">
            <table className="min-w-full table-auto border-collapse text-xs">
              <thead className="bg-gray-700 text-white text-nowrap text-xs text-left">
                <tr>
                  <th className="p-2 font-normal text-center">App.</th>
                  <th className="p-2 font-normal">Rejection Reason</th>
                  <th className="p-2 font-normal">#</th>
                  <th className="p-2 font-normal">SKU Code</th>
                  <th className="p-2 font-normal">Item Name</th>
                  <th className="p-2 font-normal">Desc.</th>
                  <th className="p-2 font-normal">HSN/SAC</th>
                  <th className="p-2 font-normal">Type</th>
                  <th className="p-2 font-normal" title="Short Stock">
                    S. S.
                  </th>
                  <th className="p-2 font-normal" title="Stock Uom">
                    Stock UOM
                  </th>
                  <th className="p-2 font-normal" title="Sugg. Purchase Qty">
                    S.P. Qty.
                  </th>
                  <th className="p-2 font-normal" title="Purchase Uom">
                    Pur. UOM
                  </th>
                  <th className="p-2 font-normal" title="Sugg. MIP Stock">
                    S.M. Stock
                  </th>
                  <th className="p-2 font-normal" title="Stock Uom">
                    Stock UOM
                  </th>
                  <th className="p-2 font-normal" title="Rate per Purchase UOM">
                    Rate
                  </th>
                  <th className="p-2 font-normal">Total</th>
                  <th className="p-2 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrder.items.map((item, index) => (
                  <tr
                    key={`${item.SKU_Code}-${index}`}
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700"
                  >
                    <td className="px-2 py-0.5">
                      <div className="flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={itemApprovalStatus[index]}
                          onChange={() => handleCheckboxChange(index)}
                          className="size-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>
                    </td>
                    <td className="min-w-[140px]">
                      <input
                        type="text"
                        value={itemRejectionReasons[index] || ""}
                        onChange={(e) =>
                          handleItemRejectionReasonChange(index, e.target.value)
                        }
                        className="w-full text-xs px-2 py-1 rounded outline-none"
                        placeholder="Enter rejection reason for item"
                        disabled={itemApprovalStatus[index]}
                      />
                    </td>
                    <td className="px-2 py-0.5">{index + 1}</td>
                    <td className="px-2 py-0.5">{item.SKU_Code}</td>
                    <td className="px-2 py-0.5 min-w-64">
                      <TrimText text={item.itemName} />
                    </td>
                    <td className="px-2 py-0.5">
                      <TrimText text={item.description} />
                    </td>
                    <td className="px-2 py-0.5">{item.hsnSac}</td>
                    <td className="px-2 py-0.5">{item.type}</td>
                    <td className="px-2 py-0.5 text-red-600">
                      {Math.round(Number(item.availableStock) || 0)}
                    </td>
                    <td className="px-2 py-0.5">{item.conversionUom}</td>
                    <td className="px-2 py-0.5">{item.quantity}</td>
                    <td className="px-2 py-0.5">{item.uom}</td>
                    <td className="px-2 py-0.5">{item.suggestedMipStock != null ? Number(Number(item.suggestedMipStock).toFixed(4)) : ""}</td>
                    <td className="px-2 py-0.5">{item.conversionUom}</td>
                    <td className="px-2 py-0.5 min-w-[100px]">
                      <input
                        type="number"
                        value={itemRates[index]}
                        onChange={(e) => handleRateChange(index, e.target.value)}
                        className="w-full min-w-[80px] bg-gray-50 border border-gray-200 focus:outline-none text-xs px-2 py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                        min="0"
                        step="0.01"
                      />
                    </td>
                    <td className="px-2 py-0.5">
                      ₹{(itemTotalPrices[index] || 0).toFixed(2)}
                    </td>
                    <td className="px-2 py-0.5">
                      <span
                        className={`${
                          item.itemStatus === "Approved"
                            ? "text-green-600"
                            : item.itemStatus === "Rejected"
                            ? "text-red-600"
                            : "text-yellow-600"
                        } font-medium`}
                      >
                        {itemApprovalStatus[index] ? "Approved" : "Rejected"}
                        {!itemApprovalStatus[index] &&
                          (itemRejectionReasons[index] || poRejectionReason) &&
                          ` (${itemRejectionReasons[index] || poRejectionReason})`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            onClick={handleRejectAll}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition text-xs"
            disabled={!poRejectionReason.trim()}
          >
            Reject All
          </button>
          <button
            onClick={handleSave}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition text-xs"
            disabled={isLoading}
          >
            Save As Draft
          </button>
          <button
            onClick={handleProceedWithPO}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition text-xs"
            disabled={isLoading}
          >
            Submit for Approval
          </button>
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition text-xs"
          >
            Close
          </button>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}

export default PurchaseOrderModal;
