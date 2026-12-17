import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { HiOutlineTrash, HiOutlineX, HiOutlineUserAdd } from "react-icons/hi";
import { FaPlus } from "react-icons/fa";
import axios from "axios";
import DeliveryLocations from "./DeliveryLocations";
import ContactPersons from "./ContactPersons";
import ItemsModal from "./ItemsModal";
import { Country, State, City } from "country-state-city";
import { useTheme } from "../../../context/ThemeContext";
import FileUpload from "./FileUpload";
import Loader from "../../Universal/Loader";

// Initial States
export const initialCustomerState = {
  customerName: "",
  aliasName: "",
  natureOfBusiness: "",
  address: "",
  city: "",
  state: "",
  country: "",
  postalCode: "",
  gstin: "",
  bankName: "",
  branch: "",
  ifscCode: "",
  agentName: "",
  paymentTerms: "",
  leadCompetitor: "",
  transportationTime: "",
  status: "Active",
  madeToStock: false,
  contacts: [],
  deliveryLocations: [],
  mappings: [],
};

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

function AddCustomerModal({ onClose, onSubmit }) {
  const [customers, setCustomers] = useState([{ ...initialCustomerState }]);
  const [uomList, setUomList] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const countries = Country.getAllCountries();
  const { backendUrl } = useTheme();
  const [isLoading, setIsLoading] = useState(false);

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

  useEffect(() => {
    fetchUomList();
    fetchAvailableItems();
  }, [backendUrl]);

  const handleFileData = (data) => {
    setCustomers(data);
  };

  // Customer field handlers
  const handleCustomerChange = (e, customerIndex) => {
    const { name, value, type, checked } = e.target;
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedCustomer = { 
          ...customer, 
          [name]: type === "checkbox" ? checked : value 
        };
        if (name === "country") {
          updatedCustomer.state = "";
          updatedCustomer.city = "";
        } else if (name === "state") {
          updatedCustomer.city = "";
        }
        return updatedCustomer;
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  // Contact handlers
  const addContact = (customerIndex) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        return {
          ...customer,
          contacts: [...customer.contacts, { ...initialContact }],
        };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  const handleContactChange = (e, customerIndex, contactIndex) => {
    const { name, value } = e.target;
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedContacts = customer.contacts.map((contact, cIndex) =>
          cIndex === contactIndex ? { ...contact, [name]: value } : contact
        );
        return { ...customer, contacts: updatedContacts };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  const removeContact = (customerIndex, contactIndex) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedContacts = customer.contacts.filter(
          (_, cIndex) => cIndex !== contactIndex
        );
        return { ...customer, contacts: updatedContacts };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  // Delivery Location handlers
  const addDeliveryLocation = (customerIndex) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        return {
          ...customer,
          deliveryLocations: [
            ...customer.deliveryLocations,
            { ...initialDeliveryLocation },
          ],
        };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  const handleDeliveryLocationChange = (e, customerIndex, locationIndex) => {
    const { name, value } = e.target;
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedLocations = customer.deliveryLocations.map(
          (location, lIndex) =>
            lIndex === locationIndex ? { ...location, [name]: value } : location
        );
        return { ...customer, deliveryLocations: updatedLocations };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  const removeDeliveryLocation = (customerIndex, locationIndex) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedLocations = customer.deliveryLocations.filter(
          (_, lIndex) => lIndex !== locationIndex
        );
        return { ...customer, deliveryLocations: updatedLocations };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  // Items Mapping handlers
  const addMapping = (customerIndex) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        return {
          ...customer,
          mappings: [...customer.mappings, { ...initialMapping }],
        };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  // Remove handleMappingChange as we only need handleMappingSelectChange now

  const handleMappingSelectChange = (
    selectedOption,
    customerIndex,
    mappingIndex
  ) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedMappings = customer.mappings.map((mapping, mIndex) =>
          mIndex === mappingIndex
            ? { 
                ...mapping, 
                item: selectedOption,
                itemId: selectedOption ? selectedOption.value : ""
              }
            : mapping
        );
        return { ...customer, mappings: updatedMappings };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  const removeMapping = (customerIndex, mappingIndex) => {
    const updatedCustomers = customers.map((customer, index) => {
      if (index === customerIndex) {
        const updatedMappings = customer.mappings.filter(
          (_, mIndex) => mIndex !== mappingIndex
        );
        return { ...customer, mappings: updatedMappings };
      }
      return customer;
    });
    setCustomers(updatedCustomers);
  };

  // Customer form handlers
  const addCustomerForm = () => {
    setCustomers([...customers, { ...initialCustomerState }]);
  };

  const removeCustomerForm = (customerIndex) => {
    if (customers.length === 1) return;
    setCustomers(customers.filter((_, index) => index !== customerIndex));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }
      setIsLoading(true);

      // API call to submit customers
      const response = await axios.post(
        `${backendUrl}/api/customers`,
        { customers },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      toast.success("Customers added successfully!");
      onSubmit && onSubmit(customers);
      onClose();
    } catch (error) {
      console.error("Error adding customers:", error);
      toast.error(
        error.response?.data?.message ||
          "Error adding customers. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const labelStyle = "block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1";
  const inputStyle = "w-full px-2.5 py-1.5 h-[30px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-7xl overflow-auto max-h-[90vh] border border-gray-100 relative">
        <Loader loading={isLoading} />
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUserAdd className="text-red-600" size={24} />
            Add Customers
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-600 transition-colors"
          >
            <HiOutlineX size={24} />
          </button>
        </div>
        <FileUpload onFileData={handleFileData}>
          Please upload customers Excel file
        </FileUpload>
        <form onSubmit={handleSubmit}>
          {customers.map((customer, customerIndex) => {
            const states = customer.country
              ? State.getStatesOfCountry(customer.country)
              : [];
            const cities =
              customer.country && customer.state
                ? City.getCitiesOfState(customer.country, customer.state)
                : [];
            return (
              <div key={customerIndex} className="mb-3">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg text-red-700 font-semibold underline underline-offset-4">
                    Customer {customerIndex + 1}
                  </h3>
                  {customers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCustomerForm(customerIndex)}
                      className="text-red-600 hover:underline text-sm"
                    >
                      <HiOutlineTrash size={20} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Customer Name</label>
                    <input
                      type="text"
                      name="customerName"
                      value={customer.customerName}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      required
                      placeholder="Enter Customer Name"
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Alias Name</label>
                    <input
                      type="text"
                      name="aliasName"
                      value={customer.aliasName}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Alias Name"
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Nature Of Business</label>
                    <input
                      type="text"
                      name="natureOfBusiness"
                      value={customer.natureOfBusiness}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Nature Of Business"
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <label className={labelStyle}>Address</label>
                    <input
                      type="text"
                      name="address"
                      value={customer.address}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Address"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Country</label>
                    <select
                      name="country"
                      value={customer.country}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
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
                      value={customer.state}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      className={inputStyle}
                      disabled={!customer.country || !states.length}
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
                      value={customer.city}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      className={inputStyle}
                      disabled={
                        !customer.country || !customer.state || !cities.length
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
                      value={customer.postalCode}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Postal Code"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>GSTIN</label>
                    <input
                      type="text"
                      name="gstin"
                      value={customer.gstin}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter GSTIN"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Bank Name</label>
                    <input
                      type="text"
                      name="bankName"
                      value={customer.bankName}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Bank Name"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Branch</label>
                    <input
                      type="text"
                      name="branch"
                      value={customer.branch}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Branch"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>IFSC Code</label>
                    <input
                      type="text"
                      name="ifscCode"
                      value={customer.ifscCode}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter IFSC Code"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Agent Name</label>
                    <input
                      type="text"
                      name="agentName"
                      value={customer.agentName}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Agent Name"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Payment Terms</label>
                    <input
                      type="text"
                      name="paymentTerms"
                      value={customer.paymentTerms}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Payment Terms"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Lead Competitor</label>
                    <input
                      type="text"
                      name="leadCompetitor"
                      value={customer.leadCompetitor}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Lead Competitor"
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Transportation Time</label>
                    <input
                      type="text"
                      name="transportationTime"
                      value={customer.transportationTime}
                      onChange={(e) => handleCustomerChange(e, customerIndex)}
                      placeholder="Enter Transport Time"
                      className={inputStyle}
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-1 flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="madeToStock"
                        checked={customer.madeToStock || false}
                        onChange={(e) => handleCustomerChange(e, customerIndex)}
                        className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                      />
                      <span className={labelStyle + " mb-0"}>Made to Stock</span>
                    </label>
                  </div>
                </div>
                <ContactPersons
                  contacts={customer.contacts}
                  customerIndex={customerIndex}
                  handleContactChange={handleContactChange}
                  removeContact={removeContact}
                  addContact={addContact}
                  inputStyle={inputStyle}
                  labelStyle={labelStyle}
                />
                <DeliveryLocations
                  deliveryLocations={customer.deliveryLocations}
                  customerIndex={customerIndex}
                  handleDeliveryLocationChange={handleDeliveryLocationChange}
                  removeDeliveryLocation={removeDeliveryLocation}
                  addDeliveryLocation={addDeliveryLocation}
                  inputStyle={inputStyle}
                  labelStyle={labelStyle}
                />
                <ItemsModal
                  mappings={customer.mappings}
                  customerIndex={customerIndex}
                  handleMappingSelectChange={handleMappingSelectChange}
                  removeMapping={removeMapping}
                  addMapping={addMapping}
                  availableItems={availableItems}
                  inputStyle={inputStyle}
                  labelStyle={labelStyle}
                />
              </div>
            );
          })}
          <div className="flex justify-end gap-2 items-center">
            <button
              type="button"
              onClick={addCustomerForm}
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
              className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
            >
              Submit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddCustomerModal;

// import React, { useContext, useState } from "react";
// import { toast } from "react-toastify";
// import { HiOutlineTrash, HiOutlineX } from "react-icons/hi";
// import { FaPlus } from "react-icons/fa";
// import axios from "axios"; // Import axios
// import DeliveryLocations from "./DeliveryLocations";
// import ContactPersons from "./ContactPersons";
// import { Country, State, City } from "country-state-city";
// import { useTheme } from "../../../context/ThemeContext";

// // Initial States
// export const initialCustomerState = {
//   customerName: "",
//   aliasName: "",
//   natureOfBusiness: "",
//   address: "",
//   city: "",
//   state: "",
//   country: "",
//   postalCode: "",
//   gstin: "",
//   bankName: "",
//   branch: "",
//   ifscCode: "",
//   agentName: "",
//   paymentTerms: "",
//   leadCompetitor: "",
//   transportationTime: "",
//   status: "Active",
//   contacts: [],
//   deliveryLocations: [],
// };

// export const initialContact = {
//   contactPerson: "",
//   designation: "",
//   phone: "",
//   email: "",
// };

// export const initialDeliveryLocation = {
//   consigneeName: "",
//   consigneeAddress: "",
//   city: "",
//   state: "",
//   country: "",
//   pinCode: "",
//   gstinOfConsignee: "",
//   storeIncharge: "",
//   contactNo: "",
//   email: "",
// };

// function AddCustomerModal({ onClose, onSubmit }) {
//   const [customers, setCustomers] = useState([{ ...initialCustomerState }]);
//   const countries = Country.getAllCountries();
//   const { backendUrl } = useTheme();

//   // Customer field handlers
//   const handleCustomerChange = (e, customerIndex) => {
//     const { name, value } = e.target;
//     const updatedCustomers = customers.map((customer, index) =>
//       index === customerIndex ? { ...customer, [name]: value } : customer
//     );
//     if (name === "country") {
//       updatedCustomers[customerIndex].state = "";
//       updatedCustomers[customerIndex].city = "";
//     } else if (name === "state") {
//       updatedCustomers[customerIndex].city = "";
//     }
//     setCustomers(updatedCustomers);
//   };

//   // Contact handlers
//   const addContact = (customerIndex) => {
//     const updatedCustomers = customers.map((customer, index) => {
//       if (index === customerIndex) {
//         return {
//           ...customer,
//           contacts: [...customer.contacts, { ...initialContact }],
//         };
//       }
//       return customer;
//     });
//     setCustomers(updatedCustomers);
//   };

//   const handleContactChange = (e, customerIndex, contactIndex) => {
//     const { name, value } = e.target;
//     const updatedCustomers = customers.map((customer, index) => {
//       if (index === customerIndex) {
//         const updatedContacts = customer.contacts.map((contact, cIndex) =>
//           cIndex === contactIndex ? { ...contact, [name]: value } : contact
//         );
//         return { ...customer, contacts: updatedContacts };
//       }
//       return customer;
//     });
//     setCustomers(updatedCustomers);
//   };

//   const removeContact = (customerIndex, contactIndex) => {
//     const updatedCustomers = customers.map((customer, index) => {
//       if (index === customerIndex) {
//         const updatedContacts = customer.contacts.filter(
//           (_, cIndex) => cIndex !== contactIndex
//         );
//         return { ...customer, contacts: updatedContacts };
//       }
//       return customer;
//     });
//     setCustomers(updatedCustomers);
//   };

//   // Delivery Location handlers
//   const addDeliveryLocation = (customerIndex) => {
//     const updatedCustomers = customers.map((customer, index) => {
//       if (index === customerIndex) {
//         return {
//           ...customer,
//           deliveryLocations: [
//             ...customer.deliveryLocations,
//             { ...initialDeliveryLocation },
//           ],
//         };
//       }
//       return customer;
//     });
//     setCustomers(updatedCustomers);
//   };

//   const handleDeliveryLocationChange = (e, customerIndex, locationIndex) => {
//     const { name, value } = e.target;
//     const updatedCustomers = customers.map((customer, index) => {
//       if (index === customerIndex) {
//         const updatedLocations = customer.deliveryLocations.map(
//           (location, lIndex) =>
//             lIndex === locationIndex ? { ...location, [name]: value } : location
//         );
//         return { ...customer, deliveryLocations: updatedLocations };
//       }
//       return customer;
//     });
//     setCustomers(updatedCustomers);
//   };

//   const removeDeliveryLocation = (customerIndex, locationIndex) => {
//     const updatedCustomers = customers.map((customer, index) => {
//       if (index === customerIndex) {
//         const updatedLocations = customer.deliveryLocations.filter(
//           (_, lIndex) => lIndex !== locationIndex
//         );
//         return { ...customer, deliveryLocations: updatedLocations };
//       }
//       return customer;
//     });
//     setCustomers(updatedCustomers);
//   };

//   // Customer form handlers
//   const addCustomerForm = () => {
//     setCustomers([...customers, { ...initialCustomerState }]);
//   };

//   const removeCustomerForm = (customerIndex) => {
//     if (customers.length === 1) return;
//     setCustomers(customers.filter((_, index) => index !== customerIndex));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       const token = localStorage.getItem("token");
//       if (!token) {
//         throw new Error("No authentication token found");
//       }

//       // API call to submit customers
//       const response = await axios.post(
//         `${backendUrl}/api/customers`,
//         { customers }, // Payload with customers array
//         {
//           headers: {
//             Authorization: `Bearer ${token}`, // Include token in headers
//             "Content-Type": "application/json",
//           },
//         }
//       );

//       toast.success("Customers added successfully!");
//       onSubmit && onSubmit(customers); // Trigger onSubmit callback
//       onClose(); // Close the modal
//     } catch (error) {
//       console.error("Error adding customers:", error);
//       toast.error(
//         error.response?.data?.message ||
//           "Error adding customers. Please try again."
//       );
//     }
//   };

//   const labelStyle = "block text-xs text-gray-700 font-medium mb-1";
//   const inputStyle =
//     "w-full text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-red-500";

//   return (
//     <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
//       <div className="bg-white p-6 rounded-lg w-11/12 overflow-auto max-h-[90vh]">
//         <div className="flex justify-between items-center mb-4">
//           <h2 className="text-xl font-semibold">Add Customers</h2>
//           <button
//             onClick={onClose}
//             className="text-gray-600 hover:text-red-800"
//           >
//             <HiOutlineX size={24} />
//           </button>
//         </div>
//         <form onSubmit={handleSubmit}>
//           {customers.map((customer, customerIndex) => {
//             const states = customer.country
//               ? State.getStatesOfCountry(customer.country)
//               : [];
//             const cities =
//               customer.country && customer.state
//                 ? City.getCitiesOfState(customer.country, customer.state)
//                 : [];
//             return (
//               <div key={customerIndex} className="border p-4 rounded-md mb-6">
//                 <div className="flex justify-between items-center mb-2">
//                   <h3 className="text-lg text-red-700 font-semibold underline underline-offset-4">
//                     Customer {customerIndex + 1}
//                   </h3>
//                   {customers.length > 1 && (
//                     <button
//                       type="button"
//                       onClick={() => removeCustomerForm(customerIndex)}
//                       className="text-red-600 hover:underline text-sm"
//                     >
//                       <HiOutlineTrash size={20} />
//                     </button>
//                   )}
//                 </div>
//                 {/* Customer basic details */}
//                 <div className="grid grid-cols-1 sm:grid-cols-8 gap-2">
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Customer Name</label>
//                     <input
//                       type="text"
//                       name="customerName"
//                       value={customer.customerName}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       required
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Alias Name</label>
//                     <input
//                       type="text"
//                       name="aliasName"
//                       value={customer.aliasName}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-1">
//                     <label className={labelStyle}>Nature Of Business</label>
//                     <input
//                       type="text"
//                       name="natureOfBusiness"
//                       value={customer.natureOfBusiness}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="col-span-1 sm:col-span-2">
//                     <label className={labelStyle}>Address</label>

//                     <input
//                       type="text"
//                       name="address"
//                       value={customer.address}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Country</label>
//                     <select
//                       name="country"
//                       value={customer.country}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     >
//                       <option value="">Select Country</option>
//                       {countries.map((country) => (
//                         <option key={country.isoCode} value={country.isoCode}>
//                           {country.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>State</label>
//                     <select
//                       name="state"
//                       value={customer.state}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                       disabled={!customer.country || !states.length}
//                     >
//                       <option value="">Select State</option>
//                       {states.map((state) => (
//                         <option key={state.isoCode} value={state.isoCode}>
//                           {state.name}
//                         </option>
//                       ))}
//                     </select>
//                   </div>
//                   <div>
//                     <label className={labelStyle}>City</label>
//                     <select
//                       name="city"
//                       value={customer.city}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                       disabled={
//                         !customer.country || !customer.state || !cities.length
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
//                       value={customer.postalCode}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div className="">
//                     <label className={labelStyle}>GSTIN</label>
//                     <input
//                       type="text"
//                       name="gstin"
//                       value={customer.gstin}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Bank Name</label>
//                     <input
//                       type="text"
//                       name="bankName"
//                       value={customer.bankName}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Branch</label>
//                     <input
//                       type="text"
//                       name="branch"
//                       value={customer.branch}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>IFSC Code</label>
//                     <input
//                       type="text"
//                       name="ifscCode"
//                       value={customer.ifscCode}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Agent Name</label>
//                     <input
//                       type="text"
//                       name="agentName"
//                       value={customer.agentName}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Payment Terms</label>
//                     <input
//                       type="text"
//                       name="paymentTerms"
//                       value={customer.paymentTerms}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Lead Competitor</label>
//                     <input
//                       type="text"
//                       name="leadCompetitor"
//                       value={customer.leadCompetitor}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                   <div>
//                     <label className={labelStyle}>Transportation Time</label>
//                     <input
//                       type="text"
//                       name="transportationTime"
//                       value={customer.transportationTime}
//                       onChange={(e) => handleCustomerChange(e, customerIndex)}
//                       className={inputStyle}
//                     />
//                   </div>
//                 </div>
//                 {/* Contact Persons Component */}
//                 <ContactPersons
//                   contacts={customer.contacts}
//                   customerIndex={customerIndex}
//                   handleContactChange={handleContactChange}
//                   removeContact={removeContact}
//                   addContact={addContact}
//                   inputStyle={inputStyle}
//                   labelStyle={labelStyle}
//                 />
//                 {/* Delivery Locations Component */}
//                 <DeliveryLocations
//                   deliveryLocations={customer.deliveryLocations}
//                   customerIndex={customerIndex}
//                   handleDeliveryLocationChange={handleDeliveryLocationChange}
//                   removeDeliveryLocation={removeDeliveryLocation}
//                   addDeliveryLocation={addDeliveryLocation}
//                   inputStyle={inputStyle}
//                   labelStyle={labelStyle}
//                 />
//               </div>
//             );
//           })}
//           <div className="flex justify-end gap-2 items-center">
//             <button
//               type="button"
//               onClick={addCustomerForm}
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

// export default AddCustomerModal;
