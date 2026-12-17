import React, { useState } from "react";
import { HiOutlinePlus, HiOutlineX, HiOutlineTrash, HiOutlineUserAdd } from "react-icons/hi";
import axios from "axios";
import { toast } from "react-toastify";

import Loader from "../Universal/Loader";
import { useTheme } from "../../context/ThemeContext";

const AddLocationModal = ({ onClose, onAdd }) => {
  const [items, setItems] = useState([
    { storeNo: "", storeRackNo: "", binNo: "" },
  ]);
  const [loading, setIsLoading] = useState(false);
  const { backendUrl } = useTheme();

  const handleChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleAddItem = () => {
    setItems([...items, { storeNo: "", storeRackNo: "", binNo: "" }]);
  };

  const handleDeleteItem = (index) => {
    if (items.length > 1) {
      const newItems = items.filter((_, i) => i !== index);
      setItems(newItems);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${backendUrl}/api/locations`, items, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Location(s) added successfully!");
      onAdd(response.data);
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to add location(s)."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <Loader loading={loading} />
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Add Location
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="hidden sm:grid grid-cols-3 gap-2 mb-2">
            <span className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Store No</span>
            <span className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Store Rack No</span>
            <span className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Bin No</span>
          </div>
          {items.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_20px] gap-2 items-center p-2 rounded-md bg-gray-50/50"
            >
              <div>
                <label className="block sm:hidden text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Store No
                </label>
                <input
                  type="text"
                  value={item.storeNo}
                  onChange={(e) =>
                    handleChange(index, "storeNo", e.target.value)
                  }
                  required
                  className="w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
                  placeholder="Enter Store No"
                />
              </div>
              <div>
                <label className="block sm:hidden text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Store Rack No
                </label>
                <input
                  type="text"
                  value={item.storeRackNo}
                  onChange={(e) =>
                    handleChange(index, "storeRackNo", e.target.value)
                  }
                  required
                  className="w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
                  placeholder="Enter Store Rack No"
                />
              </div>
              <div>
                <label className="block sm:hidden text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Bin No
                </label>
                <input
                  type="text"
                  value={item.binNo}
                  onChange={(e) => handleChange(index, "binNo", e.target.value)}
                  required
                  className="w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
                  placeholder="Enter Bin No"
                />
              </div>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteItem(index)}
                  className="sm:text-red-600 cursor-pointer sm:hover:text-red-800 sm:bg-white text-white bg-red-600 rounded-md p-1 sm:p-0 flex items-center justify-center"
                >
                  <HiOutlineTrash size={16} />
                </button>
              )}
            </div>
          ))}
          <div className="pr-3 flex justify-end gap-2 items-center">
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

export default AddLocationModal;
