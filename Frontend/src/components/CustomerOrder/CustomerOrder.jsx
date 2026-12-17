import React, { useState, useMemo, useEffect } from "react";  
import ReactPaginate from "react-paginate";
import {
  HiArrowCircleDown,
  HiOutlinePencil,
  HiOutlineTrash,
  HiPlus,
} from "react-icons/hi";
import { FaFilePdf, FaSearch } from "react-icons/fa";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import AddCustomerOrderModal from "./AddCustomerOrder";
import SFGNestedDetails from "../SFG/SFGNestedDetails";
import TrimText from "../Universal/TrimText";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import formatPOType from "../Universal/formatPOType";
import AddCustomerOrder from "./AddCustomerOrder";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import ReleaseOrderModal from "./ReleaseOrderModal";
import { TableLoader, TableError, TableNoData } from "../Universal/TableLoader";
import { canAccessRoute } from "../../utils/rolePermissions";
import StatCard from "../Universal/StatCard";
import { ShoppingCart, FileText, RefreshCw, Layers, IndianRupee } from "lucide-react";

function CustomerOrder() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [expandedRows, setExpandedRows] = useState({});
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editPurchaseOrder, setEditPurchaseOrder] = useState({});
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [expandedRow, setExpandedRow] = useState({});
  const [error, setError] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null); // Track which PO is being loaded for edit
  const itemsPerPage = 30; // Reduced for better testing
  const { backendUrl } = useTheme();
  const [showFilters, setShowFilters] = useState(false); // Toggle for mobile filters
  const [activeTab, setActiveTab] = useState("all"); // Tab state: "all" or "rc-po-report"
  const [rcPoData, setRcPoData] = useState([]);
  const [rcPoExpandedRows, setRcPoExpandedRows] = useState({});
  const [loadingRcPo, setLoadingRcPo] = useState(false);
  const [rcPoTotalCount, setRcPoTotalCount] = useState(0);
  const [rcPoCurrentPage, setRcPoCurrentPage] = useState(0);
  const [rcPoSearchQuery, setRcPoSearchQuery] = useState("");
  const [isRoModalOpen, setIsRoModalOpen] = useState(false);
  const [editingReleaseOrder, setEditingReleaseOrder] = useState(null);
  const [editingReleaseOrderPOId, setEditingReleaseOrderPOId] = useState(null);
  const [availableItems, setAvailableItems] = useState([]);
  const [isUpdatingReleaseOrder, setIsUpdatingReleaseOrder] = useState(false);

  const token = localStorage.getItem("token");
  const backendOrigin = backendUrl.replace(/\/api\/?$/, "");

  const [overallStats, setOverallStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`${backendUrl}/api/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setOverallStats(res.data);
      } catch (err) {
        console.error("Failed to fetch overall stats:", err);
      }
    };
    if (token) fetchStats();
  }, [backendUrl, token]);

  // Fetch purchase orders (server-side pagination + search)
  const fetchPurchaseOrders = async (page = 1, limit = itemsPerPage, search = searchQuery) => {
    try {
      if (!token) {
        throw new Error("No authentication token found");
      }
      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page,
          limit,
          searchQuery: search,
        },
      };
      const poResponse = await axios.get(`${backendUrl}/api/purchaseOrders`, config);
      console.log("Fetched paginated purchase orders:", poResponse.data);
      setPurchaseOrders(poResponse.data.data || []);
      setTotalCount(poResponse.data.total || 0);
      setError(null);
    } catch (error) {
      console.error("Error fetching purchase orders:", error);
      toast.error(`Failed to fetch purchase orders: ${error.message}`);
      setPurchaseOrders([]);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "all") {
      fetchPurchaseOrders();
    } else if (activeTab === "rc-po-report") {
      fetchRCPOReport(rcPoCurrentPage + 1, itemsPerPage, rcPoSearchQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendUrl, activeTab, rcPoCurrentPage, rcPoSearchQuery]);

  // Fetch available items for ReleaseOrderModal
  useEffect(() => {
    const fetchAvailableItems = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/items`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.data.success) {
          setAvailableItems(response.data.data || []);
        }
      } catch (error) {
        console.error("Error fetching available items:", error);
      }
    };
    fetchAvailableItems();
  }, [backendUrl]);

  // Fetch RC-PO Report data with pagination
  const fetchRCPOReport = async (page = 1, limit = itemsPerPage, search = rcPoSearchQuery) => {
    setLoadingRcPo(true);
    try {
      if (!token) {
        throw new Error("No authentication token found");
      }
      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page,
          limit,
          searchQuery: search,
        },
      };
      const response = await axios.get(`${backendUrl}/api/purchaseOrders/rc-po-report`, config);
      
      setRcPoData(response.data.data || []);
      setRcPoTotalCount(response.data.total || 0);
      setError(null);
    } catch (error) {
      console.error("Error fetching RC-PO report:", error);
      toast.error(`Failed to fetch RC-PO report: ${error.message}`);
      setRcPoData([]);
      setRcPoTotalCount(0);
      setError(error.message);
    } finally {
      setLoadingRcPo(false);
    }
  };

  // Toggle RC-PO row expansion
  const toggleRcPoRowExpansion = (id) => {
    setRcPoExpandedRows((prev) => ({
      ...Object.keys(prev).reduce(
        (acc, key) => ({
          ...acc,
          [key]: false,
        }),
        {}
      ),
      [id]: !prev[id],
    }));
  };

  // Handle RC-PO page change
  const handleRcPoPageChange = ({ selected }) => {
    setRcPoCurrentPage(selected);
  };

  // Handle RC-PO search change
  const handleRcPoSearchChange = (e) => {
    const q = e.target.value;
    setRcPoSearchQuery(q);
    setRcPoCurrentPage(0);
    fetchRCPOReport(1, itemsPerPage, q);
  };

  // Handle page change (prev/next or page number)
  const changePage = (newPage) => {
    if (newPage < 0) return;
    const maxPage = Math.max(0, Math.ceil(totalCount / itemsPerPage) - 1);
    if (newPage > maxPage) return;
    setCurrentPage(newPage);
    fetchPurchaseOrders(newPage + 1, itemsPerPage, searchQuery);
  };

  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    // Trigger server-side search from first page
    fetchPurchaseOrders(1, itemsPerPage, q);
    setCurrentPage(0);
  };

  // Handle successful form submission
  const handleFormSubmit = () => {
    // Refresh current page or tab
    if (activeTab === "all") {
      fetchPurchaseOrders(currentPage + 1, itemsPerPage, searchQuery);
    } else if (activeTab === "rc-po-report") {
      fetchRCPOReport(rcPoCurrentPage + 1, itemsPerPage, rcPoSearchQuery);
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    if (
      window.confirm("Are you sure you want to delete this purchase order?")
    ) {
      try {
        await axios.delete(`${backendUrl}/api/purchaseOrders/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        toast.success("Purchase Order deleted successfully!");
        handleFormSubmit();
      } catch (error) {
        console.error("Error deleting purchase order:", error);
        toast.error("Failed to delete purchase order.");
      }
    }
  };

  // We rely on server-side filtering/pagination.
  // purchaseOrders contains the current page's items and totalCount has the total matching rows.
  const pageCount = Math.ceil(totalCount / itemsPerPage);

  const handlePageChange = ({ selected }) => {
    // ReactPaginate gives 0-based selected index; changePage expects 0-based as well
    changePage(selected);
  };


  // Toggle row expansion for additional details (fetch full PO on expand)
  const toggleRowExpansion = async (id) => {
    // Collapse others and toggle this id
    setExpandedRows((prev) => ({
      ...Object.keys(prev).reduce(
        (acc, key) => ({
          ...acc,
          [key]: false,
        }),
        {}
      ),
      [id]: !prev[id],
    }));

    // If expanding and we don't have full details in state, fetch full PO
    if (!expandedRows[id] && id) {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`${backendUrl}/api/purchaseOrders/${id}/full`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Replace the summary item in purchaseOrders with the full payload
        setPurchaseOrders((prev) => prev.map((p) => (p._id === id ? response.data : p)));
      } catch (err) {
        console.error('Error fetching full PO:', err);
      }
    }
  };

  const userRole = localStorage.getItem("role");
  const canEditCustomerOrder = canAccessRoute(
    userRole,
    "/customer-order",
    "edit",
  );
  const canDeleteCustomerOrder = canAccessRoute(
    userRole,
    "/customer-order",
    "delete",
  );

  // Check if order was created today
  const isCreatedToday = (createdAt) => {
    if (!createdAt) return false;
    const today = new Date();
    const createdDate = new Date(createdAt);
    return (
      today.getFullYear() === createdDate.getFullYear() &&
      today.getMonth() === createdDate.getMonth() &&
      today.getDate() === createdDate.getDate()
    );
  };

  const openEditModal = async (po) => {
    try {
      // Set loading state for this specific PO
      setLoadingEditId(po._id);
      
      // Show loading toast
      toast.info('Loading purchase order details...', { autoClose: 2000 });
      
      // Fetch full purchase order details for editing
      const token = localStorage.getItem('token');
      const response = await axios.get(`${backendUrl}/api/purchaseOrders/${po._id}/full`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEditPurchaseOrder(response.data);
      setIsEditModalOpen(true);
    } catch (error) {
      console.error('Error fetching full PO for edit:', error);
      toast.error('Failed to load purchase order details for editing');
    } finally {
      // Clear loading state
      setLoadingEditId(null);
    }
  };

  // Toggle expandable row for nested details
  const toggleExpandedRow = (rowKey) => {
    setExpandedRow((prev) => ({
      ...prev,
      [rowKey]: !prev[rowKey],
    }));
  };

  // Handle edit release order
  const handleEditReleaseOrder = (releaseOrder, poId) => {
    setEditingReleaseOrder(releaseOrder);
    setEditingReleaseOrderPOId(poId);
    setIsRoModalOpen(true);
  };

  // Handle add new release order
  const handleAddReleaseOrder = (poId) => {
    setEditingReleaseOrder(null);
    setEditingReleaseOrderPOId(poId);
    setIsRoModalOpen(true);
  };

  // Handle delete release order
  const handleDeleteReleaseOrder = async (roId, poId) => {
    if (!window.confirm("Are you sure you want to delete this release order?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${backendUrl}/api/purchaseOrders/${poId}/releaseOrders/${roId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      toast.success("Release Order deleted successfully!");
      // Refresh the current page data
      if (activeTab === "all") {
        fetchPurchaseOrders(currentPage + 1, itemsPerPage, searchQuery);
      } else if (activeTab === "rc-po-report") {
        fetchRCPOReport(rcPoCurrentPage + 1, itemsPerPage, rcPoSearchQuery);
      }
    } catch (error) {
      console.error("Error deleting release order:", error);
      toast.error("Failed to delete release order.");
    }
  };

  // Handle release order modal submit
  const handleReleaseOrderSubmit = async (roData) => {
    setIsUpdatingReleaseOrder(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      
      // Prepare release order data
      const releaseOrderPayload = {
        roNo: roData.roNo,
        roCopy: roData.roCopy || [],
        items: roData.items.map((item) => ({
          itemId: item.item?._id || item.item,
          ratePerUnit: item.ratePerUnit || "",
          salesCategory: item.salesCategory || "LT",
          scheduleQty: item.scheduleQty || "",
          fAndIPerUnit: item.fAndIPerUnit || "",
          gstPerUnit: item.gstPerUnit || "",
          lastDeliveryDate: item.lastDeliveryDate || "",
          batchQtyTotal: item.batchQtyTotal || "",
        })),
      };

      formData.append("releaseOrder", JSON.stringify(releaseOrderPayload));

      // Add files if any
      if (roData.roCopy && Array.isArray(roData.roCopy)) {
        roData.roCopy.forEach((file, index) => {
          if (file instanceof File) {
            formData.append(`releaseOrder[roCopy]`, file);
          }
        });
      }

      let response;
      if (roData.isEditing && editingReleaseOrderPOId) {
        // Update existing release order
        response = await axios.put(
          `${backendUrl}/api/purchaseOrders/${editingReleaseOrderPOId}/releaseOrders/${roData.existingROId}`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
      } else if (!roData.isEditing && editingReleaseOrderPOId) {
        // Add new release order
        response = await axios.post(
          `${backendUrl}/api/purchaseOrders/${editingReleaseOrderPOId}/releaseOrders`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
      } else {
        toast.error("Purchase Order ID is missing");
        setIsUpdatingReleaseOrder(false);
        return;
      }

      toast.success(roData.isEditing ? "Release Order updated successfully!" : "Release Order created successfully!");
      
      // Only close modal and reset state on successful update
      setIsRoModalOpen(false);
      setEditingReleaseOrder(null);
      setEditingReleaseOrderPOId(null);
      setIsUpdatingReleaseOrder(false);
      
      // Refresh the current page data
      if (activeTab === "all") {
        fetchPurchaseOrders(currentPage + 1, itemsPerPage, searchQuery);
      } else if (activeTab === "rc-po-report") {
        fetchRCPOReport(rcPoCurrentPage + 1, itemsPerPage, rcPoSearchQuery);
      }
    } catch (error) {
      console.error("Error saving release order:", error);
      toast.error(`Failed to ${roData.isEditing ? "update" : "create"} release order.`);
      setIsUpdatingReleaseOrder(false);
    }
  };

  // Render multiple file links with PDF icons
  const normalizeFileUrl = (link) => {
    if (!link || typeof link !== "string") return "";
    if (/^https?:\/\//i.test(link) || /^blob:/i.test(link)) return link;
    if (link.startsWith("/")) return `${backendOrigin}${link}`;
    return `${backendOrigin}/${link}`;
  };

  const renderFileLinks = (links, label = "File", latestOnly = false) => {
    if (!Array.isArray(links) || links.length === 0) {
      return "-";
    }
    const validLinks = links
      .map((link) => normalizeFileUrl(link))
      .filter(Boolean);

    if (validLinks.length === 0) {
      return "-";
    }

    const linksToRender = latestOnly
      ? [validLinks[validLinks.length - 1]]
      : validLinks;

    return (
      <div className="flex flex-wrap gap-2">
        {linksToRender.map((link, index) => (
          <a
            key={link}
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-red-600 hover:text-red-700"
            onError={() => console.error(`Failed to load link: ${link}`)}
          >
            <FaFilePdf size={14} />
            <span>
              {latestOnly ? `${label} Latest` : `${label} ${index + 1}`}
            </span>
          </a>
        ))}
      </div>
    );
  };

  // Summary stats
  const orderStats = useMemo(() => {
    const totalValue = purchaseOrders.reduce((sum, p) => sum + (Number(p.poOrRcValue) || 0), 0);
    return {
      total: totalCount,
      singlePO: purchaseOrders.filter((p) => p.typeOfPO === "single-po").length,
      rcPO: purchaseOrders.filter((p) => p.typeOfPO === "rc-po").length,
      scatterPO: purchaseOrders.filter((p) => p.typeOfPO === "scatter-po").length,
      totalValue,
    };
  }, [purchaseOrders, totalCount]);

  // Fallback UI for errors
  if (error) {
    return (
      <div className="sm:p-2" style={{ minHeight: "100vh" }}>
        <h1 className="text-2xl font-bold mb-1"><RedTextBadge label="Customer Orders" /></h1>
        <p className="text-red-600">Error: {error}</p>
        <p>Please check the console for details or try refreshing the page.</p>
      </div>
    );
  }

  return (
    <div className="sm:p-2 p-2" style={{ minHeight: "100vh" }}>
      {/* ── Header + Filters ── */}
      <div className="flex flex-wrap items-center gap-2 mb-2 relative w-full">
        {/* Title */}
        <div className="flex items-center justify-between w-full sm:w-auto shrink-0">
          <h1 className="text-xl font-bold"><RedTextBadge label="List of Customer Orders" /></h1>
          <FaFilter
            size={16}
            className="block sm:hidden cursor-pointer text-gray-500 ml-2"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 shrink-0 overflow-x-auto no-scrollbar">
          {[{id:"all",label:"All Orders"},{id:"rc-po-report",label:"RC-PO Report"}].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 h-[30px] text-[11px] font-medium transition-colors whitespace-nowrap rounded-md ${
                activeTab === tab.id
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-800 border border-gray-200 bg-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filters and Button */}
        <div
          className={`flex-1 flex flex-col sm:flex-row items-center gap-2 min-w-[200px] ${
            showFilters ? "flex" : "hidden sm:flex"
          }`}
        >
          {activeTab === "rc-po-report" ? (
            <div className="flex items-center gap-2 bg-white border border-gray-200 flex-1 min-w-[200px] px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
              <FaSearch className="text-gray-400 text-xs shrink-0" />
              <input
                type="text"
                placeholder="Search by POR No., PO/RC No., or Customer Name..."
                value={rcPoSearchQuery}
                onChange={handleRcPoSearchChange}
                className="w-full bg-transparent outline-none text-[11px] text-gray-700 placeholder-gray-400"
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col sm:flex-row items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2 bg-white border border-gray-200 flex-1 min-w-[200px] px-2.5 h-[30px] rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-red-400 transition-all">
                <FaSearch className="text-gray-400 text-xs shrink-0" />
                <input
                  type="text"
                  placeholder="Search by POR No. or Customer Name..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full bg-transparent outline-none text-[11px] text-gray-700 placeholder-gray-400"
                />
              </div>
              {canEditCustomerOrder && (
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="px-3 h-[30px] text-[11px] bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-1 whitespace-nowrap shadow-sm shrink-0 w-full sm:w-auto font-medium"
                >
                  <HiPlus size={14} /> Customer Order
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Stat Cards (All Orders tab only) ── */}
      {activeTab === "all" && (
        <div className="stat-cards-row">
          <StatCard
            icon={<ShoppingCart size={16} />}
            iconBg="bg-red-50" iconColor="text-red-600"
            label="Total Orders" value={overallStats?.orders?.total?.count || totalCount}
            sub="All customer POs" accent="border-red-400"
          />
          <StatCard
            icon={<FileText size={16} />}
            iconBg="bg-blue-50" iconColor="text-blue-600"
            label="Single PO" value={overallStats?.orders?.singlePO?.count || 0}
            sub="Individual orders" accent="border-blue-400"
          />
          <StatCard
            icon={<RefreshCw size={16} />}
            iconBg="bg-green-50" iconColor="text-green-600"
            label="RC-PO" value={overallStats?.orders?.rcPO?.count || 0}
            sub="Rate contract orders" accent="border-green-400"
          />
          <StatCard
            icon={<Layers size={16} />}
            iconBg="bg-orange-50" iconColor="text-orange-500"
            label="Scatter PO" value={overallStats?.orders?.scatterPO?.count || 0}
            sub="Scatter orders" accent="border-orange-400"
          />
          <StatCard
            icon={<IndianRupee size={16} />}
            iconBg="bg-indigo-50" iconColor="text-indigo-600"
            label="Total Value" 
            value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
              Number(overallStats?.orders?.totalValue ?? orderStats.totalValue ?? 0)
            )}
            sub="Total overall value" accent="border-indigo-400"
          />
        </div>
      )}

      {/* RC-PO Report Tab Content */}
      {activeTab === "rc-po-report" && (
        <div>
          {false ? (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
            </div>
          ) : (
            <>
            <div className="overflow-x-auto overflow-y-auto max-h-[40rem] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin">
              <table className="min-w-full table-auto border-collapse text-sm border-spacing-0">
                <thead className="sticky top-0 z-30 bg-gray-200 text-nowrap text-xs text-left text-gray-800">
                  <tr className="divide-x divide-gray-300">
                    <th className="p-2 font-semibold">S. No.</th>
                    <th className="p-2 font-semibold">POR No.</th>
                    <th className="p-2 font-semibold">Customer Name</th>
                    <th className="p-2 font-semibold">PO/RC No.</th>
                    <th className="p-2 font-semibold">PO RC Value</th>
                    <th className="p-2 font-semibold">Ro Received Value</th>
                    <th className="p-2 font-semibold">Pending</th>
                    <th className="p-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRcPo ? (
                    <tr>
                      <td colSpan="8" className="h-16 text-center">
                        <div className="flex justify-center items-center h-full w-full">
                          <TableLoader />
                        </div>
                      </td>
                    </tr>
                  ) : rcPoData.length > 0 ? (
                    rcPoData.map((po, index) => (
                      <React.Fragment key={po._id || index}>
                        <tr
                          className="border-b text-nowrap text-xs border-gray-200 divide-x divide-gray-200 cursor-pointer  hover:bg-red-100"
                          onClick={() => toggleRcPoRowExpansion(po._id)}
                        >
                          <td className="px-2 py-1">{rcPoCurrentPage * itemsPerPage + index + 1}</td>
                          <td className="px-2 py-1">{po.porNo || "-"}</td>
                          <td className="px-2 py-1"><TrimText text={po.customer?.customerName || "-"} /></td>
                          <td className="px-2 py-1"><TrimText text={po.poOrRcNo || "-"} maxLen={16} /></td>
                          <td className="px-2 py-1">{po.calculatedValues?.poRcValue?.toFixed(2) || "0.00"}</td>
                          <td className="px-2 py-1">{po.calculatedValues?.valueCame?.toFixed(2) || "0.00"}</td>
                          <td className={`px-2 py-1 font-semibold ${
                            (po.calculatedValues?.pending || 0) > 0 ? "text-red-600" : "text-green-600"
                          }`}>
                            {po.calculatedValues?.pending?.toFixed(2) || "0.00"}
                          </td>
                          <td className="px-2 py-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                await openEditModal(po);
                              }}
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <HiOutlinePencil size={16} />
                            </button>
                          </td>
                        </tr>
                        {rcPoExpandedRows[po._id] && (
                          <tr>
                            <td colSpan="8" className="bg-yellow-200 p-0.5">
                              <div className="bg-white rounded-md p-4">
                                {/* Release Orders Items List */}
                                <div className="overflow-x-auto rounded-md p-2 mt-4">
                                  <h3 className="text-sm font-semibold underline underline-offset-4 mb-2">
                                    Release Orders Items for {po.porNo || "Unknown"}
                                  </h3>
                                  <div className="rounded-md overflow-hidden border border-gray-300 shadow-sm">
                                    <table className="min-w-full table-auto border-collapse text-sm">
                                      <thead className="bg-gray-200 text-gray-800 text-left text-xs">
                                        <tr className="divide-x divide-gray-300">
                                          <th className="p-2 font-medium">S. No.</th>
                                          <th className="p-2 font-medium">RO No.</th>
                                          <th className="p-2 font-medium">RO File</th>
                                          <th className="p-2 font-medium">Item Code</th>
                                          <th className="p-2 font-medium">Item Name</th>
                                          <th className="p-2 font-medium">Rate Per Unit</th>
                                          <th className="p-2 font-medium">Schedule Qty</th>
                                          <th className="p-2 font-medium">Value (Rate × Qty)</th>
                                          <th className="p-2 font-medium">Sales Category</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {po.releaseOrders && po.releaseOrders.length > 0 ? (
                                          (() => {
                                            let serialNo = 1;
                                            return po.releaseOrders.flatMap((ro, roIdx) =>
                                              ro.items.map((item, itemIdx) => {
                                                const ratePerUnit = parseFloat(item.ratePerUnit) || 0;
                                                const scheduleQty = parseFloat(item.scheduleQty) || 0;
                                                const itemValue = ratePerUnit * scheduleQty;
                                                const currentSerialNo = serialNo++;
                                                return (
                                                  <tr
                                                    key={`${ro._id || roIdx}-${item._id || itemIdx}`}
                                                    className="border-b hover:bg-gray-100 text-xs text-gray-800 border-gray-200"
                                                  >
                                                    <td className="px-2 py-1">{currentSerialNo}</td>
                                                    <td className="px-2 py-1">{ro.roNo || "-"}</td>
                                                    <td className="px-2 py-1">{renderFileLinks(
                                                  ro?.roCopy,
                                                  "RO File"
                                                )}</td>
                                                  <td className="px-2 py-1">
                                                    {item.itemId?.SKU_Code || "-"}
                                                  </td>
                                                  <td className="px-2 py-1">
                                                    {item.itemId?.itemName || "-"}
                                                  </td>
                                                  <td className="px-2 py-1">{ratePerUnit.toFixed(2)}</td>
                                                  <td className="px-2 py-1">{scheduleQty}</td>
                                                  <td className="px-2 py-1 font-medium">{itemValue.toFixed(2)}</td>
                                                  <td className="px-2 py-1">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                      item.salesCategory === 'LT' ? 'bg-blue-100 text-blue-800' :
                                                      item.salesCategory === 'HT' ? 'bg-green-100 text-green-800' :
                                                      item.salesCategory === 'COPPER' ? 'bg-yellow-100 text-yellow-800' :
                                                      item.salesCategory === 'OTHERS' ? 'bg-gray-100 text-gray-800' :
                                                      'bg-gray-100 text-gray-500'
                                                    }`}>
                                                      {item.salesCategory || "-"}
                                                    </span>
                                                  </td>
                                                </tr>
                                              );
                                            }));
                                          })()
                                        ) : (
                                          <tr>
                                            <td colSpan={8} className="text-center p-2">
                                              No release orders available.
                                            </td>
                                          </tr>
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="text-center py-4">
                        No RC-PO orders found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination for RC-PO Report */}
            <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
              <div className="text-xs text-gray-700 order-1 sm:order-[0]">
                Showing {rcPoTotalCount === 0 ? 0 : rcPoCurrentPage * itemsPerPage + 1} to {Math.min((rcPoCurrentPage * itemsPerPage) + rcPoData.length, rcPoTotalCount)} of {rcPoTotalCount} entries
              </div>
              <ReactPaginate
                previousLabel={"Prev"}
                nextLabel={"Next"}
                breakLabel={"..."}
                pageCount={Math.ceil(rcPoTotalCount / itemsPerPage)}
                forcePage={rcPoCurrentPage}
                marginPagesDisplayed={2}
                pageRangeDisplayed={3}
                onPageChange={handleRcPoPageChange}
                containerClassName={"pagination flex flex-row items-center space-x-2 text-xs"}
                pageClassName={
                  "px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200"
                }
                activeClassName={"bg-orange-600 text-white hover:bg-orange-700"}
                previousClassName={
                  "px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200"
                }
                previousLinkClassName={"text-gray-700"}
                nextClassName={
                  "px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200"
                }
                nextLinkClassName={"text-gray-700"}
                breakClassName={"px-3 py-1"}
                breakLinkClassName={"text-gray-700"}
                disabledClassName={"opacity-50 cursor-not-allowed"}
              />
            </div>
            </>
          )}
        </div>
      )}

      {/* All Orders Tab Content */}
      {activeTab === "all" && (
        <>

      {/* Main Table */}
      <div
        className="overflow-x-auto max-h-[calc(100vh-220px)] bg-white shadow-lg rounded-xl border border-gray-100 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse whitespace-nowrap">
          <thead className="bg-gray-200 text-gray-800 font-semibold text-xs sticky top-0 z-30 shadow-sm">
            <tr className="divide-x divide-gray-300">
              <th className="px-2 py-2 text-left font-semibold w-[40px]">S. No.</th>
              <th className="px-2 py-2 text-left font-semibold hidden sm:table-cell w-[75px]">
                Created At
              </th>
              <th className="px-2 py-2 text-left font-semibold hidden sm:table-cell w-[75px]">
                Updated At
              </th>
              <th className="px-2 py-2 text-left font-semibold w-[70px]">POR No.</th>
              <th className="px-2 py-2 text-left font-semibold w-[150px]">Customer Name</th>
              <th className="px-2 py-2 text-left font-semibold w-[60px]">PO Type</th>
              <th className="px-2 py-2 text-left font-semibold w-[120px]">PO/RC No.</th>
              <th className="px-2 py-2 text-left font-semibold hidden sm:table-cell w-[75px]">PO Date</th>
              <th className="px-2 py-2 text-left font-semibold hidden sm:table-cell w-[70px]">
                PO/RC Value
              </th>
              <th className="px-2 py-2 text-left font-semibold w-[80px]">
                PO/RC Link/File
              </th>
              <th className="px-2 py-2 text-left font-semibold hidden sm:table-cell w-[150px]">Remarks</th>
              <th className="px-2 py-2 text-left font-semibold hidden sm:table-cell w-[100px]">
                Created By
              </th>
              <th className="px-2 py-2 text-left font-semibold w-[60px]">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="13" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : purchaseOrders.length > 0 ? (
              purchaseOrders.map((po, index) => (
                <React.Fragment key={po._id || index}>
                  <tr
                    className="border-b text-nowrap text-xs border-gray-200 divide-x divide-gray-200 cursor-pointer hover:bg-red-50"
                    onClick={() => toggleRowExpansion(po._id)}
                  >
                    <td className="px-2 py-1">
                      {currentPage * itemsPerPage + index + 1}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell leading-tight">
                      {po.createdAt ? (
                        <>
                          <div>{formatDateOnly(po.createdAt)}</div>
                          <div className="text-[10px] text-gray-500">{new Date(po.createdAt).toLocaleTimeString()}</div>
                        </>
                      ) : "-"}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell leading-tight">
                      {po.updatedAt ? (
                        <>
                          <div>{formatDateOnly(po.updatedAt)}</div>
                          <div className="text-[10px] text-gray-500">{new Date(po.updatedAt).toLocaleTimeString()}</div>
                        </>
                      ) : "-"}
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex items-center gap-2">
                        {po.porNo || "-"}
                        {isCreatedToday(po.createdAt) && (
                          <span className="px-2 py-0.5 text-[10px] bg-green-100 text-green-700 rounded-md font-semibold">
                            NEW
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-1">
                      <TrimText text={po.customer?.customerName || "-"} />
                    </td>
                    <td className="px-2 py-1">{formatPOType(po.typeOfPO)}</td>
                    <td className="px-2 py-1"><TrimText text={po.poOrRcNo || "-"} /></td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {formatDateOnly(po.poDate) || "-"}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {po.poOrRcValue ? `₹ ${po.poOrRcValue}` : "-"}
                    </td>
                    <td className="px-2 py-1">
                      {renderFileLinks(po.linkPOCopy, "PO File", true)}
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      <TrimText text={po.remarks || "-"} />
                    </td>
                    <td className="px-2 py-1 hidden sm:table-cell">
                      {po.createdBy?.name || "-"}
                    </td>
                    <td className="px-2 py-1 space-x-2">
                      {canEditCustomerOrder && (
                        <>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              await openEditModal(po);
                            }}
                            disabled={loadingEditId === po._id}
                            className={`rounded text-xs ${
                              loadingEditId === po._id
                                ? "text-gray-400 cursor-not-allowed"
                                : "text-blue-600 hover:text-blue-700"
                            }`}
                          >
                            {loadingEditId === po._id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                            ) : (
                              <HiOutlinePencil size={16} />
                            )}
                          </button>
                          {canDeleteCustomerOrder && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(po._id);
                              }}
                              className="text-red-600 hover:text-red-700 rounded text-xs"
                            >
                              <HiOutlineTrash size={16} />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                  {expandedRows[po._id] && (
                    <tr>
                      <td colSpan="20" className="bg-yellow-200 p-0.5">
                        <div className="bg-white rounded-md p-4">
                          <div className="overflow-x-auto mb-4 p-2">
                            <h3 className="text-sm font-semibold underline underline-offset-4 mb-2">
                              PO Details for {po.porNo || "Unknown"}
                            </h3>
                            <table className="min-w-full table-auto border-collapse text-sm">
                              <tbody className="text-xs divide-y divide-gray-200">
                                <tr className="table-row sm:hidden">
                                  <td className="px-2 py-1 font-medium">
                                    Created At
                                  </td>
                                  <td className="px-2 py-1">
                                    {formatDateWithTime(po.createdAt) || "-"}
                                  </td>
                                  <td className="px-2 py-1 font-medium">
                                    Updated At
                                  </td>
                                  <td className="px-2 py-1">
                                    {formatDateWithTime(po.updatedAt) || "-"}
                                  </td>
                                </tr>
                                <tr className="table-row sm:hidden">
                                  <td className="px-2 py-1 font-medium">
                                    PO Date
                                  </td>
                                  <td className="px-2 py-1">
                                    {formatDateOnly(po.poDate) || "-"}
                                  </td>
                                  <td className="px-2 py-1 font-medium">
                                    PO/RC Value
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.poOrRcValue ? `₹ ${po.poOrRcValue}` : "-"}
                                  </td>
                                </tr>
                                <tr className="table-row sm:hidden">
                                  <td className="px-2 py-1 font-medium">
                                    Remarks
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.remarks || "-"}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="px-2 py-1 font-medium">
                                    Enq Req. No.
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.enquiryRegistrationNo || "-"}
                                  </td>
                                  <td className="px-2 py-1 font-medium">
                                    PBG No.
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.pbgNo || "-"}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="px-2 py-1 font-medium">
                                    PBG/Sec. Amt
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.pbgSecurityAmt || "-"}
                                  </td>
                                  <td className="px-2 py-1 font-medium">
                                    Warranty Period (Months)
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.warrentyPeriod || "-"}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="px-2 py-1 font-medium">
                                    LD Conditions
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.ldConditions || "-"}
                                  </td>
                                  <td className="px-2 py-1 font-medium">
                                    TS/DRG/GTP
                                  </td>
                                  <td className="px-2 py-1">
                                    {renderFileLinks(
                                      po.linkTS_DRG_GTP,
                                      "TS/DRG/GTP File"
                                    )}
                                  </td>
                                </tr>
                                {po.typeOfPO === "rc-po" && (
                                  <tr>
                                    <td className="px-2 py-1 font-medium">
                                      RC Validity
                                    </td>
                                    <td className="px-2 py-1">
                                      {formatDateOnly(po.rcValidity) || "-"}
                                    </td>
                                  </tr>
                                )}
                                <tr className="table-row sm:hidden">
                                  <td className="px-2 py-1 font-medium">
                                    Created By
                                  </td>
                                  <td className="px-2 py-1">
                                    {po.createdBy?.name || "-"}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                          <div className="overflow-x-auto rounded-md p-2">
                            <h3 className="text-sm font-semibold underline underline-offset-4 mb-2">
                              Items for {po.porNo || "Unknown"}
                            </h3>
                            <div className="rounded-md overflow-hidden border border-gray-300 shadow-sm">
                              <table className="min-w-full table-auto border-collapse text-sm">
                                <thead className="bg-gray-200 text-gray-800 text-left text-xs">
                                  <tr>
                                    <th className="p-2 font-medium">S. No.</th>
                                    <th className="p-2 font-medium">
                                      Item Code
                                    </th>
                                    <th className="p-2 font-medium">
                                      Item Name
                                    </th>
                                    <th className="p-2 font-medium">
                                      Rate Per Unit
                                    </th>
                                    <th className="p-2 font-medium">
                                      Sales Category
                                    </th>
                                    {po.typeOfPO !== "rc-po" && (
                                      <>
                                        <th className="p-2 font-medium">
                                          F & I Per Unit
                                        </th>
                                        <th className="p-2 font-medium">
                                          GST (%)
                                        </th>
                                        <th className="p-2 font-medium">
                                          Schedule Qty
                                        </th>
                                        <th className="p-2 font-medium">
                                          Last Delivery Date
                                        </th>
                                        <th className="p-2 font-medium">
                                          Batch Qty Total
                                        </th>
                                        <th className="p-2 font-medium">
                                          RO No.
                                        </th>
                                        <th className="p-2 font-medium">
                                          RO Copy
                                        </th>
                                      </>
                                    )}
                                    <th className="p-2 font-medium"></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {po.items && po.items.length > 0 ? (
                                    po.items.map((item, idx) => (
                                      <React.Fragment key={item._id || idx}>
                                        <tr
                                          className="border-b hover:bg-gray-100 cursor-pointer text-xs text-gray-800 border-gray-200"
                                          // onClick={() => toggleExpandedRow(idx)}
                                        >
                                          <td className="px-2 py-1">
                                            {idx + 1}
                                          </td>
                                          <td className="px-2 py-1">
                                            {item.itemId?.SKU_Code || "-"}
                                          </td>
                                          <td className="px-2 py-1">
                                            <div className="flex items-center gap-2">
                                              {item.itemId?.itemName || "-"}
                                            </div>
                                          </td>
                                          <td className="px-2 py-1">
                                            {item.ratePerUnit || "-"}
                                          </td>
                                          <td className="px-2 py-1">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                              item.salesCategory === 'LT' ? 'bg-blue-100 text-blue-800' :
                                              item.salesCategory === 'HT' ? 'bg-green-100 text-green-800' :
                                              item.salesCategory === 'COPPER' ? 'bg-yellow-100 text-yellow-800' :
                                              item.salesCategory === 'OTHERS' ? 'bg-gray-100 text-gray-800' :
                                              'bg-gray-100 text-gray-500'
                                            }`}>
                                              {item.salesCategory || "-"}
                                            </span>
                                          </td>
                                          {po.typeOfPO !== "rc-po" && (
                                            <>
                                              <td className="px-2 py-1">
                                                {item.fAndIPerUnit || "-"}
                                              </td>
                                              <td className="px-2 py-1">
                                                {item.gstPerUnit || "-"}
                                              </td>
                                              <td className="px-2 py-1">
                                                {item.scheduleQty || "-"}
                                              </td>
                                              <td className="px-2 py-1">
                                                {formatDateOnly(
                                                  item.lastDeliveryDate
                                                ) || "-"}
                                              </td>
                                              <td className="px-2 py-1">
                                                {item.batchQtyTotal || "-"}
                                              </td>
                                              <td className="px-2 py-1">
                                                {item.roNo || "-"}
                                              </td>
                                              <td className="px-2 py-1">
                                                {renderFileLinks(
                                                  item.roCopy,
                                                  "RO File"
                                                )}
                                              </td>
                                            </>
                                          )}
                                          <td className="px-2 py-1"></td>
                                        </tr>
                                        {expandedRow[idx] &&
                                          item.itemId?.type === "FG" && (
                                            <tr className="border rounded-md border-gray-300 mb-4">
                                              <td
                                                colSpan={
                                                  po.typeOfPO === "rc-po"
                                                    ? 4
                                                    : 12
                                                }
                                                className="p-2"
                                              >
                                                <table className="w-full">
                                                  <tbody>
                                                    <SFGNestedDetails
                                                      item={item.itemId}
                                                      quantity={
                                                        item.scheduleQty || 0
                                                      }
                                                    />
                                                  </tbody>
                                                </table>
                                              </td>
                                            </tr>
                                          )}
                                      </React.Fragment>
                                    ))
                                  ) : (
                                    <tr>
                                      <td
                                        colSpan={
                                          po.typeOfPO === "rc-po" ? 5 : 13
                                        }
                                        className="text-center p-2"
                                      >
                                        No items available.
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                          {po.typeOfPO === "rc-po" && (
                            <div className="overflow-x-auto rounded-md p-2 mt-4">
                              <h3 className="text-sm font-semibold underline underline-offset-4 mb-2">
                                Release Orders for {po.porNo || "Unknown"}
                              </h3>
                              <div className="rounded-md overflow-hidden border border-gray-300 shadow-sm">
                                <table className="min-w-full table-auto border-collapse text-sm">
                                  <thead className="bg-gray-200 text-gray-800 text-left text-xs">
                                    <tr className="divide-x divide-gray-300">
                                      <th className="p-2 font-medium">
                                        S. No.
                                      </th>
                                      <th className="p-2 font-medium">
                                        RO No.
                                      </th>
                                      <th className="p-2 font-medium">
                                        RO Copy
                                      </th>
                                      <th className="p-2 font-medium">
                                        Item Code
                                      </th>
                                      <th className="p-2 font-medium">
                                        Item Name
                                      </th>
                                      <th className="p-2 font-medium">
                                        Rate Per Unit
                                      </th>
                                      <th className="p-2 font-medium">
                                        Sales Category
                                      </th>
                                      <th className="p-2 font-medium">
                                        F & I Per Unit
                                      </th>
                                      <th className="p-2 font-medium">
                                        GST Per Unit
                                      </th>
                                      <th className="p-2 font-medium">
                                        Schedule Qty
                                      </th>
                                      <th className="p-2 font-medium">
                                        Last Delivery Date
                                      </th>
                                      <th className="p-2 font-medium">
                                        Batch Qty Total
                                      </th>
                                      <th className="p-2 font-medium">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {po.releaseOrders &&
                                    po.releaseOrders.length > 0 ? (
                                      po.releaseOrders.map((ro, roIdx) =>
                                        ro.items.map((item, itemIdx) => (
                                          <tr
                                            key={`${ro._id || roIdx}-${
                                              item._id || itemIdx
                                            }`}
                                            className="border-b hover:bg-gray-100 text-xs text-gray-800 border-gray-200"
                                          >
                                            <td className="px-2 py-1">
                                              {roIdx + 1}
                                            </td>
                                            <td className="px-2 py-1">
                                              {ro.roNo || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              {renderFileLinks(
                                                ro.roCopy,
                                                "RO File"
                                              )}
                                            </td>
                                            <td className="px-2 py-1">
                                              {item.itemId?.SKU_Code || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              <div className="flex items-center gap-2">
                                                {item.itemId?.itemName || "-"}
                                                {item.itemId?.type === "FG" && (
                                                  <HiArrowCircleDown
                                                    size={14}
                                                    className="text-green-600 hover:text-green-700"
                                                  />
                                                )}
                                              </div>
                                            </td>
                                            <td className="px-2 py-1">
                                              {item.ratePerUnit || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                item.salesCategory === 'LT' ? 'bg-blue-100 text-blue-800' :
                                                item.salesCategory === 'HT' ? 'bg-green-100 text-green-800' :
                                                item.salesCategory === 'COPPER' ? 'bg-yellow-100 text-yellow-800' :
                                                item.salesCategory === 'OTHERS' ? 'bg-gray-100 text-gray-800' :
                                                'bg-gray-100 text-gray-500'
                                              }`}>
                                                {item.salesCategory || "-"}
                                              </span>
                                            </td>
                                            <td className="px-2 py-1">
                                              {item.fAndIPerUnit || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              {item.gstPerUnit || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              {item.scheduleQty || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              {formatDateOnly(
                                                item.lastDeliveryDate
                                              ) || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              {item.batchQtyTotal || "-"}
                                            </td>
                                            <td className="px-2 py-1">
                                              {itemIdx === 0 && canEditCustomerOrder && (
                                                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                  <button
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleEditReleaseOrder(ro, po._id);
                                                    }}
                                                    className="text-blue-600 hover:text-blue-700"
                                                    title="Edit Release Order"
                                                  >
                                                    <HiOutlinePencil size={16} />
                                                  </button>
                                                  {/* <button
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleDeleteReleaseOrder(ro._id, po._id);
                                                    }}
                                                    className="text-red-600 hover:text-red-700"
                                                    title="Delete Release Order"
                                                  >
                                                    <HiOutlineTrash size={16} />
                                                  </button> */}
                                                </div>
                                              )}
                                            </td>
                                          </tr>
                                        ))
                                      )
                                    ) : (
                                      <tr>
                                        <td
                                          colSpan={13}
                                          className="text-center p-2"
                                        >
                                          No release orders available.
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="13" className="text-center py-4">
                  No Customer Orders found. Please check the API or try
                  refreshing.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700 order-1 sm:order-[0]">
          Showing {totalCount === 0 ? 0 : currentPage * itemsPerPage + 1} to {Math.min((currentPage * itemsPerPage) + purchaseOrders.length, totalCount)} of {totalCount} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={pageCount}
          forcePage={currentPage}
          marginPagesDisplayed={2}
          pageRangeDisplayed={3}
          onPageChange={handlePageChange}
          containerClassName={"pagination flex flex-row items-center space-x-2 text-xs"}
          pageClassName={
            "px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200"
          }
          activeClassName={"bg-orange-600 text-white hover:bg-orange-700"}
          previousClassName={
            "px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200"
          }
          previousLinkClassName={"text-gray-700"}
          nextClassName={
            "px-3 py-1 rounded-sm cursor-pointer hover:bg-gray-200"
          }
          nextLinkClassName={"text-gray-700"}
          breakClassName={"px-3 py-1"}
          breakLinkClassName={"text-gray-700"}
          disabledClassName={"opacity-50 cursor-not-allowed"}
        />
      </div>
      </>
      )}

      {isAddModalOpen && (
        <AddCustomerOrderModal
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}

      {isEditModalOpen && (
        <AddCustomerOrderModal
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={handleFormSubmit}
          purchaseOrder={editPurchaseOrder}
          isEdit={true}
        />
      )}

      {isRoModalOpen && (
        <ReleaseOrderModal
          isOpen={isRoModalOpen}
          onClose={() => {
            if (!isUpdatingReleaseOrder) {
              setIsRoModalOpen(false);
              setEditingReleaseOrder(null);
              setEditingReleaseOrderPOId(null);
            }
          }}
          onSubmit={handleReleaseOrderSubmit}
          availableItems={availableItems}
          editingReleaseOrder={editingReleaseOrder}
          isUpdating={isUpdatingReleaseOrder}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default CustomerOrder;
