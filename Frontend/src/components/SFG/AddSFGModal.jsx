import React, { useState, useEffect } from "react"; 
import axios from "axios";
import { toast } from "react-toastify";
import Select from "react-select";
import {
  HiOutlinePlus,
  HiOutlineX,
  HiOutlineTrash,
  HiArrowCircleDown,
} from "react-icons/hi";
import SFGNestedDetails from "./SFGNestedDetails";
import Loader from "../Universal/Loader";
import { useTheme } from "../../context/ThemeContext";

const AddSFGModal = ({ onClose, onSubmit }) => {
  const [sfgItems, setSfgItems] = useState([
    {
      SKU_Code: "SFG-001", // Default SKU, will be updated when API responds
      itemName: "",
      description: "",
      uom: "",
      hsnSac: "",
      qualityInspection: "",
      location: "",
      basePrice: "",
      gstPercentage: "",
      moq: "",
      file: null,
      fileUrl: "",
      components: [{ consumed: null, quantity: "" }],
    },
  ]);
  const [availableComponents, setAvailableComponents] = useState([]);
  const [baseSku, setBaseSku] = useState("SFG-001"); // Default SKU
  const [expandedRow, setExpandedRow] = useState({});
  const [uomList, setUomList] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Separate loading states for different data sections
  const [isLoadingComponents, setIsLoadingComponents] = useState(true);
  const [isLoadingSku, setIsLoadingSku] = useState(true);
  const [isLoadingUoms, setIsLoadingUoms] = useState(true);
  const [isLoadingLocations, setIsLoadingLocations] = useState(true);
  
  const { backendUrl } = useTheme();

  const token = localStorage.getItem("token");

  useEffect(() => {
    // Fetch components data
    const fetchComponents = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/availableComponents`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAvailableComponents(response.data);
      } catch (error) {
        console.error("Failed to fetch components:", error);
        toast.error("Failed to load available components");
      } finally {
        setIsLoadingComponents(false);
      }
    };

    // Fetch next SKU
    const fetchNextSku = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/sfgproducts/nextsku`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const nextSku = response.data.nextSku;
        setBaseSku(nextSku);
        
        // Update the first SFG item with the correct SKU
        setSfgItems(prev => prev.map((item, index) => 
          index === 0 ? { ...item, SKU_Code: nextSku } : item
        ));
      } catch (error) {
        console.error("Failed to fetch next SKU:", error);
        toast.error("Failed to load next SKU, using default");
      } finally {
        setIsLoadingSku(false);
      }
    };

    // Fetch UOMs
    const fetchUoms = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/uoms/uoms`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUomList(response.data.map((item) => item.unitDescription));
      } catch (error) {
        console.error("Failed to fetch UOMs:", error);
        toast.error("Failed to load UOMs");
      } finally {
        setIsLoadingUoms(false);
      }
    };

    // Fetch locations
    const fetchLocations = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/locations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocations(response.data);
      } catch (error) {
        console.error("Failed to fetch locations:", error);
        toast.error("Failed to load locations");
      } finally {
        setIsLoadingLocations(false);
      }
    };

    // Start all API calls in parallel
    fetchComponents();
    fetchNextSku();
    fetchUoms();
    fetchLocations();
  }, [backendUrl, token]);

  const generateSkuCode = () => {
    if (!baseSku) return "";
    const parts = baseSku.split("-");
    const baseNumber = parseInt(parts[1], 10);
    const newNumber = baseNumber + sfgItems.length;
    return `SFG-${newNumber.toString().padStart(3, "0")}`;
  };

  const handleAddSFGItem = () => {
    const newSku = generateSkuCode();
    setSfgItems([
      ...sfgItems,
      {
        SKU_Code: newSku,
        itemName: "",
        description: "",
        uom: "",
        hsnSac: "",
        qualityInspection: "",
        location: "",
        basePrice: "",
        gstPercentage: "",
        moq: "",
        file: null,
        fileUrl: "",
        components: [{ consumed: null, quantity: "" }],
      },
    ]);
  };

  const handleSFGChange = (index, field, value) => {
    const newItems = [...sfgItems];
    newItems[index][field] = value;
    setSfgItems(newItems);
  };

  const handleFileChange = async (index, file) => {
    if (!file) return;
    const newItems = [...sfgItems];
    newItems[index].file = file;
    try {
      const formData = new FormData();
      formData.append("files", file);
      const response = await axios.post(
        `${backendUrl}/api/upload`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
      newItems[index].fileUrl = response.data.fileUrls[0];
      setSfgItems(newItems);
      toast.success("File uploaded successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload file.");
    }
  };

  const handleAddComponent = (sfgIndex) => {
    const newItems = [...sfgItems];
    newItems[sfgIndex].components.push({ consumed: null, quantity: "" });
    setSfgItems(newItems);
  };

  const handleDeleteComponent = (sfgIndex, compIndex) => {
    const newItems = [...sfgItems];
    if (newItems[sfgIndex].components.length > 1) {
      newItems[sfgIndex].components = newItems[sfgIndex].components.filter(
        (_, i) => i !== compIndex
      );
      setSfgItems(newItems);
    }
  };

  const handleComponentChange = (sfgIndex, compIndex, field, value) => {
    const newItems = [...sfgItems];
    newItems[sfgIndex].components[compIndex][field] = value;
    setSfgItems(newItems);
  };

  // const formatOptionLabel = (option) =>
  //   `${option.SKU_Code} - ${option.itemName} - ${option.description} - ${
  //     option.hsnSac
  //   } - ${option.type} - ${option.conversionUom || option.uom}`;

  const formatOptionLabel = (option) =>
    `${option.SKU_Code} - ${option.itemName} - ${option.type} - ${
      option.conversionUom || option.uom
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const payload = sfgItems.map((item) => ({
        SKU_Code: item.SKU_Code,
        itemName: item.itemName,
        hsnSac: item.hsnSac,
        qualityInspection: item.qualityInspection,
        location: item.location,
        basePrice: item.basePrice,
        description: item.description,
        type: "SFG",
        uom: item.uom,
        gstPercentage: item.gstPercentage,
        moq: item.moq,
        file: item.fileUrl,
        components: item.components.map((comp) => ({
          consumedId: comp.consumed ? comp.consumed._id : "",
          quantity: comp.quantity,
        })),
      }));
      await axios.post(
        `${backendUrl}/api/sfgproducts/batch`,
        { sfgItems: payload },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("SFG items added successfully!");
      onSubmit();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add SFG items.");
    } finally {
      setLoading(false);
    }
  };

  const deleteSFGItem = (index) => {
    if (sfgItems.length > 1) {
      const updatedSfgItems = sfgItems.filter((_, i) => i !== index);
      setSfgItems(updatedSfgItems);
    } else {
      toast.info("Atleast One Item Should be Present.");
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
      <div
        className="bg-white rounded-lg shadow-lg p-6 w-11/12 sm:w-3/4 md:w-11/12 max-h-[90vh] overflow-y-auto"
        style={{ scrollbarWidth: "thin" }}
      >
        {loading && <Loader loading={loading} />}
        <div className="flex justify-between items-center mb-1">
          <h2 className="text-2xl font-semibold text-red-600">
            Create Semi Finished Goods BOM
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-600 cursor-pointer hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          {sfgItems.map((sfg, sfgIndex) => (
              <div
                key={sfgIndex}
                className="p-1 rounded-md shadow-sm mb-1 bg-white"
              >
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold text-gray-700 mb-1">
                    SFG Item {sfgIndex + 1}
                  </h3>
                  <button
                    type="button"
                    onClick={() => deleteSFGItem(sfgIndex)}
                    className="text-red-600 cursor-pointer hover:text-red-800"
                  >
                    <HiOutlineTrash size={24} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end mb-2">
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      SKU Code
                    </label>
                    <input
                      type="text"
                      value={isLoadingSku ? "Loading SKU..." : sfg.SKU_Code}
                      readOnly
                      className={`w-full px-2 text-sm py-1 border border-gray-300 rounded-md ${
                        isLoadingSku ? "bg-gray-100 text-gray-500" : "bg-white"
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Item Name
                    </label>
                    <input
                      type="text"
                      value={sfg.itemName}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "itemName", e.target.value)
                      }
                      required
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter Item Name"
                    />
                  </div>
                  <div className="sm:col-span-full sm:order-1">
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Description
                    </label>
                    <textarea
                      value={sfg.description}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "description", e.target.value)
                      }
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter Description (optional)"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      HSN/SAC
                    </label>
                    <input
                      value={sfg.hsnSac}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "hsnSac", e.target.value)
                      }
                      required
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter HSN/SAC"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Quality Inspection
                    </label>
                    <select
                      value={sfg.qualityInspection}
                      onChange={(e) =>
                        handleSFGChange(
                          sfgIndex,
                          "qualityInspection",
                          e.target.value
                        )
                      }
                      required
                      className="w-full p-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                    >
                      <option value="">Select Quality Inspection</option>
                      <option value="Required">Required</option>
                      <option value="Not-required">Not-required</option>
                    </select>
                  </div>
                  {/* <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Location
                    </label>
                    <input
                      value={sfg.location}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "location", e.target.value)
                      }
                      required
                      className="w-full px-2 text-sm py-1 border border-gray-300 rounded-md"
                      placeholder="Enter Location"
                    />
                  </div> */}

                  <div className="text-sm">
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Location
                    </label>
                    <select
                      value={sfg.location}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "location", e.target.value)
                      }
                      required
                      disabled={isLoadingLocations}
                      className={`w-full p-1 border border-gray-300 rounded-md ${
                        isLoadingLocations ? "bg-gray-100" : "bg-white"
                      }`}
                    >
                      <option value="">
                        {isLoadingLocations ? "Loading Locations..." : "Select Location"}
                      </option>
                      {locations.map((location) => (
                        <option
                          key={location._id}
                          value={`${location.storeNo} - ${location.storeRackNo} - ${location.binNo}`}
                        >
                          {location.storeNo} - {location.storeRackNo} -{" "}
                          {location.binNo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Base Price
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={sfg.basePrice}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "basePrice", e.target.value)
                      }
                      required
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter Base Price"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      GST %
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={sfg.gstPercentage}
                      onChange={(e) =>
                        handleSFGChange(
                          sfgIndex,
                          "gstPercentage",
                          e.target.value
                        )
                      }
                      required
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter GST %"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      MOQ
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={sfg.moq}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "moq", e.target.value)
                      }
                      required
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter MOQ"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      UOM
                    </label>
                    <select
                      value={sfg.uom}
                      onChange={(e) =>
                        handleSFGChange(sfgIndex, "uom", e.target.value)
                      }
                      required
                      disabled={isLoadingUoms}
                      className={`w-full p-1 h-[30px] border border-gray-300 rounded-md text-xs ${
                        isLoadingUoms ? "bg-gray-100" : "bg-white"
                      }`}
                    >
                      <option value="">
                        {isLoadingUoms ? "Loading UOMs..." : "Select Uom"}
                      </option>
                      {uomList.map((uom, idx) => (
                        <option key={idx} value={uom}>
                          {uom}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Type
                    </label>
                    <select
                      value="SFG"
                      disabled
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                    >
                      <option value="SFG">SFG</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      File
                    </label>
                    <input
                      type="file"
                      onChange={(e) =>
                        handleFileChange(sfgIndex, e.target.files[0])
                      }
                      accept="image/*,application/pdf"
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white cursor-pointer"
                    />
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">
                    List of Consumed Components
                  </h4>
                  {sfg.components.map((comp, compIndex) => (
                    <div key={compIndex} className="mb-4">
                      <div
                        className={`grid grid-cols-1 ${
                          comp.consumed && comp.consumed.type === "SFG"
                            ? "sm:grid-cols-[2fr_120px]"
                            : "sm:grid-cols-[2fr_120px]"
                        } gap-2 items-center mb-2 p-2 sm:p-0 border sm:border-0 rounded-md`}
                      >
                        <div>
                          <label className="block sm:hidden text-[11px] uppercase font-medium text-gray-600 mb-1">
                            Consumed Item
                          </label>
                          <Select
                            value={comp.consumed}
                            onChange={(selectedOption) =>
                              handleComponentChange(
                                sfgIndex,
                                compIndex,
                                "consumed",
                                selectedOption
                              )
                            }
                            options={availableComponents}
                            getOptionLabel={formatOptionLabel}
                            getOptionValue={(option) => option._id}
                            placeholder={isLoadingComponents ? "Loading Components..." : "Select Item..."}
                            isSearchable
                            menuPosition="fixed"
                            isLoading={isLoadingComponents}
                            isDisabled={isLoadingComponents}
                            styles={{
                              control: (base) => ({
                                ...base,
                                minHeight: "28px",
                                height: "28px",
                                fontSize: "13px",
                              }),
                              valueContainer: (base) => ({
                                ...base,
                                height: "28px",
                                padding: "0 6px",
                              }),
                              indicatorsContainer: (base) => ({
                                ...base,
                                height: "28px",
                              }),
                              dropdownIndicator: (base) => ({
                                ...base,
                                padding: "2px",
                              }),
                              option: (base) => ({
                                ...base,
                                fontSize: "12px",
                                padding: "4px 8px",
                              }),
                              input: (base) => ({
                                ...base,
                                margin: 0,
                                padding: 0,
                              }),
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-1">
                            <div className="w-full">
                                <label className="block sm:hidden text-[11px] uppercase font-medium text-gray-600 mb-1">
                                    Quantity
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={comp.quantity}
                                    onChange={(e) =>
                                    handleComponentChange(
                                        sfgIndex,
                                        compIndex,
                                        "quantity",
                                        e.target.value
                                    )
                                    }
                                    required
                                    className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                                    placeholder="Qty"
                                />
                            </div>
                            {comp.consumed && comp.consumed.type === "SFG" && (
                            <button
                                type="button"
                                onClick={() => toggleExpandedRow(compIndex)}
                                className="text-indigo-600 cursor-pointer hover:text-indigo-800 p-1"
                            >
                                <HiArrowCircleDown size={20} />
                            </button>
                            )}
                            {sfg.components.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                handleDeleteComponent(sfgIndex, compIndex)
                                }
                                className="text-red-600 cursor-pointer hover:text-red-800 p-1"
                            >
                                <HiOutlineTrash size={20} />
                            </button>
                            )}
                        </div>
                      </div>
                      {expandedRow[compIndex] &&
                        comp.consumed &&
                        comp.consumed.type === "SFG" && (
                          <table className="w-full">
                            <tbody>
                              <SFGNestedDetails
                                item={comp.consumed}
                                quantity={comp.quantity}
                              />
                            </tbody>
                          </table>
                        )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAddComponent(sfgIndex)}
                    className="flex items-center cursor-pointer gap-1 bg-green-600 text-white px-2 py-0.5 text-xs rounded hover:bg-green-700 focus:outline-none"
                  >
                    <HiOutlinePlus size={14} /> Add
                  </button>
                </div>
              </div>
            ))}
          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={handleAddSFGItem}
              className="flex items-center gap-1 cursor-pointer bg-indigo-600 text-white px-3 py-1 text-xs rounded hover:bg-indigo-700 focus:outline-none"
            >
              <HiOutlinePlus size={14} /> Add
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1 text-xs cursor-pointer bg-gray-200 text-gray-700 rounded hover:bg-gray-300 focus:outline-none"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 text-xs cursor-pointer bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none"
              >
                Save All
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddSFGModal;
