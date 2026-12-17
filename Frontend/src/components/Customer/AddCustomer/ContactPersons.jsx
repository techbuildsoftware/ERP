import { HiOutlineTrash } from "react-icons/hi";

function ContactPersons({
  contacts,
  customerIndex,
  handleContactChange,
  removeContact,
  addContact,
  inputStyle,
  labelStyle,
}) {
  return (
    <div className="mt-4">
      <h4 className="text-md font-semibold mb-2">Contact Persons</h4>
      {contacts.map((contact, contactIndex) => (
        <div
          key={contactIndex}
          className="border sm:border-0 p-2 sm:p-0 rounded mb-2"
        >
          <div className="grid grid-cols-1 sm:grid-cols-[repeat(4,_1fr)_20px] gap-2">
            <div>
              <label className={`${labelStyle} sm:hidden`}>Contact Person</label>
              <input
                type="text"
                name="contactPerson"
                placeholder="Contact Person"
                value={contact.contactPerson}
                onChange={(e) =>
                  customerIndex !== undefined
                    ? handleContactChange(e, customerIndex, contactIndex)
                    : handleContactChange(e, contactIndex)
                }
                className={inputStyle}
              />
            </div>
            <div>
              <label className={`${labelStyle} sm:hidden`}>Designation</label>
              <input
                type="text"
                name="designation"
                placeholder="Designation"
                value={contact.designation}
                onChange={(e) =>
                  customerIndex !== undefined
                    ? handleContactChange(e, customerIndex, contactIndex)
                    : handleContactChange(e, contactIndex)
                }
                className={inputStyle}
              />
            </div>
            <div>
              <label className={`${labelStyle} sm:hidden`}>Phone</label>
              <input
                type="text"
                name="phone"
                placeholder="Phone"
                value={contact.phone}
                onChange={(e) =>
                  customerIndex !== undefined
                    ? handleContactChange(e, customerIndex, contactIndex)
                    : handleContactChange(e, contactIndex)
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
                value={contact.email}
                onChange={(e) =>
                  customerIndex !== undefined
                    ? handleContactChange(e, customerIndex, contactIndex)
                    : handleContactChange(e, contactIndex)
                }
                className={inputStyle}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                customerIndex !== undefined
                  ? removeContact(customerIndex, contactIndex)
                  : removeContact(contactIndex)
              }
              className="text-red-600 flex justify-center items-center hover:underline text-sm mt-1"
            >
              <HiOutlineTrash size={16} />
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          customerIndex !== undefined ? addContact(customerIndex) : addContact()
        }
        className="mt-2 px-2 py-0.5 bg-green-600 text-white rounded hover:bg-green-700 text-xs flex items-center gap-1"
      >
        Add Contact
      </button>
    </div>
  );
}

export default ContactPersons;