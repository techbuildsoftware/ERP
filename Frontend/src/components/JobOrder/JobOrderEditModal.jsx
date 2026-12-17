import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { X } from "lucide-react";
import { TableNoData } from "../Universal/TableLoader";
import Loader from "../Universal/Loader";
import TrimText from "../Universal/TrimText.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import axios from "axios";

function JobOrderEditModal({ setIsModalOpen, jobOrder }) {
  const [modalRMData, setModalRMData] = useState([]);
  const [stockData, setStockData] = useState([]);
  const [vendorExcessData, setVendorExcessData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fullJobOrder, setFullJobOrder] = useState(null);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  // Fetch full job order details when modal opens
  useEffect(() => {
    const fetchFullJobOrder = async () => {
      if (!jobOrder) return;
      
      try {
        const jobOrderId = jobOrder.jobOrderId || jobOrder._id;
        if (!jobOrderId) {
          toast.error("Job Order ID not found");
          return;
        }

        const response = await axios.get(
          `${backendUrl}/api/job-orders/${jobOrderId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.data.success && response.data.data) {
          setFullJobOrder(response.data.data);
        } else {
          toast.error("Failed to fetch job order details");
        }
      } catch (error) {
        console.error("Error fetching job order:", error);
        toast.error("Failed to fetch job order details");
      }
    };

    fetchFullJobOrder();
  }, [jobOrder, backendUrl, token]);

  // Initialize modal data when full job order is loaded
  useEffect(() => {
    if (fullJobOrder) {
      // Load raw materials from job order
      const rawMaterials = (fullJobOrder.rawMaterials || []).map(rm => ({
        id: rm.itemId || rm._id,
        itemObjectId: rm.itemId || rm._id,
        SKU_Code: rm.SKU_Code,
        itemName: rm.itemName,
        description: rm.description || "",
        hsnSac: rm.hsnSac || "",
        type: rm.type,
        uom: rm.uom || "unit",
        conversionUom: rm.conversionUom || rm.uom || "unit", // Stock UOM
        requiredQty: parseFloat(rm.requiredQty || 0),
        inHandStockQty: parseFloat(rm.inHandStockQty || 0),
        issueQty: parseFloat(rm.issueQty || rm.issuedQty || 0), // Current total issued
        issuedQty: parseFloat(rm.issueQty || rm.issuedQty || 0), // Total issued till date
        pendingQty: parseFloat(rm.pendingQty || Math.max(0, (rm.requiredQty || 0) - (rm.issueQty || rm.issuedQty || 0))),
        excessQty: parseFloat(rm.excessQty || 0),
        vendorExcessQty: parseFloat(rm.vendorExcessQty || 0), // Will be updated when vendorExcessData is loaded
        itemId: rm.itemId,
        // Till-date breakdown; will be updated from backend breakdown endpoint
        issuedFreshTillDate: 0,
        issuedFloorTillDate: 0,
        issuedTotalTillDate: parseFloat(rm.issueQty || rm.issuedQty || 0),
        newIssueQty: 0, // New quantity to issue in this session
      }));

      setModalRMData(rawMaterials);
      fetchStockData();
      fetchVendorExcessData();
      fetchIssueBreakdown(rawMaterials, fullJobOrder);
    }
  }, [fullJobOrder]);

  // Fetch inventory data
  const fetchStockData = async () => {
    try {
      const response = await axios.get(`${backendUrl}/api/inventory`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setStockData(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      toast.error("Failed to fetch inventory data");
      setStockData([]);
    }
  };

  // Fetch vendor excess data
  const fetchVendorExcessData = async () => {
    try {
      const response = await axios.get(
        `${backendUrl}/api/job-work-inventory/aggregated`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setVendorExcessData(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      toast.error("Failed to fetch vendor excess data");
      setVendorExcessData([]);
    }
  };

  // Fetch issued fresh vs floor till-date for this job order
  const fetchIssueBreakdown = async (rmData, jo) => {
    try {
      const jobOrderId = jo?._id || jobOrder?.jobOrderId || jobOrder?._id;
      if (!jobOrderId) return;
      const response = await axios.get(`${backendUrl}/api/job-orders/${jobOrderId}/issue-breakdown`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const map = new Map();
      (response.data?.data || []).forEach(row => {
        const key = (row.itemId && row.itemId.toString) ? row.itemId.toString() : String(row.itemId);
        map.set(key, {
          issuedFresh: Number(row.issuedFresh || 0),
          issuedFloor: Number(row.issuedFloor || 0),
          issuedTotal: Number(row.issuedTotal || (Number(row.issuedFresh || 0) + Number(row.issuedFloor || 0))),
        });
      });
      setModalRMData(prev => prev.map(it => {
        const key = (it.itemId && it.itemId.toString) ? it.itemId.toString() : String(it.itemId);
        const b = map.get(key);
        if (!b) return it;
        return {
          ...it,
          issuedFreshTillDate: b.issuedFresh,
          issuedFloorTillDate: b.issuedFloor,
          issuedTotalTillDate: b.issuedTotal,
        };
      }));
    } catch (err) {
      // Non-blocking
    }
  };

  // Update in-hand stock qty when stock data changes
  useEffect(() => {
    if (stockData.length > 0 && modalRMData.length > 0) {
      const updatedRMData = modalRMData.map(rm => {
        const stockItem = stockData.find(
          (stock) => stock.itemId?._id === rm.itemId
        );
        return {
          ...rm,
          inHandStockQty: stockItem ? stockItem.availableQty : rm.inHandStockQty,
        };
      });
      setModalRMData(updatedRMData);
    }
  }, [stockData]);

  // Update vendor excess qty when vendor excess data changes
  useEffect(() => {
    if (vendorExcessData.length > 0 && fullJobOrder) {
      const vendorId = fullJobOrder.vendor?.vendorId || fullJobOrder.vendor?._id;
      const vendorIdStr = vendorId?.toString();
      const vendorName = fullJobOrder.vendor?.companyName;
      
      setModalRMData(prevRMData => {
        if (prevRMData.length === 0) return prevRMData;
        
        return prevRMData.map(rm => {
          // Find vendor excess for this item and vendor
          const vendorExcess = vendorExcessData.find(
            (excess) => {
              const excessVendorIdStr = excess.vendorId?.toString();
              return (
                excess.itemCode === rm.SKU_Code &&
                (excessVendorIdStr === vendorIdStr ||
                 excess.vendorId === vendorId ||
                 excess.vendorName === vendorName)
              );
            }
          );
          
          return {
            ...rm,
            vendorExcessQty: vendorExcess ? parseFloat(vendorExcess.totalExcessQty || 0) : rm.vendorExcessQty,
          };
        });
      });
    }
  }, [vendorExcessData, fullJobOrder]);

  // Handle RM input changes (new issue qty)
  const handleRMInputChange = (id, field, value) => {
    const updatedRMData = modalRMData.map((item) => {
      if (item.id === id || item.itemId === id) {
        if (field === "newIssueFreshQty" || field === "newIssueFloorQty") {
          const newValue = Number(value) || 0;
          // Validation: no negatives
          if (newValue < 0) return item;

          // If pending is already 0, disable floor issuance completely
          const currentIssuedQty = item.issuedQty || 0;
          const requiredQty = item.requiredQty || 0;
          const basePending = Math.max(0, requiredQty - currentIssuedQty);
          const floorDisabled = basePending <= 0;
          if (field === "newIssueFloorQty" && floorDisabled) {
            return item;
          }

          // When changing floor qty, cap by vendorExcessQty
          let nextFloor = field === "newIssueFloorQty" ? newValue : (item.newIssueFloorQty || 0);
          const maxFloor = item.vendorExcessQty || 0;
          if (nextFloor > maxFloor) {
            nextFloor = maxFloor;
          }

          const nextFresh = field === "newIssueFreshQty" ? newValue : (item.newIssueFreshQty || 0);

          const newIssueQty = (nextFresh || 0) + (nextFloor || 0);
          const totalIssuedQty = currentIssuedQty + newIssueQty;
          const pendingQty = Math.max(0, requiredQty - totalIssuedQty);
          const excessQty = Math.max(0, totalIssuedQty - requiredQty);

          return {
            ...item,
            newIssueFreshQty: nextFresh,
            newIssueFloorQty: nextFloor,
            newIssueQty: newIssueQty,
            // Calculate what the totals will be after this issue
            calculatedIssueQty: totalIssuedQty,
            calculatedPendingQty: pendingQty,
            calculatedExcessQty: excessQty,
          };
        }
        return { ...item, [field]: value };
      }
      return item;
    });
    setModalRMData(updatedRMData);
  };

  // Handle Save/Issue Materials
  const handleIssueMaterials = async () => {
    const materialsToIssue = modalRMData.filter(rm => (rm.newIssueFreshQty || 0) > 0 || (rm.newIssueFloorQty || 0) > 0);

    if (materialsToIssue.length === 0) {
      toast.error("Please enter quantities to issue for at least one raw material.");
      return;
    }

    setLoading(true);
    try {
      // Prepare raw materials data for API
      const rawMaterials = modalRMData.map(rm => ({
        itemId: rm.itemId,
        SKU_Code: rm.SKU_Code,
        issueQty: rm.newIssueFreshQty || 0, // fresh issue from inventory
        floorQty: rm.newIssueFloorQty || 0, // issue from vendor excess on floor
      })).filter(rm => rm.issueQty > 0);

      // include those with only floorQty too
      const floorOnly = modalRMData
        .filter(rm => (rm.newIssueFreshQty || 0) === 0 && (rm.newIssueFloorQty || 0) > 0)
        .map(rm => ({
          itemId: rm.itemId,
          SKU_Code: rm.SKU_Code,
          issueQty: 0,
          floorQty: rm.newIssueFloorQty || 0,
        }));

      const combined = [...rawMaterials, ...floorOnly];

      const jobOrderId = jobOrder?.jobOrderId || jobOrder?._id || fullJobOrder?._id;
      if (!jobOrderId) {
        toast.error("Job Order ID not found");
        return;
      }

      const response = await axios.put(
        `${backendUrl}/api/job-orders/${jobOrderId}/issue-materials`,
        { rawMaterials: combined },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      toast.success("Materials issued successfully!");
      setIsModalOpen(false);
      
      // Refresh will be handled by parent component
    } catch (error) {
      toast.error(
        `Failed to issue materials: ${error.response?.data?.message || error.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  // Close modal
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalRMData([]);
    setVendorExcessData([]);
  };

  if (!jobOrder) {
    return null;
  }

  const displayJobOrder = fullJobOrder || jobOrder;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50">
      <div
        className="bg-white rounded-lg p-6 w-11/12 max-h-[90vh] overflow-y-auto relative"
        style={{ scrollbarWidth: "thin" }}
      >
        <Loader loading={loading} />
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">
            Edit Job Order: <span className="text-red-600">{displayJobOrder.jobOrderNo || jobOrder.jobOrderNo}</span>
          </h2>
          <button onClick={handleCloseModal}>
            <X size={20} />
          </button>
        </div>

        

        {!loading && fullJobOrder && (
          <>
            {/* Job Order Info */}
            <div className="mb-4 p-3 bg-gray-100 rounded-md">
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div>
                  <span className="font-semibold">Vendor:</span> {displayJobOrder.vendor?.companyName || jobOrder.vendor}
                </div>
                <div>
                  <span className="font-semibold">Status:</span> {displayJobOrder.status || jobOrder.status}
                </div>
                <div>
                  <span className="font-semibold">Expected Delivery Date:</span>{" "}
                  {displayJobOrder.jobDueDate || jobOrder.expectedDeliveryDate}
                </div>
              </div>
            </div>

            {/* SFG Items Summary */}
            {displayJobOrder.items && displayJobOrder.items.length > 0 && (
          <div className="mb-4">
            <h3 className="text-sm font-semibold mb-2">Production Items (SFG)</h3>
            <div className="overflow-x-auto bg-white shadow rounded-md border border-gray-300 max-h-[15rem]">
              <table className="min-w-full table-auto border-collapse text-[11px]">
                <thead className="bg-gray-700 text-nowrap text-left text-white sticky top-0 z-10">
                  <tr>
                    {[
                      "#",
                      "SKU Code",
                      "Item Name",
                      "Production Qty",
                      "Required Qty",
                      "Pending Qty",
                    ].map((header) => (
                      <th key={header} className="px-2 py-1 font-normal">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                                <tbody>
                                  {displayJobOrder.items.map((item, index) => (
                    <tr
                      key={index}
                      className="border-b divide-x divide-gray-300 text-gray-700 border-gray-300 bg-white hover:bg-gray-50"
                    >
                      <td className="px-2 py-0.5">{index + 1}</td>
                      <td className="px-2 py-0.5 font-medium text-gray-800">
                        {item.itemCode || item.SKU_Code}
                      </td>
                      <td className="px-2 py-0.5 min-w-36">
                        <TrimText text={item.itemName} maxLen={30} />
                      </td>
                      <td className="px-2 py-0.5 font-semibold text-blue-600">
                        {item.productionQty ? parseFloat(item.productionQty).toFixed(2) : (item.quantity ? parseFloat(item.quantity).toFixed(2) : "0.00")}
                      </td>
                      <td className="px-2 py-0.5 font-semibold">
                        {item.requiredQty ? parseFloat(item.requiredQty).toFixed(2) : "-"}
                      </td>
                      <td className="px-2 py-0.5 font-semibold text-orange-600">
                        {item.pendingQty ? parseFloat(item.pendingQty).toFixed(2) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Raw Materials Table */}
        <h3 className="text-sm font-semibold mb-2">Raw Materials - Issue Materials</h3>
        <div
          className="overflow-x-auto bg-white shadow rounded-md border border-gray-300 mb-4 max-h-[40rem]"
          style={{ scrollbarWidth: "thin" }}
        >
          <table className="min-w-full table-auto border-collapse text-[11px]">
            <thead className="bg-gray-700 text-nowrap text-[11px] text-left text-white sticky top-0 z-10">
              <tr>
                {[
                  "#",
                  "SKU Code",
                  "Item Name",
                  "Description",
                  // "HSN/SAC",
                  "Type",
                  "Uom",
                  "Required Qty",
                  "Issued Fresh Till Date",
                  "Issued Floor Till Date",
                  "Issued Till Date",
                  "Pending Qty",
                  // "In-Hand Qty",
                  "Vendor Excess Qty",
                  "Issue Fresh Qty",
                  "Issue Floor Qty",
                  "Excess Qty",
                ].map((header) => (
                  <th key={header} className="px-2 py-1 font-normal">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modalRMData.length === 0 ? (
                <TableNoData message="No raw materials found." />
              ) : (
                modalRMData.map((item, index) => {
                  const calculatedIssueQty = item.calculatedIssueQty !== undefined 
                    ? item.calculatedIssueQty 
                    : (item.issuedQty || 0);
                  const calculatedPendingQty = item.calculatedPendingQty !== undefined 
                    ? item.calculatedPendingQty 
                    : (item.pendingQty || 0);
                  const calculatedExcessQty = item.calculatedExcessQty !== undefined 
                    ? item.calculatedExcessQty 
                    : (item.excessQty || 0);
                  const basePending = Math.max(0, (item.requiredQty || 0) - (item.issuedQty || 0));
                  const disableFloorInput = basePending <= 0;

                  return (
                    <tr
                      key={`rm-${item.id || item.itemId}-${index}`}
                      className="text-[11px] border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-gray-50"
                    >
                      <td className="px-2 py-0.5">{index + 1}</td>
                      <td className="px-2 py-0.5 font-bold text-gray-800">
                        {item.SKU_Code}
                      </td>
                      <td className="px-2 py-0.5 min-w-64">
                        <TrimText text={item.itemName} maxLen={30} />
                      </td>
                      <td className="px-2 py-0.5">
                        <TrimText text={item.description} maxLen={30} />
                      </td>
                      {/* <td className="px-2 py-0.5">{item.hsnSac}</td> */}
                      <td className="px-2 py-0.5">{item.type}</td>
                      <td className="px-2 py-0.5">{item.conversionUom || item.uom}</td>
                      <td className="px-2 py-0.5 font-semibold">{parseFloat(item.requiredQty || 0).toFixed(2)}</td>
                      <td className="px-2 py-0.5 font-semibold text-green-600">{parseFloat(item.issuedFreshTillDate || 0).toFixed(2)}</td>
                      <td className="px-2 py-0.5 font-semibold text-green-600">{parseFloat(item.issuedFloorTillDate || 0).toFixed(2)}</td>
                      <td className="px-2 py-0.5 font-semibold text-green-600">{parseFloat(item.issuedTotalTillDate !== undefined ? item.issuedTotalTillDate : (item.issuedQty || 0)).toFixed(2)}</td>
                      <td className="px-2 py-0.5 font-semibold text-orange-600">
                        {calculatedPendingQty.toFixed(2)}
                      </td>
                      {/* <td className="px-2 py-0.5 font-semibold">{parseFloat(item.inHandStockQty || 0).toFixed(2)}</td> */}
                      <td className="px-2 py-0.5 font-semibold">{parseFloat(item.vendorExcessQty || 0).toFixed(2)}</td>
                      <td className="min-w-20">
                        <input
                          type="number"
                          value={item.newIssueFreshQty || 0}
                          onChange={(e) =>
                            handleRMInputChange(
                              item.id || item.itemId,
                              "newIssueFreshQty",
                              e.target.value
                            )
                          }
                          className="w-full bg-gray-50 cursor-pointer text-blue-600 font-medium border-gray-200 focus:outline-none text-[11px] px-2 py-0.5 rounded"
                          min="0"
                          step="0.0001"
                          max={item.inHandStockQty || 0}
                        />
                      </td>
                      <td className="min-w-20">
                        <input
                          type="number"
                          value={item.newIssueFloorQty || 0}
                          onChange={(e) =>
                            handleRMInputChange(
                              item.id || item.itemId,
                              "newIssueFloorQty",
                              e.target.value
                            )
                          }
                          className={`w-full ${disableFloorInput ? "bg-gray-100 cursor-not-allowed" : "bg-gray-50 cursor-pointer"} text-blue-600 font-medium border-gray-200 focus:outline-none text-[11px] px-2 py-0.5 rounded`}
                          min="0"
                          step="0.0001"
                          max={item.vendorExcessQty || 0}
                          disabled={disableFloorInput}
                        />
                      </td>
                      <td className="px-2 py-0.5 font-semibold text-yellow-600">
                        {calculatedExcessQty.toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end gap-3">
          <button
            onClick={handleCloseModal}
            className="bg-gray-600 flex items-center gap-2 text-xs text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-all duration-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleIssueMaterials}
            disabled={loading}
            className="bg-red-600 flex items-center gap-2 text-xs text-white px-4 py-2 rounded-md hover:bg-red-700 transition-all duration-300 cursor-pointer disabled:opacity-50"
          >
            {loading ? "Issuing..." : "Issue Materials"}
          </button>
        </div>
          </>
        )}
      </div>
    </div>
  );
}

export default JobOrderEditModal;

