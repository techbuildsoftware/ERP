import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext.jsx";
import { X, CheckCircle, Package, ClipboardList } from "lucide-react"; // Added Icons
import TrimText from "../Universal/TrimText";
import { TableNoData } from "../Universal/TableLoader";

const roundQty = (value) => {
  const number = Number(value || 0);
  const rounded = Number(number.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
};

const formatQty = (value) => roundQty(value).toFixed(4);

function ProductionInwardModal({ onClose }) {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const [inwardNo, setInwardNo] = useState("");
  const [inwardType] = useState("Inhouse Inward");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [jobOrderNo, setJobOrderNo] = useState("");
  const [jobOrders, setJobOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [rmData, setRmData] = useState([]); // Consumed raw materials
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  // Load inhouse job orders
  useEffect(() => {
    const loadOrders = async () => {
      try {
        const res = await axios.get(`${backendUrl}/api/production-inward/inhouse-job-orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setJobOrders(res.data?.jobOrders || []);
      } catch (err) {
        toast.error("Failed to load job orders");
      }
    };
    loadOrders();
  }, [backendUrl, token]);

  const normalizeProductionIds = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) {
      return value
        .flatMap((val) => {
          if (!val) return [];
          if (typeof val === "string") {
            return val.split(",").map((v) => v.trim()).filter(Boolean);
          }
          if (val._id) {
            return [val._id.toString()];
          }
          if (val.toString) {
            return [val.toString()];
          }
          return [];
        })
        .filter(Boolean);
    }
    if (typeof value === "string") {
      return value.split(",").map((v) => v.trim()).filter(Boolean);
    }
    if (value._id) {
      return [value._id.toString()];
    }
    if (value.toString) {
      return [value.toString()];
    }
    return [];
  };

  // Calculate consumed raw materials
  const calculateConsumedRMs = (orderItems, jobOrder) => {
    const rmMap = new Map();
    const rawMaterials = Array.isArray(jobOrder?.rawMaterials) ? jobOrder.rawMaterials : [];

    const addRmToMap = (rm, qty, sourceType) => {
      const parsedQty = Number(qty || 0);
      if (!parsedQty) return;
      const skuOrId = rm.SKU_Code || (rm.itemId?._id || rm.itemId || "").toString();
      if (!skuOrId) return;
      const key = `${sourceType || "SFG"}:${skuOrId}`;
      if (!key) return;

      const existing = rmMap.get(key);
      if (existing) {
        existing.qty = Number(existing.qty) + parsedQty;
      } else {
        rmMap.set(key, {
          itemId: rm.itemId?._id || rm.itemId || null,
          SKU_Code: rm.SKU_Code || skuOrId,
          itemName: rm.itemName || "",
          description: rm.description || "",
          hsnSac: rm.hsnSac || "",
          type: rm.type || "RM",
          uom: rm.uom || "",
          qty: parsedQty,
          sourceType,
        });
      }
    };

    orderItems.forEach((item) => {
      const receiveQty = Number(item.receiveQty || 0);
      if (!receiveQty) return;

      const itemType = (item.type || "").toString().toUpperCase();

      if (itemType === "SFG") {
        (item.components || []).forEach((component) => {
          if (component.consumed && component.consumed.type === "RM") {
            const rm = component.consumed;
            const rmQty = parseFloat(component.quantity || 0) * receiveQty;
            addRmToMap(rm, rmQty, "SFG");
          }
        });
        return;
      }

      if (itemType === "FG" && rawMaterials.length > 0) {
        const baseQty =
          Number(item.productionQty ?? item.originalQty ?? item.requiredQty ?? item.balanceQty ?? 0) || 0;
        if (!baseQty) return;

        const ratio = receiveQty / baseQty;
        if (!Number.isFinite(ratio) || ratio <= 0) return;

        const productionIds = normalizeProductionIds(item.productionItemId);
        let relevantRawMaterials = rawMaterials.filter((rm) => {
          const rmProductionIds = normalizeProductionIds(rm.productionItemIds);
          if (!rmProductionIds.length) return false;
          return productionIds.some((id) => rmProductionIds.includes(id));
        });

        if (!relevantRawMaterials.length && rawMaterials.length) {
          relevantRawMaterials = rawMaterials;
        }
        if (!relevantRawMaterials.length) return;

        relevantRawMaterials.forEach((rm) => {
          const requiredQty = Number(rm.requiredQty || 0) || 0;
          if (!requiredQty) return;
          const consumedQty = requiredQty * ratio;
          addRmToMap(rm, consumedQty, "FG");
        });
      }
    });

    return Array.from(rmMap.values()).map((rm) => ({
      ...rm,
      sourceType: rm.sourceType || "SFG",
      qty: Number(rm.qty || 0).toFixed(4),
    }));
  };

  // When job order changes
  useEffect(() => {
    if (!jobOrderNo) {
      setItems([]);
      setRmData([]);
      return;
    }
    const jo = jobOrders.find((j) => j.jobOrderNo === jobOrderNo);
    if (!jo) {
      setItems([]);
      setRmData([]);
      return;
    }
    const mapped = (jo.items || []).map((it) => ({
      itemId: it.itemId || null,
      productionItemId: it.productionItemId || null,
      SKU_Code: it.SKU_Code || it.itemCode,
      itemName: it.itemName,
      description: it.description || "",
      uom: it.uom,
      type: (it.type || it.category || "SFG").toString().toUpperCase(),
      balanceQty: Number(it.pendingQty ?? it.requiredQty ?? it.quantity ?? 0),
      receiveQty: 0,
      pendingQty: Number(it.pendingQty ?? it.requiredQty ?? it.quantity ?? 0),
      originalPendingQty: Number(it.pendingQty ?? it.requiredQty ?? it.quantity ?? 0),
      productionQty: Number(it.productionQty ?? it.quantity ?? it.requiredQty ?? 0),
      components: it.components || [],
    }));
    setItems(mapped);
    setRmData(calculateConsumedRMs(mapped, jo));
  }, [jobOrderNo, jobOrders]);

  // Recalculate RM data
  useEffect(() => {
    if (jobOrderNo && items.length > 0) {
      const jo = jobOrders.find((j) => j.jobOrderNo === jobOrderNo);
      if (jo) {
        setRmData(calculateConsumedRMs(items, jo));
      } else {
        setRmData([]);
      }
    }
  }, [items, jobOrderNo, jobOrders]);

  const handleReceiveQtyChange = (index, value) => {
    const qty = roundQty(value);
    const item = items[index];
    
    if (qty > item.originalPendingQty) {
      toast.error(`Receive Quantity cannot be greater than Pending Qty (${item.originalPendingQty}).`);
      return;
    }

    setItems((prev) =>
      prev.map((it, i) =>
        i === index
          ? {
              ...it,
              receiveQty: qty,
              pendingQty: roundQty(Math.max(0, Number(it.originalPendingQty) - qty)),
            }
          : it
      )
    );
  };

  const handleSave = async () => {
    if (!jobOrderNo) {
      toast.error("Please select Job Order No (inhouse)");
      return;
    }
    const hasValid = items.some((it) => Number(it.receiveQty) > 0);
    if (!hasValid) {
      toast.error("At least one item must have a non-zero receive quantity.");
      return;
    }
    try {
      setSaving(true);
      await axios.post(
        `${backendUrl}/api/production-inward`,
        {
          inwardNo: inwardNo || undefined,
          date,
          jobOrderNo,
          remarks,
          items: items.filter((it) => Number(it.receiveQty) > 0).map((it) => ({
            itemId: it.itemId || null,
            productionItemId: it.productionItemId || null,
            SKU_Code: it.SKU_Code,
            itemName: it.itemName,
            description: it.description || "",
            uom: it.uom,
            type: it.type || "SFG",
            receiveQty: Number(it.receiveQty),
          })),
        },
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
      );
      toast.success("Production inward saved");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save production inward");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-slate-50 rounded-lg shadow-xl border border-gray-200 w-full max-w-7xl flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 bg-white rounded-t-lg">
          <h2 className="text-lg font-bold text-red-600 flex items-center gap-2">
            <CheckCircle className="text-red-600" size={20} />
            Create Production Inward
          </h2>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Content - Scrollable */}
        <div className="p-4 overflow-y-auto scrollbar-thin flex-1 bg-gray-50">
          
          {/* Form Inputs Section */}
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Inward No.</label>
                <input
                  type="text"
                  value={inwardNo || "Auto-generated"}
                  readOnly
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Inward Type</label>
                <input
                  type="text"
                  value={inwardType}
                  readOnly
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 bg-white rounded text-xs focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Job Order No <span className="text-red-500">*</span></label>
                <select
                  value={jobOrderNo}
                  onChange={(e) => setJobOrderNo(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 bg-white rounded text-xs focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                  required
                >
                  <option value="">Select Job Order</option>
                  {jobOrders.map((jo) => (
                    <option key={jo._id || jo.jobOrderNo} value={jo.jobOrderNo}>
                      {jo.jobOrderNo}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter remarks (optional)"
                  className="w-full px-3 py-1.5 border border-gray-300 bg-white rounded text-xs focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Items Table Section */}
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
              <Package size={16} className="text-blue-600"/>
              Items
            </h3>
            
            {items.length > 0 ? (
              <div className="overflow-x-auto overflow-y-auto max-h-[300px] border border-gray-100 shadow-md rounded-md scrollbar-thin">
                <table className="min-w-full table-auto text-sm border-separate border-spacing-0">
                  <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                    <tr>
                      {["SKU Code", "Item Name", "Description", "Type", "UOM", "Bal. Qty", "Rcv. Qty", "Pen. Qty"].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {items.map((item, index) => (
                      <tr key={`${item.SKU_Code}-${index}`} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-150">
                        <td className="px-3 py-2 text-xs font-medium text-gray-700">{item.SKU_Code}</td>
                        <td className="px-3 py-2 text-xs text-gray-600"><TrimText text={item.itemName} maxLen={30} /></td>
                        <td className="px-3 py-2 text-xs text-gray-500"><TrimText text={item.description || "-"} maxLen={30} /></td>
                        <td className="px-3 py-2 text-xs">
                           <span className={`px-1.5 py-0.5 rounded ${item.type === 'FG' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                              {item.type}
                           </span>
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">{item.uom}</td>
                        <td className="px-3 py-2 text-xs bg-blue-50 text-blue-700 font-medium text-right">
                          {formatQty(item.balanceQty)}
                        </td>
                        <td className="px-2 py-1 bg-green-50">
                          <input
                            type="number"
                            value={item.receiveQty}
                            onChange={(e) => handleReceiveQtyChange(index, e.target.value)}
                            className="w-full px-2 py-1 border border-green-300 rounded text-xs text-right font-bold text-green-700 focus:ring-1 focus:ring-green-500 focus:border-green-500 outline-none"
                            min="0"
                            max={item.originalPendingQty}
                            step="0.0001"
                          />
                        </td>
                        <td className="px-3 py-2 text-xs bg-yellow-50 text-yellow-700 font-medium text-right">
                          {formatQty(item.pendingQty)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <TableNoData message={jobOrderNo ? "No items found for this job order." : "Select a job order to load items."} />
            )}
          </div>

          {/* Consumed Raw Materials Table Section */}
          {rmData.length > 0 && (
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                <ClipboardList size={16} className="text-orange-600"/>
                Consumed Raw Materials
              </h3>
              <div className="overflow-x-auto overflow-y-auto max-h-[300px] border border-gray-100 shadow-md rounded-md scrollbar-thin">
                <table className="min-w-full table-auto text-sm border-separate border-spacing-0">
                  <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                    <tr>
                      {["SKU Code", "Item Name", "Description", "HSN/SAC", "Type", "Source", "UOM", "Consumed Qty"].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {rmData.map((rm, index) => (
                      <tr key={`rm-${rm.SKU_Code}-${index}`} className="border-b border-gray-100 hover:bg-orange-50 transition-colors duration-150">
                        <td className="px-3 py-2 text-xs font-medium text-gray-700">{rm.SKU_Code}</td>
                        <td className="px-3 py-2 text-xs text-gray-600"><TrimText text={rm.itemName} maxLen={30} /></td>
                        <td className="px-3 py-2 text-xs text-gray-500"><TrimText text={rm.description || "-"} maxLen={30} /></td>
                        <td className="px-3 py-2 text-xs text-gray-600">{rm.hsnSac || "-"}</td>
                        <td className="px-3 py-2 text-xs">
                          <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700">
                            {rm.type}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">{rm.sourceType || "SFG"}</td>
                        <td className="px-3 py-2 text-xs text-gray-600">{rm.uom}</td>
                        <td className="px-3 py-2 text-xs bg-orange-50 text-orange-700 font-bold text-right">
                          {Number(rm.qty || 0).toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 rounded-b-lg flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-1 bg-white text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium shadow-sm"
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={handleSave} 
            disabled={saving} 
            className="px-6 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors text-sm font-medium shadow-sm disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
               <>
                 <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                 Saving...
               </>
            ) : "Save Inward"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default ProductionInwardModal;
