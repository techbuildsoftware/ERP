import React, { useState } from "react";
import { ROLE_LABELS } from "../../utils/rolePermissions";

import { X, UserCog } from "lucide-react";

const selectableRoles = [
  "admin",
  "marketing",
  "purchase",
  "production",
  "inventory",
  "accounts",
];

const EditUserModal = ({ user, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({ ...user, pswd: "" });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...formData, _id: user._id });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-md border border-gray-100 relative">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <UserCog className="text-blue-600" size={20} />
            Edit User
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
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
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
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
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
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Role</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
              required
            >
              <option value="">Select Role</option>
              {Array.from(new Set([...selectableRoles, formData.role].filter(Boolean))).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role] || role}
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
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">Password</label>
            <input
              type="password"
              name="pswd"
              placeholder="Enter new password (optional)"
              value={formData.pswd}
              onChange={handleChange}
              className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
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
              className="px-4 py-1.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 shadow-sm text-xs transition-colors"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditUserModal;
