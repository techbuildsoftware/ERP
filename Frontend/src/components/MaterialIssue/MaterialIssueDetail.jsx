import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Package,
  ArrowLeft,
  Save,
  CircleX,
  Calendar,
  Info,
  FileText,
  Tag,
  CircleDashed,
  ClockFading,
  CircleCheck,
  Plus,
  XSquare,
} from "lucide-react";
import TrimText from "../Universal/TrimText";
import { formatDateOnly } from "../Universal/formatDate";
import Loader from "../Universal/Loader";
import MaterialIssuePDF from "./MaterialIssuePDF";
import MaterialIssueSlipPDF from "./MaterialIssueSlipPDF";
import { toast, ToastContainer } from "react-toastify";
import Select from "react-select";
import axios from "axios";
import MaterialIssueTable from "./MaterialIssueTable";
import MaterialIssueModal from "./MaterialIssueModal";
import SFGIssueModal from "./SFGIssueModal";
import RequiredSFGTable from "./RequiredSFGTable";
import { useTheme } from "../../context/ThemeContext";
import { canAccessRoute } from "../../utils/rolePermissions";

const roundQty = (value) => {
  const number = parseFloat(value) || 0;
  const rounded = Number(number.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
};

const calculatePendingQty = (requiredQty, issuedQty) => (
  roundQty(Math.max(0, roundQty(requiredQty) - roundQty(issuedQty)))
);

const getIssueStatus = (issuedQty, pendingQty) => {
  const issued = roundQty(issuedQty);
  const pending = roundQty(pendingQty);

  if (pending <= 0) return "Completed";
  return issued > 0 ? "In Progress" : "Pending";
};

const MaterialIssueDetail = () => {
  const { id } = useParams();
  const [issueQuantities, setIssueQuantities] = useState({});
  const [isExpanded, setIsExpanded] = useState(false);
  const [availableComponents, setAvailableComponents] = useState([]);
  const [additionalItems, setAdditionalItems] = useState([]);
  const [newItem, setNewItem] = useState({ consumed: null, quantity: "" });
  const [itemData, setItemData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectedSFGItems, setSelectedSFGItems] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSFGModalOpen, setIsSFGModalOpen] = useState(false);
  const [isAddAdditionalOpen, setIsAddAdditionalOpen] = useState(false);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");
  const canEditMaterialIssue = canAccessRoute(
    userRole,
    "/material-issue/:prodId/:id",
    "edit",
  );
  const canGenerateIssueSlip = canAccessRoute(
    userRole,
    "/material-issue/:prodId/:id",
    "generate_issue_slip",
  );
  const canIssueSFG = canAccessRoute(
    userRole,
    "/material-issue/:prodId/:id",
    "issue_sfg",
  );
  const canSelectIssueItems = canEditMaterialIssue || canGenerateIssueSlip;
  
  // State for production plan status (on hold/cancelled)
  const [productionStatus, setProductionStatus] = useState({
    status: null,
    isOnHold: false,
    isCancelled: false,
    holdReason: '',
    cancelledReason: ''
  });

  const fetchMaterialIssue = useCallback(
    async ({ showLoader = false } = {}) => {
      try {
        if (showLoader) setLoading(true);
        const response = await axios.get(`${backendUrl}/api/material-issues/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setItemData(response.data);
        setAdditionalItems(response.data.additionalComponents || []);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
        toast.error("Failed to fetch material issue details");
      }
    },
    [backendUrl, id, token],
  );

  // Fetch material issue details
  useEffect(() => {
    fetchMaterialIssue({ showLoader: true });
  }, [fetchMaterialIssue]);

  // Fetch available components
  useEffect(() => {
    const fetchAvailableComponents = async () => {
      try {
        const response = await axios.get(
          `${backendUrl}/api/material-issues/rm/availableComponents`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setAvailableComponents(response.data);
      } catch (err) {
        toast.error("Failed to fetch components");
        setAvailableComponents([]);
      }
    };
    fetchAvailableComponents();
  }, [token, backendUrl]);

  // Fetch production plan status to check if on hold or cancelled
  useEffect(() => {
    const fetchProductionStatus = async () => {
      if (!itemData?.productionPlanId) return;
      
      try {
        const productionPlanId = typeof itemData.productionPlanId === 'object' 
          ? itemData.productionPlanId._id 
          : itemData.productionPlanId;
          
        const response = await axios.get(
          `${backendUrl}/api/purchaseOrders/production-plan/${productionPlanId}/can-cancel`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        setProductionStatus({
          status: response.data.currentStatus,
          isOnHold: response.data.currentStatus === 'On Hold',
          isCancelled: response.data.currentStatus === 'Cancelled',
          holdReason: itemData.productionPlanId?.holdReason || '',
          cancelledReason: itemData.productionPlanId?.cancelledReason || ''
        });
      } catch (err) {
        console.error('Error fetching production status:', err);
      }
    };
    
    fetchProductionStatus();
  }, [itemData?.productionPlanId, token, backendUrl]);

  const formatOptionLabel = (option) =>
    `${option.SKU_Code} - ${option.itemName} - ${option.description} - ${
      option.hsnSac
    } - ${option.type} - ${option.uom}`;


  const handleAddItem = () => {
    if (
      !newItem.consumed ||
      !newItem.quantity ||
      parseFloat(newItem.quantity) <= 0
    ) {
      toast.error("Please select an item and enter a valid quantity.");
      return;
    }
    
    // Check if item already exists in additionalItems
    const existingItem = additionalItems.find(
      (item) => item.itemId === newItem.consumed._id
    );
    
    if (existingItem) {
      toast.error("This item is already added. Please update the existing item.");
      return;
    }

    const newComponent = {
      itemId: newItem.consumed._id,
      SKU_Code: newItem.consumed.SKU_Code,
      itemName: newItem.consumed.itemName,
      description: newItem.consumed.description,
      type: newItem.consumed.type,
      uom: newItem.consumed.uom,
      hsnSac: newItem.consumed.hsnSac,
      location: newItem.consumed.location,
      requiredQty: parseFloat(newItem.quantity),
      issuedQty: 0,
      issueQty: 0,
      pendingQty: parseFloat(newItem.quantity),
      lastIssuedQty: 0,
      lastIssuedDate: "",
    };
    setAdditionalItems((prev) => [...prev, newComponent]);
    setNewItem({ consumed: null, quantity: "" });
    toast.success("Additional item added successfully!");
  };

  const handleSave = async () => {
    try {
      console.log('=== FRONTEND SAVE REQUEST ===');
      console.log('Issue Quantities:', issueQuantities);
      console.log('Additional Items:', additionalItems);
      
      // Only include additionalComponents in payload if additionalItems is not empty
      const payload = {
        issueQuantities,
      };
      if (additionalItems.length > 0) {
        payload.additionalComponents = additionalItems;
      }
      
      console.log('Payload being sent:', payload);
      console.log('=============================');

      await axios.put(
        `${backendUrl}/api/material-issues/${id}`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // window.location.reload();
      setItemData(response.data);
      setAdditionalItems(response.data.additionalComponents || []);
      toast.success("Quantities saved successfully!");
      // // Generate PDF
      // const blob = await MaterialIssuePDF.generatePDFBlob({
      //   ...response.data,
      //   issueQuantities,
      //   date: new Date().toISOString(),
      // });
      // const url = URL.createObjectURL(blob);
      // const a = document.createElement("a");
      // a.href = url;
      // a.download = `Material_Issue_${response.data.issueId}.pdf`;
      // a.click();
      // URL.revokeObjectURL(url);

      // setIssueQuantities({});
      // toast.success("Quantities saved successfully!");
    } catch (error) {
      toast.error("Failed to save material issue: " + error.message);
    }
  };

  const tableData = useMemo(() => {
    if (!itemData) return [];
    return itemData.components.map((component) => {
      const itemId = component.itemId;
      const requiredQty = roundQty(component.requiredQty);
      const issuedQty = roundQty(component.issuedQty);
      const pendingQty = calculatePendingQty(requiredQty, issuedQty);
      const status = getIssueStatus(issuedQty, pendingQty);

      return {
        ...component,
        itemId: component.itemId,
        requiredQty,
        issuedTillDate: issuedQty,
        issueQty: component.issueQty || 0,
        pendingQty,
        excessQtyOnFloor: roundQty(component.excessQtyOnFloor),
        physicalStockQty: roundQty(component.physicalStockQty),
        floorQty: roundQty(component.floorQty),
        status,
        lastIssuedQty: component.lastIssuedQty || 0,
      };
    });
  }, [itemData]);

  const additionalTableData = useMemo(() => {
    return additionalItems.map((component) => {
      const itemId = component.itemId;
      const requiredQty = roundQty(component.requiredQty);
      const issuedQty = roundQty(component.issuedQty);
      const pendingQty = calculatePendingQty(requiredQty, issuedQty);
      const status = getIssueStatus(issuedQty, pendingQty);

      return {
        ...component,
        itemId: component.itemId,
        requiredQty,
        issuedTillDate: issuedQty,
        issueQty: component.issueQty || 0,
        pendingQty,
        excessQtyOnFloor: roundQty(component.excessQtyOnFloor),
        physicalStockQty: roundQty(component.physicalStockQty),
        floorQty: roundQty(component.floorQty),
        status,
        lastIssuedQty: component.lastIssuedQty || 0,
      };
    });
  }, [additionalItems]);

  const sfgTableData = useMemo(() => {
    if (!itemData || !itemData.requiredSFGs) return [];
    return itemData.requiredSFGs.map((sfg) => {
      const requiredQty = roundQty(sfg.requiredQty);
      const issuedQty = roundQty(sfg.issuedQty);
      return {
        ...sfg,
        _id: sfg._id,
        itemId: sfg.itemId,
        requiredQty,
        issuedQty,
        excessQty: roundQty(sfg.excessQty),
        pendingQty: calculatePendingQty(requiredQty, issuedQty),
        issueQty: roundQty(sfg.issueQty),
        lastIssuedQty: roundQty(sfg.lastIssuedQty),
        lastIssuedDate: sfg.lastIssuedDate || '',
      };
    });
  }, [itemData]);

  // Handle RM item selection
  const handleItemSelect = (_id) => {
    setSelectedItems(prev => 
      prev.includes(_id) 
        ? prev.filter(id => id !== _id)
        : [...prev, _id]
    );
  };

  // Handle SFG item selection
  const handleSFGItemSelect = (_id) => {
    setSelectedSFGItems(prev => 
      prev.includes(_id) 
        ? prev.filter(id => id !== _id)
        : [...prev, _id]
    );
  };

  // Handle select all for RM
  const handleSelectAll = () => {
    const allItemIds = [...tableData, ...additionalTableData].map(item => item._id);
    setSelectedItems(prev => 
      prev.length === allItemIds.length ? [] : allItemIds
    );
  };

  // Handle select all for SFG
  const handleSFGSelectAll = () => {
    const allSFGIds = sfgTableData.map(item => item._id);
    setSelectedSFGItems(prev => 
      prev.length === allSFGIds.length ? [] : allSFGIds
    );
  };

  // Check if all RM items are selected
  const isAllSelected = selectedItems.length === [...tableData, ...additionalTableData].length && selectedItems.length > 0;

  // Check if all SFG items are selected
  const isAllSFGSelected = selectedSFGItems.length === sfgTableData.length && selectedSFGItems.length > 0;

  // Handle opening RM modal
  const handleOpenModal = () => {
    if (selectedItems.length === 0) {
      toast.error("Please select at least one item to issue.");
      return;
    }
    setIsModalOpen(true);
  };

  // Handle opening SFG modal
  const handleOpenSFGModal = () => {
    if (selectedSFGItems.length === 0) {
      toast.error("Please select at least one SFG to issue.");
      return;
    }
    setIsSFGModalOpen(true);
  };

  // Handle clear all RM selections
  const handleClearAll = () => {
    setSelectedItems([]);
    toast.info("All selections cleared");
  };

  // Handle clear all SFG selections
  const handleClearAllSFG = () => {
    setSelectedSFGItems([]);
    toast.info("All SFG selections cleared");
  };

  // Handle Generate Issue Slip
  const handleGenerateIssueSlip = async () => {
    if (selectedItems.length === 0) {
      toast.error("Please select at least one item to generate the issue slip.");
      return;
    }

    if (!itemData) {
      toast.error("Material issue data not available.");
      return;
    }

    try {
      // Get selected items from both tableData and additionalTableData
      const allItems = [...tableData, ...additionalTableData];
      const selectedItemsData = allItems.filter((item) =>
        selectedItems.includes(item._id)
      );

      if (selectedItemsData.length === 0) {
        toast.error("No items found for selected IDs.");
        return;
      }

      // Generate PDF
      const blob = await MaterialIssueSlipPDF.generateIssueSlipPDF(
        selectedItemsData,
        itemData
      );

      // Download PDF
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Issue_Slip_${itemData.issueId || itemData.SKU_Code}_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Issue slip generated and downloaded successfully!");
    } catch (error) {
      console.error("Error generating issue slip:", error);
      toast.error("Failed to generate issue slip: " + error.message);
    }
  };

  // Handle RM modal save
  const handleModalSave = async (issueData) => {
    try {
      console.log('=== FRONTEND MODAL SAVE REQUEST ===');
      console.log('Issue Data:', issueData);
      
      const payload = {
        issueData,
      };
      
      console.log('Payload being sent:', payload);
      console.log('=============================');

      await axios.put(
        `${backendUrl}/api/material-issues/${id}/issue`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      await fetchMaterialIssue();
      setSelectedItems([]);
      toast.success("Materials issued successfully!");
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || ("Failed to issue materials: " + error.message));
      return false;
    }
  };

  // Handle SFG modal save
  const handleSFGModalSave = async (sfgIssueData) => {
    try {
      console.log('=== FRONTEND SFG MODAL SAVE REQUEST ===');
      console.log('SFG Issue Data:', sfgIssueData);
      
      const payload = {
        sfgIssueData,
      };
      
      console.log('Payload being sent:', payload);
      console.log('=============================');

      await axios.put(
        `${backendUrl}/api/material-issues/${id}/issue-sfg`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      await fetchMaterialIssue();
      setSelectedSFGItems([]);
      toast.success("SFG materials issued successfully!");
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message || error.message || "Unknown error";
      toast.error("Failed to issue SFG materials: " + errorMessage);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Pending":
        return <CircleDashed size={14} className="text-red-500" />;
      case "In Progress":
        return <ClockFading size={14} className="text-yellow-500" />;
      case "Completed":
        return <CircleCheck size={14} className="text-green-500" />;
      default:
        return <CircleDashed size={14} className="text-red-500" />;
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-white">
      <Loader loading={true} />
    </div>
  );
  if (error) return <div>Error: {error}</div>;
  if (!itemData) return <div>No data found</div>;

  return (
    <div className="p-4 min-h-screen">
      {/* Production On Hold/Cancelled Warning Banner */}
      {/* Production On Hold/Cancelled Warning Banner Removed as per user request */}

      {/* Job Order Not Created Warning Banner */}
      {!itemData?.jobOrderExists && (
        <div className="mb-4 p-4 rounded-lg border flex items-start gap-3 bg-blue-50 border-blue-300">
          <div className="p-2 rounded-full bg-blue-100">
            <Info size={20} className="text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-blue-800">
              Job Order Not Created - Material Issue View Only
            </h3>
            <p className="text-xs mt-1 text-blue-700">
              The job order for this production has not been created yet. You can view the material details but cannot issue materials until the job order is created. Please create a job order first.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg sm:text-xl font-semibold text-gray-600 flex items-center gap-2">
            <Package size={22} />
            Issue Materials for {itemData.SKU_Code}
          </h1>
          <Link
            to="/material-issue"
            className="bg-gray-600 hover:bg-gray-800 text-[10px] w-fit px-2 py-1 rounded-full text-white flex items-center gap-0.5 font-medium transition-colors duration-200"
          >
            <ArrowLeft size={12} />
            Back
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {canGenerateIssueSlip && selectedItems.length > 0 && (
            <>
              <button
                onClick={handleGenerateIssueSlip}
                className="flex items-center gap-1.5 px-3 py-1.5 justify-center bg-purple-600 text-white rounded hover:bg-purple-700 transition-all duration-200 text-[11px] font-medium w-full sm:w-auto shadow-sm"
              >
                <FileText size={14} />
                Generate Issue Slip
              </button>
              <button
                onClick={handleClearAll}
                className="flex items-center gap-1.5 px-3 py-1.5 justify-center bg-gray-500 text-white rounded hover:bg-gray-600 transition-all duration-200 text-[11px] font-medium w-full sm:w-auto shadow-sm"
              >
                <XSquare size={14} />
                Clear
              </button>
            </>
          )}
          {canEditMaterialIssue && (
            <button
              onClick={handleOpenModal}
              disabled={!itemData?.jobOrderExists}
              className={`flex items-center gap-1.5 px-3 py-1.5 justify-center rounded transition-all duration-200 text-[11px] font-medium w-full sm:w-auto shadow-sm ${
                !itemData?.jobOrderExists
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
              title={
                !itemData?.jobOrderExists
                  ? 'Material issue is disabled because job order has not been created yet'
                  : 'Open issue modal'
              }
            >
              <Plus size={14} />
              {!itemData?.jobOrderExists ? 'Issue Disabled' : 'Open'}
            </button>
          )}
        </div>
      </div>

      <div className="mb-2 bg-white p-2 rounded-2xl shadow-lg border border-gray-100 transition-all duration-300 hover:shadow-xl">
        <div className="flex flex-col py-1">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-2 flex-nowrap overflow-hidden w-full">
              {/* Issue ID Badge */}
              <div className="flex items-center flex-shrink-0">
                <p className="text-[11px] text-red-600 flex rounded border border-red-200 px-2 py-1 bg-red-50 items-center gap-1 shadow-sm font-semibold">
                  <Tag size={12} className="text-red-500" aria-hidden="true" />
                  Issue ID: {itemData.issueId}
                </p>
              </div>
              
              {/* PO No Badge (if exists) */}
              {itemData.customerOrderInfo && (
                <div className="flex items-center flex-shrink-0">
                  <p className="text-[11px] text-green-700 flex rounded border border-green-200 px-2 py-1 bg-green-50 items-center gap-1 shadow-sm font-semibold">
                    <Tag size={12} className="text-green-500" aria-hidden="true" />
                    PO No: {itemData.customerOrderInfo.porNo}
                  </p>
                </div>
              )}

              {/* Title */}
              <div className="flex items-center gap-1.5 flex-1 min-w-0 mx-2">
                <FileText size={14} className="text-gray-500 flex-shrink-0" aria-hidden="true" />
                <h2 className="text-[13px] font-bold text-gray-700 truncate">
                  {itemData.SKU_Code} - {itemData.itemName}
                </h2>
              </div>

              {/* Production Badge */}
              {itemData.productionInfo && (
                <div className="flex items-center flex-shrink-0">
                  <p className="text-[11px] text-blue-700 flex rounded border border-blue-200 px-2 py-1 bg-blue-50 items-center gap-1 shadow-sm font-semibold">
                    <Tag size={12} className="text-blue-500" aria-hidden="true" />
                    Production: {itemData.productionInfo.productionId}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1.5 px-3 py-1.5 h-[28px] text-[11px] font-semibold text-white bg-indigo-600 rounded hover:bg-indigo-700 transition-colors duration-200 focus:outline-none self-start sm:self-center sm:ml-auto shadow-sm whitespace-nowrap"
              aria-expanded={isExpanded}
              aria-label={isExpanded ? "Collapse details" : "Expand details"}
            >
              {isExpanded ? "Hide Details" : "Show Details"}
              <span
                className={`inline-block transition-transform duration-300 ${
                  isExpanded ? "rotate-180" : "rotate-0"
                }`}
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </span>
            </button>
          </div>

          <div
            className={`transition-all duration-500 overflow-hidden ${
              isExpanded ? "max-h-[500px] opacity-100 pt-3" : "max-h-0 opacity-0"
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <div className="flex flex-col flex-1 min-w-[250px] max-w-md">
                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Description</span>
                <span className="text-xs text-gray-800 line-clamp-2"><TrimText text={itemData.description || itemData.itemName} maxLen={150} /></span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Type</span>
                <span className="text-xs text-gray-800 font-medium">{itemData.type}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">SKU Code</span>
                <span className="text-xs text-gray-800 font-medium">{itemData.SKU_Code}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Exp. Delivery</span>
                <span className="text-xs text-gray-800 font-medium">{formatDateOnly(itemData.expectedDeliveryDate) || "—"}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Status</span>
                <div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold transition-colors duration-200 ${
                      itemData.status === "In Progress"
                        ? "bg-yellow-100 text-yellow-700"
                        : itemData.status === "Completed"
                        ? "bg-green-100 text-green-700"
                        : itemData.status === "Pending"
                        ? "bg-red-100 text-red-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {getStatusIcon(itemData.status)}
                    {itemData.status}
                  </span>
                </div>
              </div>

              {itemData.customerOrderInfo && (
                <>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Customer</span>
                    <span className="text-xs text-gray-800 font-medium truncate max-w-[200px]">{itemData.customerOrderInfo.customerName}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Enquiry No</span>
                    <span className="text-xs text-gray-800 font-medium">{itemData.customerOrderInfo.enquiryRegistrationNo}</span>
                  </div>
                </>
              )}
              {itemData.productionInfo && (
                <div className="flex flex-col">
                  <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Production Qty</span>
                  <span className="text-xs text-gray-800 font-medium">{itemData.productionInfo.productionQty}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Required SFGs Table */}
      {sfgTableData.length > 0 && (
        <>
          {canIssueSFG && selectedSFGItems.length > 0 && (
            <div className="mb-2 flex items-center gap-2 justify-end">
              <button
                onClick={handleOpenSFGModal}
                disabled={!itemData?.jobOrderExists}
                className={`flex items-center gap-2 px-4 py-1 justify-center rounded-lg transition-all duration-200 text-sm font-medium w-fit ${
                  !itemData?.jobOrderExists
                    ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
                title={
                  !itemData?.jobOrderExists
                    ? 'SFG issue is disabled because job order has not been created yet'
                    : 'Issue selected SFG items'
                }
              >
                <Plus size={16} />
                Issue SFG ({selectedSFGItems.length})
              </button>
              <button
                onClick={handleClearAllSFG}
                className="flex items-center gap-2 px-4 py-1 justify-center bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-all duration-200 text-sm font-medium w-fit"
              >
                <CircleX size={16} />
                Clear
              </button>
            </div>
          )}
          <RequiredSFGTable 
            requiredSFGs={sfgTableData} 
            selectedItems={selectedSFGItems}
            onItemSelect={handleSFGItemSelect}
            onSelectAll={handleSFGSelectAll}
            getStatusIcon={getStatusIcon}
            isAllSelected={isAllSFGSelected}
            allowSelection={canIssueSFG}
          />
        </>
      )}

      {/* BOM Table */}
      <MaterialIssueTable
        tableData={tableData}
        selectedItems={selectedItems}
        onItemSelect={handleItemSelect}
        onSelectAll={handleSelectAll}
        getStatusIcon={getStatusIcon}
        isAllSelected={isAllSelected}
        allowSelection={canSelectIssueItems}
      />

      {/* Additional Items Table */}
      {additionalTableData.length > 0 && (
        <MaterialIssueTable
          title="Additional Items"
          tableData={additionalTableData}
          selectedItems={selectedItems}
          onItemSelect={handleItemSelect}
          onSelectAll={handleSelectAll}
          getStatusIcon={getStatusIcon}
          isAllSelected={isAllSelected}
          allowSelection={canSelectIssueItems}
        />
      )}

      {/* Add Additional Item Form */}
      {canEditMaterialIssue && (
        <div className="mb-4 bg-white rounded-lg shadow-sm border border-gray-200">
          <div 
            className="flex justify-between items-center p-3 cursor-pointer hover:bg-gray-50 transition-colors"
            onClick={() => setIsAddAdditionalOpen(!isAddAdditionalOpen)}
          >
            <h2 className="text-[13px] font-semibold text-gray-700 flex items-center gap-2">
              <Plus size={14} className={isAddAdditionalOpen ? "rotate-45 transition-transform" : "transition-transform"} />
              Add Additional Item
            </h2>
            <button className="text-[11px] font-medium text-blue-600 hover:text-blue-800">
              {isAddAdditionalOpen ? "Hide" : "Show"}
            </button>
          </div>
          
          {isAddAdditionalOpen && (
            <div className="p-3 pt-0 border-t border-gray-100">
              <div className="flex flex-col sm:flex-row gap-3 items-end mt-2">
                <div className="flex-[2]">
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">Item</label>
                  <Select
                    value={newItem.consumed}
                    onChange={(selectedOption) =>
                      setNewItem((prev) => ({ ...prev, consumed: selectedOption }))
                    }
                    options={availableComponents}
                    getOptionLabel={formatOptionLabel}
                    getOptionValue={(option) => option._id}
                    placeholder="Select Item..."
                    isSearchable
                    menuPosition="fixed"
                    styles={{
                      menuPortal: (base) => ({
                        ...base,
                        zIndex: 9999,
                      }),
                      control: (provided) => ({
                        ...provided,
                        minHeight: "28px",
                        height: "28px",
                        borderRadius: "4px",
                        fontSize: "11px",
                      }),
                      valueContainer: (provided) => ({
                        ...provided,
                        height: "28px",
                        padding: "0 6px",
                      }),
                      input: (provided) => ({
                        ...provided,
                        margin: 0,
                      }),
                      indicatorsContainer: (provided) => ({
                        ...provided,
                        height: "28px",
                      }),
                      menu: (provided) => ({
                        ...provided,
                        padding: "4px 0",
                      }),
                      menuList: (provided) => ({
                        ...provided,
                        maxHeight: "200px",
                        padding: "4px 0",
                      }),
                      option: (provided, state) => ({
                        ...provided,
                        padding: "6px 10px",
                        minHeight: "auto",
                        fontSize: "11px",
                        backgroundColor: state.isSelected ? "#ef4444" : state.isFocused ? "#fef5e7" : "white",
                        color: state.isSelected ? "white" : "black",
                        cursor: "pointer",
                      }),
                    }}
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Required Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.0001"
                    value={newItem.quantity}
                    onChange={(e) =>
                      setNewItem((prev) => ({ ...prev, quantity: e.target.value }))
                    }
                    className="w-full px-2 py-1 text-[11px] border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-red-500 h-[28px]"
                    placeholder="Qty"
                  />
                </div>
                <button
                  onClick={handleAddItem}
                  className="flex items-center gap-1.5 px-3 h-[28px] bg-green-600 text-white rounded hover:bg-green-700 transition-all duration-200 text-[11px] font-medium whitespace-nowrap shadow-sm"
                >
                  <Plus size={12} />
                  Add Item
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Material Issue Modal */}
      <MaterialIssueModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedItems={selectedItems}
        tableData={[...tableData, ...additionalTableData]}
        onSave={handleModalSave}
        getStatusIcon={getStatusIcon}
      />

      {/* SFG Issue Modal */}
      <SFGIssueModal
        isOpen={isSFGModalOpen}
        onClose={() => setIsSFGModalOpen(false)}
        selectedItems={selectedSFGItems}
        tableData={sfgTableData}
        onSave={handleSFGModalSave}
        getStatusIcon={getStatusIcon}
      />

      <ToastContainer />
    </div>
  );
};

export default MaterialIssueDetail;

































// // src/components/MaterialIssueDetail.js
// import React, { useState, useMemo, useEffect } from "react";
// import { useParams, Link } from "react-router-dom";
// import {
//   Package,
//   ArrowLeft,
//   Save,
//   CircleX,
//   Calendar,
//   Info,
//   FileText,
//   Tag,
//   CircleDashed,
//   ClockFading,
//   CircleCheck,
//   Plus,
// } from "lucide-react";
// import TrimText from "../Universal/TrimText";
// import { formatDateOnly } from "../Universal/formatDate";
// import MaterialIssuePDF from "./MaterialIssuePDF";
// import { toast, ToastContainer } from "react-toastify";
// import Select from "react-select";
// import axios from "axios";
// import MaterialIssueTable from "./MaterialIssueTable"; // Import the common table component

// const MaterialIssueDetail = () => {
//   const { id } = useParams();
//   const [issueQuantities, setIssueQuantities] = useState({});
//   const [isExpanded, setIsExpanded] = useState(false);
//   const [availableComponents, setAvailableComponents] = useState([]);
//   const [additionalItems, setAdditionalItems] = useState([]);
//   const [newItem, setNewItem] = useState({ consumed: null, quantity: "" });

//   // Sample token (replace with actual auth token retrieval)
//   const token = localStorage.getItem("token");

//   // Sample data for FG-007 (replace with actual API fetch based on id)
//   const itemData = {
//     _id: "6846a52298d523631bd94dce",
//     issueId: "MI-2025-007",
//     SKU_Code: "FG-007",
//     itemName: "LT SMC Meter Box 50/5A - TPP-CSPDCL",
//     description: "SMC Box Fitted with LT CT 50/5A-0.5-5VA and Wires",
//     type: "FG",
//     expectedDeliveryDate: "2025-06-20",
//     status: "In Progress",
//     components: [
//       {
//         consumed: {
//           _id: "6824a34802b7df02b3b68bf8",
//           SKU_Code: "RM-366",
//           itemName: "SMC Meter Box - 450MM X 375MM X 200MM for HTTV Meter",
//           description: "X",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "",
//           location: "Store 1st Floor",
//           lastIssuedDate: "2025-06-10",
//         },
//         quantity: "1",
//       },
//       {
//         consumed: {
//           _id: "6846a3e198d523631bd94a54",
//           SKU_Code: "SFG-012",
//           itemName: "LT CT 50/5A-0.5-5VA-WPL-3KA-SFG",
//           description:
//             "Resin Cast, Indoor LT CT of Ratio 50/5A, Class-0.5, 5 VA",
//           type: "SFG",
//           uom: "Nos",
//           hsnSac: "123456",
//           location: "Store 1st Floor",
//           lastIssuedDate: "2025-06-09",
//         },
//         quantity: "4",
//       },
//       {
//         consumed: {
//           _id: "68468efb98d523631bd93beb",
//           SKU_Code: "RM-1356",
//           itemName: "MS BASE CHANNEL 450MM UPCL-SMC-BOX",
//           description: "",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "",
//           location: "Store Base Floor",
//           lastIssuedDate: "2025-06-08",
//         },
//         quantity: "2",
//       },
//       {
//         consumed: {
//           _id: "68468efb98d523631bd93bec",
//           SKU_Code: "RM-1357",
//           itemName: 'RADIUM STICKER BLACK-5"X1.25" 50/5A',
//           description: "",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "",
//           location: "Store Base Floor",
//           lastIssuedDate: "",
//         },
//         quantity: "1",
//       },
//       {
//         consumed: {
//           _id: "68468efb98d523631bd93bed",
//           SKU_Code: "RM-1358",
//           itemName: 'RADIUM STICKER BLACK-6"X1.25"',
//           description: "",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "4820",
//           location: "Store Base Floor",
//           lastIssuedDate: "2025-06-07",
//         },
//         quantity: "1",
//       },
//       {
//         consumed: {
//           _id: "6824a34902b7df02b3b68eb3",
//           SKU_Code: "RM-1065",
//           itemName: "PVC TIE 150MM WHITE",
//           description: "100 Nos / Pkt.",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "3917",
//           location: "Store 1st Floor",
//           lastIssuedDate: "2025-06-06",
//         },
//         quantity: "4",
//       },
//       {
//         consumed: {
//           _id: "6824a34902b7df02b3b68df7",
//           SKU_Code: "RM-877",
//           itemName: "MS BOLT M5 X 15MM",
//           description: "320 Nos/1KG",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "7318",
//           location: "Store 1st Floor",
//           lastIssuedDate: "2025-06-05",
//         },
//         quantity: "16",
//       },
//       {
//         consumed: {
//           _id: "6824a34902b7df02b3b68e3d",
//           SKU_Code: "RM-947",
//           itemName: "MS NUT M5",
//           description: "1000 Nos/ 1KG",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "1011010",
//           location: "Store 1st Floor",
//           lastIssuedDate: "2025-06-04",
//         },
//         quantity: "16",
//       },
//       {
//         consumed: {
//           _id: "6824a34902b7df02b3b68e44",
//           SKU_Code: "RM-954",
//           itemName: "MS PLAIN WASHER 5MM- OD 10MM",
//           description: "2000 Nos/ 1KG",
//           type: "RM",
//           uom: "Nos",
//           hsnSac: "7318",
//           location: "Store 1st Floor",
//           lastIssuedDate: "2025-06-03",
//         },
//         quantity: "16",
//       },
//     ],
//   };

//   // Sample issued quantities (replace with actual data from backend)
//   const issuedTillDate = {
//     "RM-366": 0,
//     "SFG-012": 2,
//     "RM-1356": 1,
//     "RM-1357": 0,
//     "RM-1358": 1,
//     "RM-1065": 2,
//     "RM-877": 8,
//     "RM-947": 8,
//     "RM-954": 8,
//   };

//   // Sample additional items issued quantities (replace with actual data from backend)
//   const additionalIssuedTillDate = {};

//   // Fetch available components
//   useEffect(() => {
//     const fetchAvailableComponents = async () => {
//       try {
//         const response = await axios.get(
//           "/api/availableComponents",
//           {
//             headers: { Authorization: `Bearer ${token}` },
//           }
//         );
//         const rmComponents = response.data.filter((item) => item.type === "RM");
//         setAvailableComponents(rmComponents);
//       } catch (error) {
//         toast.error("Failed to fetch components");
//         setAvailableComponents([]);
//       }
//     };
//     fetchAvailableComponents();
//   }, []);

//   const formatOptionLabel = (option) =>
//     `${option.SKU_Code} - ${option.itemName} - ${option.description} - ${
//       option.hsnSac
//     } - ${option.type} - ${option.conversionUom || option.uom}`;

//   const handleIssueQtyChange = (
//     SKU_Code,
//     value,
//     maxQty,
//     isAdditional = false
//   ) => {
//     const numValue = parseFloat(value) || 0;
//     if (numValue > maxQty && maxQty >= 0) {
//       toast.info(
//         `Issue quantity cannot exceed pending quantity (${maxQty.toFixed(3)}).`
//       );
//       return;
//     }
//     if (numValue < 0) {
//       toast.info("Issue quantity cannot be negative.");
//       return;
//     }
//     setIssueQuantities((prev) => ({
//       ...prev,
//       [SKU_Code]: numValue,
//     }));
//   };

//   const handleAddItem = () => {
//     if (
//       !newItem.consumed ||
//       !newItem.quantity ||
//       parseFloat(newItem.quantity) <= 0
//     ) {
//       toast.error("Please select an item and enter a valid quantity.");
//       return;
//     }
//     const newComponent = {
//       consumed: {
//         _id: newItem.consumed._id,
//         SKU_Code: newItem.consumed.SKU_Code,
//         itemName: newItem.consumed.itemName,
//         description: newItem.consumed.description,
//         type: newItem.consumed.type,
//         uom: newItem.consumed.uom,
//         hsnSac: newItem.consumed.hsnSac,
//         location: newItem.consumed.location,
//         lastIssuedDate: "",
//       },
//       quantity: parseFloat(newItem.quantity).toString(),
//     };
//     setAdditionalItems((prev) => [...prev, newComponent]);
//     setNewItem({ consumed: null, quantity: "" });
//     toast.success("Additional item added successfully!");
//   };

//   const handleSave = async () => {
//     console.log("Saving issue quantities:", issueQuantities);
//     console.log("Additional items:", additionalItems);

//     try {
//       const blob = await MaterialIssuePDF.generatePDFBlob({
//         ...itemData,
//         issueQuantities,
//         issuedTillDate,
//         additionalItems,
//         additionalIssuedTillDate,
//         date: new Date().toISOString(),
//       });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement("a");
//       a.href = url;
//       a.download = `Material_Issue_${itemData.issueId}.pdf`;
//       a.click();
//       URL.revokeObjectURL(url);
//     } catch (error) {
//       toast.error("Failed to generate PDF: " + error.message);
//     }

//     setIssueQuantities({});
//     toast.success("Quantities saved successfully!");
//   };

//   const tableData = useMemo(() => {
//     return itemData.components.map((component) => {
//       const SKU_Code = component.consumed.SKU_Code;
//       const requiredQty = parseFloat(component.quantity);
//       const issuedQty = issuedTillDate[SKU_Code] || 0;
//       const issueQty = issueQuantities[SKU_Code] || 0;
//       const pendingQty = requiredQty - issuedQty - issueQty;

//       const status =
//         issuedQty === 0 && issueQty === 0
//           ? "Pending"
//           : pendingQty === 0
//           ? "Completed"
//           : "In Progress";

//       return {
//         ...component.consumed,
//         requiredQty,
//         issuedTillDate: issuedQty,
//         issueQty,
//         pendingQty: pendingQty < 0 ? 0 : pendingQty,
//         status,
//       };
//     });
//   }, [itemData.components, issueQuantities, issuedTillDate]);

//   const additionalTableData = useMemo(() => {
//     return additionalItems.map((component) => {
//       const SKU_Code = component.consumed.SKU_Code;
//       const requiredQty = parseFloat(component.quantity);
//       const issuedQty = additionalIssuedTillDate[SKU_Code] || 0;
//       const issueQty = issueQuantities[SKU_Code] || 0;
//       const pendingQty = requiredQty - issuedQty - issueQty;

//       const status =
//         issuedQty === 0 && issueQty === 0
//           ? "Pending"
//           : pendingQty === 0
//           ? "Completed"
//           : "In Progress";

//       return {
//         ...component.consumed,
//         requiredQty,
//         issuedTillDate: issuedQty,
//         issueQty,
//         pendingQty: pendingQty < 0 ? 0 : pendingQty,
//         status,
//       };
//     });
//   }, [additionalItems, issueQuantities, additionalIssuedTillDate]);

//   const getStatusIcon = (status) => {
//     switch (status) {
//       case "Pending":
//         return <CircleDashed size={14} className="text-red-500" />;
//       case "In Progress":
//         return <ClockFading size={14} className="text-yellow-500" />;
//       case "Completed":
//         return <CircleCheck size={14} className="text-green-500" />;
//       default:
//         return <CircleDashed size={14} className="text-red-500" />;
//     }
//   };

//   return (
//     <div className="p-4 min-h-screen">
//       {/* Header */}
//       <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-4">
//         <div className="flex items-center gap-3">
//           <h1 className="text-lg sm:text-xl font-semibold text-gray-600 flex items-center gap-2">
//             <Package size={22} />
//             Issue Materials for {itemData.SKU_Code}
//           </h1>
//           <Link
//             to="/material-issue"
//             className="bg-gray-600 hover:bg-gray-800 text-[10px] w-fit px-2 py-1 rounded-full text-white flex items-center gap-0.5 font-medium transition-colors duration-200"
//           >
//             <ArrowLeft size={12} />
//             Back
//           </Link>
//         </div>
//         <button
//           onClick={handleSave}
//           className="flex items-center gap-2 px-4 py-2 justify-center bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 text-sm font-medium w-full sm:w-auto"
//         >
//           <Save size={16} />
//           Save
//         </button>
//       </div>

//       <div className="mb-2 bg-white p-2 rounded-2xl shadow-lg border border-gray-100 transition-all duration-300 hover:shadow-xl overflow-hidden">
//         <div
//           className={`flex flex-col gap-2 transition-all duration-500 ease-in-out ${
//             isExpanded ? "max-h-[500px] py-2" : "max-h-8.5 overflow-hidden"
//           }`}
//         >
//           <div className="flex flex-col relative sm:flex-row sm:items-center sm:justify-between gap-2">
//             <div
//               className={`flex gap-2 ${
//                 isExpanded ? "flex-col" : "flex-col sm:flex-row"
//               }`}
//             >
//               <div className="flex items-center gap-2 min-w-[200px]">
//                 <p className="text-sm text-red-500 flex border-b w-fit rounded-md px-2 py-1 bg-red-100 items-center gap-2">
//                   <Tag size={16} className="text-red-400" aria-hidden="true" />
//                   <span className="font-semibold text-red-600">Issue ID:</span>
//                   <span className="text-red-700 font-semibold">
//                     {itemData.issueId}
//                   </span>
//                 </p>
//               </div>
//               <div className="flex items-center gap-2 min-w-[200px]">
//                 <FileText
//                   size={18}
//                   className="text-gray-500"
//                   aria-hidden="true"
//                 />
//                 <h2 className="text-lg font-bold text-gray-600 sm:text-xl truncate">
//                   {itemData.SKU_Code} - {itemData.itemName}
//                 </h2>
//               </div>
//             </div>
//             <button
//               onClick={() => setIsExpanded(!isExpanded)}
//               className="flex items-center absolute sm:flex right-0 top-0 gap-2 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-full hover:bg-indigo-700 transition-colors duration-200 focus:outline-none"
//               aria-expanded={isExpanded}
//               aria-label={isExpanded ? "Collapse details" : "Expand details"}
//             >
//               {isExpanded ? "Hide Details" : "Show Details"}
//               <span
//                 className={`inline-block transition-transform duration-300 ${
//                   isExpanded ? "rotate-180" : "rotate-0"
//                 }`}
//               >
//                 <svg
//                   className="w-4 h-4"
//                   fill="none"
//                   stroke="currentColor"
//                   viewBox="0 0 24 24"
//                   xmlns="http://www.w3.org/2000/svg"
//                 >
//                   <path
//                     strokeLinecap="round"
//                     strokeLinejoin="round"
//                     strokeWidth={2}
//                     d="M19 9l-7 7-7-7"
//                   />
//                 </svg>
//               </span>
//             </button>
//           </div>

//           <div
//             className={`flex flex-col gap-2 transition-opacity duration-500 ${
//               isExpanded ? "opacity-100" : "opacity-0"
//             }`}
//           >
//             <p className="text-sm text-gray-500 flex items-start gap-2 min-w-[200px]">
//               <Info
//                 size={16}
//                 className="text-gray-400 mt-0.5 flex-shrink-0"
//                 aria-hidden="true"
//               />
//               <span className="font-semibold text-gray-700">Description:</span>
//               <span className="line-clamp-3">
//                 <TrimText text={itemData.description} maxLen={200} />
//               </span>
//             </p>
//             <p className="text-sm text-gray-500 flex items-center gap-2 min-w-[200px]">
//               <Tag size={16} className="text-gray-400" aria-hidden="true" />
//               <span className="font-semibold text-gray-700">Type:</span>
//               <span className="text-gray-900">{itemData.type}</span>
//             </p>
//             <p className="text-sm text-gray-500 flex items-center gap-2 min-w-[200px]">
//               <Package size={16} className="text-gray-400" aria-hidden="true" />
//               <span className="font-semibold text-gray-700">SKU:</span>
//               <span className="text-gray-900">{itemData.SKU_Code}</span>
//             </p>
//             <p className="text-sm text-gray-500 flex items-center gap-2 min-w-[200px]">
//               <Calendar
//                 size={16}
//                 className="text-gray-400"
//                 aria-hidden="true"
//               />
//               <span className="font-semibold text-gray-700">Exp. Del.:</span>
//               <span className="text-gray-900">
//                 {formatDateOnly(itemData.expectedDeliveryDate) || "—"}
//               </span>
//             </p>
//             <p className="text-sm text-gray-500 flex items-center gap-2 min-w-[200px]">
//               <Tag size={16} className="text-gray-400" aria-hidden="true" />
//               <span className="font-semibold text-gray-700">Status:</span>
//               <span
//                 className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
//                   itemData.status === "In Progress"
//                     ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200"
//                     : itemData.status === "Completed"
//                     ? "bg-green-50 text-green-700 ring-1 ring-green-200"
//                     : itemData.status === "Pending"
//                     ? "bg-red-50 text-red-700 ring-1 ring-red-200"
//                     : "bg-gray-50 text-gray-700 ring-1 ring-gray-200"
//                 }`}
//                 role="status"
//               >
//                 {getStatusIcon(itemData.status)}
//                 <span>{itemData.status}</span>
//               </span>
//             </p>
//           </div>
//         </div>
//       </div>

//       {/* BOM Table */}
//       <MaterialIssueTable
//         tableData={tableData}
//         issueQuantities={issueQuantities}
//         handleIssueQtyChange={handleIssueQtyChange}
//         issuedTillDate={issuedTillDate}
//         getStatusIcon={getStatusIcon}
//       />

//       {/* Additional Items Table */}
//       {additionalItems.length > 0 && (
//         <MaterialIssueTable
//           title="Additional Items"
//           tableData={additionalTableData}
//           issueQuantities={issueQuantities}
//           handleIssueQtyChange={(SKU_Code, value, maxQty) =>
//             handleIssueQtyChange(SKU_Code, value, maxQty, true)
//           }
//           issuedTillDate={additionalIssuedTillDate}
//           getStatusIcon={getStatusIcon}
//         />
//       )}

//       {/* Add Additional Item Form */}
//       <div className="mb-4 bg-white p-2 rounded-2xl shadow-lg border border-gray-100">
//         <h2 className="text-lg font-semibold text-gray-600">
//           Add Additional Item
//         </h2>
//         <div className="flex flex-col sm:flex-row gap-4 items-end">
//           <div className="flex-1">
//             <label className="text-xs font-semibold text-gray-600">Item</label>
//             <Select
//               value={newItem.consumed}
//               onChange={(selectedOption) =>
//                 setNewItem((prev) => ({ ...prev, consumed: selectedOption }))
//               }
//               options={availableComponents}
//               getOptionLabel={formatOptionLabel}
//               getOptionValue={(option) => option._id}
//               placeholder="Select Item..."
//               isSearchable
//               menuPosition="fixed"
//               styles={{
//                 menuPortal: (base) => ({
//                   ...base,
//                   zIndex: 9999,
//                 }),
//                 control: (provided) => ({
//                   ...provided,
//                   minHeight: "30px",
//                   height: "30px",
//                   borderRadius: "6px",
//                 }),
//                 valueContainer: (provided) => ({
//                   ...provided,
//                   height: "30px",
//                   padding: "0 6px",
//                 }),
//                 input: (provided) => ({
//                   ...provided,
//                   margin: 0,
//                 }),
//                 indicatorsContainer: (provided) => ({
//                   ...provided,
//                   height: "30px",
//                 }),
//               }}
//             />
//           </div>
//           <div className="w-full sm:w-32">
//             <label className="text-xs font-semibold text-gray-600">
//               Required Qty
//             </label>
//             <input
//               type="number"
//               min="0"
//               step="0.001"
//               value={newItem.quantity}
//               onChange={(e) =>
//                 setNewItem((prev) => ({ ...prev, quantity: e.target.value }))
//               }
//               className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none"
//               placeholder="Qty"
//             />
//           </div>
//           <button
//             onClick={handleAddItem}
//             className="flex items-center gap-2 px-3 text-xs py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-200 font-medium"
//           >
//             <Plus size={16} />
//             Add Item
//           </button>
//         </div>
//       </div>

//       <ToastContainer />
//     </div>
//   );
// };

// export default MaterialIssueDetail;
