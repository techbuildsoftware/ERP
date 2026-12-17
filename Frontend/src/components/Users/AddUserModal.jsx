import React, { useState } from "react";
import { ROLE_LABELS } from "../../utils/rolePermissions";

import { X, UserPlus } from "lucide-react";

const selectableRoles = [
  "admin",
  "marketing",
  "purchase",
  "production",
  "inventory",
  "accounts",
];

const AddUserModal = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: "",
    mobileNo: "",
    email: "",
    role: "",
    username: "",
    pswd: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-md border border-gray-100 relative">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <UserPlus className="text-red-600" size={20} />
            Add New User
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter full name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Mobile</label>
            <input
              type="text"
              name="mobileNo"
              placeholder="Enter mobile number"
              value={formData.mobileNo}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Email</label>
            <input
              type="email"
              name="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Role</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              required
            >
              <option value="">Select Role</option>
              {selectableRoles.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Username</label>
            <input
              type="text"
              name="username"
              placeholder="Choose a username"
              value={formData.username}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Password</label>
            <input
              type="password"
              name="pswd"
              placeholder="Create a password"
              value={formData.pswd}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-red-500 focus:border-red-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-gray-100 text-gray-700 font-semibold rounded-md hover:bg-gray-200 text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700 shadow-sm text-xs transition-colors"
            >
              Add User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddUserModal;
