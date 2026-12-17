import React, { useState } from "react";
import { HiOutlineTrash, HiOutlineX, HiOutlinePlus, HiOutlineUserAdd } from "react-icons/hi";
import axios from "axios";
import { toast } from "react-toastify";

const AddUOMModal = ({ onClose, onSubmit }) => {
  // State for multiple UOM entries
  const [items, setItems] = useState([{ unitName: "", unitDescription: "" }]);

  // Handler to update the value of a field for a given row
  const handleChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  // Handler to add a new empty UOM entry
  const handleAddItem = () => {
    setItems([...items, { unitName: "", unitDescription: "" }]);
  };

  // Handler to remove a UOM entry (if more than one exists)
  const handleDeleteItem = (index) => {
    if (items.length > 1) {
      const newItems = items.filter((_, i) => i !== index);
      setItems(newItems);
    }
  };

  // On submit, post all UOM entries at once. Adjust the API endpoint if needed.
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axios.post("/api/uoms", items, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("UOM(s) added successfully!");
      onSubmit();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add UOM(s).");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-lg border border-gray-100 relative max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Add UOM
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Optional header row for larger screens */}
          <div className="hidden sm:grid grid-cols-2 gap-2 mb-2">
            <span className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Unit Name</span>
            <span className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Unit Description</span>
          </div>
          {items.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_20px] gap-2 items-center p-2 rounded-md bg-gray-50/50"
            >
              <div>
                <label className="block sm:hidden text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Unit Name
                </label>
                <input
                  type="text"
                  value={item.unitName}
                  onChange={(e) =>
                    handleChange(index, "unitName", e.target.value)
                  }
                  required
                  className="w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
                  placeholder="Enter Unit Name"
                />
              </div>
              <div className="relative">
                <label className="block sm:hidden text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Unit Description
                </label>
                <input
                  value={item.unitDescription}
                  onChange={(e) =>
                    handleChange(index, "unitDescription", e.target.value)
                  }
                  required
                  className="w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
                  placeholder="Enter Unit Description"
                />
              </div>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteItem(index)}
                  className=" sm:text-red-600 cursor-pointer sm:hover:text-red-800 sm:bg-white text-white bg-red-600 rounded-md p-1 sm:p-0 flex items-center justify-center"
                >
                  <HiOutlineTrash size={20} />
                </button>
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 items-center">
            <button
              type="button"
              onClick={handleAddItem}
              className="flex items-center gap-2 cursor-pointer bg-green-600 text-white px-3 py-1 rounded-md hover:bg-green-700 focus:outline-none"
            >
              <HiOutlinePlus size={20} /> Add
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1 bg-gray-200 cursor-pointer text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1 bg-blue-600 cursor-pointer text-white rounded-md hover:bg-blue-700 focus:outline-none"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddUOMModal;
