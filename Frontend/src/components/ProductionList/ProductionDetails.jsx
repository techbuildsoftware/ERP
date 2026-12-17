import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  FileText,
  Calendar,
  Factory,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Building2,
  Box,
  Layers,
  Receipt,
  ClipboardList,
  PauseCircle,
  Ban,
  AlertTriangle,
} from "lucide-react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";
import { useTheme } from "../../context/ThemeContext";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import { TableLoader, TableError } from "../Universal/TableLoader";
import TrimText from "../Universal/TrimText";
import Loader from "../Universal/Loader";
import getProdStatusStyles from "../Universal/getProdStatusStyles";
import RedTextBadge from "../Universal/RedTextBadge"; // Assuming this path based on your previous files
import StatCard from "../Universal/StatCard";

const ProductionDetails = () => {
  const { productionPlanId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [canCancel, setCanCancel] = useState(true);
  const [statusChangeLoading, setStatusChangeLoading] = useState(false);
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  // Fetch production details
  const fetchProductionDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(
        `${backendUrl}/api/purchaseOrders/production-details/${productionPlanId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setData(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch production details");
    } finally {
      setLoading(false);
    }
  };

  // Check if production can be cancelled
  const checkCanCancel = async () => {
    try {
      const response = await axios.get(
        `${backendUrl}/api/purchaseOrders/production-plan/${productionPlanId}/can-cancel`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setCanCancel(response.data.canCancel);
    } catch (err) {
      console.error("Error checking cancel status:", err);
    }
  };

  useEffect(() => {
    if (productionPlanId) {
      fetchProductionDetails();
      checkCanCancel();
    }
  }, [productionPlanId, backendUrl, token]);

  // Handle status change (Hold/Cancelled)
  const handleStatusChange = async (newStatus) => {
    const currentStatus = data?.productionPlan?.status;
    
    // Don't allow status change if already cancelled
    if (currentStatus === 'Cancelled') {
      toast.error("This production has already been cancelled.");
      return;
    }

    // For cancel, check if allowed
    if (newStatus === 'Cancelled' && !canCancel) {
      Swal.fire({
        title: 'Cannot Cancel',
        text: 'This production cannot be cancelled because materials have already been issued or items have been inwarded. You can only put it "On Hold".',
        icon: 'warning',
        confirmButtonText: 'OK',
        confirmButtonColor: '#1457f5',
      });
      return;
    }

    // Show confirmation dialog
    const actionText = newStatus === 'On Hold' ? 'put on hold' : 'cancel';
    const result = await Swal.fire({
      title: `${newStatus === 'On Hold' ? 'Hold' : 'Cancel'} Production?`,
      input: 'textarea',
      inputLabel: `Reason for ${actionText}ing this production:`,
      inputPlaceholder: 'Enter your reason here...',
      showCancelButton: true,
      confirmButtonText: `Yes, ${actionText} it`,
      cancelButtonText: 'No, go back',
      confirmButtonColor: newStatus === 'On Hold' ? '#F59E0B' : '#EF4444',
      cancelButtonColor: '#6B7280',
      inputValidator: (value) => {
        if (!value) {
          return 'Please provide a reason!';
        }
      },
      html: newStatus === 'Cancelled' 
        ? `<div class="text-sm text-gray-600 mb-4">
            <p class="mb-2"><strong>Warning:</strong> Cancelling this production will:</p>
            <ul class="list-disc list-inside text-left">
              <li>Reverse all allocated quantities in inventory</li>
              <li>Cancel all material issue requests</li>
              <li>Remove the production plan reference from the PO</li>
            </ul>
          </div>`
        : `<div class="text-sm text-gray-600 mb-4">
            <p class="mb-2"><strong>Note:</strong> Putting production on hold will:</p>
            <ul class="list-disc list-inside text-left">
              <li>Prevent creating new production plans for this PO item</li>
              <li>Route any production inward to "Made to Stock" quantity</li>
            </ul>
          </div>`,
    });

    if (!result.isConfirmed) return;

    setStatusChangeLoading(true);
    try {
      const response = await axios.put(
        `${backendUrl}/api/purchaseOrders/production-plan/${productionPlanId}/status`,
        {
          status: newStatus,
          reason: result.value,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(response.data.message);
      
      // Refresh the data
      await fetchProductionDetails();
      await checkCanCancel();
    } catch (err) {
      const errorMessage = err.response?.data?.message || `Failed to ${actionText} production`;
      toast.error(errorMessage);
      
      if (err.response?.data?.hasProductionActivity) {
        Swal.fire({
          title: 'Cannot Cancel',
          text: errorMessage,
          icon: 'error',
          confirmButtonText: 'OK',
          confirmButtonColor: '#1457f5',
        });
      }
    } finally {
      setStatusChangeLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <Loader loading={true} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4">
        <TableError message={error || "Production details not found"} />
        <Link
          to="/production-list"
          className="mt-4 inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={16} />
          Back to Production List
        </Link>
      </div>
    );
  }

  const productionPlan = data.productionPlan || data;
  const materialIssues = Array.isArray(data.materialIssues) ? data.materialIssues : [];
  const materialIssueHistory = Array.isArray(data.materialIssueHistory) ? data.materialIssueHistory : [];
  const jobOrders = Array.isArray(data.jobOrders) ? data.jobOrders : [];
  const materialInwards = {
    purchase: Array.isArray(data.materialInwards?.purchase) ? data.materialInwards.purchase : [],
    jobWork: Array.isArray(data.materialInwards?.jobWork) ? data.materialInwards.jobWork : [],
  };
  const productionInwards = Array.isArray(data.productionInwards) ? data.productionInwards : [];
  const summary = {
    productionQty: 0,
    totalMaterialIssued: 0,
    totalJobWorkIssued: 0,
    totalMaterialInward: 0,
    ...(data.summary || {}),
  };
  const totalProductionInwardQty = productionInwards?.reduce((sum, item) => sum + (parseFloat(item.receivedQty) || 0), 0) || 0;

  return (
    <div className="p-2 sm:p-2 min-h-screen bg-gray-50">
      {/* Header */}
      <div className="mb-2">
        <Link
          to="/production-list"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-red-600 mb-2 text-sm font-medium transition-colors"
        >
          <ArrowLeft size={18} />
          Back to List
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                <Factory className="text-red-600" size={24} />
                 {/* Used standard Title style from your other pages */}
                <h1 className="text-xl font-bold text-red-600">
                    Production Details Report
                </h1>
            </div>
             <div className="bg-white px-3 py-1 rounded border border-gray-200 shadow-sm">
                <p className="text-l text-gray-700 uppercase font-semibold">
                    Production ID : <span className="text-red-600">#{productionPlan.productionId}</span>
                </p>
             </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="stat-cards-row">
        <StatCard
          icon={<Box size={16} />}
          iconBg="bg-blue-50" iconColor="text-blue-600"
          label="Target Qty" value={summary.productionQty}
          sub="Planned production" accent="border-blue-400"
        />
        <StatCard
          icon={<TrendingUp size={16} />}
          iconBg="bg-green-50" iconColor="text-green-600"
          label="Material Issued" value={summary.totalMaterialIssued.toFixed(2)}
          sub="Raw materials used" accent="border-green-400"
        />
        <StatCard
          icon={<Layers size={16} />}
          iconBg="bg-purple-50" iconColor="text-purple-600"
          label="Job Work Issued" value={summary.totalJobWorkIssued.toFixed(2)}
          sub="Sent to sub-contractors" accent="border-purple-400"
        />
        <StatCard
          icon={<TrendingDown size={16} />}
          iconBg="bg-orange-50" iconColor="text-orange-500"
          label="Material Inward" value={summary.totalMaterialInward.toFixed(2)}
          sub="Received from Job Work" accent="border-orange-400"
        />
        <StatCard
          icon={<Package size={16} />}
          iconBg="bg-indigo-50" iconColor="text-indigo-600"
          label="Produced Qty" value={totalProductionInwardQty.toFixed(2)}
          sub="Total items produced" accent="border-indigo-400"
        />
      </div>

      {/* Production Plan Information */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
          <FileText className="text-blue-600" size={20} />
          Production Plan Information
        </h2>
        <div className="overflow-x-auto w-full pb-2">
          <table className="w-full text-left whitespace-nowrap">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                <th className="pb-2 pr-4 font-medium">POR No.</th>
                <th className="pb-2 pr-4 font-medium">Customer</th>
                <th className="pb-2 pr-4 font-medium">Item Code</th>
                <th className="pb-2 pr-4 font-medium">Item Name</th>
                <th className="pb-2 pr-4 font-medium">Item Type</th>
                <th className="pb-2 pr-4 font-medium">Status & Actions</th>
                <th className="pb-2 pr-4 font-medium">Start Date</th>
                <th className="pb-2 pr-4 font-medium">End Date</th>
                <th className="pb-2 font-medium">Exp. Delivery</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-sm font-medium text-gray-800">
                <td className="pt-3 pr-4 align-top">{productionPlan.poId?.porNo || "N/A"}</td>
                <td className="pt-3 pr-4 align-top">
                  <span className="whitespace-normal break-words max-w-[150px] inline-block">
                    {productionPlan.poId?.customer?.customerName || "N/A"}
                  </span>
                </td>
                <td className="pt-3 pr-4 align-top">
                  {productionPlan.itemDetails?.SKU_Code || productionPlan.itemInfo?.SKU_Code || "N/A"}
                </td>
                <td className="pt-3 pr-4 align-top">
                  <span className="whitespace-normal break-words max-w-[200px] inline-block">
                    {productionPlan.itemDetails?.itemName || productionPlan.itemInfo?.itemName || "N/A"}
                  </span>
                </td>
                <td className="pt-3 pr-4 align-top">
                  <span
                    className={`inline-block px-2 py-0.5 text-xs rounded font-medium ${
                      productionPlan.itemDetails?.type === "FG"
                        ? "bg-blue-100 text-blue-800"
                        : productionPlan.itemDetails?.type === "SFG"
                        ? "bg-green-100 text-green-800"
                        : "bg-orange-100 text-orange-800"
                    }`}
                  >
                    {productionPlan.itemDetails?.type || productionPlan.itemInfo?.type || "Unknown"}
                  </span>
                </td>
                <td className="pt-3 pr-4 align-top min-w-[200px]">
                  <div className="flex items-start flex-col gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-1 text-xs rounded font-medium ${getProdStatusStyles(productionPlan.status)}`}
                      >
                        {productionPlan.status}
                      </span>
                      
                      {/* Status Change Buttons */}
                      {productionPlan.status !== 'Cancelled' && productionPlan.status !== 'Completed' && productionPlan.status !== 'Fully Dispatched' && (
                        <div className="flex items-center gap-2">
                          {/* Hold Button */}
                          {productionPlan.status !== 'On Hold' && (
                            <button
                              onClick={() => handleStatusChange('On Hold')}
                              disabled={statusChangeLoading}
                              className="flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-300 rounded hover:bg-amber-100 transition-colors disabled:opacity-50"
                            >
                              <PauseCircle size={10} />
                              {statusChangeLoading ? '...' : 'Hold'}
                            </button>
                          )}
                          
                          {/* Cancel Button */}
                          <button
                            onClick={() => handleStatusChange('Cancelled')}
                            disabled={statusChangeLoading || !canCancel}
                            title={!canCancel ? 'Cannot cancel - materials issued' : 'Cancel production'}
                            className={`flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded transition-colors disabled:opacity-50 ${
                              canCancel 
                                ? 'text-red-700 bg-red-50 border border-red-300 hover:bg-red-100' 
                                : 'text-gray-500 bg-gray-100 border border-gray-300 cursor-not-allowed'
                            }`}
                          >
                            <Ban size={10} />
                            {statusChangeLoading ? '...' : 'Cancel'}
                          </button>
                          
                          {!canCancel && (
                            <span className="text-xs text-amber-600" title="Production has activity">
                              <AlertTriangle size={12} />
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {/* Reasons */}
                    {productionPlan.status === 'On Hold' && productionPlan.holdReason && (
                      <div className="w-full text-[11px] text-amber-700 bg-amber-50 p-1 rounded border border-amber-100">
                        <span className="font-bold">Reason:</span> {productionPlan.holdReason}
                      </div>
                    )}
                    {productionPlan.status === 'Cancelled' && productionPlan.cancelledReason && (
                      <div className="w-full text-[11px] text-red-700 bg-red-50 p-1 rounded border border-red-100">
                        <span className="font-bold">Reason:</span> {productionPlan.cancelledReason}
                      </div>
                    )}
                  </div>
                </td>
                <td className="pt-3 pr-4 align-top">
                  {productionPlan.startDate ? formatDateOnly(productionPlan.startDate) : "N/A"}
                </td>
                <td className="pt-3 pr-4 align-top">
                  {productionPlan.endDate ? formatDateOnly(productionPlan.endDate) : "N/A"}
                </td>
                <td className="pt-3 align-top">
                  {productionPlan.expectedDeliveryDate
                    ? formatDateOnly(productionPlan.expectedDeliveryDate)
                    : "N/A"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Components Table */}
        {productionPlan.components && productionPlan.components.length > 0 && (
          <div className="mt-2">
            <h3 className="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Components Required</h3>
            {/* Standardized Table Wrapper */}
            <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
              <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
                <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">SKU Code</th>
                    <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Item Name</th>
                    <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Type</th>
                    <th className="px-3 py-2 text-right font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Required Qty</th>
                    <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">UOM</th>
                  </tr>
                </thead>
                <tbody>
                  {productionPlan.components.map((component, idx) => (
                    <tr key={idx} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                      <td className="px-3 py-2">{component.SKU_Code || component.itemDetails?.SKU_Code || "N/A"}</td>
                      <td className="px-3 py-2"><TrimText text={component.itemName || component.itemDetails?.itemName || "N/A"} /></td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                            component.type === "RM"
                              ? "bg-orange-100 text-orange-800"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {component.type || component.itemDetails?.type || "Unknown"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{component.requiredQty || "0"}</td>
                      <td className="px-3 py-2">{component.itemDetails?.uom || "Nos"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Material Issues Table */}
      {materialIssues && materialIssues.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
            <Package className="text-green-600" size={20} />
            Material Issues ({materialIssues.length})
          </h2>
          <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
            <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
              <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Issue ID</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Item Code</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Item Name</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Type</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Status</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Created At</th>
                </tr>
              </thead>
              <tbody>
                {materialIssues.map((issue) => (
                  <tr key={issue._id} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                    <td className="px-3 py-2">
                      <Link
                        to={`/material-issue/${encodeURIComponent(issue.productionPlanId?.productionId || "N/A")}/${issue._id}`}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        {issue.issueId}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{issue.SKU_Code}</td>
                    <td className="px-3 py-2"><TrimText text={issue.itemName || "-"} /></td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                          issue.type === "FG"
                            ? "bg-blue-100 text-blue-800"
                            : issue.type === "SFG"
                            ? "bg-green-100 text-green-800"
                            : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {issue.type}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                          issue.status === "Completed"
                            ? "bg-green-100 text-green-800"
                            : issue.status === "In Progress"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {issue.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-600">
                      {issue.createdAt ? formatDateWithTime(issue.createdAt) : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Material Issue History Table */}
      {materialIssueHistory && materialIssueHistory.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
            <ClipboardList className="text-purple-600" size={20} />
            Material Issue History ({materialIssueHistory.length})
          </h2>
          <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
            <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
              <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Issue ID</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Item Code</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Item Name</th>
                  <th className="px-3 py-2 text-right font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Issued Qty</th>
                  <th className="px-3 py-2 text-right font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Floor Qty</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Issued At</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Issued By</th>
                </tr>
              </thead>
              <tbody>
                {materialIssueHistory.map((history, idx) => (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                    <td className="px-3 py-2">{history.issueId}</td>
                    <td className="px-3 py-2">{history.SKU_Code}</td>
                    <td className="px-3 py-2"><TrimText text={history.itemName || "-"} /></td>
                    <td className="px-3 py-2 text-right font-mono">{parseFloat(history.issuedQty || 0).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{parseFloat(history.floorQty || 0).toFixed(2)}</td>
                    <td className="px-3 py-2 text-xs text-gray-600">
                      {history.issuedAt ? formatDateWithTime(history.issuedAt) : "N/A"}
                    </td>
                    <td className="px-3 py-2">{history.createdBy?.username || "N/A"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Job Orders Table */}
      {jobOrders && jobOrders.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
            <Building2 className="text-indigo-600" size={20} />
            Job Orders ({jobOrders.length})
          </h2>
          <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
            <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
              <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Job Order No.</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Vendor</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Date</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Due Date</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Type</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Status</th>
                </tr>
              </thead>
              <tbody>
                {jobOrders.map((jo) => (
                  <tr key={jo._id} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                    <td className="px-3 py-2 font-medium">{jo.jobOrderNo}</td>
                    <td className="px-3 py-2">
                      {jo.vendor?.companyName || jo.vendor?.vendorId?.companyName || "N/A"}
                    </td>
                    <td className="px-3 py-2 text-xs">{jo.date ? formatDateOnly(jo.date) : "N/A"}</td>
                    <td className="px-3 py-2 text-xs">{jo.jobDueDate ? formatDateOnly(jo.jobDueDate) : "N/A"}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                          jo.manufacturingType === "inhouse"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {jo.manufacturingType === "inhouse" ? "Inhouse" : "Vendor"}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                          jo.status === "Completed"
                            ? "bg-green-100 text-green-800"
                            : jo.status === "Closed"
                            ? "bg-gray-100 text-gray-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {jo.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Material Inwards Tables */}
      {(materialInwards.purchase.length > 0 || materialInwards.jobWork.length > 0) && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
            <Receipt className="text-orange-600" size={20} />
            Material Inwards
          </h2>

          {/* Purchase Material Inwards */}
          {materialInwards.purchase.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Purchase GRN ({materialInwards.purchase.length})</h3>
              <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
                <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
                  <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">GRN No.</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Invoice No.</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Supplier</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Date</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materialInwards.purchase.map((inward) => (
                      <tr key={inward._id} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                        <td className="px-3 py-2 font-medium">{inward.grnNo}</td>
                        <td className="px-3 py-2">{inward.invoiceNo}</td>
                        <td className="px-3 py-2">
                          {inward.supplier?.companyName || inward.supplier?.vendorId?.companyName || "N/A"}
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {inward.invoiceDate ? formatDateOnly(inward.invoiceDate) : "N/A"}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                              inward.poStatus === "Completed"
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {inward.poStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Job Work Material Inwards */}
          {materialInwards.jobWork.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Job Work GRN ({materialInwards.jobWork.length})</h3>
              <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
                <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
                  <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">GRN No.</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Invoice No.</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Supplier</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Date</th>
                      <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materialInwards.jobWork.map((inward) => (
                      <tr key={inward._id} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                        <td className="px-3 py-2 font-medium">{inward.grnNo}</td>
                        <td className="px-3 py-2">{inward.invoiceNo}</td>
                        <td className="px-3 py-2">
                          {inward.supplier?.companyName || inward.supplier?.vendorId?.companyName || "N/A"}
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {inward.invoiceDate ? formatDateOnly(inward.invoiceDate) : "N/A"}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-1.5 py-0.5 text-xs rounded font-medium ${
                              inward.poStatus === "Completed"
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {inward.poStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Production Inwards Table */}
      {productionInwards && productionInwards.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
            <CheckCircle className="text-green-600" size={20} />
            Production Inwards ({productionInwards.length})
          </h2>
          <div className="overflow-x-auto overflow-y-auto max-h-[300px] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
            <table className="min-w-full table-auto text-sm border-collapse border-spacing-0">
              <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-20 shadow-sm">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Inward No.</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Job Order No.</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Date</th>
                  <th className="px-3 py-2 text-right font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Total Items</th>
                  <th className="px-3 py-2 text-left font-semibold sticky top-0 bg-gray-200 border-b border-gray-300">Created At</th>
                </tr>
              </thead>
              <tbody>
                {productionInwards.map((inward) => (
                  <tr key={inward._id} className="border-b border-gray-100 hover:bg-red-50 transition-colors duration-200">
                    <td className="px-3 py-2 font-medium">{inward.inwardNo}</td>
                    <td className="px-3 py-2">{inward.jobOrderNo}</td>
                    <td className="px-3 py-2 text-xs">{inward.date ? formatDateOnly(inward.date) : "N/A"}</td>
                    <td className="px-3 py-2 text-right">{inward.items?.length || 0}</td>
                    <td className="px-3 py-2 text-xs">
                      {inward.createdAt ? formatDateWithTime(inward.createdAt) : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {materialIssues.length === 0 &&
        materialIssueHistory.length === 0 &&
        jobOrders.length === 0 &&
        materialInwards.purchase.length === 0 &&
        materialInwards.jobWork.length === 0 &&
        productionInwards.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <Clock className="mx-auto text-gray-300 mb-4" size={48} />
            <p className="text-gray-500 font-medium">No activities recorded for this production plan yet.</p>
          </div>
        )}
      
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
};

export default ProductionDetails;
