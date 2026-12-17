import React, { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { HiOutlineTrash, HiOutlineX, HiOutlineUserAdd } from "react-icons/hi";
import { FaPlus } from "react-icons/fa";
import ContactPersons from "./ContactPersons";
import ItemsModal from "./ItemsModal";
import { Country, State, City } from "country-state-city";
import { useTheme } from "../../../context/ThemeContext";
import FileUpload from "./FileUpload";
import Loader from "../../Universal/Loader";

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

export const initialVendorState = {
  vendorName: "",
  email: "", // Optional vendor email field
  natureOfBusiness: "",
  address: "",
  city: "",
  state: "",
  country: "",
  postalCode: "",
  gstin: "",
  factoryAddress: "",
  factoryCity: "",
  factoryState: "",
  factoryCountry: "",
  factoryPostalCode: "",
  bankName: "",
  branch: "",
  accountNo: "",
  ifscCode: "",
  priceTerms: "",
  paymentTerms: "",
  status: "Active",
  contacts: [],
  mappings: [],
};

function AddVendorModal({ show, onClose, onSubmit }) {
  const [vendors, setVendors] = useState([{ ...initialVendorState }]);
  const [uomList, setUomList] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const { backendUrl } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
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
      const response = await axios.get(
        `${backendUrl}/api/availableComponents`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const mappedItems = response.data.map((rm) => ({
        // searchText: `${rm.SKU_Code} - ${rm.itemName} - ${rm.description} - ${rm.hsnSac} - ${rm.type} - ${rm.uom}`,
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
    if (show) {
      fetchUomList();
      fetchAvailableItems();
    }
  }, [show]);

  const handleFileData = (data) => {
    setVendors(data);
  };

  const handleVendorChange = (e, vendorIndex) => {
    const { name, value } = e.target;
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        const updatedVendor = { ...vendor, [name]: value };
        if (name === "country") {
          updatedVendor.state = "";
          updatedVendor.city = "";
        } else if (name === "state") {
          updatedVendor.city = "";
        } else if (name === "factoryCountry") {
          updatedVendor.factoryState = "";
          updatedVendor.factoryCity = "";
        } else if (name === "factoryState") {
          updatedVendor.factoryCity = "";
        }
        return updatedVendor;
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const addContact = (vendorIndex) => {
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        return {
          ...vendor,
          contacts: [...vendor.contacts, { ...initialContact }],
        };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const handleContactChange = (e, vendorIndex, contactIndex) => {
    const { name, value } = e.target;
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        const updatedContacts = vendor.contacts.map((contact, cIndex) =>
          cIndex === contactIndex ? { ...contact, [name]: value } : contact
        );
        return { ...vendor, contacts: updatedContacts };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const removeContact = (vendorIndex, contactIndex) => {
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        const updatedContacts = vendor.contacts.filter(
          (_, cIndex) => cIndex !== contactIndex
        );
        return { ...vendor, contacts: updatedContacts };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const addMapping = (vendorIndex) => {
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        return {
          ...vendor,
          mappings: [...vendor.mappings, { ...initialMapping }],
        };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const handleMappingChange = (e, vendorIndex, mappingIndex) => {
    const { name, value } = e.target;
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        const updatedMappings = vendor.mappings.map((mapping, mIndex) =>
          mIndex === mappingIndex ? { ...mapping, [name]: value } : mapping
        );
        return { ...vendor, mappings: updatedMappings };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const handleMappingSelectChange = (
    selectedOption,
    vendorIndex,
    mappingIndex
  ) => {
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        const updatedMappings = vendor.mappings.map((mapping, mIndex) =>
          mIndex === mappingIndex
            ? { ...mapping, item: selectedOption }
            : mapping
        );
        return { ...vendor, mappings: updatedMappings };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const removeMapping = (vendorIndex, mappingIndex) => {
    const updatedVendors = vendors.map((vendor, index) => {
      if (index === vendorIndex) {
        const updatedMappings = vendor.mappings.filter(
          (_, mIndex) => mIndex !== mappingIndex
        );
        return { ...vendor, mappings: updatedMappings };
      }
      return vendor;
    });
    setVendors(updatedVendors);
  };

  const addVendorForm = () => {
    setVendors([...vendors, { ...initialVendorState }]);
  };

  const removeVendorForm = (vendorIndex) => {
    if (vendors.length === 1) return;
    setVendors(vendors.filter((_, index) => index !== vendorIndex));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const transformedVendors = vendors.map((vendor) => {
        const country = countries.find((c) => c.name === vendor.country);
        const factoryCountry = countries.find(
          (c) => c.name === vendor.factoryCountry
        );
        const state = vendor.country
          ? State.getStatesOfCountry(country?.isoCode).find(
              (s) => s.name === vendor.state
            )
          : null;
        const factoryState = vendor.factoryCountry
          ? State.getStatesOfCountry(factoryCountry?.isoCode).find(
              (s) => s.name === vendor.factoryState
            )
          : null;

        return {
          ...vendor,
          country: vendor.country || "",
          state: vendor.state || "",
          factoryCountry: vendor.factoryCountry || "",
          factoryState: vendor.factoryState || "",
        };
      });

      const response = await axios.post(
        `${backendUrl}/api/vendors`,
        transformedVendors,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      Swal.fire("Success", "Vendors added successfully!", "success");
      onSubmit(response.data);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Error adding vendors.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!show) return null;

  const labelStyle = "block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1";
  const inputStyle = "w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-7xl overflow-auto max-h-[90vh] border border-gray-100 relative">
        <Loader loading={isLoading} />
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Add Vendors
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <FileUpload onFileData={handleFileData}>
          Please upload vendors Excel file
        </FileUpload>
        <form onSubmit={handleSubmit}>
          {vendors.map((vendor, vendorIndex) => {
            const states = vendor.country
              ? State.getStatesOfCountry(
                  countries.find((c) => c.name === vendor.country)?.isoCode
                )
              : [];
            const cities =
              vendor.country && vendor.state
                ? City.getCitiesOfState(
                    countries.find((c) => c.name === vendor.country)?.isoCode,
                    states.find((s) => s.name === vendor.state)?.isoCode
                  )
                : [];
            const factoryStates = vendor.factoryCountry
              ? State.getStatesOfCountry(
                  countries.find((c) => c.name === vendor.factoryCountry)
                    ?.isoCode
                )
              : [];
            const factoryCities =
              vendor.factoryCountry && vendor.factoryState
                ? City.getCitiesOfState(
                    countries.find((c) => c.name === vendor.factoryCountry)
                      ?.isoCode,
                    factoryStates.find((s) => s.name === vendor.factoryState)
                      ?.isoCode
                  )
                : [];
            return (
              <div key={vendorIndex} className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg text-red-700 font-semibold underline underline-offset-4">
                    Vendor {vendorIndex + 1}
                  </h3>
                  {vendors.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVendorForm(vendorIndex)}
                      className="text-red-600 hover:underline text-sm"
                    >
                      <HiOutlineTrash size={20} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Vendor Name</label>
                    <input
                      type="text"
                      name="vendorName"
                      value={vendor.vendorName}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      required
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Vendor Email (Optional)</label>
                    <input
                      type="email"
                      name="email"
                      value={vendor.email}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                      placeholder="vendor@example.com"
                    />
                  </div>
                 
                  <div>
                    <label className={labelStyle}>Nature of Business</label>
                    <select
                      type="text"
                      name="natureOfBusiness"
                      value={vendor.natureOfBusiness}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    >
                    <option value="">Select Type</option>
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
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Address</label>
                    <input
                      type="text"
                      name="address"
                      value={vendor.address}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Country</label>
                    <select
                      name="country"
                      value={vendor.country}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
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
                      value={vendor.state}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                      disabled={!vendor.country || !states.length}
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
                      value={vendor.city}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                      disabled={
                        !vendor.country || !vendor.state || !cities.length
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
                      value={vendor.postalCode}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>GSTIN</label>
                    <input
                      type="text"
                      name="gstin"
                      maxLength={15}
                      value={vendor.gstin}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Factory/Store Address</label>
                    <input
                      type="text"
                      name="factoryAddress"
                      value={vendor.factoryAddress}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Factory Country</label>
                    <select
                      name="factoryCountry"
                      value={vendor.factoryCountry}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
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
                      value={vendor.factoryState}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                      disabled={!vendor.factoryCountry || !factoryStates.length}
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
                      value={vendor.factoryCity}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                      disabled={
                        !vendor.factoryCountry ||
                        !vendor.factoryState ||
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
                      value={vendor.factoryPostalCode}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Bank Name</label>
                    <input
                      type="text"
                      name="bankName"
                      value={vendor.bankName}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Branch</label>
                    <input
                      type="text"
                      name="branch"
                      value={vendor.branch}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Account No.</label>
                    <input
                      type="text"
                      name="accountNo"
                      value={vendor.accountNo}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>IFSC Code</label>
                    <input
                      type="text"
                      name="ifscCode"
                      value={vendor.ifscCode}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-1">
                    <label className={labelStyle}>Price Terms</label>
                    <input
                      type="text"
                      name="priceTerms"
                      value={vendor.priceTerms}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Payment Terms</label>
                    <input
                      type="text"
                      name="paymentTerms"
                      value={vendor.paymentTerms}
                      onChange={(e) => handleVendorChange(e, vendorIndex)}
                      className={inputStyle}
                    />
                  </div>
                </div>
                <ContactPersons
                  contacts={vendor.contacts}
                  vendorIndex={vendorIndex}
                  handleContactChange={handleContactChange}
                  removeContact={removeContact}
                  addContact={addContact}
                  inputStyle={inputStyle}
                  labelStyle={labelStyle}
                />
                <ItemsModal
                  mappings={vendor.mappings}
                  vendorIndex={vendorIndex}
                  handleMappingChange={handleMappingChange}
                  handleMappingSelectChange={handleMappingSelectChange}
                  removeMapping={removeMapping}
                  addMapping={addMapping}
                  availableItems={availableItems}
                  uomList={uomList}
                  inputStyle={inputStyle}
                  labelStyle={labelStyle}
                />
              </div>
            );
          })}
          <div className="flex justify-end gap-2 items-center">
            <button
              type="button"
              onClick={addVendorForm}
              className="px-3 py-1 flex items-center gap-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700"
            >
              <FaPlus size={12} />
              Add
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
            >
              Submit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddVendorModal;

// import React, { useEffect, useState } from "react";
// import axios from "axios";
// import Swal from "sweetalert2";
// import { toast } from "react-toastify";
// import { HiOutlineTrash, HiOutlineX } from "react-icons/hi";
// import { FaPlus } from "react-icons/fa";
// import ContactPersons from "./ContactPersons";
// import ItemsModal from "./ItemsModal";
// import { Country, State, City } from "country-state-city";
// import { useTheme } from "../../../context/ThemeContext";

// export const initialContact = {
//   contactPerson: "",
//   designation: "",
//   phone: "",
//   email: "",
//   information: "",
// };

// export const initialMapping = {
//   item: null,
//   leadTime: "",
//   moqQty: "",
//   moqUom: "",
//   preferenceIndex: "",
//   rate: "",
// };

// export const initialVendorState = {
//   vendorName: "",
//   natureOfBusiness: "",
//   address: "",
//   city: "",
//   state: "",
//   country: "",
//   postalCode: "",
//   gstin: "",
//   factoryAddress: "",
//   factoryCity: "",
//   factoryState: "",
//   factoryCountry: "",
//   factoryPostalCode: "",
//   bankName: "",
//   branch: "",
//   accountNo: "",
//   ifscCode: "",
//   priceTerms: "",
//   paymentTerms: "",
//   status: "Active",
//   contacts: [],
//   mappings: [],
// };

// function AddVendorModal({ show, onClose, onSubmit }) {
//   const [vendors, setVendors] = useState([{ ...initialVendorState }]);
//   const [uomList, setUomList] = useState([]);
//   const [availableItems, setAvailableItems] = useState([]);
//   const { backendUrl } = useTheme();
//   const countries = Country.getAllCountries(); // Define countries array using country-state-city

//   const fetchUomList = async () => {
//     try {
//       const token = localStorage.getItem("token");
//       const response = await axios.get(`${backendUrl}/api/uoms/uoms`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });
//       setUomList(response.data.map((item) => item.unitDescription));
//     } catch (error) {
//       console.error("Failed to fetch UOMs:", error);
//     }
//   };

//   const fetchAvailableItems = async () => {
//     try {
//       const token = localStorage.getItem("token");
//       const response = await axios.get(
//         `${backendUrl}/api/availableComponents`,
//         {
//           headers: { Authorization: `Bearer ${token}` },
//         }
//       );
//       const mappedItems = response.data.map((rm) => ({
//         searchText: `${rm.SKU_Code} - ${rm.itemName} - ${rm.description} - ${rm.hsnSac} - ${rm.type} - ${rm.uom}`,
//         label: rm.itemName,
//         value: rm._id,
//         sku: rm.SKU_Code,
//         description: rm.description,
//         hsnSac: rm.hsnSac || rm.hsnSac,
//         type: rm.type,
//         uom: rm.uom,
//       }));
//       setAvailableItems(mappedItems);
//     } catch (error) {
//       toast.error("Failed to fetch raw materials.");
//       setAvailableItems([]);
//     }
//   };

//   useEffect(() => {
//     if (show) {
//       fetchUomList();
//       fetchAvailableItems();
//     }
//   }, [show]);

//   const handleVendorChange = (e, vendorIndex) => {
//     const { name, value } = e.target;
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         const updatedVendor = { ...vendor, [name]: value };
//         if (name === "country") {
//           updatedVendor.state = "";
//           updatedVendor.city = "";
//         } else if (name === "state") {
//           updatedVendor.city = "";
//         } else if (name === "factoryCountry") {
//           updatedVendor.factoryState = "";
//           updatedVendor.factoryCity = "";
//         } else if (name === "factoryState") {
//           updatedVendor.factoryCity = "";
//         }
//         return updatedVendor;
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const addContact = (vendorIndex) => {
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         return {
//           ...vendor,
//           contacts: [...vendor.contacts, { ...initialContact }],
//         };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const handleContactChange = (e, vendorIndex, contactIndex) => {
//     const { name, value } = e.target;
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         const updatedContacts = vendor.contacts.map((contact, cIndex) =>
//           cIndex === contactIndex ? { ...contact, [name]: value } : contact
//         );
//         return { ...vendor, contacts: updatedContacts };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const removeContact = (vendorIndex, contactIndex) => {
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         const updatedContacts = vendor.contacts.filter(
//           (_, cIndex) => cIndex !== contactIndex
//         );
//         return { ...vendor, contacts: updatedContacts };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const addMapping = (vendorIndex) => {
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         return {
//           ...vendor,
//           mappings: [...vendor.mappings, { ...initialMapping }],
//         };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const handleMappingChange = (e, vendorIndex, mappingIndex) => {
//     const { name, value } = e.target;
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         const updatedMappings = vendor.mappings.map((mapping, mIndex) =>
//           mIndex === mappingIndex ? { ...mapping, [name]: value } : mapping
//         );
//         return { ...vendor, mappings: updatedMappings };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const handleMappingSelectChange = (
//     selectedOption,
//     vendorIndex,
//     mappingIndex
//   ) => {
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         const updatedMappings = vendor.mappings.map((mapping, mIndex) =>
//           mIndex === mappingIndex
//             ? { ...mapping, item: selectedOption }
//             : mapping
//         );
//         return { ...vendor, mappings: updatedMappings };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const removeMapping = (vendorIndex, mappingIndex) => {
//     const updatedVendors = vendors.map((vendor, index) => {
//       if (index === vendorIndex) {
//         const updatedMappings = vendor.mappings.filter(
//           (_, mIndex) => mIndex !== mappingIndex
//         );
//         return { ...vendor, mappings: updatedMappings };
//       }
//       return vendor;
//     });
//     setVendors(updatedVendors);
//   };

//   const addVendorForm = () => {
//     setVendors([...vendors, { ...initialVendorState }]);
//   };

//   const removeVendorForm = (vendorIndex) => {
//     if (vendors.length === 1) return;
//     setVendors(vendors.filter((_, index) => index !== vendorIndex));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       const token = localStorage.getItem("token");
//       // Transform the vendors data to use country and state names in the payload
//       const transformedVendors = vendors.map((vendor) => {
//         const country = countries.find((c) => c.name === vendor.country);
//         const factoryCountry = countries.find(
//           (c) => c.name === vendor.factoryCountry
//         );
//         const state = vendor.country
//           ? State.getStatesOfCountry(country?.isoCode).find(
//               (s) => s.name === vendor.state
//             )
//           : null;
//         const factoryState = vendor.factoryCountry
//           ? State.getStatesOfCountry(factoryCountry?.isoCode).find(
//               (s) => s.name === vendor.factoryState
//             )
//           : null;

//         return {
//           ...vendor,
//           country: vendor.country || "",
//           state: vendor.state || "",
//           factoryCountry: vendor.factoryCountry || "",
//           factoryState: vendor.factoryState || "",
//         };
//       });

//       const response = await axios.post(
//         `${backendUrl}/api/vendors`,
//         transformedVendors,
//         {
//           headers: { Authorization: `Bearer ${token}` },
//         }
//       );
//       Swal.fire("Success", "Vendors added successfully!", "success");
//       onSubmit(response.data);
//       onClose();
//     } catch (error) {
//       toast.error(error.response?.data?.message || "Error adding vendors.");
//     }
//   };

//   if (!show) return null;

//   const labelStyle = "block text-xs text-gray-700 font-medium mb-1";
//   const inputStyle =
//     "w-full text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-red-500";

//   return (
//     <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
//       <div className="bg-white p-6 rounded-lg w-11/12 overflow-auto max-h-[90vh]">
//         <div className="flex justify-between items-center mb-4">
//           <h2 className="text-xl font-semibold">Add Vendors</h2>
//           <button
//             onClick={onClose}
//             className="text-gray-600 hover:text-red-800"
//           >
//             <HiOutlineX size={24} />
//           </button>
//         </div>
//         <form onSubmit={handleSubmit}>
//           {vendors.map((vendor, vendorIndex) => {
//             const states = vendor.country
//               ? State.getStatesOfCountry(
//                   countries.find((c) => c.name === vendor.country)?.isoCode
//                 )
//               : [];
//             const cities =
//               vendor.country && vendor.state
//                 ? City.getCitiesOfState(
//                     countries.find((c) => c.name === vendor.country)?.isoCode,
//                     states.find((s) => s.name === vendor.state)?.isoCode
//                   )
//                 : [];
//             const factoryStates = vendor.factoryCountry
//               ? State.getStatesOfCountry(
//                   countries.find((c) => c.name === vendor.factoryCountry)
//                     ?.isoCode
//                 )
//               : [];
//             const factoryCities =
//               vendor.factoryCountry && vendor.factoryState
//                 ? City.getCitiesOfState(
//                     countries.find((c) => c.name === vendor.factoryCountry)
//                       ?.isoCode,
//                     factoryStates.find((s) => s.name === vendor.factoryState)
//                       ?.isoCode
//                   )
//                 : [];
//             return (
//               <div key={vendorIndex} className="border p-4 rounded-md mb-6">
//                 <div className="flex justify-between items-center mb-2">
//                   <h3 className="text-lg text-red-700 font-semibold underline underline-offset-4">
//                     Vendor {vendorIndex + 1}
//                   </h3>
//                   {vendors.length > 1 && (
//                     <button
//                       type="button"
//                       onClick={() => removeVendorForm(vendorIndex)}
//                       className="text-red-600 hover:underline text-sm"
//                     >
//                       <HiOutlineTrash size={20} />
//                     </button>
//                   )}
//                 </div>
//                 <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Vendor Name</label>
//                     <input
//                       type="text"
//                       name="vendorName"
//                       value={vendor.vendorName}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       required
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Nature of Business</label>
//                     <input
//                       type="text"
//                       name="natureOfBusiness"
//                       value={vendor.natureOfBusiness}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Address</label>
//                     <input
//                       type="text"
//                       name="address"
//                       value={vendor.address}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Country</label>
//                     <select
//                       name="country"
//                       value={vendor.country}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     >
//                       <option value="">Select Country</option>
//                       {countries.map((country) => (
//                         <option key={country.isoCode} value={country.name}>
//                           {country.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>State</label>
//                     <select
//                       name="state"
//                       value={vendor.state}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                       disabled={!vendor.country || !states.length}
//                     >
//                       <option value="">Select State</option>
//                       {states.map((state) => (
//                         <option key={state.isoCode} value={state.name}>
//                           {state.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>City</label>
//                     <select
//                       name="city"
//                       value={vendor.city}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                       disabled={
//                         !vendor.country || !vendor.state || !cities.length
//                       }
//                     >
//                       <option value="">Select City</option>
//                       {cities.map((city) => (
//                         <option key={city.name} value={city.name}>
//                           {city.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Postal Code</label>
//                     <input
//                       type="text"
//                       name="postalCode"
//                       value={vendor.postalCode}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>GSTIN</label>
//                     <input
//                       type="text"
//                       name="gstin"
//                       maxLength={15}
//                       value={vendor.gstin}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Factory/Store Address</label>
//                     <input
//                       type="text"
//                       name="factoryAddress"
//                       value={vendor.factoryAddress}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Factory Country</label>
//                     <select
//                       name="factoryCountry"
//                       value={vendor.factoryCountry}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     >
//                       <option value="">Select Country</option>
//                       {countries.map((country) => (
//                         <option key={country.isoCode} value={country.name}>
//                           {country.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Factory State</label>
//                     <select
//                       name="factoryState"
//                       value={vendor.factoryState}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                       disabled={!vendor.factoryCountry || !factoryStates.length}
//                     >
//                       <option value="">Select State</option>
//                       {factoryStates.map((state) => (
//                         <option key={state.isoCode} value={state.name}>
//                           {state.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Factory City</label>
//                     <select
//                       name="factoryCity"
//                       value={vendor.factoryCity}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                       disabled={
//                         !vendor.factoryCountry ||
//                         !vendor.factoryState ||
//                         !factoryCities.length
//                       }
//                     >
//                       <option value="">Select City</option>
//                       {factoryCities.map((city) => (
//                         <option key={city.name} value={city.name}>
//                           {city.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Factory Postal Code</label>
//                     <input
//                       type="text"
//                       name="factoryPostalCode"
//                       value={vendor.factoryPostalCode}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Bank Name</label>
//                     <input
//                       type="text"
//                       name="bankName"
//                       value={vendor.bankName}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Branch</label>
//                     <input
//                       type="text"
//                       name="branch"
//                       value={vendor.branch}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Account No.</label>
//                     <input
//                       type="text"
//                       name="accountNo"
//                       value={vendor.accountNo}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>IFSC Code</label>
//                     <input
//                       type="text"
//                       name="ifscCode"
//                       value={vendor.ifscCode}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Price Terms</label>
//                     <input
//                       type="text"
//                       name="priceTerms"
//                       value={vendor.priceTerms}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Payment Terms</label>
//                     <input
//                       type="text"
//                       name="paymentTerms"
//                       value={vendor.paymentTerms}
//                       onChange={(e) => handleVendorChange(e, vendorIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                 </div>
//                 <ContactPersons
//                   contacts={vendor.contacts}
//                   vendorIndex={vendorIndex}
//                   handleContactChange={handleContactChange}
//                   removeContact={removeContact}
//                   addContact={addContact}
//                   inputStyle={inputStyle}
//                   labelStyle={labelStyle}
//                 />
//                 <ItemsModal
//                   mappings={vendor.mappings}
//                   vendorIndex={vendorIndex}
//                   handleMappingChange={handleMappingChange}
//                   handleMappingSelectChange={handleMappingSelectChange}
//                   removeMapping={removeMapping}
//                   addMapping={addMapping}
//                   availableItems={availableItems}
//                   uomList={uomList}
//                   inputStyle={inputStyle}
//                   labelStyle={labelStyle}
//                 />
//               </div>
//             );
//           })}
//           <div className="flex justify-end gap-2 items-center">
//             <button
//               type="button"
//               onClick={addVendorForm}
//               className="px-4 py-2 flex items-center gap-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
//             >
//               <FaPlus size={16} />
//               Add
//             </button>
//             <button
//               type="button"
//               onClick={onClose}
//               className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
//             >
//               Close
//             </button>
//             <button
//               type="submit"
//               className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
//             >
//               Submit
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// export default AddVendorModal;
