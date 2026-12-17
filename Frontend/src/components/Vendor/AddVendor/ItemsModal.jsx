import { useEffect } from "react";
import { HiOutlineTrash } from "react-icons/hi";
import Select from "react-select";

function ItemsModal({
  mappings,
  vendorIndex,
  handleMappingChange,
  handleMappingSelectChange,
  removeMapping,
  addMapping,
  availableItems,
  uomList,
  inputStyle,
  labelStyle,
}) {
  return (
    <div className="mt-4">
      <h4 className="text-md font-semibold mb-2">Raw Materials</h4>
      <div className="hidden sm:grid grid-cols-1 gap-2 sm:grid-cols-[repeat(8,_1fr)_20px] text-xs bg-gray-200 text-gray-700 font-medium py-1 mb-2 rounded-md">
        <span className="col-span-1 sm:col-span-3 pl-2">Raw Material</span>
        <span>Delivery Days</span>
        <span>MOQ Qty</span>
        <span>Uom</span>
        <span>Rate</span>
        <span>Preference Index</span>
      </div>
      {mappings.map((mapping, mappingIndex) => (
        <div
          key={mappingIndex}
          className="border sm:border-0 p-2 sm:p-0 rounded mb-2"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(8,_1fr)_20px]">
            <div className="col-span-1 sm:col-span-3">
              <label className={`${labelStyle} sm:hidden`}>Raw Material</label>
              <Select
                value={mapping.item || null}
                onChange={(selectedOption) =>
                  vendorIndex !== undefined
                    ? handleMappingSelectChange(
                        selectedOption,
                        vendorIndex,
                        mappingIndex
                      )
                    : handleMappingSelectChange(selectedOption, mappingIndex)
                }
                options={availableItems}
                getOptionLabel={(option) => option.searchText}
                getOptionValue={(option) => option.value}
                placeholder="Select Raw Material..."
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
                menuPortalTarget={document.body}
              />
            </div>
            <div>
              <label className={`${labelStyle} sm:hidden`}>Lead Time</label>
              <input
                type="number"
                name="leadTime"
                min={1}
                max={30}
                placeholder="Delivery Days"
                value={mapping.leadTime || ""}
                onChange={(e) =>
                  vendorIndex !== undefined
                    ? handleMappingChange(e, vendorIndex, mappingIndex)
                    : handleMappingChange(e, mappingIndex)
                }
                className={inputStyle}
              />
            </div>
            <div>
              <label className={`${labelStyle} sm:hidden`}>MOQ Qty</label>
              <input
                type="number"
                name="moqQty"
                placeholder="MOQ Qty"
                value={mapping.moqQty || ""}
                onChange={(e) =>
                  vendorIndex !== undefined
                    ? handleMappingChange(e, vendorIndex, mappingIndex)
                    : handleMappingChange(e, mappingIndex)
                }
                className={inputStyle}
              />
            </div>
            <div>
              <label className={`${labelStyle} sm:hidden`}>MOQ Uom</label>
              <select
                name="moqUom"
                value={mapping.moqUom || ""}
                onChange={(e) =>
                  vendorIndex !== undefined
                    ? handleMappingChange(e, vendorIndex, mappingIndex)
                    : handleMappingChange(e, mappingIndex)
                }
                required
                className={inputStyle}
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
              <label className={`${labelStyle} sm:hidden`}>Rate</label>
              <input
                type="number"
                name="rate"
                placeholder="Rate"
                value={mapping.rate || ""}
                onChange={(e) =>
                  vendorIndex !== undefined
                    ? handleMappingChange(e, vendorIndex, mappingIndex)
                    : handleMappingChange(e, mappingIndex)
                }
                className={inputStyle}
              />
            </div>
            <div>
              <label className={`${labelStyle} sm:hidden`}>
                Preference Index
              </label>
              <input
                type="text"
                name="preferenceIndex"
                placeholder="Preference Index"
                value={mapping.preferenceIndex || ""}
                onChange={(e) =>
                  vendorIndex !== undefined
                    ? handleMappingChange(e, vendorIndex, mappingIndex)
                    : handleMappingChange(e, mappingIndex)
                }
                className={inputStyle}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                vendorIndex !== undefined
                  ? removeMapping(vendorIndex, mappingIndex)
                  : removeMapping(mappingIndex)
              }
              className="text-red-600 hover:underline text-sm mt-1 flex justify-center items-center"
            >
              <HiOutlineTrash size={16} />
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          vendorIndex !== undefined ? addMapping(vendorIndex) : addMapping()
        }
        className="mt-2 px-2 py-0.5 bg-green-600 text-white rounded hover:bg-green-700 text-xs flex items-center gap-1"
      >
        Add Raw Material
      </button>
    </div>
  );
}

export default ItemsModal;
