import React, { useEffect, useState, useRef } from "react";
import {
  HiPlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineX,
} from "react-icons/hi";
import { LuUserX, LuUserCheck } from "react-icons/lu";
import Swal from "sweetalert2";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AddUserModal from "./AddUserModal";
import EditUserModal from "./EditUserModal";
import { FaSearch, FaFilter } from "react-icons/fa"; // Added FaFilter import
import ReactPaginate from "react-paginate";
import { TableLoader } from "../Universal/TableLoader";
import RedTextBadge from "../Universal/RedTextBadge";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import { ROLE_LABELS } from "../../utils/rolePermissions";

const roleStyles = {
  admin: "text-red-600 bg-red-100",
  marketing: "text-blue-700 bg-blue-100",
  purchase: "text-emerald-700 bg-emerald-100",
  production: "text-orange-700 bg-orange-100",
  inventory: "text-violet-700 bg-violet-100",
  accounts: "text-amber-700 bg-amber-100",
};

const statusStyles = {
  active: "text-green-600 bg-green-100",
  blacklisted: "text-red-600 bg-red-100",
};

const Users = () => {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState("All");
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [usersPerPage] = useState(100);
  const [expandedRow, setExpandedRow] = useState(null);
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle
  const [loading, setLoading] = useState(false);
  const tableRef = useRef(null);
  const { backendUrl } = useTheme();

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${backendUrl}/api/users/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setUsers(response.data);
    } catch (err) {
      console.error("Error fetching users:", err);
      toast.error("Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to delete this user?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("token");
        await axios.delete(`${backendUrl}/api/users/delete-user/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setUsers(users.filter((user) => user._id !== id));
        toast.success("User has been deleted.");
      } catch (err) {
        console.error("Error deleting user:", err);
        toast.error("Failed to delete user.");
      }
    }
  };

  const handleDeactivate = async (id) => {
    const user = users.find(u => u._id === id);
    const newStatus = user.accountStatus === 'active' ? 'blacklisted' : 'active';
    const actionText = newStatus === 'blacklisted' ? 'blacklist' : 'activate';
    
    const result = await Swal.fire({
      title: `${actionText.charAt(0).toUpperCase() + actionText.slice(1)} this user?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `Yes, ${actionText}`,
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("token");
        await axios.put(`${backendUrl}/api/users/update-status`, {
          userId: id,
          accountStatus: newStatus
        }, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setUsers(
          users.map((user) =>
            user._id === id ? { ...user, accountStatus: newStatus } : user
          )
        );
        toast.success(`User has been ${actionText}ed.`);
      } catch (err) {
        console.error("Error updating user status:", err);
        toast.error(`Failed to ${actionText} user.`);
      }
    }
  };

  const handleAddUser = async (newUser) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${backendUrl}/api/users/register`, newUser, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      // Refresh the users list to get the updated data
      await fetchUsers();
      setIsAddUserModalOpen(false);
      toast.success("User added successfully!");
    } catch (err) {
      console.error("Error adding user:", err);
      toast.error(err.response?.data?.message || "Failed to add user.");
    }
  };

  const handleEditUser = async (updatedUser) => {
    try {
      const token = localStorage.getItem("token");
      const { _id, ...userData } = updatedUser;
      await axios.put(`${backendUrl}/api/users/edit-user/${_id}`, userData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      // Refresh the users list to get the updated data
      await fetchUsers();
      setIsEditUserModalOpen(false);
      setUserToEdit(null);
      toast.success("User updated successfully!");
    } catch (err) {
      console.error("Error updating user:", err);
      toast.error(err.response?.data?.message || "Failed to update user.");
    }
  };

  const handleFilterClick = (role) => {
    setFilterRole(role);
    setCurrentPage(0);
    setExpandedRow(null);
  };

  const handleRowClick = (id) => {
    // Only allow row expansion on mobile (sm breakpoint)
    if (window.innerWidth < 640) {
      setExpandedRow(expandedRow === id ? null : id);
    }
  };

  const filteredUsers = users
    .filter((user) =>
      Object.values(user)
        .join(" ")
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    )
    .filter((user) => filterRole === "All" || user.role === filterRole);

  const pageCount = Math.ceil(filteredUsers.length / usersPerPage);
  const currentPageUsers = filteredUsers.slice(
    currentPage * usersPerPage,
    (currentPage + 1) * usersPerPage
  );

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRow(null);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <RedTextBadge label="Team Members" />{" "}
            <span className="text-sm font-semibold text-gray-500">({users.length})</span>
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
            <FaSearch className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setExpandedRow(null);
              }}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center flex-wrap gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200">
              {[
                "All",
                "admin",
                "marketing",
                "purchase",
                "production",
                "inventory",
                "accounts",
              ].map(
                (role) => (
                  <button
                    key={role}
                    className={`px-3 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                      filterRole === role
                        ? "bg-red-600 text-white shadow-sm"
                        : "text-gray-600 hover:bg-gray-200"
                    }`}
                    onClick={() => handleFilterClick(role)}
                  >
                    {role === "All" ? "All" : ROLE_LABELS[role]}
                  </button>
                )
              )}
            </div>
            
            <button
              onClick={() => setIsAddUserModalOpen(true)}
              className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm whitespace-nowrap"
            >
              <HiPlus size={16} /> Add User
            </button>
          </div>
        </div>
      </div>

      <div
        className="overflow-x-auto overflow-y-auto bg-white shadow-lg rounded-lg border border-gray-300 max-h-[calc(100vh-140px)] scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
        ref={tableRef}
      >
        <table className="min-w-full table-auto border-collapse">
          <thead className="bg-gray-200 text-left text-gray-800 sticky top-0 z-30 text-xs">
            <tr>
              <th className="p-2 font-semibold">#</th>
              <th className="p-2 font-semibold">Name</th>
              <th className="p-2 font-semibold hidden sm:table-cell">Mobile</th>
              <th className="p-2 font-semibold hidden sm:table-cell">Email</th>
              <th className="p-2 font-semibold">Role</th>
              <th className="p-2 font-semibold hidden sm:table-cell">Username</th>
              <th className="p-2 font-semibold">Status</th>
              <th className="p-2 font-semibold text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white text-[13px]">
            {loading ? (
              <tr>
                <td colSpan="8" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : currentPageUsers.length > 0 ? (
              currentPageUsers.map((user, index) => (
                <React.Fragment key={user._id}>
                  <tr
                    className="border-b divide-x text-xs text-gray-800 text-nowrap overflow-auto divide-gray-200 border-gray-200 hover:bg-red-50 cursor-pointer sm:cursor-default"
                    onClick={() => handleRowClick(user._id)}
                  >
                    <td className="py-0.5 px-2">
                      {currentPage * usersPerPage + index + 1}
                    </td>
                    <td className="py-0.5 px-2">{user.name}</td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {user.mobileNo}
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {user.email}
                    </td>
                    <td className="py-0.5 px-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          roleStyles[user.role] || "text-gray-700 bg-gray-100"
                        }`}
                      >
                        {ROLE_LABELS[user.role] || user.role}
                      </span>
                    </td>
                    <td className="py-0.5 px-2 hidden sm:table-cell">
                      {user.username}
                    </td>
                    <td className="py-0.5 px-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          statusStyles[user.accountStatus] ||
                          "text-gray-600 bg-gray-100"
                        }`}
                      >
                        {user.accountStatus}
                      </span>
                    </td>
                    <td className="py-0.5 px-2 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setUserToEdit(user);
                          setIsEditUserModalOpen(true);
                        }}
                        className="text-blue-600 cursor-pointer hover:text-blue-800 mr-2"
                      >
                        <HiOutlinePencil size={16} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(user._id);
                        }}
                        className="text-red-600 cursor-pointer hover:text-red-800 mr-2"
                      >
                        <HiOutlineTrash size={16} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeactivate(user._id);
                        }}
                        className="text-orange-600 cursor-pointer hover:text-orange-800"
                      >
                        {user.accountStatus === "active" ? (
                          <LuUserCheck size={16} className="text-green-600" />
                        ) : (
                          <LuUserX size={16} className="text-red-600" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {expandedRow === user._id && (
                    <tr className="bg-gray-50 sm:hidden">
                      <td colSpan="8" className="p-2">
                        <div className="flex flex-col gap-1 text-xs text-gray-800">
                          <div>
                            <span className="font-semibold">Mobile:</span>{" "}
                            {user.mobileNo}
                          </div>
                          <div>
                            <span className="font-semibold">Email:</span>{" "}
                            {user.email}
                          </div>
                          <div>
                            <span className="font-semibold">Username:</span>{" "}
                            {user.username}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td
                  colSpan="8"
                  className="p-2 text-center text-gray-500 text-sm"
                >
                  No users found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row justify-between items-center">
        <div className="text-sm text-gray-700">
          Showing{" "}
          {filteredUsers.length === 0 ? 0 : currentPage * usersPerPage + 1} to{" "}
          {Math.min((currentPage + 1) * usersPerPage, filteredUsers.length)} of{" "}
          {filteredUsers.length} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          pageCount={pageCount}
          onPageChange={handlePageChange}
        
          marginPagesDisplayed={2}
          pageRangeDisplayed={5}

          containerClassName={"pagination flex flex-row items-center space-x-2 text-xs"}
          pageClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          previousClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          previousLinkClassName={"text-gray-700"}
          nextClassName={"px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200 transition-colors"}
          nextLinkClassName={"text-gray-700"}
          breakClassName={"px-3 py-1"}
          breakLinkClassName={"text-gray-700"}
          activeClassName={"bg-orange-600 text-white hover:bg-orange-700"}
          disabledClassName={"opacity-50 cursor-not-allowed"}
        />
      </div>

      {isAddUserModalOpen && (
        <AddUserModal
          onClose={() => setIsAddUserModalOpen(false)}
          onSubmit={handleAddUser}
        />
      )}
      {isEditUserModalOpen && userToEdit && (
        <EditUserModal
          user={userToEdit}
          onClose={() => {
            setIsEditUserModalOpen(false);
            setUserToEdit(null);
          }}
          onSubmit={handleEditUser}
        />
      )}

      <ToastContainer />
    </div>
  );
};

export default Users;
