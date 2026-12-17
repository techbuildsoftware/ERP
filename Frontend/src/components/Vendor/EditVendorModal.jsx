import React, { useState, useEffect } from "react";
import axios from "axios";
import { HiOutlineX, HiOutlineTrash, HiOutlineUserAdd } from "react-icons/hi";
import { FaPlus } from "react-icons/fa";
import Select from "react-select";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import ContactPersons from "./AddVendor/ContactPersons";
import ItemsModal from "./AddVendor/ItemsModal";
import { Country, State, City } from "country-state-city";
import { useTheme } from "../../context/ThemeContext";

export const initialContact = {
  contactPerson: "",
  designation: "",
  phone: "",
  email: "",
  information: "",
};

export const initialMapping = {
  item: null,
  leadTime: "",
  moqQty: "",
  moqUom: "",
  preferenceIndex: "",
  rate: "",
};

function EditVendorModal({ show, vendor, onClose, onSubmit }) {
  const [editedVendor, setEditedVendor] = useState(vendor);
  const [uomList, setUomList] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const countries = Country.getAllCountries();
  const { backendUrl } = useTheme();

  const token = localStorage.getItem("token");

  const fetchUomList = async () => {
    try {
      const response = await axios.get(`${backendUrl}/api/uoms/uoms`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUomList(response.data.map((item) => item.unitDescription));
    } catch (error) {
      console.log(error);
    }
  };

  const fetchAvailableItems = async () => {
    try {
      const response = await axios.get(
        `${backendUrl}/api/availablecomponents`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const mappedItems = response.data.map((rm) => ({
        // searchText: `${rm.SKU_Code} - ${rm.itemName} - ${rm.description} - ${
        //   rm.hsnSac || rm.hsnSac
        // } - ${rm.type} - ${rm.uom}`,
        searchText: `${rm.SKU_Code} - ${rm.itemName} - ${rm.type} - ${
          rm.conversionUom || rm.uom
        }`,
        label: rm.itemName,
        value: rm._id,
        sku: rm.SKU_Code,
        description: rm.description,
        hsnSac: rm.hsnSac || rm.hsnSac,
        type: rm.type,
        uom: rm.uom,
      }));
      setAvailableItems(mappedItems);
    } catch (error) {
      toast.error("Failed to fetch raw materials.");
      setAvailableItems([]);
    }
  };

  useEffect(() => {
    // Initialize vendor data with proper country, state, and city names
    const updatedVendor = { ...vendor };

    // Handle primary address country, state, city
    const foundCountry = countries.find(
      (c) => c.name === vendor.country || c.isoCode === vendor.country
    );
    updatedVendor.country = foundCountry
      ? foundCountry.name
      : vendor.country || "";

    const states = foundCountry
      ? State.getStatesOfCountry(foundCountry.isoCode)
      : [];
    const foundState = states.find(
      (s) => s.name === vendor.state || s.isoCode === vendor.state
    );
    updatedVendor.state = foundState ? foundState.name : vendor.state || "";

    const cities =
      foundCountry && foundState
        ? City.getCitiesOfState(foundCountry.isoCode, foundState.isoCode)
        : [];
    updatedVendor.city = cities.find((c) => c.name === vendor.city)
      ? vendor.city
      : "";

    // Handle factory address country, state, city
    const foundFactoryCountry = countries.find(
      (c) =>
        c.name === vendor.factoryCountry || c.isoCode === vendor.factoryCountry
    );
    updatedVendor.factoryCountry = foundFactoryCountry
      ? foundFactoryCountry.name
      : vendor.factoryCountry || "";

    const factoryStates = foundFactoryCountry
      ? State.getStatesOfCountry(foundFactoryCountry.isoCode)
      : [];
    const foundFactoryState = factoryStates.find(
      (s) => s.name === vendor.factoryState || s.isoCode === vendor.factoryState
    );
    updatedVendor.factoryState = foundFactoryState
      ? foundFactoryState.name
      : vendor.factoryState || "";

    const factoryCities =
      foundFactoryCountry && foundFactoryState
        ? City.getCitiesOfState(
            foundFactoryCountry.isoCode,
            foundFactoryState.isoCode
          )
        : [];
    updatedVendor.factoryCity = factoryCities.find(
      (c) => c.name === vendor.factoryCity
    )
      ? vendor.factoryCity
      : "";

    updatedVendor.mappings = vendor.mappings.map((item) => ({
      ...item,
      item: {
        ...item.item,
        searchText: `${item.item?.sku || ""} - ${item.item?.label || ""} - ${
          item.item?.description || ""
        } - ${item.item?.hsnSac || ""} - ${item.item?.type || ""} - ${
          item.item?.conversionUom || item.item?.uom || ""
        }`,
      },
    }));

    setEditedVendor(updatedVendor);
    fetchUomList();
    fetchAvailableItems();
  }, [vendor, countries, backendUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditedVendor((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === "country") {
        updated.state = "";
        updated.city = "";
      } else if (name === "state") {
        updated.city = "";
      } else if (name === "factoryCountry") {
        updated.factoryState = "";
        updated.factoryCity = "";
      } else if (name === "factoryState") {
        updated.factoryCity = "";
      }
      return updated;
    });
  };

  const addContact = () => {
    setEditedVendor((prev) => ({
      ...prev,
      contacts: [...(prev.contacts || []), { ...initialContact }],
    }));
  };

  const handleContactChange = (e, index) => {
    const { name, value } = e.target;
    setEditedVendor((prev) => {
      const contacts = [...(prev.contacts || [])];
      contacts[index] = { ...contacts[index], [name]: value };
      return { ...prev, contacts };
    });
  };

  const removeContact = (index) => {
    setEditedVendor((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index),
    }));
  };

  const addMapping = () => {
    setEditedVendor((prev) => ({
      ...prev,
      mappings: [...(prev.mappings || []), { ...initialMapping }],
    }));
  };

  const handleMappingSelectChange = (selectedOption, index) => {
    setEditedVendor((prev) => {
      const mappings = [...(prev.mappings || [])];
      mappings[index] = { ...mappings[index], item: selectedOption };
      return { ...prev, mappings };
    });
  };

  const handleMappingChange = (e, index) => {
    const { name, value } = e.target;
    setEditedVendor((prev) => {
      const mappings = [...(prev.mappings || [])];
      mappings[index] = { ...mappings[index], [name]: value };
      return { ...prev, mappings };
    });
  };

  const removeMapping = (index) => {
    setEditedVendor((prev) => ({
      ...prev,
      mappings: prev.mappings.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      const token = localStorage.getItem("token");
      // Transform the vendor data to ensure country and state names are sent in the payload
      const transformedVendor = {
        ...editedVendor,
        country: editedVendor.country || "",
        state: editedVendor.state || "",
        factoryCountry: editedVendor.factoryCountry || "",
        factoryState: editedVendor.factoryState || "",
      };

      const response = await axios.put(
        `${backendUrl}/api/vendors/${editedVendor._id}`,
        transformedVendor,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      Swal.fire("Success", "Vendor updated successfully!", "success");
      onSubmit(response.data);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Error updating vendor.");
    } finally {
      setIsUpdating(false);
    }
  };

  if (!show) return null;

  const labelStyle = "block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1";
  const inputStyle = "w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all";

  const states = editedVendor.country
    ? State.getStatesOfCountry(
        countries.find((c) => c.name === editedVendor.country)?.isoCode
      )
    : [];
  const cities =
    editedVendor.country && editedVendor.state
      ? City.getCitiesOfState(
          countries.find((c) => c.name === editedVendor.country)?.isoCode,
          states.find((s) => s.name === editedVendor.state)?.isoCode
        )
      : [];
  const factoryStates = editedVendor.factoryCountry
    ? State.getStatesOfCountry(
        countries.find((c) => c.name === editedVendor.factoryCountry)?.isoCode
      )
    : [];
  const factoryCities =
    editedVendor.factoryCountry && editedVendor.factoryState
      ? City.getCitiesOfState(
          countries.find((c) => c.name === editedVendor.factoryCountry)
            ?.isoCode,
          factoryStates.find((s) => s.name === editedVendor.factoryState)
            ?.isoCode
        )
      : [];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-7xl overflow-auto max-h-[90vh] border border-gray-100 relative">
        {isUpdating && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10 rounded-lg">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mb-2"></div>
              <p className="text-gray-700 font-medium">Updating vendor...</p>
            </div>
          </div>
        )}
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Edit Vendor
          </h2>
          <button
            onClick={onClose}
            disabled={isUpdating}
            className="text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Vendor Name</label>
              <input
                type="text"
                name="vendorName"
                value={editedVendor.vendorName || ""}
                onChange={handleChange}
                required
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Vendor Email (Primary)</label>
              <input
                type="email"
                name="email"
                value={editedVendor.email || ""}
                onChange={handleChange}
                className={inputStyle}
                required
                placeholder="vendor@example.com"
              />
            </div>
            <div>
              <label className={labelStyle}>Nature of Business</label>
              <select
                name="natureOfBusiness"
                value={editedVendor.natureOfBusiness || ""}
                onChange={handleChange}
                className={inputStyle}
                required
              >
                <option value="">Select Nature of Business</option>
                <option value="JOB WORK">JOB WORK</option>
                <option value="TRANSPORT">TRANSPORT</option>
                <option value="MANUFACTURER">MANUFACTURER</option>
                <option value="SUPPLIER">SUPPLIER</option>
                <option value="EQUIPMENT SUPPLIER">EQUIPMENT SUPPLIER</option>
                <option value="SERVICE PROVIDER">SERVICE PROVIDER</option>
                <option value="DEPARTMENT">DEPARTMENT</option>
                <option value="OTHERS">OTHERS</option>
              </select>
            </div>
            {/* <div>
              <label className={labelStyle}>Nature of Business</label>
              <input
                type="text"
                name="natureOfBusiness"
                value={editedVendor.natureOfBusiness || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div> */}
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Address</label>
              <input
                type="text"
                name="address"
                value={editedVendor.address || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Country</label>
              <select
                name="country"
                value={editedVendor.country || ""}
                onChange={handleChange}
                className={inputStyle}
              >
                <option value="">Select Country</option>
                {countries.map((country) => (
                  <option key={country.isoCode} value={country.name}>
                    {country.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>State</label>
              <select
                name="state"
                value={editedVendor.state || ""}
                onChange={handleChange}
                className={inputStyle}
                disabled={!editedVendor.country || !states.length}
              >
                <option value="">Select State</option>
                {states.map((state) => (
                  <option key={state.isoCode} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>City</label>
              <select
                name="city"
                value={editedVendor.city || ""}
                onChange={handleChange}
                className={inputStyle}
                disabled={
                  !editedVendor.country || !editedVendor.state || !cities.length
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
                name="postal \`Code"
                value={editedVendor.postalCode || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>GSTIN</label>
              <input
                type="text"
                name="gstin"
                value={editedVendor.gstin || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Factory/Store Address</label>
              <input
                type="text"
                name="factoryAddress"
                value={editedVendor.factoryAddress || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Factory Country</label>
              <select
                name="factoryCountry"
                value={editedVendor.factoryCountry || ""}
                onChange={handleChange}
                className={inputStyle}
              >
                <option value="">Select Country</option>
                {countries.map((country) => (
                  <option key={country.isoCode} value={country.name}>
                    {country.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>Factory State</label>
              <select
                name="factoryState"
                value={editedVendor.factoryState || ""}
                onChange={handleChange}
                className={inputStyle}
                disabled={!editedVendor.factoryCountry || !factoryStates.length}
              >
                <option value="">Select State</option>
                {factoryStates.map((state) => (
                  <option key={state.isoCode} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>Factory City</label>
              <select
                name="factoryCity"
                value={editedVendor.factoryCity || ""}
                onChange={handleChange}
                className={inputStyle}
                disabled={
                  !editedVendor.factoryCountry ||
                  !editedVendor.factoryState ||
                  !factoryCities.length
                }
              >
                <option value="">Select City</option>
                {factoryCities.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelStyle}>Factory Postal Code</label>
              <input
                type="text"
                name="factoryPostalCode"
                value={editedVendor.factoryPostalCode || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Bank Name</label>
              <input
                type="text"
                name="bankName"
                value={editedVendor.bankName || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Branch</label>
              <input
                type="text"
                name="branch"
                value={editedVendor.branch || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Account No.</label>
              <input
                type="text"
                name="accountNo"
                value={editedVendor.accountNo || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>IFSC Code</label>
              <input
                type="text"
                name="ifscCode"
                value={editedVendor.ifscCode || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Price Terms</label>
              <input
                type="text"
                name="priceTerms"
                value={editedVendor.priceTerms || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className={labelStyle}>Payment Terms</label>
              <input
                type="text"
                name="paymentTerms"
                value={editedVendor.paymentTerms || ""}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>
            <div>
              <label className={labelStyle}>Status</label>
              <select
                name="status"
                value={editedVendor.status || "Active"}
                onChange={handleChange}
                className={inputStyle}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <ContactPersons
            contacts={editedVendor.contacts || []}
            handleContactChange={handleContactChange}
            removeContact={removeContact}
            addContact={addContact}
            inputStyle={inputStyle}
            labelStyle={labelStyle}
          />

          <ItemsModal
            mappings={editedVendor.mappings || []}
            handleMappingChange={handleMappingChange}
            handleMappingSelectChange={handleMappingSelectChange}
            removeMapping={removeMapping}
            addMapping={addMapping}
            availableItems={availableItems}
            uomList={uomList}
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
              disabled={isUpdating}
              className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              {isUpdating && (
                <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
              )}
              {isUpdating ? "Updating..." : "Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditVendorModal;
