import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import axios from "axios";
import TrimText from "../Universal/TrimText";
import IQCNonConformancePDF from "./IQCNonConformancePDF";
import { useTheme } from "../../context/ThemeContext";

const IQCModal = ({ inward, onClose, onSave }) => {
  const [inwardRejectionReason, setInwardRejectionReason] = useState("");
  const [itemRejectionReasons, setItemRejectionReasons] = useState({});
  const [itemRejectedQuantities, setItemRejectedQuantities] = useState(
    inward.items.reduce((acc, item, index) => {
      acc[index] = item.rejectedQty || 0;
      return acc;
    }, {})
  );
  const [itemApprovalStatus, setItemApprovalStatus] = useState(
    inward.items.reduce((acc, item, index) => {
      acc[index] =
        item.inspectionStatus !== "Rejected" || item.rejectedQty === 0;
      return acc;
    }, {})
  );
  const [saving, setSaving] = useState(false);
  const { backendUrl } = useTheme();

  // Get inspection quantity (Nos) for an item
  const getInspectionQty = (item) => {
    return item.inspectionQty || item.receiveStock || 0;
  };

  const handleItemRejectionReasonChange = (itemIndex, reason) => {
    setItemRejectionReasons((prev) => ({
      ...prev,
      [itemIndex]: reason,
    }));
  };

  const handleRejectedQtyChange = (itemIndex, value) => {
    const maxQty = getInspectionQty(inward.items[itemIndex]);
    const parsedValue = parseFloat(value) || 0;
    if (parsedValue < 0 || parsedValue > maxQty) {
      toast.error(`Rejected quantity must be between 0 and ${maxQty} Nos`);
      return;
    }
    setItemRejectedQuantities((prev) => ({
      ...prev,
      [itemIndex]: parsedValue,
    }));
    // If quantity is set to 0, mark as approved; otherwise, mark as rejected
    setItemApprovalStatus((prev) => ({
      ...prev,
      [itemIndex]: parsedValue === 0,
    }));
  };

  const handleCheckboxChange = (itemIndex) => {
    setItemApprovalStatus((prev) => ({
      ...prev,
      [itemIndex]: !prev[itemIndex],
    }));
    if (!itemApprovalStatus[itemIndex]) {
      // If approving, reset rejected quantity and reason
      setItemRejectedQuantities((prev) => ({
        ...prev,
        [itemIndex]: 0,
      }));
      setItemRejectionReasons((prev) => ({
        ...prev,
        [itemIndex]: "",
      }));
    }
  };

  const handleRejectAll = () => {
    if (!inwardRejectionReason.trim()) {
      toast.error("Please provide a rejection reason for the entire inward");
      return;
    }

    const newApprovalStatus = {};
    const newItemRejectionReasons = {};
    const newItemRejectedQuantities = {};
    
    inward.items.forEach((item, index) => {
      const inspectionQty = getInspectionQty(item);
      newApprovalStatus[index] = false;
      newItemRejectionReasons[index] = inwardRejectionReason;
      newItemRejectedQuantities[index] = inspectionQty; // Reject full inspection qty (Nos)
    });

    setItemApprovalStatus(newApprovalStatus);
    setItemRejectionReasons(newItemRejectionReasons);
    setItemRejectedQuantities(newItemRejectedQuantities);
    toast.success("Staged rejection for all items. Click Save to confirm.");
  };

  const handleSave = async () => {
    const hasInvalidData = Object.entries(itemApprovalStatus).some(
      ([index, isApproved]) =>
        !isApproved &&
        itemRejectedQuantities[index] > 0 &&
        !itemRejectionReasons[index]?.trim() &&
        !inwardRejectionReason.trim()
    );

    if (hasInvalidData) {
      toast.error(
        "Please provide rejection reasons for all rejected items with non-zero rejected quantities"
      );
      return;
    }

    setSaving(true);

    // Prepare updated items for API
    const updatedItems = inward.items.map((item, index) => {
      const inspectionQty = getInspectionQty(item);
      const rejectedQty = itemRejectedQuantities[index] || 0;
      let inspectionStatus = "Approved";
      
      if (rejectedQty === inspectionQty) {
        inspectionStatus = "Rejected";
      } else if (rejectedQty > 0) {
        inspectionStatus = "Partially Approved";
      }

      return {
        SKU_Code: item.SKU_Code,
        inspectionStatus,
        rejectionReason: rejectedQty > 0 
          ? (itemRejectionReasons[index] || inwardRejectionReason || "") 
          : "",
        rejectedQty,
        approvedQty: inspectionQty - rejectedQty,
      };
    });

    // Calculate overall status
    const approvedCount = updatedItems.filter(
      (item) => item.rejectedQty === 0
    ).length;
    const fullyRejectedCount = updatedItems.filter(
      (item, index) => {
        const inspectionQty = getInspectionQty(inward.items[index]);
        return item.rejectedQty === inspectionQty;
      }
    ).length;
    const hasPartialRejections = updatedItems.some(
      (item, index) => {
        const inspectionQty = getInspectionQty(inward.items[index]);
        return item.rejectedQty > 0 && item.rejectedQty < inspectionQty;
      }
    );

    let overallStatus = "Pending";
    if (approvedCount === updatedItems.length) {
      overallStatus = "Approved";
    } else if (fullyRejectedCount === updatedItems.length) {
      overallStatus = "Rejected";
    } else if (fullyRejectedCount > 0 || hasPartialRejections) {
      overallStatus = "Partially Approved";
    }

    const payload = {
      status: overallStatus,
      items: updatedItems,
      inwardRejectionReason: inwardRejectionReason,
    };

    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${backendUrl}/api/iqc/${inward._id}`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      toast.success("Inspection saved successfully!");

      // Generate NCR PDF for rejected items
      const rejectedItems = inward.items.filter(
        (item, index) => itemRejectedQuantities[index] > 0
      ).map((item, index) => {
        const originalIndex = inward.items.indexOf(item);
        return {
          ...item,
          rejectedQty: itemRejectedQuantities[originalIndex],
          rejectionReason: itemRejectionReasons[originalIndex] || inwardRejectionReason,
        };
      });

      if (rejectedItems.length > 0) {
        try {
          await IQCNonConformancePDF.generatePDFBlob({
            ...inward,
            items: rejectedItems,
          });
        } catch (pdfError) {
          console.warn("Failed to generate NCR PDF:", pdfError);
        }
      }

      // Pass the updated record back to parent
      if (response.data.iqc) {
        onSave(response.data.iqc);
      }

      // Close modal if all items are approved or fully rejected
      if (
        approvedCount === updatedItems.length ||
        fullyRejectedCount === updatedItems.length
      ) {
        onClose();
      }
    } catch (err) {
      console.error("Error saving IQC:", err);
      toast.error(err.response?.data?.message || "Failed to save inspection");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div
        className="bg-slate-50 rounded-lg p-3 max-w-11/12 w-full max-h-[80vh] overflow-y-auto"
        style={{ scrollbarWidth: "thin" }}
      >
        <h2 className="text-lg font-semibold mb-4">
          Inspect Material Inward: <span className="text-red-600">{inward.grnNo}</span>
        </h2>
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Inward Rejection Reason (required for rejecting all items)
          </label>
          <input
            type="text"
            value={inwardRejectionReason}
            onChange={(e) => setInwardRejectionReason(e.target.value)}
            className="w-full bg-white border border-gray-200 focus:outline-none text-xs px-2 py-1 rounded shadow-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
            placeholder="Enter rejection reason for entire inward"
          />
        </div>
        <div className="mb-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Items (Inspection Quantity in Nos)</h3>
          <div className="overflow-x-auto rounded-md border border-gray-200 shadow-md">
            <table className="min-w-full table-auto border-collapse text-xs">
              <thead className="bg-gray-700 text-white text-left">
                <tr>
                  <th className="p-2 font-normal text-center">App.</th>
                  <th className="p-2 font-normal">Rej. Qty (Nos)</th>
                  <th className="p-2 font-normal">Rejection Reason</th>
                  <th className="p-2 font-normal">#</th>
                  <th className="p-2 font-normal">SKU Code</th>
                  <th className="p-2 font-normal">Item Name</th>
                  <th className="p-2 font-normal">Description</th>
                  <th className="p-2 font-normal">HSN/SAC</th>
                  <th className="p-2 font-normal">Type</th>
                  <th className="p-2 font-normal">Stock UOM</th>
                  <th className="p-2 font-normal">Insp. Qty (Nos)</th>
                  <th className="p-2 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {inward.items.map((item, index) => {
                  const inspectionQty = getInspectionQty(item);
                  const rejectedQty = itemRejectedQuantities[index] || 0;
                  const approvedQty = inspectionQty - rejectedQty;
                  
                  return (
                    <tr
                      key={`${item.SKU_Code}-${index}`}
                      className="border-b bg-white border-gray-200 divide-x divide-gray-200 text-gray-700"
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
                      <td className="px-2 py-0.5">
                        <input
                          type="number"
                          value={itemRejectedQuantities[index] || ""}
                          onChange={(e) =>
                            handleRejectedQtyChange(index, e.target.value)
                          }
                          className="w-20 text-xs px-2 py-1 rounded outline-none border border-gray-200"
                          placeholder="0"
                          min="0"
                          max={inspectionQty}
                          step="0.001"
                          disabled={itemApprovalStatus[index]}
                        />
                      </td>
                      <td className="px-2 py-0.5">
                        <input
                          type="text"
                          value={itemRejectionReasons[index] || ""}
                          onChange={(e) =>
                            handleItemRejectionReasonChange(index, e.target.value)
                          }
                          className="w-full text-xs px-2 py-1 rounded outline-none border border-gray-200"
                          placeholder="Enter rejection reason"
                          disabled={itemApprovalStatus[index]}
                        />
                      </td>
                      <td className="px-2 py-0.5">{index + 1}</td>
                      <td className="px-2 py-0.5">{item.SKU_Code}</td>
                      <td className="px-2 py-0.5 min-w-64">
                        <TrimText text={item.itemName} maxLen={30} />
                      </td>
                      <td className="px-2 py-0.5">
                        <TrimText text={item.description || "-"} maxLen={30} />
                      </td>
                      <td className="px-2 py-0.5">{item.hsnSac || "-"}</td>
                      <td className="px-2 py-0.5">{item.type}</td>
                      <td className="px-2 py-0.5">{item.stockUom || item.conversionUom || "Nos"}</td>
                      <td className="px-2 py-0.5 bg-blue-50 text-blue-600 font-medium">
                        {inspectionQty.toFixed(3)}
                      </td>
                      <td className="px-2 py-0.5">
                        <div className="flex flex-col">
                          <span
                            className={`${
                              item.inspectionStatus === "Approved"
                                ? "text-green-600"
                                : item.inspectionStatus === "Rejected"
                                ? "text-red-600"
                                : item.inspectionStatus === "Partially Approved"
                                ? "text-blue-600"
                                : "text-yellow-600"
                            } font-medium`}
                          >
                            {item.inspectionStatus}
                          </span>
                          {item.rejectionReason && (
                            <span className="text-gray-500 text-[10px]">
                              ({item.rejectionReason})
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            onClick={handleRejectAll}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition text-xs disabled:opacity-50"
            disabled={!inwardRejectionReason.trim() || saving}
          >
            Reject All
          </button>
          <button
            onClick={handleSave}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition text-xs disabled:opacity-50"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition text-xs"
            disabled={saving}
          >
            Close
          </button>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
};

export default IQCModal;
