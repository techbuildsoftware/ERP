import React, { useState, useEffect } from "react";
import axios from "axios";
import { HiOutlineX, HiOutlineTrash, HiOutlineUserAdd } from "react-icons/hi";
import { FaPlus } from "react-icons/fa";
import { toast } from "react-toastify";
import ContactPersons from "./AddCustomer/ContactPersons";
import DeliveryLocations from "./AddCustomer/DeliveryLocations";
import ItemsModal from "./AddCustomer/ItemsModal";
import { Country, State, City } from "country-state-city";
import { useTheme } from "../../context/ThemeContext";

// Initial States for customer sub-fields
export const initialContact = {
  contactPerson: "",
  designation: "",
  phone: "",
  email: "",
};

export const initialDeliveryLocation = {
  consigneeName: "",
  consigneeAddress: "",
  city: "",
  state: "",
  country: "",
  pinCode: "",
  gstinOfConsignee: "",
  storeIncharge: "",
  contactNo: "",
  email: "",
};

export const initialMapping = {
  item: null,
  itemId: "",
};

function EditCustomerModal({ customer, onClose, onSubmit }) {
  const [editedCustomer, setEditedCustomer] = useState(customer);
  const [uomList, setUomList] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const { backendUrl } = useTheme();
  const countries = Country.getAllCountries();

  const fetchUomList = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${backendUrl}/api/uoms/uoms`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUomList(response.data.map((item) => item.unitDescription));
    } catch (error) {
      console.error("Failed to fetch UOMs:", error);
    }
  };

  const fetchAvailableItems = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${backendUrl}/api/items`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data.success) {
        setAvailableItems(response.data.data);
      }
    } catch (error) {
      toast.error("Failed to fetch available items.");
      setAvailableItems([]);
    }
  };

  // When the customer prop changes, update the state
  useEffect(() => {
    // Ensure country, state, and city are set based on incoming customer data
    const updatedCustomer = { ...customer };
    const foundCountry = countries.find(
      (c) => c.name === customer.country || c.isoCode === customer.country
    );
    updatedCustomer.country = foundCountry
      ? foundCountry.isoCode
      : customer.country || "";

    const states = updatedCustomer.country
      ? State.getStatesOfCountry(updatedCustomer.country)
      : [];
    const foundState = states.find(
      (s) => s.name === customer.state || s.isoCode === customer.state
    );
    updatedCustomer.state = foundState
      ? foundState.isoCode
      : customer.state || "";

    const cities =
      updatedCustomer.country && updatedCustomer.state
        ? City.getCitiesOfState(updatedCustomer.country, updatedCustomer.state)
        : [];
    updatedCustomer.city = cities.find((c) => c.name === customer.city)
      ? customer.city
      : "";

    setEditedCustomer(updatedCustomer);
    fetchUomList();
    fetchAvailableItems();
  }, [customer, countries, backendUrl]);

  // Transform mappings when availableItems are loaded
  useEffect(() => {
    if (availableItems.length > 0 && editedCustomer.mappings?.length > 0) {
      const transformedMappings = editedCustomer.mappings.map((mapping) => {
        // If already has a properly formatted item object, keep it
        if (mapping.item && mapping.item.value && mapping.item.searchText) {
          return mapping;
        }
        
        // Find the matching item from availableItems using itemId
        const itemId = mapping.itemId || mapping.item?.value;
        if (itemId) {
          const matchedItem = availableItems.find((item) => item.value === itemId);
          if (matchedItem) {
            return {
              ...mapping,
              item: matchedItem,
              itemId: matchedItem.value
            };
          }
        }
        
        return mapping;
      });
      
      // Only update if there are actual changes to avoid infinite loops
      const hasChanges = transformedMappings.some((mapping, index) => {
        const originalMapping = editedCustomer.mappings[index];
        return mapping.item?.value !== originalMapping.item?.value;
      });
      
      if (hasChanges) {
        setEditedCustomer((prev) => ({
          ...prev,
          mappings: transformedMappings
        }));
      }
    }
  }, [availableItems]);

  // Basic field handler
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditedCustomer((prev) => {
      const updated = { 
        ...prev, 
        [name]: type === "checkbox" ? checked : value 
      };
      if (name === "country") {
        updated.state = "";
        updated.city = "";
      } else if (name === "state") {
        updated.city = "";
      }
      return updated;
    });
  };

  // Contact Persons handlers
  const addContact = () => {
    setEditedCustomer((prev) => ({
      ...prev,
      contacts: [...(prev.contacts || []), { ...initialContact }],
    }));
  };

  const handleContactChange = (e, index) => {
    const { name, value } = e.target;
    setEditedCustomer((prev) => {
      const contacts = [...(prev.contacts || [])];
      contacts[index] = { ...contacts[index], [name]: value };
      return { ...prev, contacts };
    });
  };

  const removeContact = (index) => {
    setEditedCustomer((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index),
    }));
  };

  // Delivery Locations handlers
  const addDeliveryLocation = () => {
    setEditedCustomer((prev) => ({
      ...prev,
      deliveryLocations: [
        ...(prev.deliveryLocations || []),
        { ...initialDeliveryLocation },
      ],
    }));
  };

  const handleDeliveryLocationChange = (e, index) => {
    const { name, value } = e.target;
    setEditedCustomer((prev) => {
      const locations = [...(prev.deliveryLocations || [])];
      locations[index] = { ...locations[index], [name]: value };
      return { ...prev, deliveryLocations: locations };
    });
  };

  const removeDeliveryLocation = (index) => {
    setEditedCustomer((prev) => ({
      ...prev,
      deliveryLocations: prev.deliveryLocations.filter((_, i) => i !== index),
    }));
  };

  // Items Mapping handlers
  const addMapping = () => {
    setEditedCustomer((prev) => ({
      ...prev,
      mappings: [...(prev.mappings || []), { ...initialMapping }],
    }));
  };

  const handleMappingSelectChange = (selectedOption, index) => {
    setEditedCustomer((prev) => {
      const mappings = [...(prev.mappings || [])];
      mappings[index] = { 
        ...mappings[index], 
        item: selectedOption,
        itemId: selectedOption ? selectedOption.value : ""
      };
      return { ...prev, mappings };
    });
  };

  // Remove handleMappingChange as we only need handleMappingSelectChange now

  const removeMapping = (index) => {
    setEditedCustomer((prev) => ({
      ...prev,
      mappings: prev.mappings.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      
      // Format the customer data, especially mappings
      const formattedCustomer = {
        ...editedCustomer,
        mappings: (editedCustomer.mappings || []).map((mapping) => ({
          itemId: mapping.itemId || mapping.item?.value || "",
          status: mapping.status || "Active",
        }))
      };
      
      await axios.put(
        `${backendUrl}/api/customers/${customer._id}`,
        formattedCustomer,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      toast.success("Customer updated successfully!");
      onSubmit && onSubmit();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Error updating customer.");
    }
  };

  const labelStyle = "block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1";
  const inputStyle = "w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all";

  const states = editedCustomer.country
    ? State.getStatesOfCountry(editedCustomer.country)
    : [];
  const cities =
    editedCustomer.country && editedCustomer.state
      ? City.getCitiesOfState(editedCustomer.country, editedCustomer.state)
      : [];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-7xl overflow-auto max-h-[90vh] border border-gray-100 relative">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Edit Customer
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          {/* Basic Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Customer Name</label>
              <input
                type="text"
                name="customerName"
                value={editedCustomer.customerName || ""}
                onChange={handleChange}
                required
                className={inputStyle}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Alias Name</label>
              <input
                type="text"
                name="aliasName"
                value={editedCustomer.aliasName || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="">
              <label className={labelStyle}>Nature Of Business</label>
              <input
                type="text"
                name="natureOfBusiness"
                value={editedCustomer.natureOfBusiness || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Address</label>
              <input
                type="text"
                name="address"
                value={editedCustomer.address || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Country</label>
              <select
                name="country"
                value={editedCustomer.country || ""}
                onChange={handleChange}
                className={inputStyle}
              >
                <option value="">Select Country</option>
                {countries.map((country) => (
                  <option key={country.isoCode} value={country.isoCode}>
                    {country.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>State</label>
              <select
                name="state"
                value={editedCustomer.state || ""}
                onChange={handleChange}
                className={inputStyle}
                disabled={!editedCustomer.country || !states.length}
              >
                <option value="">Select State</option>
                {states.map((state) => (
                  <option key={state.isoCode} value={state.isoCode}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>City</label>
              <select
                name="city"
                value={editedCustomer.city || ""}
                onChange={handleChange}
                className={inputStyle}
                disabled={
                  !editedCustomer.country ||
                  !editedCustomer.state ||
                  !cities.length
                }
              >
                <option value="">Select City</option>
                {cities.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>Postal Code</label>
              <input
                type="text"
                name="postalCode"
                value={editedCustomer.postalCode || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>GSTIN</label>
              <input
                type="text"
                name="gstin"
                value={editedCustomer.gstin || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Bank Name</label>
              <input
                type="text"
                name="bankName"
                value={editedCustomer.bankName || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="">
              <label className={labelStyle}>Branch</label>
              <input
                type="text"
                name="branch"
                value={editedCustomer.branch || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>IFSC Code</label>
              <input
                type="text"
                name="ifscCode"
                value={editedCustomer.ifscCode || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="">
              <label className={labelStyle}>Agent Name</label>
              <input
                type="text"
                name="agentName"
                value={editedCustomer.agentName || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Payment Terms</label>
              <input
                type="text"
                name="paymentTerms"
                value={editedCustomer.paymentTerms || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Lead Competitor</label>
              <input
                type="text"
                name="leadCompetitor"
                value={editedCustomer.leadCompetitor || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="">
              <label className={labelStyle}>Transportation Time</label>
              <input
                type="text"
                name="transportationTime"
                value={editedCustomer.transportationTime || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Status</label>
              <select
                name="status"
                value={editedCustomer.status || "Active"}
                onChange={handleChange}
                className={inputStyle}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="col-span-1 sm:col-span-1 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="madeToStock"
                  checked={editedCustomer.madeToStock || false}
                  onChange={handleChange}
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                />
                <span className={labelStyle + " mb-0"}>Made to Stock</span>
              </label>
            </div>
          </div>

          {/* Contact Persons Component */}
          <ContactPersons
            contacts={editedCustomer.contacts || []}
            handleContactChange={handleContactChange}
            removeContact={removeContact}
            addContact={addContact}
            inputStyle={inputStyle}
            labelStyle={labelStyle}
          />

          {/* Delivery Locations Component */}
          <DeliveryLocations
            deliveryLocations={editedCustomer.deliveryLocations || []}
            handleDeliveryLocationChange={handleDeliveryLocationChange}
            removeDeliveryLocation={removeDeliveryLocation}
            addDeliveryLocation={addDeliveryLocation}
            inputStyle={inputStyle}
            labelStyle={labelStyle}
          />

          {/* Items Mapping Component */}
          <ItemsModal
            mappings={editedCustomer.mappings || []}
            handleMappingSelectChange={handleMappingSelectChange}
            removeMapping={removeMapping}
            addMapping={addMapping}
            availableItems={availableItems}
            inputStyle={inputStyle}
            labelStyle={labelStyle}
          />

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 text-xs bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
            >
              Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditCustomerModal;
