// src/components/MaterialIssue/RequiredSFGTable.jsx
import React from "react";
import TrimText from "../Universal/TrimText";
import { Package } from "lucide-react";

const roundQty = (value) => {
  const number = parseFloat(value) || 0;
  const rounded = Number(number.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
};

const formatQty = (value) => roundQty(value).toFixed(4);

const RequiredSFGTable = ({ 
  requiredSFGs, 
  selectedItems, 
  onItemSelect, 
  onSelectAll, 
  getStatusIcon, 
  isAllSelected,
  allowSelection = true,
}) => {
  if (!requiredSFGs || requiredSFGs.length === 0) {
    return null;
  }

  return (
    <div className="mb-4 bg-white p-4 rounded-2xl shadow-lg border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <Package size={18} className="text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-700">
          Required SFGs (Semi-Finished Goods)
        </h2>
      </div>
      <p className="text-xs text-gray-600 mb-3">
        The following SFGs are required for this production plan. Issue SFGs from SFG inventory before proceeding with production.
      </p>
      <div className="overflow-x-auto bg-white shadow-sm rounded-lg border border-gray-200">
        <table className="min-w-full table-auto text-sm">
          <thead className="bg-blue-50 text-gray-800 text-xs font-semibold">
            <tr>
              <th className="px-3 py-2 text-left font-semibold">
                {allowSelection && (
                  <input
                    type="checkbox"
                    checked={isAllSelected && requiredSFGs.length > 0}
                    onChange={onSelectAll}
                    className="w-4 h-4 cursor-pointer"
                  />
                )}
              </th>
              <th className="px-3 py-2 text-left font-semibold">#</th>
              <th className="px-3 py-2 text-left font-semibold">SKU Code</th>
              <th className="px-3 py-2 text-left font-semibold">Item Name</th>
              <th className="px-3 py-2 text-left font-semibold">Type</th>
              <th className="px-3 py-2 text-left font-semibold">UOM</th>
              <th className="px-3 py-2 text-left font-semibold">Location</th>
              <th className="px-3 py-2 text-left font-semibold">Required Qty</th>
              <th className="px-3 py-2 text-left font-semibold">Issue Till Date</th>
              <th className="px-3 py-2 text-left font-semibold">Excess Qty</th>
              <th className="px-3 py-2 text-left font-semibold">Pending Qty</th>
              <th className="px-3 py-2 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {requiredSFGs.map((sfg, index) => {
              const requiredQty = roundQty(sfg.requiredQty);
              const issuedQty = roundQty(sfg.issuedQty);
              const excessQty = roundQty(sfg.excessQty);
              const pendingQty = roundQty(Math.max(0, requiredQty - issuedQty));
              const status = pendingQty <= 0 ? "Completed" : issuedQty > 0 ? "In Progress" : "Pending";

              const isSelected = selectedItems.includes(sfg._id);

              return (
                <tr
                  key={sfg._id || sfg.itemId || index}
                  className={`border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-blue-50 transition-all duration-200 ${
                    isSelected ? "bg-blue-100" : ""
                  }`}
                >
                  <td className="px-3 py-2">
                    {allowSelection && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onItemSelect(sfg._id)}
                        className="w-4 h-4 cursor-pointer"
                      />
                    )}
                  </td>
                  <td className="px-3 py-2">{index + 1}</td>
                  <td className="px-3 py-2 font-medium text-blue-600">{sfg.SKU_Code}</td>
                  <td className="px-3 py-2 max-w-[200px]">
                    <TrimText text={sfg.itemName} maxLen={40} />
                  </td>
                  <td className="px-3 py-2">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                      {sfg.type}
                    </span>
                  </td>
                  <td className="px-3 py-2">{sfg.uom}</td>
                  <td className="px-3 py-2">{sfg.location || "-"}</td>
                  <td className="px-3 py-2 font-semibold text-green-600">
                    {formatQty(requiredQty)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-blue-600">
                    {formatQty(issuedQty)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-orange-600">
                    {formatQty(excessQty)}
                  </td>
                  <td className="px-3 py-2 font-semibold text-yellow-600">
                    {formatQty(pendingQty)}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
                        status === "In Progress"
                          ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200"
                          : status === "Completed"
                          ? "bg-green-50 text-green-700 ring-1 ring-green-200"
                          : status === "Pending"
                          ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                          : "bg-gray-50 text-gray-700 ring-1 ring-gray-200"
                      }`}
                    >
                      {getStatusIcon(status)}
                      <span>{status}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RequiredSFGTable;

