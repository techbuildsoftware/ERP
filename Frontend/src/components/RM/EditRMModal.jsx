import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { HiOutlineX } from "react-icons/hi";
import { Box } from "lucide-react";
import Select from "react-select";
import { useTheme } from "../../context/ThemeContext";
import Loader from "../Universal/Loader";

const EditRMModal = ({ rawMaterial, onClose, onSubmit, onUpdateSuccess, isOpen }) => {
  const [editedRM, setEditedRM] = useState(rawMaterial);
  const [uoms, setUoms] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const { backendUrl } = useTheme();
  const [formData, setFormData] = useState({
    SKU_Code: "",
    itemName: "",
    description: "",
    hsnSac: "",
    type: "RM",
    qualityInspection: "Required",
    location: "",
    baseQuantity: "",
    packagingQuantity: "",
    moq: "",
    uom: "",
    gstPercentage: "",
    conversionQty: "",
    conversionUom: "",
    file: null,
    basePrice: "", // Preserved for backend compatibility
  });
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchUoms = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/uoms/uoms`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUoms(response.data);
      } catch (error) {
        console.error("Failed to fetch UOMs:", error);
      }
    };

    const fetchLocations = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/locations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocations(response.data);
      } catch (error) {
        console.error("Failed to fetch locations:", error);
      }
    };

    fetchUoms();
    fetchLocations();
  }, [backendUrl]);

  useEffect(() => {
    setFormData({
      SKU_Code: rawMaterial.SKU_Code,
      itemName: rawMaterial.itemName,
      description: rawMaterial.description || "",
      hsnSac: rawMaterial.hsnSac || "",
      type: rawMaterial.type || "RM",
      qualityInspection: rawMaterial.qualityInspection || "Required",
      location: rawMaterial.location || "",
      baseQuantity: rawMaterial.baseQuantity || "",
      packagingQuantity: rawMaterial.packagingQuantity || "",
      moq: rawMaterial.moq || "",
      uom: rawMaterial.uom,
      gstPercentage: rawMaterial.gstPercentage || "",
      conversionQty: rawMaterial.conversionQty || "",
      conversionUom: rawMaterial.conversionUom || "",
      file: rawMaterial.file || null,
      basePrice: rawMaterial.basePrice || "", // Preserved for backend compatibility
    });
  }, [rawMaterial]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formDataForUpload = new FormData();
    formDataForUpload.append("files", file);

    try {
      const token = localStorage.getItem("token");
      const uploadResponse = await fetch(`${backendUrl}/api/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formDataForUpload,
      });
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok) {
        throw new Error(uploadResult.message || uploadResult.error || "Failed to upload the file.");
      }
      setFormData((prev) => ({ ...prev, file: uploadResult.fileUrls[0] }));
    } catch (error) {
      toast.error("Failed to upload file: " + error.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `${backendUrl}/api/rmproducts/${rawMaterial._id}`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("Raw material updated successfully!");
      onSubmit();
      onClose();
    } catch (error) {
      toast.error("Failed to update raw material.");
      console.error("Failed to update raw material", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-opacity duration-300 ease-out animate-in fade-in">
      <div
        className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-2xl border border-gray-100 overflow-y-auto max-h-[90vh] relative scrollbar-thin transform transition-transform duration-300 animate-in zoom-in-95"
      >
        {loading && <Loader loading={loading} />}
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Box className="text-red-600" size={20} />
            Edit Raw Material
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <label
                htmlFor="SKU_Code"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                SKU Code
              </label>
              <input
                type="text"
                id="SKU_Code"
                name="SKU_Code"
                value={formData.SKU_Code}
                readOnly
                className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-gray-100"
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="itemName"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Item Name
              </label>
              <textarea
                rows={1}
                id="itemName"
                name="itemName"
                value={formData.itemName}
                onChange={handleChange}
                required
                className="w-full px-2 py-1 border border-gray-300 rounded-md text-xs bg-gray-50 min-h-[40px] focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="description"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Description
              </label>
              <textarea
                rows={1}
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full px-2 py-1 border border-gray-300 rounded-md text-xs bg-gray-50 min-h-[40px] focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="hsnSac"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                HSN/SAC
              </label>
              <input
                type="text"
                id="hsnSac"
                name="hsnSac"
                value={formData.hsnSac}
                onChange={handleChange}
                className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="type"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Type
              </label>
              <select
                id="type"
                name="type"
                value="RM"
                disabled
                className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md bg-gray-100 text-xs"
              >
                <option value="RM">RM</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="qualityInspection"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Quality Inspection
              </label>
              <select
                id="qualityInspection"
                name="qualityInspection"
                value={formData.qualityInspection}
                onChange={handleChange}
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              >
                <option value="Required">Required</option>
                <option value="Not-required">Not-required</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="location"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Location
              </label>
              <select
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              >
                <option value="">Select Location</option>
                {locations.map((location) => (
                  <option key={location._id} value={`${location.storeNo} - ${location.storeRackNo} - ${location.binNo}`}>
                    {location.storeNo} - {location.storeRackNo} - {location.binNo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="baseQuantity"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Base Quantity
              </label>
              <input
                type="number"
                id="baseQuantity"
                name="baseQuantity"
                value={formData.baseQuantity}
                onChange={handleChange}
                placeholder="e.g., 1"
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="packagingQuantity"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Packaging Quantity
              </label>
              <input
                type="number"
                id="packagingQuantity"
                name="packagingQuantity"
                value={formData.packagingQuantity}
                onChange={handleChange}
                placeholder="e.g., 10"
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="moq"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                MOQ
              </label>
              <input
                type="number"
                id="moq"
                name="moq"
                value={formData.moq}
                onChange={handleChange}
                placeholder="Enter MOQ"
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="uom"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Purchase Uom
              </label>
              <select
                id="uom"
                name="uom"
                value={formData.uom}
                onChange={handleChange}
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              >
                <option value="">Select Uom</option>
                {uoms.map((uom) => (
                  <option key={uom._id} value={uom.unitDescription}>
                    {uom.unitDescription}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="basePrice"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Base Price
              </label>
              <input
                type="number"
                placeholder="Base Price"
                id="basePrice"
                name="basePrice"
                value={formData.basePrice}
                onChange={handleChange}
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="gstPercentage"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                GST %
              </label>
              <input
                type="number"
                id="gstPercentage"
                name="gstPercentage"
                value={formData.gstPercentage}
                onChange={handleChange}
                placeholder="GST %"
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="conversionQty"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Stock Qty
              </label>
              <input
                type="number"
                id="conversionQty"
                name="conversionQty"
                value={formData.conversionQty}
                onChange={handleChange}
                placeholder="e.g., 3"
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="conversionUom"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Stock Uom
              </label>
              <select
                id="conversionUom"
                name="conversionUom"
                value={formData.conversionUom}
                onChange={handleChange}
                required
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              >
                <option value="">Select Uom</option>
                {uoms.map((uom) => (
                  <option key={uom._id} value={uom.unitDescription}>
                    {uom.unitDescription}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="file"
                className="block text-[11px] uppercase font-medium text-gray-600 mb-1"
              >
                Upload File
              </label>
              <input
                type="file"
                id="file"
                name="file"
                onChange={handleFileChange}
                className="w-full px-2 py-1 h-[30px] border bg-gray-50 border-gray-300 rounded-md text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 text-xs font-medium cursor-pointer text-gray-600 bg-gray-200 rounded hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 text-xs font-medium cursor-pointer text-white bg-blue-500 rounded hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Save
            </button>
          </div>
        </form>
      </div>
      <ToastContainer />
    </div>
  );
};

export default EditRMModal;
