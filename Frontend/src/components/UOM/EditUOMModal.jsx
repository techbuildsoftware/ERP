import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import { HiOutlineX, HiOutlineUserAdd } from "react-icons/hi";
import "react-toastify/dist/ReactToastify.css";

const EditUOMModal = ({ uom, onClose, onSubmit }) => {
  const [unitName, setUnitName] = useState("");
  const [unitDescription, setUnitDescription] = useState("");

  useEffect(() => {
    setUnitName(uom.unitName);
    setUnitDescription(uom.unitDescription);
  }, [uom]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `/api/uoms/${uom._id}`,
        { unitName, unitDescription },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("UOM updated successfully!");
      onSubmit();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update UOM.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-sm border border-gray-100 relative">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Edit UOM
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
              Unit Name
            </label>
            <input
              type="text"
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              required
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              placeholder="Enter Unit Name"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
              Unit Description
            </label>
            <input
              type="text"
              value={unitDescription}
              onChange={(e) => setUnitDescription(e.target.value)}
              required
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              placeholder="Enter Unit Description"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 cursor-pointer text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 cursor-pointer text-white rounded-md hover:bg-blue-700 focus:outline-none"
            >
              Save Changes
            </button>
          </div>
        </form>
        <ToastContainer />
      </div>
    </div>
  );
};

export default EditUOMModal;
