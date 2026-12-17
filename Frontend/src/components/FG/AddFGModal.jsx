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
import SFGNestedDetails from "./../SFG/SFGNestedDetails";
import Loader from "../Universal/Loader";
import { useTheme } from "../../context/ThemeContext";

const AddFGModal = ({ onClose, onSubmit }) => {
  const [fgItems, setFgItems] = useState([
    {
      SKU_Code: "FG-001", // Default SKU, will be updated when API responds
      itemName: "",
      description: "",
      uom: "",
      hsnSac: "",
      qualityInspection: "",
      location: "",
      gstPercentage: "",
      file: null,
      fileUrl: "",
      components: [{ consumed: null, quantity: "" }],
    },
  ]);
  const [availableComponents, setAvailableComponents] = useState([]);
  const [baseSku, setBaseSku] = useState("FG-001"); // Default SKU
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

  useEffect(() => {
    const token = localStorage.getItem("token");
    
    // Fetch components data
    const fetchComponents = async () => {
      try {
        const response = await axios.get(`${backendUrl}/api/fg/availableComponents`, {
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
        const response = await axios.get(`${backendUrl}/api/fgproducts/nextsku`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const nextSku = response.data.nextSku;
        setBaseSku(nextSku);
        
        // Update the first FG item with the correct SKU
        setFgItems(prev => prev.map((item, index) => 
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
  }, [backendUrl]);

  const generateSkuCode = () => {
    if (!baseSku) return "";
    const parts = baseSku.split("-");
    const baseNumber = parseInt(parts[1], 10);
    const newNumber = baseNumber + fgItems.length;
    return `FG-${newNumber.toString().padStart(3, "0")}`;
  };

  const handleAddFGItem = () => {
    const newSku = generateSkuCode();
    setFgItems([
      ...fgItems,
      {
        SKU_Code: newSku,
        itemName: "",
        description: "",
        uom: "",
        hsnSac: "",
        qualityInspection: "",
        location: "",
        gstPercentage: "",
        file: null,
        fileUrl: "",
        components: [{ consumed: null, quantity: "" }],
      },
    ]);
  };

  const handleFGChange = (index, field, value) => {
    const newItems = [...fgItems];
    newItems[index][field] = value;
    setFgItems(newItems);
  };

  const handleAddComponent = (fgIndex) => {
    const newItems = [...fgItems];
    newItems[fgIndex].components.push({ consumed: null, quantity: "" });
    setFgItems(newItems);
  };

  const handleDeleteComponent = (fgIndex, compIndex) => {
    const newItems = [...fgItems];
    if (newItems[fgIndex].components.length > 1) {
      newItems[fgIndex].components = newItems[fgIndex].components.filter(
        (_, i) => i !== compIndex
      );
      setFgItems(newItems);
    }
  };

  const handleComponentChange = (fgIndex, compIndex, field, value) => {
    const newItems = [...fgItems];
    newItems[fgIndex].components[compIndex][field] = value;
    setFgItems(newItems);
  };

  const handleFileChange = async (index, file) => {
    const newItems = [...fgItems];
    newItems[index].file = file;
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      try {
        const token = localStorage.getItem("token");
        const response = await axios.post(
          `${backendUrl}/api/upload`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
              Authorization: `Bearer ${token}`,
            },
          }
        );
        newItems[index].fileUrl = response.data.fileUrls[0];
        toast.success("File uploaded successfully!");
      } catch (error) {
        console.error("File upload failed:", error);
        toast.error("File upload failed.");
        newItems[index].file = null;
        newItems[index].fileUrl = "";
      }
    } else {
      newItems[index].fileUrl = "";
    }
    setFgItems(newItems);
  };

  // const formatOptionLabel = (option) =>
  //   `${option.SKU_Code} - ${option.itemName} - ${option.description} - ${option.hsnSac} - ${option.type} - ${option.uom}`;

  const formatOptionLabel = (option) =>
    `${option.SKU_Code} - ${option.itemName} - ${option.type} - ${
      option.conversionUom || option.uom
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const payload = fgItems.map((item) => {
        const components = item.components.map((comp) => {
          const baseComponent = {
            consumedId: comp.consumed ? comp.consumed._id : "",
            quantity: comp.quantity,
          };
          // If the component is an SFG, include scaled nested components
          if (comp.consumed && comp.consumed.type === "SFG" && comp.quantity) {
            const scaleFactor = parseFloat(comp.quantity) || 1;
            baseComponent.nestedComponents = (
              comp.consumed.components || []
            ).map((nestedComp) => ({
              consumedId: nestedComp.consumed ? nestedComp.consumed._id : "",
              quantity: (
                parseFloat(nestedComp.quantity) * scaleFactor
              ).toString(),
            }));
          }
          return baseComponent;
        });

        return {
          SKU_Code: item.SKU_Code,
          itemName: item.itemName,
          description: item.description,
          type: "FG",
          hsnSac: item.hsnSac,
          qualityInspection: item.qualityInspection,
          location: item.location,
          gstPercentage: item.gstPercentage,
          uom: item.uom,
          file: item.fileUrl,
          components,
        };
      });

      await axios.post(
        `${backendUrl}/api/fgproducts/batch`,
        { fgItems: payload },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("FG items added successfully!");
      onSubmit();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add FG items.");
    } finally {
      setLoading(false);
    }
  };

  function deleteFGItem(index) {
    if (fgItems.length > 1) {
      const updatedFgItems = fgItems.filter((_, i) => i !== index);
      setFgItems(updatedFgItems);
    } else {
      toast.info("Atleast One Item Should be Present.");
    }
  }

  const toggleExpandedRow = (rowKey) => {
    setExpandedRow((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div
        className="bg-slate-50 rounded-lg shadow-lg p-6 w-11/12 sm:w-3/4 md:w-11/12 max-h-[90vh] overflow-y-auto"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="flex justify-between items-center mb-1">
          <h2 className="text-2xl font-semibold text-red-600">
            Create Finished Goods BOM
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
          {fgItems.map((fg, fgIndex) => (
              <div
                key={fgIndex}
                className="p-1 rounded-md shadow-sm mb-1 bg-white"
              >
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">
                    FG Item {fgIndex + 1}
                  </h3>
                  <button
                    type="button"
                    onClick={() => deleteFGItem(fgIndex)}
                    className="text-red-600 cursor-pointer hover:text-red-800"
                  >
                    <HiOutlineTrash size={20} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-10 gap-2 items-end mb-4">
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      SKU Code
                    </label>
                    <input
                      type="text"
                      value={isLoadingSku ? "Loading SKU..." : fg.SKU_Code}
                      readOnly
                      className={`w-full px-2 text-xs h-[30px] border border-gray-300 rounded-md ${
                        isLoadingSku ? "bg-gray-100 text-gray-500" : "bg-gray-100"
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Item Name
                    </label>
                    <input
                      type="text"
                      value={fg.itemName}
                      onChange={(e) =>
                        handleFGChange(fgIndex, "itemName", e.target.value)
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
                      value={fg.description}
                      onChange={(e) =>
                        handleFGChange(fgIndex, "description", e.target.value)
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
                      type="text"
                      value={fg.hsnSac}
                      onChange={(e) =>
                        handleFGChange(fgIndex, "hsnSac", e.target.value)
                      }
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter HSN/SAC"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Quality Inspection
                    </label>
                    <select
                      value={fg.qualityInspection}
                      onChange={(e) =>
                        handleFGChange(
                          fgIndex,
                          "qualityInspection",
                          e.target.value
                        )
                      }
                      className="w-full p-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                    >
                      <option value="">Select Quality Inspection</option>
                      <option value="Required">Required</option>
                      <option value="Not-required">Not-required</option>
                    </select>
                  </div>

                  <div className="text-sm">
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      Location
                    </label>
                    <select
                      value={fg.location}
                      onChange={(e) =>
                        handleFGChange(fgIndex, "location", e.target.value)
                      }
                      required
                      disabled={isLoadingLocations}
                      className={`w-full p-1 h-[30px] text-xs border border-gray-300 rounded-md ${
                        isLoadingLocations ? "bg-gray-100" : ""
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
                      GST
                    </label>
                    <input
                      type="text"
                      value={fg.gstPercentage}
                      onChange={(e) =>
                        handleFGChange(fgIndex, "gstPercentage", e.target.value)
                      }
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white"
                      placeholder="Enter GST %"
                    />
                  </div>
                  <div className="text-sm">
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      UOM
                    </label>
                    <select
                      value={fg.uom}
                      onChange={(e) =>
                        handleFGChange(fgIndex, "uom", e.target.value)
                      }
                      required
                      disabled={isLoadingUoms}
                      className={`w-full p-1 h-[30px] text-xs border border-gray-300 rounded-md ${
                        isLoadingUoms ? "bg-gray-100" : ""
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
                      value="FG"
                      disabled
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-gray-100"
                    >
                      <option value="FG">FG</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase font-medium text-gray-600 mb-1">
                      File
                    </label>
                    <input
                      type="file"
                      onChange={(e) =>
                        handleFileChange(fgIndex, e.target.files[0])
                      }
                      className="w-full px-2 py-1 h-[30px] border border-gray-300 rounded-md text-xs bg-white cursor-pointer"
                    />
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">
                    List of Consumed Components
                  </h4>
                  {fg.components.map((comp, compIndex) => (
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
                                fgIndex,
                                compIndex,
                                "consumed",
                                selectedOption
                              )
                            }
                            options={availableComponents}
                            getOptionLabel={formatOptionLabel}
                            getOptionValue={(option) => option._id}
                            placeholder={isLoadingComponents ? "Loading Components..." : "Select Consumed Item..."}
                            isDisabled={isLoadingComponents}
                            isSearchable
                            menuPosition="fixed"
                            isLoading={isLoadingComponents}
                            styles={{
                              menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                              control: (base) => ({
                                ...base,
                                minHeight: "30px",
                                height: "30px",
                                fontSize: "12px",
                                backgroundColor: "white",
                              }),
                              valueContainer: (base) => ({
                                ...base,
                                height: "30px",
                                padding: "0 6px",
                              }),
                              indicatorsContainer: (base) => ({
                                ...base,
                                height: "30px",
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
                                        fgIndex,
                                        compIndex,
                                        "quantity",
                                        e.target.value
                                    )
                                    }
                                    required
                                    className="w-full px-2 py-1 text-sm bg-white border border-gray-300 rounded-md"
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
                            {fg.components.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                handleDeleteComponent(fgIndex, compIndex)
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
                    onClick={() => handleAddComponent(fgIndex)}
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
              onClick={handleAddFGItem}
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

export default AddFGModal;
