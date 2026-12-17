// src/components/MaterialIssueTable.js
import React from "react"; 
import { TableNoData } from "../Universal/TableLoader";
import TrimText from "../Universal/TrimText";
import { formatDateOnly } from "../Universal/formatDate";

const formatQty = (value) => {
  const number = parseFloat(value) || 0;
  const rounded = Number(number.toFixed(4));
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(4);
};

const MaterialIssueTable = ({
  tableData,
  selectedItems,
  onItemSelect,
  onSelectAll,
  title,
  getStatusIcon,
  isAllSelected,
  allowSelection = true,
}) => {
  return (
    <div>
      {title && (
        <h2 className="text-lg font-semibold text-gray-600">{title}</h2>
      )}
<div className="overflow-x-auto overflow-y-auto max-h-[40rem] bg-white shadow-sm rounded-lg border border-gray-200 mb-4">
        <table className="min-w-full table-auto text-sm">
<thead className="sticky top-0 z-10 bg-gray-200 text-gray-800 text-xs font-semibold">
            <tr>
              <th className="px-2 py-1 text-left font-normal">
                {allowSelection && (
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={onSelectAll}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                  />
                )}
              </th>
              <th className="px-2 py-1 text-left font-semibold">#</th>
              <th className="px-2 py-1 text-left font-semibold">SKU Code</th>
              <th className="px-2 py-1 text-left font-semibold">Item Name</th>
              <th className="px-2 py-1 text-left font-semibold">Description</th>
              <th className="px-2 py-1 text-left font-semibold">Type</th>
              <th className="px-2 py-1 text-left font-semibold">HSN/SAC</th>
              <th className="px-2 py-1 text-left font-semibold">UOM</th>
              <th className="px-2 py-1 text-left font-semibold">Location</th>
              <th className="px-2 py-1 text-left font-semibold">Req. Qty.</th>
              <th
                className="px-2 py-1 text-left font-semibold"
                title="Issued Till Date (Issue Qty + Floor Qty)"
              >
                ITD
              </th>
              <th className="px-2 py-1 text-left font-semibold" title="Issued From Store">Issue Qty</th>
              <th className="px-2 py-1 text-left font-semibold" title="Issued frm Exc.Floor">Floor Qty</th>
              <th className="px-2 py-1 text-left font-semibold">Excess Qty</th>
              <th className="px-2 py-1 text-left font-semibold">
                Excess Qty on Floor
              </th>
              <th className="px-2 py-1 text-left font-semibold">Pen. Qty</th>
              <th className="px-2 py-1 text-left font-semibold">Last Issued</th>
              <th className="px-2 py-1 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {tableData.length > 0 ? (
              tableData.map((item, index) => {
                const isSelected = selectedItems.includes(item._id);
                return (
                  <tr
                    key={item._id}
                    className={`border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-50 transition-all duration-200 ${
                      isSelected ? "bg-blue-50" : ""
                    }`}
                  >
                    <td className="px-2 py-1">
                      {allowSelection && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onItemSelect(item._id)}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                        />
                      )}
                    </td>
                    <td className="px-2 py-1">{index + 1}</td>
                    <td className="px-2 py-1">{item.SKU_Code}</td>
                    <td className="px-2 py-1">
                      <TrimText text={item.itemName} maxLen={30} />
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={item.description || "-"} maxLen={30} />
                    </td>
                    <td className="px-2 py-1">{item.type}</td>
                    <td className="px-2 py-1">{item.hsnSac || "-"}</td>
                    <td className="px-2 py-1">{item.stockUom || item.conversionUom || item.uom}</td>
                    <td className="px-2 py-1">{item.location}</td>
                    <td className="px-2 py-1">{formatQty(item.requiredQty)}</td>
                    <td className="px-2 py-1">
                      {formatQty(item.issuedTillDate)}
                    </td>
                    <td className="px-2 py-1 text-purple-600 font-medium">
                      {formatQty(item.issueQty)}
                    </td>
                    <td className="px-2 py-1 text-green-600 font-medium">
                      {formatQty(item.floorQty)}
                    </td>
                    <td className="px-2 py-1 text-orange-600 font-medium">
                      {formatQty(Math.max(
                        0,
                        (item.issuedTillDate || 0) - (item.requiredQty || 0)
                      ))}
                    </td>
                    <td className="px-2 py-1 text-blue-600 font-medium">
                      {formatQty(item.excessQtyOnFloor)}
                    </td>
                    <td className="px-2 py-1 text-yellow-600 font-medium">
                      {formatQty(item.pendingQty)}
                    </td>
                    <td className="px-2 py-1">
                      {item.lastIssuedDate
                        ? formatDateOnly(item.lastIssuedDate)
                        : "-"}
                    </td>
                    <td className="px-2 py-1" title={item.status}>
                      <div className="flex items-center justify-center">
                        {getStatusIcon(item.status)}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <TableNoData
                message={
                  title
                    ? "No additional items added."
                    : "No components found for this item."
                }
              />
            )}
          </tbody>
        </table>
      </div>

      {/* Helper text */}
      <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-2 rounded">
        <strong>Note:</strong> ITD (Issued Till Date) = Issue Qty + Floor Qty.
        {allowSelection
          ? ' Select items and click "Open" to issue materials.'
          : " View-only access is enabled for this role."}
      </div>
    </div>
  );
};

export default MaterialIssueTable;
