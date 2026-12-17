import { HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { formatDateWithTime } from "../Universal/formatDate";

export function VendorNestedDetails({ vendor }) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-2 underline underline-offset-4">
        Contact Persons
      </h3>
      <div className="overflow-x-auto rounded-md border border-gray-300 shadow-sm">
        <table className="min-w-full table-auto border-collapse text-xs">
          <thead className="bg-gray-300">
            <tr className="text-xs text-left">
              <th className="p-1 font-normal ">S. No.</th>
              <th className="p-1 font-normal ">Created At</th>
              <th className="p-1 font-normal ">Updated At</th>
              <th className="p-1 font-normal ">Contact Person</th>
              <th className="p-1 font-normal ">Designation</th>
              <th className="p-1 font-normal ">Phone</th>
              <th className="p-1 font-normal ">Email</th>
              <th className="p-1 font-normal ">Information</th>
              <th className="p-1 font-normal ">Active Status</th>
              {/* <th className="p-1 font-normal ">Actions</th> */}
            </tr>
          </thead>
          <tbody>
            {vendor.contacts && vendor.contacts.length > 0 ? (
              vendor.contacts.map((contact, idx) => (
                <tr
                  key={contact._id}
                  className="border-b border-gray-200 divide-x divide-gray-200"
                >
                  <td className="p-1 ">{idx + 1}</td>
                  <td className="p-1 ">
                    {formatDateWithTime(contact.createdAt)}
                  </td>
                  <td className="p-1 ">
                    {formatDateWithTime(contact.updatedAt)}
                  </td>
                  <td className="p-1 ">{contact.contactPerson}</td>
                  <td className="p-1 ">{contact.designation}</td>
                  <td className="p-1 ">{contact.phone}</td>
                  <td className="p-1 ">{contact.email}</td>
                  <td className="p-1 ">{contact.information}</td>
                  <td className="p-1 ">{contact.status}</td>
                  {/* <td className="p-1 ">
                    <button className="text-green-600 text-xs mr-1">
                      <HiOutlinePencil size={16} />
                    </button>
                    <button className="text-red-600 text-xs">
                      <HiOutlineTrash size={16} />
                    </button>
                  </td> */}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="p-2 text-center">
                  No contact persons found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h3 className="text-sm font-semibold mt-4 mb-2 underline underline-offset-4">
        Raw Materials
      </h3>
      <div className="overflow-x-auto border border-gray-300 rounded-md shadow-sm">
        <table className="min-w-full table-auto text-left border-collapse text-xs">
          <thead className="bg-gray-300">
            <tr>
              <th className="p-1 font-normal ">S. No.</th>
              <th className="p-1 font-normal ">Created At</th>
              <th className="p-1 font-normal ">Updated At</th>
              <th className="p-1 font-normal ">SKU Code</th>
              <th className="p-1 font-normal ">Item Name</th>
              <th className="p-1 font-normal ">Description</th>
              <th className="p-1 font-normal ">HSN Code</th>
              <th className="p-1 font-normal ">Type</th>
              <th className="p-1 font-normal ">UOM</th>
              <th className="p-1 font-normal ">Lead Time</th>
              <th className="p-1 font-normal ">MOQ Qty</th>
              <th className="p-1 font-normal "> UOM</th>
              <th className="p-1 font-normal "> Rate</th>
              <th className="p-1 font-normal ">Pref. Index</th>
              <th className="p-1 font-normal "> Status</th>
              {/* <th className="p-1 font-normal ">Actions</th> */}
            </tr>
          </thead>
          <tbody>
            {vendor.mappings && vendor.mappings.length > 0 ? (
              vendor.mappings.map((item, idx) => (
                <tr
                  key={item._id}
                  className="border-b border-gray-200 divide-x divide-gray-200"
                >
                  <td className="p-1 ">{idx + 1}</td>
                  <td className="p-1 ">{formatDateWithTime(item.createdAt)}</td>
                  <td className="p-1 ">{formatDateWithTime(item.updatedAt)}</td>
                  <td className="p-1 ">{item.item?.sku || "-"}</td>
                  <td className="p-1 ">
                    {item.item && item.item.label ? item.item.label : "-"}
                  </td>
                  <td className="p-1 ">{item?.item?.description || "-"}</td>
                  <td className="p-1 ">{item.item?.hsnSac || "-"}</td>
                  <td className="p-1 ">{item.item?.type || "-"}</td>
                  <td className="p-1 ">{item.item?.uom || "-"}</td>
                  <td className="p-1 ">{item.leadTime || "-"}</td>
                  <td className="p-1 ">{item.moqQty || "-"}</td>
                  <td className="p-1 ">{item.moqUom || "-"}</td>
                  <td className="p-1 ">{item.rate || "-"}</td>
                  <td className="p-1 ">{item.preferenceIndex || "-"}</td>
                  <td className="p-1 ">{item.status || "-"}</td>
                  {/* <td className="p-1 ">
                    <button className="text-green-600 text-xs mr-1">
                      <HiOutlinePencil size={16} />
                    </button>
                    <button className="text-red-600 text-xs">
                      <HiOutlineTrash size={16} />
                    </button>
                  </td> */}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={15} className="p-2 text-center">
                  No raw materials found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VendorExpandedDetails({ vendor }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold mb-2 underline underline-offset-4">
        Additional Vendor Details
      </h3>
      <div className="overflow-x-auto border border-gray-300 rounded-md shadow-sm">
        <table className="min-w-full table-auto border-collapse text-xs">
          <tbody>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Factory/Store Address</td>
              <td className="p-1 ">{vendor.factoryAddress}</td>
              <td className="p-1 font-medium ">Factory City</td>
              <td className="p-1">{vendor.factoryCity}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Factory State</td>
              <td className="p-1">{vendor.factoryState}</td>
              <td className="p-1 font-medium">Factory Postal Code</td>
              <td className="p-1">{vendor.factoryPostalCode}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Bank Name</td>
              <td className="p-1">{vendor.bankName}</td>
              <td className="p-1 font-medium">Branch</td>
              <td className="p-1">{vendor.branch}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Account No.</td>
              <td className="p-1">{vendor.accountNo}</td>
              <td className="p-1 font-medium">IFSC Code</td>
              <td className="p-1">{vendor.ifscCode}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Price Terms</td>
              <td className="p-1">{vendor.priceTerms}</td>
              <td className="p-1 font-medium">Payment Terms</td>
              <td className="p-1">{vendor.paymentTerms}</td>
            </tr>
            <tr className="border-b border-gray-200 divide-x divide-gray-200">
              <td className="p-1 font-medium">Created At</td>
              <td className="p-1">
                {new Date(vendor.createdAt).toLocaleDateString()}
              </td>
              <td className="p-1 font-medium">Updated At</td>
              <td className="p-1">
                {new Date(vendor.updatedAt).toLocaleDateString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
