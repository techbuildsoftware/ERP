import { useEffect } from "react";
import { HiOutlineTrash } from "react-icons/hi";
import Select from "react-select";

function ItemsModal({
  mappings,
  customerIndex,
  handleMappingSelectChange,
  removeMapping,
  addMapping,
  availableItems,
  inputStyle,
  labelStyle,
}) {
  return (
    <div className="mt-4">
      <h4 className="text-md font-semibold mb-2">Items Mapping</h4>
      <div className="hidden sm:grid grid-cols-1 gap-2 sm:grid-cols-[1fr_20px] text-xs bg-gray-200 text-gray-700 font-medium py-1 mb-2 rounded-md">
        <span className="pl-2">Item</span>
      </div>
      {mappings.map((mapping, mappingIndex) => (
        <div
          key={mappingIndex}
          className="border sm:border-0 p-2 sm:p-0 rounded mb-2"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_20px]">
            <div>
              <label className={`${labelStyle} sm:hidden`}>Item</label>
              <Select
                value={mapping.item || null}
                onChange={(selectedOption) =>
                  customerIndex !== undefined
                    ? handleMappingSelectChange(
                        selectedOption,
                        customerIndex,
                        mappingIndex
                      )
                    : handleMappingSelectChange(selectedOption, mappingIndex)
                }
                options={availableItems}
                getOptionLabel={(option) => option.searchText}
                getOptionValue={(option) => option.value}
                placeholder="Select Item..."
                isSearchable
                menuPosition="fixed"
                styles={{
                  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  control: (provided) => ({
                    ...provided,
                    minHeight: "30px",
                    height: "30px",
                    fontSize: "12px",
                  }),
                  valueContainer: (provided) => ({
                    ...provided,
                    height: "30px",
                    padding: "0 6px",
                  }),
                  input: (provided) => ({ ...provided, margin: 0, fontSize: "12px" }),
                  indicatorsContainer: (provided) => ({
                    ...provided,
                    height: "30px",
                  }),
                  option: (provided) => ({
                    ...provided,
                    fontSize: "12px",
                    padding: "4px 8px",
                  }),
                  singleValue: (provided) => ({
                    ...provided,
                    fontSize: "12px",
                  }),
                }}
                menuPortalTarget={document.body}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                customerIndex !== undefined
                  ? removeMapping(customerIndex, mappingIndex)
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
          customerIndex !== undefined ? addMapping(customerIndex) : addMapping()
        }
        className="mt-2 px-2 py-0.5 bg-green-600 text-white rounded hover:bg-green-700 text-xs flex items-center gap-1"
      >
        Add Item
      </button>
    </div>
  );
}

export default ItemsModal;
