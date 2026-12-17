import React, { useState, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import Loader from "../Universal/Loader";
import { useTheme } from "../../context/ThemeContext";
import { toast } from "react-toastify";
import { X, MapPin } from "lucide-react";
function EditLocationModal({ location, onClose, onUpdate }) {
  const [formData, setFormData] = useState({
    storeNo: "",
    storeRackNo: "",
    binNo: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { backendUrl } = useTheme();

  useEffect(() => {
    if (location) {
      setFormData({
        storeNo: location.storeNo || "",
        storeRackNo: location.storeRackNo || "",
        binNo: location.binNo || "",
      });
    }
  }, [location]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${backendUrl}/api/locations/${location._id}`,
        {
          storeNo: formData.storeNo,
          storeRackNo: formData.storeRackNo,
          binNo: formData.binNo,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("Location updated successfully!");
      onUpdate(response.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error updating location.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Loader loading={isSubmitting} />
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-sm border border-gray-100 relative">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <MapPin className="text-blue-600" size={20} />
            Edit Location
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
              Store No.
            </label>
            <input
              type="text"
              value={formData.storeNo}
              onChange={(e) => handleChange("storeNo", e.target.value)}
              required
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
              Store Rack No.
            </label>
            <input
              type="text"
              value={formData.storeRackNo}
              onChange={(e) => handleChange("storeRackNo", e.target.value)}
              required
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
              Bin No.
            </label>
            <input
              type="text"
              value={formData.binNo}
              onChange={(e) => handleChange("binNo", e.target.value)}
              required
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-gray-100 text-gray-700 font-semibold rounded-md hover:bg-gray-200 text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 shadow-sm text-xs transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditLocationModal;
