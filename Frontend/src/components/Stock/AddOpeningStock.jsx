import React, { useState, useEffect, useMemo } from "react";
import { useTheme } from "../../context/ThemeContext";
import { X } from "lucide-react";
import Loader from "../Universal/Loader";

const AddOpeningStock = ({ isOpen, onClose, onStockAdded }) => {
  const [items, setItems] = useState([]);
  const [entries, setEntries] = useState([
    { selectedItemId: "", physicalQty: "" },
  ]); // New state for multiple entries
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  // Fetch available components
  useEffect(() => {
    if (isOpen) {
      const fetchItems = async () => {
        try {
          setLoading(true);
          const response = await fetch(
            `${backendUrl}/api/fg/availableComponents`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            }
          );
          if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
          }
          const data = await response.json();
          setItems(data);
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      };
      fetchItems();
    }
  }, [isOpen, backendUrl, token]);

  // Handle adding a new entry
  const handleAddEntry = () => {
    setEntries([...entries, { selectedItemId: "", physicalQty: "" }]);
  };

  // Handle removing an entry
  const handleRemoveEntry = (index) => {
    const updatedEntries = entries.filter((_, i) => i !== index);
    setEntries(
      updatedEntries.length > 0
        ? updatedEntries
        : [{ selectedItemId: "", physicalQty: "" }]
    );
  };

  // Handle change for a specific entry
  const handleEntryChange = (index, field, value) => {
    const updatedEntries = [...entries];
    updatedEntries[index][field] = value;
    setEntries(updatedEntries);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    let hasError = false;
    entries.forEach((entry) => {
      if (
        !entry.selectedItemId ||
        entry.physicalQty === "" 
      ) {
        setError(
          "Please select an item and enter a valid quantity for all entries"
        );
        hasError = true;
      }
    });
    if (hasError) return;

    try {
      setLoading(true);
      setError(null);
      for (const entry of entries) {
        const response = await fetch(
          `${backendUrl}/api/inventory/add-opening-stock`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              itemId: entry.selectedItemId,
              physicalQty: parseFloat(entry.physicalQty),
            }),
          }
        );
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        await response.json();
      }
      onStockAdded(); // Notify parent to refresh data
      setEntries([{ selectedItemId: "", physicalQty: "" }]); // Reset entries
      onClose(); // Close modal
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white m-2 p-6 rounded-lg shadow-lg w-full max-w-3xl overflow-y-auto max-h-[80vh] relative">
        <Loader loading={loading} />
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4">
          <h2 className="text-xl font-semibold mb-2 sm:pl-1 pl-8 sm:mb-0">
            Add Opening Stock
          </h2>
          <button
            type="button"
            onClick={handleAddEntry}
            className="w-full sm:w-auto px-2 py-0.5 bg-green-500 text-white rounded-md"
          >
            Add more Item
          </button>
        </div>
        {error && <div className="text-red-500 mb-4">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          {entries.map((entry, index) => (
            <div
              key={index}
              className="mb-4 sm:flex sm:gap-4 flex-col sm:flex-row gap-4 relative"
            >
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => handleRemoveEntry(index)}
                  className="absolute top-0 right-0 text-gray-950 hover:text-red-500"
                >
                  <X size={16} />
                </button>
              )}
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">
                  Select Item
                </label>
                <select
                  value={entry.selectedItemId}
                  onChange={(e) =>
                    handleEntryChange(index, "selectedItemId", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Select an item</option>
                  {items.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.SKU_Code} - {item.itemName} ({item.uom})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">
                  Physical Quantity
                </label>
                <input
                  type="number"
                  value={entry.physicalQty}
                  onChange={(e) =>
                    handleEntryChange(index, "physicalQty", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="Enter quantity"
                  
                />
              </div>
            </div>
          ))}
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 bg-gray-500 text-white rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-2 py-1 bg-blue-500 text-white rounded-md disabled:bg-blue-300"
            >
              {loading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOpeningStock;
