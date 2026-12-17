import { HiOutlineTrash } from "react-icons/hi";
import { Country, State, City } from "country-state-city";

function DeliveryLocations({
  deliveryLocations,
  customerIndex,
  handleDeliveryLocationChange,
  removeDeliveryLocation,
  addDeliveryLocation,
  inputStyle,
  labelStyle,
}) {
  const countries = Country.getAllCountries();

  return (
    <div className="mt-4">
      <h4 className="text-md font-semibold mb-2">Delivery Locations</h4>
      {deliveryLocations.map((location, locationIndex) => {
        const states = location.country
          ? State.getStatesOfCountry(location.country)
          : [];
        const cities = location.country && location.state
          ? City.getCitiesOfState(location.country, location.state)
          : [];
        return (
          <div
            key={locationIndex}
            className="border sm:border-0 p-2 sm:p-0 rounded mb-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(10,_1fr)_20px] gap-2">
              <div>
                <label className={`${labelStyle} sm:hidden`}>Consignee Name</label>
                <input
                  type="text"
                  name="consigneeName"
                  placeholder="Consignee Name"
                  value={location.consigneeName}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={`${labelStyle} sm:hidden`}>Consignee Address</label>
                <input
                  type="text"
                  name="consigneeAddress"
                  placeholder="Consignee Address"
                  value={location.consigneeAddress}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={`${labelStyle} sm:hidden`}>Country</label>
                <select
                  name="country"
                  value={location.country}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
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
                <label className={`${labelStyle} sm:hidden`}>State</label>
                <select
                  name="state"
                  value={location.state}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                  disabled={!location.country || !states.length}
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
                <label className={`${labelStyle} sm:hidden`}>City</label>
                <select
                  name="city"
                  value={location.city}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                  disabled={!location.country || !location.state || !cities.length}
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
                <label className={`${labelStyle} sm:hidden`}>Pin Code</label>
                <input
                  type="text"
                  name="pinCode"
                  placeholder="Pin Code"
                  value={location.pinCode}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={`${labelStyle} sm:hidden`}>GSTIN of Consignee</label>
                <input
                  type="text"
                  name="gstinOfConsignee"
                  placeholder="GSTIN of Consignee"
                  value={location.gstinOfConsignee}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={`${labelStyle} sm:hidden`}>Store Incharge</label>
                <input
                  type="text"
                  name="storeIncharge"
                  placeholder="Store Incharge"
                  value={location.storeIncharge}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={`${labelStyle} sm:hidden`}>Contact No</label>
                <input
                  type="text"
                  name="contactNo"
                  placeholder="Contact No"
                  value={location.contactNo}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className={`${labelStyle} sm:hidden`}>Email</label>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={location.email}
                  onChange={(e) =>
                    customerIndex !== undefined
                      ? handleDeliveryLocationChange(
                          e,
                          customerIndex,
                          locationIndex
                        )
                      : handleDeliveryLocationChange(e, locationIndex)
                  }
                  className={inputStyle}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  customerIndex !== undefined
                    ? removeDeliveryLocation(customerIndex, locationIndex)
                    : removeDeliveryLocation(locationIndex)
                }
                className="text-red-600 flex justify-center items-center hover:underline text-sm mt-1"
              >
                <HiOutlineTrash size={16} />
              </button>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => addDeliveryLocation(customerIndex)}
        className="mt-2 px-2 py-0.5 bg-green-600 text-white rounded hover:bg-green-700 text-xs flex items-center gap-1"
      >
        Add Delivery Location
      </button>
    </div>
  );
}

export default DeliveryLocations;