import React, { useState } from "react";
import { HiOutlineX, HiArrowCircleDown } from "react-icons/hi";
import { FaFilePdf } from "react-icons/fa";
import SFGNestedDetails from "../SFG/SFGNestedDetails";
import { useTheme } from "../../context/ThemeContext";

function ViewReleaseOrdersModal({ isOpen, onClose, releaseOrders }) {
  const [expandedRow, setExpandedRow] = useState({});
  const { backendUrl } = useTheme();
  const backendOrigin = backendUrl.replace(/\/api\/?$/, "");

  const normalizeFileUrl = (file) => {
    if (!file || typeof file !== "string") return "";
    if (/^https?:\/\//i.test(file) || /^blob:/i.test(file)) return file;
    if (file.startsWith("/")) return `${backendOrigin}${file}`;
    return `${backendOrigin}/${file}`;
  };

  const toggleExpandedRow = (rowKey) => {
    setExpandedRow((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg w-11/12 max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">View Release Orders</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto border-collapse text-sm">
            <thead className="bg-gray-200 text-gray-800 text-left text-xs">
              <tr>
                <th className="p-2 font-medium">S. No.</th>
                <th className="p-2 font-medium">RO No.</th>
                <th className="p-2 font-medium">RO Copy</th>
                <th className="p-2 font-medium">Item Code</th>
                <th className="p-2 font-medium">Item Name</th>
                <th className="p-2 font-medium">Rate Per Unit</th>
                <th className="p-2 font-medium">F & I Per Unit</th>
                <th className="p-2 font-medium">GST (%)</th>
                <th className="p-2 font-medium">Schedule Qty</th>
                <th className="p-2 font-medium">Last Delivery Date</th>
                <th className="p-2 font-medium">Batch Qty Total</th>
                <th className="p-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {releaseOrders && releaseOrders.length > 0 ? (
                releaseOrders.map((ro, roIdx) =>
                  ro.items.map((item, itemIdx) => (
                    <React.Fragment key={`${roIdx}-${itemIdx}`}>
                      <tr
                        className="border-b hover:bg-gray-100 text-xs text-gray-800 border-gray-200"
                        onClick={() => toggleExpandedRow(`${roIdx}-${itemIdx}`)}
                      >
                        <td className="px-2 py-1">{roIdx + 1}</td>
                        <td className="px-2 py-1">{ro.roNo || "-"}</td>
                        <td className="px-2 py-1">
                          {Array.isArray(ro.roCopy) && ro.roCopy.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {ro.roCopy.map((file, index) => {
                                const href = normalizeFileUrl(file);
                                if (!href) return null;
                                return (
                                  <a
                                    key={`${roIdx}-${itemIdx}-${index}`}
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-red-600 hover:text-red-700 flex items-center gap-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <FaFilePdf size={12} />
                                    <span>{`RO File ${index + 1}`}</span>
                                  </a>
                                );
                              })}
                            </div>
                          ) : "-"}
                        </td>
                        <td className="px-2 py-1">
                          {item.itemId?.SKU_Code || "-"}
                        </td>
                        <td className="px-2 py-1">
                          <div className="flex items-center gap-2">
                            {item.itemId?.itemName || "-"}
                            {item.itemId?.type === "FG" && (
                              <HiArrowCircleDown
                                size={14}
                                className="text-green-600 hover:text-green-700"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-1">{item.ratePerUnit || "-"}</td>
                        <td className="px-2 py-1">
                          {item.fAndIPerUnit || "-"}
                        </td>
                        <td className="px-2 py-1">{item.gstPerUnit || "-"}</td>
                        <td className="px-2 py-1">{item.scheduleQty || "-"}</td>
                        <td className="px-2 py-1">
                          {item.lastDeliveryDate || "-"}
                        </td>
                        <td className="px-2 py-1">
                          {item.batchQtyTotal || "-"}
                        </td>
                        <td className="px-2 py-1"></td>
                      </tr>
                      {expandedRow[`${roIdx}-${itemIdx}`] &&
                        item.itemId?.type === "FG" && (
                          <tr>
                            <td colSpan={12} className="p-2">
                              <SFGNestedDetails
                                item={item.itemId}
                                quantity={item.scheduleQty || 1}
                              />
                            </td>
                          </tr>
                        )}
                    </React.Fragment>
                  ))
                )
              ) : (
                <tr>
                  <td colSpan={12} className="text-center p-2">
                    No release orders available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ViewReleaseOrdersModal;
