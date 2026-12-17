import React, { useState, useEffect } from "react";
import { Save, AlertCircle } from "lucide-react";
import { HiOutlineX } from "react-icons/hi";
import { toast } from "react-toastify";

const roundQty = (value) => {
  const number = parseFloat(value) || 0;
  const rounded = Number(number.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
};

const formatQty = (value) => roundQty(value).toFixed(4);

const SFGIssueModal = ({
  isOpen,
  onClose,
  selectedItems,
  tableData,
  onSave,
  getStatusIcon,
}) => {
  const [issueQuantities, setIssueQuantities] = useState({});

  // Reset quantities when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setIssueQuantities({});
    }
  }, [isOpen]);

  // Get selected items data
  const selectedItemsData = tableData.filter(item => 
    selectedItems.includes(item._id)
  );

  const handleIssueQtyChange = (_id, value) => {
    const numValue = roundQty(value);
    if (numValue < 0) {
      toast.error("Issue quantity cannot be negative.");
      return;
    }
    setIssueQuantities(prev => ({
      ...prev,
      [_id]: numValue
    }));
  };

  const handleSave = () => {
    // Validate that at least one quantity is entered for each selected item
    const hasValidQuantities = selectedItemsData.every(item => {
      const issueQty = roundQty(issueQuantities[item._id]);
      return issueQty > 0;
    });

    if (!hasValidQuantities) {
      toast.error("Please enter issue quantity for each selected SFG item.");
      return;
    }

    // Validate issueQty doesn't exceed pendingQty
    for (const item of selectedItemsData) {
      const issueQty = roundQty(issueQuantities[item._id]);
      if (issueQty > roundQty(item.pendingQty)) {
        toast.error(`Issue quantity for ${item.SKU_Code} cannot exceed pending quantity (${formatQty(item.pendingQty)})`);
        return;
      }
    }

    // Prepare the data for saving
    const sfgIssueData = selectedItemsData.map(item => ({
      itemId: item.itemId,
      SKU_Code: item.SKU_Code,
      issueQty: roundQty(issueQuantities[item._id])
    }));

    onSave(sfgIssueData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-md p-3 max-h-[90vh] overflow-y-auto w-full max-w-7xl" style={{ scrollbarWidth: "thin" }}>
        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg font-semibold text-gray-700">Issue SFG Materials</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-700 cursor-pointer -translate-y-2">
            <HiOutlineX size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="">
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium">Instructions:</p>
                <ul className="mt-1 space-y-1 text-xs">
                  <li>• Enter Issue Qty to issue SFG from SFG inventory</li>
                  <li>• Issue Qty cannot exceed the "Pending Qty" value</li>
                  <li>• SFG stock will be deducted from SFG inventory upon issue</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-md shadow-sm border border-gray-300">
            <table className="min-w-full table-auto text-xs">
              <thead className="text-white bg-gray-700">
                <tr>
                  {["SKU Code","Item Name","Type","UOM","Required Qty","Issued Till Date","Pending Qty","Issue Qty","New Pending"].map(h => (
                    <th key={h} className="px-2 py-1 text-left font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedItemsData.map((item) => {
                  const issueQty = roundQty(issueQuantities[item._id]);
                  const newPendingQty = roundQty(Math.max(0, item.pendingQty - issueQty));

                  return (
                    <tr key={item._id} className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-gray-100">
                      <td className="px-2 py-1 font-medium">{item.SKU_Code}</td>
                      <td className="px-2 py-1 max-w-[200px] truncate" title={item.itemName}>
                        {item.itemName}
                      </td>
                      <td className="px-2 py-1">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {item.type}
                        </span>
                      </td>
                      <td className="px-2 py-1">{item.uom}</td>
                      <td className="px-2 py-1">{formatQty(item.requiredQty)}</td>
                      <td className="px-2 py-1">{formatQty(item.issuedQty)}</td>
                      <td className="px-2 py-1 bg-yellow-50 text-yellow-600 font-medium">
                        {formatQty(item.pendingQty)}
                      </td>
                      <td className="px-2 bg-green-50 text-green-600 font-medium">
                        <input
                          type="number"
                          min="0"
                          step="0.0001"
                          max={item.pendingQty}
                          value={issueQty}
                          onChange={(e) => handleIssueQtyChange(item._id, e.target.value)}
                          className="w-full p-1 outline-none border-gray-300 rounded-sm text-xs"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-2 py-1 text-orange-600 font-medium">
                        {formatQty(newPendingQty)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 py-1 mt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-sm text-xs hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-sm text-xs hover:bg-blue-600"
          >
            <Save size={16} />
            Save & Issue SFG
          </button>
        </div>
      </div>
    </div>
  );
};

export default SFGIssueModal;

