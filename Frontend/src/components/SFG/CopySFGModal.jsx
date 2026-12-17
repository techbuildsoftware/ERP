import React, { useState, useEffect } from "react";
import {
  HiOutlineX,
  HiOutlineTrash,
  HiOutlinePlus,
  HiArrowCircleDown,
} from "react-icons/hi";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import Select from "react-select";
import SFGNestedDetails from "./SFGNestedDetails";
import { useTheme } from "../../context/ThemeContext";
import { FadeLoader } from "react-spinners";
import Loader from "../Universal/Loader";

const CopySFGModal = ({ sfgItem, onClose, onSubmit }) => {
  const [SKU_Code, setSkuCode] = useState("SFG-001");
  const [hsnSac, setHsnsac] = useState("");
  const [itemName, setItemName] = useState("");
  const [description, setDescription] = useState("");
  const [uom, setUom] = useState("");
  const [qualityInspection, setQualityInspection] = useState("");
  const [location, setLocation] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [gstPercentage, setGstPercentage] = useState("");
  const [moq, setMoq] = useState("");
  const [components, setComponents] = useState([]);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState("");
  const [availableComponents, setAvailableComponents] = useState([]);
  const [expandedRow, setExpandedRow] = useState({});
  const [uomList, setUomList] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isLoadingSku, setIsLoadingSku] = useState(true);
  const { backendUrl } = useTheme();

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchInitialData = async () => {
      const fetchComponents = axios
        .get(`${backendUrl}/api/availableComponents`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => setAvailableComponents(response.data))
        .catch(() => {
          setAvailableComponents([]);
          toast.error("Failed to load available components");
        });

      const fetchUoms = axios
        .get(`${backendUrl}/api/uoms/uoms`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) =>
          setUomList(response.data.map((item) => item.unitDescription))
        )
        .catch(() => {
          setUomList([]);
          toast.error("Failed to load UOMs");
        });

      const fetchLocations = axios
        .get(`${backendUrl}/api/locations`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => setLocations(response.data))
        .catch(() => {
          setLocations([]);
          toast.error("Failed to load locations");
        });

      const fetchSku = axios
        .get(`${backendUrl}/api/sfgproducts/nextsku`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => setSkuCode(response.data?.nextSku || "SFG-001"))
        .catch(() => {
          setSkuCode("SFG-001");
          toast.error("Failed to load next SKU, using default");
        })
        .finally(() => setIsLoadingSku(false));

      await Promise.all([fetchComponents, fetchUoms, fetchLocations, fetchSku]);
    };

    fetchInitialData();

    if (sfgItem) {
      setItemName(sfgItem.itemName);
      setHsnsac(sfgItem.hsnSac || "");
      setDescription(sfgItem.description);
      setUom(sfgItem.uom);
      setQualityInspection(sfgItem.qualityInspection || "");
      setLocation(sfgItem.location || "");
      setBasePrice(sfgItem.basePrice || "");
      setGstPercentage(sfgItem.gstPercentage || "");
      setMoq(sfgItem.moq || "");
      setFileUrl(sfgItem.file || "");
      if (sfgItem.components) {
        const updatedComponents = sfgItem.components.map((comp) => ({
          consumed: comp.consumed,
          quantity: comp.quantity,
        }));
        setComponents(updatedComponents);
      }
    }
  }, [sfgItem, backendUrl, token]);

  const handleAddComponent = () => {
    setComponents([...components, { consumed: null, quantity: "" }]);
  };

  const handleDeleteComponent = (index) => {
    if (components.length > 1) {
      const newComponents = components.filter((_, i) => i !== index);
      setComponents(newComponents);
    }
  };

  const handleComponentChange = (index, field, value) => {
    const newComponents = [...components];
    newComponents[index][field] = value;
    setComponents(newComponents);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFile(file);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await axios.post(`${backendUrl}/api/upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });
      setFileUrl(response.data.filePath);
      toast.success("File uploaded successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload file.");
    }
  };

  const formatOptionLabel = (option) =>
    `${option.SKU_Code} - ${option.itemName} - ${option.type} - ${
      option.conversionUom || option.uom
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let skuToUse = SKU_Code;
      if (!skuToUse || skuToUse.trim() === "") {
        const skuResponse = await axios.get(`${backendUrl}/api/sfgproducts/nextsku`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        skuToUse = skuResponse.data?.nextSku || "SFG-001";
      }

      const payload = [
        {
          SKU_Code: skuToUse,
          itemName,
          hsnSac,
          description,
          type: "SFG",
          uom,
          qualityInspection,
          location,
          basePrice,
          gstPercentage,
          moq,
          file: fileUrl,
          components: components.map((comp) => ({
            consumedId: comp.consumed ? comp.consumed._id : "",
            quantity: comp.quantity,
          })),
        },
      ];
      await axios.post(
        `${backendUrl}/api/sfgproducts/batch`,
        { sfgItems: payload },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("SFG item created successfully!");
      onSubmit();
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to create SFG item."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleExpandedRow = (rowKey) => {
    setExpandedRow((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-white rounded-lg shadow-lg p-4 w-11/12 sm:w-3/4 md:w-11/12 max-h-[90vh] overflow-y-auto">
        {loading && <Loader loading={loading} />}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-blue-600">
            Copy SFG Item
          </h2>
          <button
            onClick={onClose}
            className="text-gray-600 cursor-pointer hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                SKU Code
              </label>
              <input
                type="text"
                value={isLoadingSku ? "Loading SKU..." : SKU_Code}
                readOnly
                className={`w-full px-2 py-1 text-sm border border-gray-300 rounded-md ${
                  isLoadingSku ? "bg-gray-100 text-gray-500" : "bg-white"
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Item Name
              </label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                placeholder="Enter Item Name"
              />
            </div>
            <div className="sm:col-span-full sm:order-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                placeholder="Enter Description (optional)"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                HSN/SAC
              </label>
              <input
                value={hsnSac}
                onChange={(e) => setHsnsac(e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                placeholder="Enter HSN/SAC"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Quality Inspection
              </label>
              <select
                value={qualityInspection}
                onChange={(e) => setQualityInspection(e.target.value)}
                required
                className="w-full p-1 text-sm border border-gray-300 rounded-md"
              >
                <option value="">Select Quality Inspection</option>
                <option value="Required">Required</option>
                <option value="Not-required">Not-required</option>
              </select>
            </div>
            <div className="text-sm">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Location
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                className="w-full p-1 border border-gray-300 rounded-md"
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
              <label className="block font-medium text-gray-600 mb-1 text-xs">
                Base Price
              </label>
              <input
                type="number"
                min="0"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                required
                className="w-full px-2 text-sm py-1 border border-gray-300 rounded-md"
                placeholder="Enter Base Price"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                GST %
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={gstPercentage}
                onChange={(e) => setGstPercentage(e.target.value)}
                required
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                placeholder="Enter GST %"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                MOQ
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
                required
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                placeholder="Enter MOQ"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                UOM
              </label>
              <select
                value={uom}
                onChange={(e) => setUom(e.target.value)}
                required
                className="w-full text-sm p-1 border border-gray-300 rounded-md"
              >
                <option value="">Select Uom</option>
                {uomList.map((uom, idx) => (
                  <option key={idx} value={uom}>
                    {uom}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Type
              </label>
              <select
                value="SFG"
                disabled
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md bg-gray-100"
              >
                <option value="SFG">SFG</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                File
              </label>
              <input
                type="file"
                onChange={handleFileChange}
                accept="image/*,application/pdf"
                className="w-full px-2 py-1 text-sm cursor-pointer border border-gray-300 rounded-md bg-gray-100"
              />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">
              List of Consumed Components
            </h3>
            {components.map((component, index) => (
              <div
                key={index}
                className="mb-4 border sm:border-0 rounded-md p-4 sm:p-0 bg-gray-50"
              >
                <div
                  className={`grid grid-cols-1 ${
                    component.consumed && component.consumed.type === "SFG"
                      ? "sm:grid-cols-[2fr_80px_40px_40px]"
                      : "sm:grid-cols-[2fr_80px_40px]"
                  } gap-2 items-center mb-2 p-2 sm:p-0 border sm:border-0 rounded-md`}
                >
                  <div>
                    <label className="block sm:hidden text-xs font-medium text-gray-600 mb-1">
                      Consumed Item
                    </label>
                    <Select
                      value={component.consumed}
                      onChange={(selectedOption) =>
                        handleComponentChange(index, "consumed", selectedOption)
                      }
                      options={availableComponents}
                      getOptionLabel={formatOptionLabel}
                      getOptionValue={(option) => option._id}
                      placeholder="Select Item..."
                      isSearchable
                      menuPosition="fixed"
                      styles={{
                        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        control: (provided) => ({
                          ...provided,
                          minHeight: "30px",
                          height: "30px",
                        }),
                        valueContainer: (provided) => ({
                          ...provided,
                          height: "30px",
                          padding: "0 6px",
                        }),
                        input: (provided) => ({ ...provided, margin: 0 }),
                        indicatorsContainer: (provided) => ({
                          ...provided,
                          height: "30px",
                        }),
                      }}
                    />
                  </div>
                  <div>
                    <label className="block sm:hidden text-xs font-medium text-gray-600 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={component.quantity}
                      onChange={(e) =>
                        handleComponentChange(index, "quantity", e.target.value)
                      }
                      required
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
                      placeholder="Qty"
                    />
                  </div>
                  {component.consumed && component.consumed.type === "SFG" && (
                    <button
                      type="button"
                      onClick={() => toggleExpandedRow(index)}
                      className="text-indigo-600 cursor-pointer hover:text-indigo-800"
                    >
                      <HiArrowCircleDown size={20} />
                    </button>
                  )}
                  <div className="flex justify-center">
                    {components.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComponent(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <HiOutlineTrash size={20} />
                      </button>
                    )}
                  </div>
                </div>
                {expandedRow[index] &&
                  component.consumed &&
                  component.consumed.type === "SFG" && (
                    <div className="p-2">
                      <table className="w-full">
                        <tbody>
                          <SFGNestedDetails
                            item={component.consumed}
                            quantity={component.quantity}
                          />
                        </tbody>
                      </table>
                    </div>
                  )}
              </div>
            ))}
            <button
              type="button"
              onClick={handleAddComponent}
              className="flex items-center gap-2 cursor-pointer bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 focus:outline-none"
            >
              <HiOutlinePlus size={20} /> Add
            </button>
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
              Save
            </button>
          </div>
        </form>
        <ToastContainer />
      </div>
    </div>
  );
};

export default CopySFGModal;
