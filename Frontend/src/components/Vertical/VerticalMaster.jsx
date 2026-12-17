import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Search, Plus, Edit, Trash2, Filter, X, Layers } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import ConfirmDialog from "../Universal/ConfirmDialog";
import Loader from "../Universal/Loader";

function VerticalMaster() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [verticals, setVerticals] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVertical, setEditingVertical] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, vertical: null });
  const [formData, setFormData] = useState({
    verticalName: "",
    gstNumber: "",
    address: "",
    poSeriesPrefix: "PO/IS/",
    grnSeriesPrefix: "GRN-MEL-",
    status: "Active"
  });
  const { backendUrl } = useTheme();

  // Fetch verticals from API
  useEffect(() => {
    const fetchVerticals = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/verticals/all`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVerticals(response.data);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch verticals");
      } finally {
        setIsLoading(false);
      }
    };
    fetchVerticals();
  }, [backendUrl]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.verticalName.trim() || !formData.gstNumber.trim() || !formData.address.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      
      if (editingVertical) {
        // Update existing vertical
        await axios.put(`${backendUrl}/api/verticals/${editingVertical._id}`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success("Vertical updated successfully!");
      } else {
        // Create new vertical
        await axios.post(`${backendUrl}/api/verticals`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success("Vertical created successfully!");
      }

      // Refresh the list
      const response = await axios.get(`${backendUrl}/api/verticals/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVerticals(response.data);
      
      // Reset form and close modal
      setFormData({ verticalName: "", gstNumber: "", address: "", poSeriesPrefix: "PO/IS/", grnSeriesPrefix: "GRN-MEL-", status: "Active" });
      setEditingVertical(null);
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save vertical");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle edit
  const handleEdit = (vertical) => {
    setEditingVertical(vertical);
    setFormData({
      verticalName: vertical.verticalName,
      gstNumber: vertical.gstNumber,
      address: vertical.address,
      poSeriesPrefix: vertical.poSeriesPrefix || "PO/IS/",
      grnSeriesPrefix: vertical.grnSeriesPrefix || "GRN-MEL-",
      status: vertical.status
    });
    setIsModalOpen(true);
  };

  // Handle delete - open confirmation dialog
  const handleDelete = (vertical) => {
    setDeleteDialog({ isOpen: true, vertical });
  };

  // Confirm delete
  const confirmDelete = async () => {
    const vertical = deleteDialog.vertical;
    if (!vertical) return;

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/verticals/${vertical._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      toast.success("Vertical deleted successfully!");
      
      // Refresh the list
      const response = await axios.get(`${backendUrl}/api/verticals/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVerticals(response.data);
      
      // Close dialog
      setDeleteDialog({ isOpen: false, vertical: null });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete vertical");
    } finally {
      setIsLoading(false);
    }
  };

  // Close delete dialog
  const closeDeleteDialog = () => {
    setDeleteDialog({ isOpen: false, vertical: null });
  };

  // Handle add new
  const handleAddNew = () => {
    setEditingVertical(null);
    setFormData({ verticalName: "", gstNumber: "", address: "", poSeriesPrefix: "PO/IS/", grnSeriesPrefix: "GRN-MEL-", status: "Active" });
    setIsModalOpen(true);
  };

  // Filter verticals based on search term
  const filteredVerticals = verticals.filter(vertical =>
    vertical.verticalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vertical.gstNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vertical.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <RedTextBadge label="Vertical Master" />
          </h1>
          <FaFilter
            size={18}
            className="block lg:hidden cursor-pointer"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        <div
          className={`w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm transition-all duration-200 ${
            showFilters ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Vertical Name, GST Number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleAddNew}
              className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
            >
              <Plus size={16} /> Add Vertical
            </button>
          </div>
        </div>
      </div>

      <div
        className="overflow-x-auto overflow-y-auto bg-white shadow-lg rounded-md border border-gray-300 max-h-[calc(100vh-140px)] scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse text-xs">
          <thead className="bg-gray-200 text-nowrap text-xs text-left text-gray-800 sticky top-0 z-30">
            <tr>
              {[
                "#",
                "Vertical Name",
                "GST Number",
                "Address",
                "PO Series",
                "GRN Series",
                "Status",
                "Actions",
              ].map((header) => (
                <th key={header} className="p-2 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : !filteredVerticals || filteredVerticals.length === 0 ? (
              <TableNoData message="No verticals found." />
            ) : (
              filteredVerticals.map((vertical, index) => (
                <tr
                  key={vertical._id}
                  className="text-xs border-b divide-x divide-gray-200 text-gray-700 border-gray-200 hover:bg-red-50"
                >
                  <td className="px-2 py-1">{index + 1}</td>
                  <td className="px-2 py-1 font-medium">{vertical.verticalName}</td>
                  <td className="px-2 py-1">{vertical.gstNumber}</td>
                  <td className="px-2 py-1">{vertical.address}</td>
                  <td className="px-2 py-1">{vertical.poSeriesPrefix || "PO/IS/"}</td>
                  <td className="px-2 py-1">{vertical.grnSeriesPrefix || "GRN-MEL-"}</td>
                  <td className="px-2 py-1">
                    <span
                      className={`${
                        vertical.status === "Active"
                          ? "text-green-600"
                          : "text-red-600"
                      } font-medium`}
                    >
                      {vertical.status}
                    </span>
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleEdit(vertical)}
                        className="text-blue-600 hover:text-blue-700 transition text-xs"
                        title="Edit Vertical"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(vertical)}
                        className="text-red-600 hover:text-red-700 transition text-xs"
                        title="Delete Vertical"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal for Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-5 sm:p-6 rounded-xl shadow-2xl w-full max-w-md border border-gray-100 relative">
            <Loader loading={isLoading} />
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Layers className="text-blue-600" size={20} />
                {editingVertical ? "Edit Vertical" : "Add New Vertical"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-red-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Vertical Name *
                </label>
                <input
                  type="text"
                  name="verticalName"
                  value={formData.verticalName}
                  onChange={handleInputChange}
                  className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  GST Number *
                </label>
                <input
                  type="text"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleInputChange}
                  className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Address *
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  PO Series Prefix
                </label>
                <input
                  type="text"
                  name="poSeriesPrefix"
                  value={formData.poSeriesPrefix}
                  onChange={handleInputChange}
                  className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
                  placeholder="PO/IS/"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  GRN Series Prefix
                </label>
                <input
                  type="text"
                  name="grnSeriesPrefix"
                  value={formData.grnSeriesPrefix}
                  onChange={handleInputChange}
                  className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
                  placeholder="GRN-MEL-"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full px-2.5 py-1.5 h-[32px] bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none text-xs transition-all"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-1.5 bg-gray-100 text-gray-700 font-semibold rounded-md hover:bg-gray-200 text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-1.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 shadow-sm text-xs transition-colors disabled:opacity-50"
                >
                  {isLoading ? "Saving..." : editingVertical ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={closeDeleteDialog}
        onConfirm={confirmDelete}
        title="Delete Vertical"
        message={`Are you sure you want to delete "${deleteDialog.vertical?.verticalName}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        isLoading={isLoading}
        variant="delete"
      />

      <ToastContainer />
    </div>
  );
}

export default VerticalMaster;
