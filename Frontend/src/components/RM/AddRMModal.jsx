import React, { useState, useEffect } from "react";
import { HiOutlinePlus, HiOutlineX, HiOutlineTrash } from "react-icons/hi";
import axios from "axios";
import { toast } from "react-toastify";
import FileUploadRM from "./FileUploadRM";
import Loader from "../Universal/Loader";
import { useNavigate } from "react-router-dom";
import { IoMdArrowRoundBack } from "react-icons/io";
import { FaArrowRotateLeft, FaCube } from "react-icons/fa6"; // Added FaCube for title icon
import Select from "react-select";
import { useTheme } from "../../context/ThemeContext";

const AddRMModal = ({ isOpen, onClose, onAddSuccess }) => {
  const [uomList, setUomList] = useState([]);
  const [baseSku, setBaseSku] = useState("");
  const [items, setItems] = useState([{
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
    basePrice: "",
  }]);
  const [isUploading, setIsUploading] = useState(false);
  const token = localStorage.getItem("token");
  const [fileInputKey, setFileInputKey] = useState(Date.now());
  const navigate = useNavigate();
  const [uoms, setUoms] = useState([]);
  const [locations, setLocations] = useState([]);
  const { backendUrl } = useTheme();

  // ... [Keep all your useEffects and fetch logic exactly as they were] ...
  useEffect(() => {
    const fetchBaseSku = async () => {
      setIsUploading(true);
      try {
        const response = await axios.get(`${backendUrl}/api/nextsku`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setBaseSku(response.data.nextSku);
        setItems([
          {
            SKU_Code: response.data.nextSku,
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
            basePrice: "",
          },
        ]);
      } catch (error) {
        toast.error("Failed to fetch base SKU code.");
      } finally {
        setIsUploading(false);
      }
    };

    const fetchUomList = async () => {
      setIsUploading(true);
      try {
        const response = await axios.get(`${backendUrl}/api/uoms/uoms`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUomList(response.data.map((item) => item.unitDescription));
      } catch (error) {
        console.log(error);
      } finally {
        setIsUploading(false);
      }
    };

    fetchBaseSku();
    fetchUomList();

    const fetchLocations = async () => {
      setIsUploading(true);
      try {
        const response = await axios.get(`${backendUrl}/api/locations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocations(response.data);
      } catch (error) {
        console.error("Failed to fetch locations:", error);
      } finally {
        setIsUploading(false);
      }
    };

    fetchLocations();
  }, []);

  // ... [Keep other useEffects and handler functions (handleFileData, handleChange, etc.) unchanged] ...
  useEffect(() => {
     const fetchNextSku = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/nextsku`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setItems([
          {
            SKU_Code: response.data.nextSku,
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
            basePrice: "", 
          },
        ]);
      } catch (error) {
        console.error("Failed to fetch next SKU:", error);
      }
    };

    const fetchUoms = async () => {
      try {
        const token = localStorage.getItem("token");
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
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/locations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocations(response.data);
      } catch (error) {
        console.error("Failed to fetch locations:", error);
      }
    };

    if (isOpen) {
      fetchNextSku();
      fetchUoms();
      fetchLocations();
    }
  }, [isOpen, backendUrl]);

  const handleFileData = async (data) => {
    setIsUploading(true);
    try {
      const usedSkus = [...items.map((item) => item.SKU_Code)];
      const processedData = [];

      for (const item of data) {
        let newSku = await generateSkuCode();
        if (!newSku) {
          throw new Error("Failed to generate SKU code for item.");
        }
        while (usedSkus.includes(newSku)) {
          const match = newSku.match(/^RM-(\d+)$/);
          const nextNumber = parseInt(match[1], 10) + 1;
          newSku = `RM-${nextNumber.toString().padStart(3, "0")}`;
        }
        usedSkus.push(newSku);

        processedData.push({
          SKU_Code: newSku,
          itemName: item.itemName || "",
          description: item.description || "",
          hsnSac: item.hsnSac || "",
          type: item.type || "RM",
          qualityInspection: item.qualityInspection || "Required",
          location: item.location || "",
          baseQuantity: item.baseQuantity || "",
          packagingQuantity: item.packagingQuantity || "",
          moq: item.moq || "",
          uom: item.uom || "",
          gstPercentage: item.gstPercentage || "",
          conversionQty: item.conversionQty || "",
          conversionUom: item.conversionUom || "",
          file: null,
          basePrice: item.basePrice || "",
        });
      }

      setItems(processedData);
    } catch (error) {
      toast.error("Failed to process uploaded data: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const generateSkuCode = async () => {
    setIsUploading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${backendUrl}/api/nextsku`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const currentSkus = items.map((item) => item.SKU_Code);
      let nextSku = response.data.nextSku;

      while (currentSkus.includes(nextSku)) {
        const match = nextSku.match(/^RM-(\d+)$/);
        const nextNumber = parseInt(match[1], 10) + 1;
        nextSku = `RM-${nextNumber.toString().padStart(3, "0")}`;
      }
      return nextSku;
    } catch (error) {
      toast.error("Failed to generate next SKU code.");
      return "";
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddItem = async () => {
    const newSku = await generateSkuCode();
    if (!newSku) return;

    setItems([
      ...items,
      {
        SKU_Code: newSku,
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
        basePrice: "",
      },
    ]);
  };

  const handleDeleteItem = (index) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const handleItemFileChange = async (index, file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append("files", file);

    try {
      const token = localStorage.getItem("token");
      const uploadResponse = await fetch(
        `${backendUrl}/api/upload`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok) {
        throw new Error(uploadResult.message || uploadResult.error || "Failed to upload the file.");
      }
      handleChange(index, "file", uploadResult.fileUrls[0]);
    } catch (error) {
      toast.error("Failed to upload file: " + error.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${backendUrl}/api/rmproducts`,
        items,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("Raw Materials added successfully!");
      navigate("/rm-master");
      setItems([
        {
          SKU_Code: baseSku,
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
          basePrice: "",
        },
      ]);
      setFileInputKey(Date.now());
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to add raw materials."
      );
    }
  };

  const resetForm = async () => {
    setIsUploading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${backendUrl}/api/nextsku`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const newSku = response.data.nextSku;
      setBaseSku(newSku);
      setItems([
        {
          SKU_Code: newSku,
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
          basePrice: "",
        },
      ]);
      setFileInputKey(Date.now());
    } catch (error) {
      toast.error("Failed to reset form: Unable to fetch new SKU code.");
    } finally {
      setIsUploading(false);
    }
  };


  // Define specific column widths for the grid to ensure alignment and prevent squishing
  // 16 columns total + delete action
  const gridTemplate = "min-w-max grid grid-cols-[120px_200px_200px_100px_80px_100px_180px_80px_80px_80px_100px_100px_80px_80px_100px_150px_50px] gap-2 items-center";

  return (
    <div className="p-2 min-h-screen bg-gray-50">
      <Loader loading={isUploading} />

      {/* Header Section */}
      <div className="mb-2">
        <button
          onClick={() => navigate("/rm-master")}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-red-600 mb-2 text-sm font-medium transition-colors"
        >
          <IoMdArrowRoundBack size={18} />
          Back to RM Master
        </button>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <FaCube className="text-red-600" />
            Add Raw Materials
          </h1>
          
          <button
            onClick={resetForm}
            className="flex items-center gap-1 px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors shadow-sm"
          >
            <FaArrowRotateLeft />
            Reset Form
          </button>
        </div>
      </div>

      {/* File Upload Section */}
      <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-200 mb-4">
        <FileUploadRM key={fileInputKey} onFileData={handleFileData}>
          Upload Excel File for Raw Materials
        </FileUploadRM>
      </div>

      {/* Main Table Form Section */}
      <div className="bg-white shadow-lg rounded-md border border-gray-100 flex flex-col h-[60vh]">
        {/* Scrollable Container for both X and Y axis */}
        <div className="overflow-auto flex-1 scrollbar-thin relative">
          <form onSubmit={handleSubmit} className="min-w-fit">
            {/* Sticky Header Row */}
            <div className={`sticky top-0 z-20 bg-gray-200 text-gray-800 text-xs font-semibold py-2 px-2 border-b border-gray-300 shadow-sm ${gridTemplate}`}>
              <div className="pl-1">SKU Code</div>
              <div>Item Name <span className="text-red-500">*</span></div>
              <div>Description</div>
              <div>HSN/SAC</div>
              <div>Type</div>
              <div>Qual. Insp.</div>
              <div>Location <span className="text-red-500">*</span></div>
              <div>Base Qty</div>
              <div>Pkg Qty</div>
              <div>MOQ <span className="text-red-500">*</span></div>
              <div>Pur. UOM <span className="text-red-500">*</span></div>
              <div>Base Price <span className="text-red-500">*</span></div>
              <div>GST % <span className="text-red-500">*</span></div>
              <div>Stk Qty</div>
              <div>Stk UOM <span className="text-red-500">*</span></div>
              <div>Attachment</div>
              <div className="text-center"></div>
            </div>

            {/* Data Rows */}
            <div className="divide-y divide-gray-100">
              {items.map((item, index) => (
                <div 
                  key={index} 
                  className={`py-2 px-2 hover:bg-gray-50 transition-colors duration-150 ${gridTemplate}`}
                >
                  {/* SKU Code */}
                  <div>
                    <input
                      type="text"
                      value={item.SKU_Code}
                      readOnly
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded bg-gray-100 text-gray-600 focus:outline-none cursor-not-allowed"
                    />
                  </div>

                  {/* Item Name */}
                  <div>
                    <input
                      type="text"
                      value={item.itemName}
                      onChange={(e) => handleChange(index, "itemName", e.target.value)}
                      required
                      placeholder="Item Name"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => handleChange(index, "description", e.target.value)}
                      placeholder="Description"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* HSN/SAC */}
                  <div>
                    <input
                      type="text"
                      value={item.hsnSac}
                      onChange={(e) => handleChange(index, "hsnSac", e.target.value)}
                      placeholder="HSN Code"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* Type */}
                  <div>
                    <select
                      value="RM"
                      disabled
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded bg-gray-100 text-gray-600 focus:outline-none"
                    >
                      <option value="RM">RM</option>
                    </select>
                  </div>

                  {/* Quality Inspection */}
                  <div>
                    <select
                      value={item.qualityInspection}
                      onChange={(e) => handleChange(index, "qualityInspection", e.target.value)}
                      required
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    >
                      <option value="Required">Required</option>
                      <option value="Not-required">Not-required</option>
                    </select>
                  </div>

                  {/* Location */}
                  <div>
                    <select
                      value={item.location}
                      onChange={(e) => handleChange(index, "location", e.target.value)}
                      required
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    >
                      <option value="">Select Location</option>
                      {locations.map((location) => (
                        <option key={location._id} value={`${location.storeNo} - ${location.storeRackNo} - ${location.binNo}`}>
                          {location.storeNo} - {location.storeRackNo} - {location.binNo}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Base Qty */}
                  <div>
                    <input
                      type="number"
                      value={item.baseQuantity}
                      onChange={(e) => handleChange(index, "baseQuantity", e.target.value)}
                      placeholder="1"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* Pkg Qty */}
                  <div>
                    <input
                      type="number"
                      value={item.packagingQuantity}
                      onChange={(e) => handleChange(index, "packagingQuantity", e.target.value)}
                      placeholder="10"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* MOQ */}
                  <div>
                    <input
                      type="number"
                      value={item.moq}
                      onChange={(e) => handleChange(index, "moq", e.target.value)}
                      required
                      placeholder="MOQ"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* Purchase UOM */}
                  <div>
                    <select
                      value={item.uom}
                      onChange={(e) => handleChange(index, "uom", e.target.value)}
                      required
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    >
                      <option value="">Select</option>
                      {uomList.map((uom, idx) => (
                        <option key={idx} value={uom}>{uom}</option>
                      ))}
                    </select>
                  </div>

                  {/* Base Price */}
                  <div>
                    <input
                      type="number"
                      value={item.basePrice}
                      onChange={(e) => handleChange(index, "basePrice", e.target.value)}
                      required
                      placeholder="0.00"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* GST */}
                  <div>
                    <input
                      type="number"
                      value={item.gstPercentage}
                      onChange={(e) => handleChange(index, "gstPercentage", e.target.value)}
                      required
                      placeholder="%"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* Stock Qty */}
                  <div>
                    <input
                      type="number"
                      value={item.conversionQty}
                      onChange={(e) => handleChange(index, "conversionQty", e.target.value)}
                      placeholder="1"
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    />
                  </div>

                  {/* Stock UOM */}
                  <div>
                    <select
                      value={item.conversionUom}
                      onChange={(e) => handleChange(index, "conversionUom", e.target.value)}
                      required
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    >
                      <option value="">Select</option>
                      {uomList.map((uom, idx) => (
                        <option key={idx} value={uom}>{uom}</option>
                      ))}
                    </select>
                  </div>

                  {/* File Upload */}
                  <div>
                    <input
                      type="file"
                      onChange={(e) => handleItemFileChange(index, e.target.files[0])}
                      className="w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                    />
                  </div>

                  {/* Delete Action */}
                  <div className="flex justify-center">
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(index)}
                        className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors"
                      >
                        <HiOutlineTrash size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={handleAddItem}
          className="flex items-center gap-1 px-3 py-1 bg-white text-green-700 border border-green-600 rounded hover:bg-green-50 transition-colors text-xs font-medium shadow-sm"
        >
          <HiOutlinePlus size={14} />
          Add More Rows
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-xs font-medium shadow-sm"
        >
          Save Raw Materials
        </button>
      </div>
    </div>
  );
};

export default AddRMModal;
