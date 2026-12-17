import React from "react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import mockInventory from "./mockInventory";
import TrimText from "../Universal/TrimText";

const ComponentsTable = ({ fgItem, isLoading, error, productionQty }) => {
  // Placeholder function for in-hand quantity (mocked for now)
  const getInHandQty = (SKU_Code) => {
    return mockInventory[SKU_Code] || 0;
  };

  console.log('ComponentsTable received props:', {
    fgItem: fgItem,
    isLoading: isLoading,
    error: error,
    productionQty: productionQty,
    hasComponents: fgItem?.components ? true : false,
    componentsCount: fgItem?.components ? fgItem.components.length : 0,
    components: fgItem?.components
  });

  return (
    <div className="overflow-x-auto overflow-y-auto max-h-96 bg-white shadow-lg rounded-md border border-gray-300">
      <div className="px-4 py-2 bg-gray-100 border-b border-gray-300">
        <h3 className="text-sm font-semibold text-gray-700">
          {fgItem?.type === 'RM' ? 'Raw Material Details' : 'Component Details'}
        </h3>
      </div>
      <table className="min-w-full table-auto border-collapse text-sm">
        <thead className="sticky top-0 z-30 bg-gray-700 text-nowrap text-xs text-left text-white">
          <tr>
            <th className="p-2 font-normal">SKU Code</th>
            <th className="p-2 font-normal">Item Name</th>
            <th className="p-2 font-normal">Description</th>
            <th className="p-2 font-normal">Type</th>
            <th className="p-2 font-normal">UOM</th>
            <th className="p-2 font-normal">Required Qty</th>
            {/* <th className="p-2 font-normal">In Hand Qty</th>
            <th className="p-2 font-normal">Shortage Qty</th> */}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <TableLoader />
          ) : error ? (
            <TableError message={error} />
          ) : !fgItem ? (
            <TableNoData message="Item not found or invalid SKU Code." />
          ) : fgItem.type === 'RM' ? (
            // Show RM item details when type is RM
            <tr className="text-xs border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-gray-50">
              <td className="px-2 py-1 text-nowrap font-bold text-gray-800">
                {fgItem.SKU_Code || 'N/A'}
              </td>
              <td className="px-2 py-1 min-w-64"><TrimText text={fgItem.itemName || 'N/A'} /></td>
              <td className="px-2 py-1">{fgItem.description || 'N/A'}</td>
              <td className="px-2 py-1">{fgItem.type || 'N/A'}</td>
              <td className="px-2 py-1">{fgItem.conversionUom || fgItem.uom || 'N/A'}</td>
              <td className="px-2 py-1 font-medium">{parseFloat(productionQty || 0).toFixed(4)}</td>
              <td className="px-2 py-1 font-medium">
                {Number(getInHandQty(fgItem.SKU_Code)).toFixed(4) || ""}
              </td>
              <td className="px-2 py-1 font-medium text-red-600">
                {(() => {
                  const requiredQty = parseFloat(productionQty || 0);
                  const inHandQty = Number(getInHandQty(fgItem.SKU_Code));
                  const shortageQty = requiredQty > inHandQty ? (requiredQty - inHandQty).toFixed(4) : 0;
                  return shortageQty > 0 ? shortageQty : "";
                })()}
              </td>
            </tr>
          ) : !fgItem.components || fgItem.components.length === 0 ? (
            <TableNoData message="No components found for this item." />
          ) : (
            fgItem.components.map((component, index) => {
              const item = component.consumed || component;
              const scaleFactor = parseFloat(productionQty) || 0;
              const requiredQty = (
                (parseFloat(component.quantity) || 1) * scaleFactor
              ).toFixed(4);
              const inHandQty = Number(
                getInHandQty(item.SKU_Code || item.SKU_Code)
              ).toFixed(4);
              const shortageQty =
                requiredQty > inHandQty
                  ? Number((requiredQty - inHandQty).toFixed(4))
                  : 0;

              return (
                <tr
                  key={`${item._id || item.SKU_Code}-${index}`}
                  className={`text-xs border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-gray-50`}
                >
                  <td className="px-2 py-1 text-nowrap font-bold text-gray-800">
                    {item.SKU_Code || item.SKU_Code}
                  </td>
                  <td className="px-2 py-1 min-w-64"><TrimText text={item.itemName || 'N/A'} /></td>
                  <td className="px-2 py-1">{item.description || 'N/A'}</td>
                  <td className="px-2 py-1">{item.type || 'N/A'}</td>
                  <td className="px-2 py-1">{item.conversionUom || item.uom || 'N/A'}</td>
                  <td className="px-2 py-1 font-medium">{requiredQty}</td>
                  {/* <td className="px-2 py-1 font-medium">
                    {inHandQty > 0 ? inHandQty : ""}
                  </td>
                  <td
                    className={`px-2 py-1 font-medium ${
                      shortageQty > 0 ? "text-red-600" : ""
                    }`}
                  >
                    {shortageQty > 0 ? shortageQty.toFixed(4) : ""}
                  </td> */}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ComponentsTable;