import { HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { formatDateWithTime } from "../Universal/formatDate";

// Subcomponent to display customer contact persons
export function CustomerContactDetails({ customer }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold mb-2 underline underline-offset-4">
        Contact Persons
      </h3>
      <div className="overflow-x-auto rounded-md border border-gray-300 shadow-sm">
        <table className="min-w-full table-auto border-collapse text-xs">
          <thead className="bg-gray-300">
            <tr className="text-left">
              <th className="p-1 font-semibold">S. No.</th>
              <th className="p-1 font-semibold">Contact Person</th>
              <th className="p-1 font-semibold">Designation</th>
              <th className="p-1 font-semibold">Phone</th>
              <th className="p-1 font-semibold">Email</th>
              <th className="p-1 font-semibold">Status</th>
              <th className="p-1 font-semibold">Created At</th>
              <th className="p-1 font-semibold">Updated At</th>
              <th className="p-1 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customer.contacts && customer.contacts.length > 0 ? (
              customer.contacts.map((contact, idx) => (
                <tr
                  key={contact._id}
                  className="border-b border-gray-200 divide-x divide-gray-200"
                >
                  <td className="p-1">{idx + 1}</td>
                  <td className="p-1">{contact.contactPerson}</td>
                  <td className="p-1">{contact.designation}</td>
                  <td className="p-1">{contact.phone}</td>
                  <td className="p-1">{contact.email}</td>
                  <td className="p-1">{contact.status}</td>
                  <td className="p-1">
                    {new Date(contact.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-1">
                    {new Date(contact.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="p-1">
                    <button className="text-green-600 text-xs mr-1">
                      <HiOutlinePencil size={16} />
                    </button>
                    <button className="text-red-600 text-xs">
                      <HiOutlineTrash size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="p-2 text-center">
                  No contact persons found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Subcomponent to display customer delivery locations
export function CustomerDeliveryLocations({ customer }) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-2 underline underline-offset-4">
        Delivery Locations
      </h3>
      <div className="overflow-x-auto border border-gray-300 rounded-md shadow-sm">
        <table className="min-w-full table-auto border-collapse text-xs">
          <thead className="bg-gray-300">
            <tr>
              <th className="p-1 font-semibold">S. No.</th>
              <th className="p-1 font-semibold">Consignee Name</th>
              <th className="p-1 font-semibold">Consignee Address</th>
              <th className="p-1 font-semibold">City</th>
              <th className="p-1 font-semibold">State</th>
              <th className="p-1 font-semibold">Country</th>
              <th className="p-1 font-semibold">Pin Code</th>
              <th className="p-1 font-semibold">GSTIN of Consignee</th>
              <th className="p-1 font-semibold">Store Incharge</th>
              <th className="p-1 font-semibold">Contact No</th>
              <th className="p-1 font-semibold">Email</th>
              <th className="p-1 font-semibold">Status</th>
              <th className="p-1 font-semibold">Created At</th>
              <th className="p-1 font-semibold">Updated At</th>
              <th className="p-1 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customer.deliveryLocations &&
            customer.deliveryLocations.length > 0 ? (
              customer.deliveryLocations.map((location, idx) => (
                <tr
                  key={location._id}
                  className="border-b border-gray-200 divide-x divide-gray-200"
                >
                  <td className="p-1">{idx + 1}</td>
                  <td className="p-1">{location.consigneeName}</td>
                  <td className="p-1">{location.consigneeAddress}</td>
                  <td className="p-1">{location.city}</td>
                  <td className="p-1">{location.state}</td>
                  <td className="p-1">{location.country}</td>
                  <td className="p-1">{location.pinCode}</td>
                  <td className="p-1">{location.gstinOfConsignee}</td>
                  <td className="p-1">{location.storeIncharge}</td>
                  <td className="p-1">{location.contactNo}</td>
                  <td className="p-1">{location.email}</td>
                  <td className="p-1">{location.status}</td>
                  <td className="p-1">
                    {new Date(location.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-1">
                    {new Date(location.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="p-1">
                    <button className="text-green-600 text-xs mr-1">
                      <HiOutlinePencil size={16} />
                    </button>
                    <button className="text-red-600 text-xs">
                      <HiOutlineTrash size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={15} className="p-2 text-center">
                  No delivery locations found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Subcomponent to display additional customer details in expanded section
export function CustomerExpandedDetails({ customer }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold mb-2 underline underline-offset-4">
        Additional Customer Details
      </h3>
      <div className="overflow-x-auto border border-gray-300 rounded-md shadow-sm">
        <table className="min-w-full table-auto border-collapse text-xs">
          <tbody>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Bank Name</td>
              <td className="p-1">{customer.bankName}</td>
              <td className="p-1 font-medium">Branch</td>
              <td className="p-1">{customer.branch}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">IFSC Code</td>
              <td className="p-1">{customer.ifscCode}</td>
              <td className="p-1 font-medium">Agent Name</td>
              <td className="p-1">{customer.agentName}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Payment Terms</td>
              <td className="p-1">{customer.paymentTerms}</td>
              <td className="p-1 font-medium">Total PO Value</td>
              <td className="p-1">{customer.totalPOValue}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Lead Competitor</td>
              <td className="p-1">{customer.leadCompetitor}</td>
              <td className="p-1 font-medium">Transportation Time</td>
              <td className="p-1">{customer.transportationTime}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Created At</td>
              <td className="p-1">
                {new Date(customer.createdAt).toLocaleDateString()}
              </td>
              <td className="p-1 font-medium">Updated At</td>
              <td className="p-1">
                {new Date(customer.updatedAt).toLocaleDateString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Subcomponent to display customer items mapping
export function CustomerItemsMapping({ customer }) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-2 underline underline-offset-4">
        Items Mapping
      </h3>
      <div className="overflow-x-auto border border-gray-300 rounded-md shadow-sm">
        <table className="min-w-full table-auto text-left border-collapse text-xs">
          <thead className="bg-gray-300">
            <tr>
              <th className="p-1 font-normal">S. No.</th>
              <th className="p-1 font-normal">SKU Code</th>
              <th className="p-1 font-normal">Item Name</th>
              <th className="p-1 font-normal">Description</th>
              <th className="p-1 font-normal">HSN/SAC</th>
              <th className="p-1 font-normal">Location</th>
            </tr>
          </thead>
          <tbody>
            {customer.mappings && customer.mappings.length > 0 ? (
              customer.mappings.map((mapping, idx) => (
                <tr
                  key={mapping._id || idx}
                  className="border-b border-gray-200 divide-x divide-gray-200"
                >
                  <td className="p-1">{idx + 1}</td>
                  <td className="p-1">{mapping.item?.sku || "-"}</td>
                  <td className="p-1">{mapping.item?.label || "-"}</td>
                  <td className="p-1">{mapping.item?.description || "-"}</td>
                  <td className="p-1">{mapping.item?.hsnSac || "-"}</td>
                  <td className="p-1">{mapping.item?.location || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="p-2 text-center">
                  No items mapping found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}