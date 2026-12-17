import React, { useState, useMemo, useCallback } from "react";
import axios from "axios";
import ReactPaginate from "react-paginate";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Search, FileText, CheckCircle, XCircle, Filter } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import { FaFilePdf } from "react-icons/fa";
import { formatDateOnly, formatDateWithTime } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";
import { FaFilter } from "react-icons/fa";
import ConfirmDialog from "../Universal/ConfirmDialog";
import RejectDialog from "../Universal/RejectDialog";
import PurchaseOrderPDF, { downloadApprovedPO, generateApprovedPOBlob } from "./PurchaseOrderPDF";
import useServerPagination from "../../hooks/useServerPagination";
import { useLocation } from "react-router-dom";
function PurchaseOrderManagement() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get("status") || "All";

  const [error, setError] = useState("");
  const [expandedRows, setExpandedRows] = useState({});
  const [activeTab, setActiveTab] = useState(initialTab);
  const [showFilters, setShowFilters] = useState(false);
  const [processingPO, setProcessingPO] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, po: null });
  const [rejectDialog, setRejectDialog] = useState({ isOpen: false, po: null });
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const fetchPurchaseOrders = useCallback(
    async (params) => {
      const response = await axios.get(`${backendUrl}/api/inventory/purchase-orders/all`, {
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          searchQuery: params.searchQuery || "",
          status: params.status || "All",
          refreshKey: params.refreshKey || 0,
        },
        headers: { Authorization: `Bearer ${token}` },
        signal: params.signal,
      });
      return response.data;
    },
    [backendUrl, token]
  );

  const {
    data: purchaseOrders,
    loading,
    error: paginationError,
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    searchQuery,
    handlePageChange,
    updateFilters,
    updateSearchQuery,
  } = useServerPagination({
    fetchData: fetchPurchaseOrders,
    initialFilters: {
      status: initialTab,
      refreshKey: 0,
    },
    itemsPerPage: 25,
    preloadPages: 1,
    debounceMs: 300,
  });

  React.useEffect(() => {
    setError(paginationError || "");
  }, [paginationError]);

  // Toggle row expansion
  const toggleRow = (poNumber) => {
    setExpandedRows((prev) => ({
      ...prev,
      [poNumber]: !prev[poNumber],
    }));
  };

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

  // Handle Accept PO
  const handleAcceptPO = async (po) => {
    setConfirmDialog({ isOpen: true, po });
  };

  // Upload PDF to server
  const uploadApprovalPDF = async (pdfBlob, purchaseOrderNo, vendorName) => {
    try {
      const formData = new FormData();
      formData.append(
        "file",
        pdfBlob,
        `PO_${vendorName}_${purchaseOrderNo}.pdf`
      );
      const token = localStorage.getItem("token");
      const response = await axios.post(`${backendUrl}/api/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data.fileUrls[0]; // Return the first (and only) file URL
    } catch (error) {
      console.error("Failed to upload PDF:", error);
      throw new Error(`Failed to upload PDF: ${error.message}`);
    }
  };

  // Confirm approval
  const confirmApproval = async () => {
    const po = confirmDialog.po;
    if (!po) return;

    setConfirmDialog({ isOpen: false, po: null });
    setProcessingPO(po.enquireNo);
    try {
      // Generate PDF blob for approved PO
      toast.info("Generating Purchase Order PDF...", { autoClose: 2000 });
      const pdfData = await transformPOToPDFFormat(po);
      const pdfBlob = await generateApprovedPOBlob(pdfData);
      
      // Upload PDF to server
      toast.info("Uploading Purchase Order PDF...", { autoClose: 2000 });
      const approvalPdfUrl = await uploadApprovalPDF(
        pdfBlob,
        po.purchaseOrderNo || po.enquireNo,
        po.vendor?.vendorName || "Vendor"
      );
      
      // Send approval request with PDF URL
      const response = await axios.post(
        `${backendUrl}/api/inventory/purchase-orders/approve`,
        {
          enquireNo: po.enquireNo,
          status: "Approved",
          items: po.items.map((item) => ({
            SKU_Code: item.SKU_Code,
            approvalStatus: item.itemStatus === "Rejected" ? "Rejected" : "Approved",
            rejectionReason: item.rejectionReason || "",
            lastPurchaseRate: item.lastPurchaseRate,
            totalPrice: item.totalPrice,
          })),
          approvalPdfUrl: approvalPdfUrl,
          poRejectionReason: po.poRejectionReason || "",
          poVertical: po.poVertical || "",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(`Purchase Order ${po.purchaseOrderNo || po.enquireNo} approved successfully!`);
      
      // Refresh data from server to ensure we have the latest information
      updateFilters({ refreshKey: Date.now() });
    } catch (err) {
      console.error("Error approving purchase order:", err);
      toast.error(err.response?.data?.message || "Failed to approve purchase order");
    } finally {
      setProcessingPO(null);
    }
  };

  // Close confirmation dialog
  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, po: null });
  };

  // Close rejection dialog
  const closeRejectDialog = () => {
    setRejectDialog({ isOpen: false, po: null });
  };

  // Handle Reject PO
  const handleRejectPO = async (po) => {
    setRejectDialog({ isOpen: true, po });
  };

  // Confirm rejection
  const confirmRejection = async (rejectionReason) => {
    const po = rejectDialog.po;
    if (!po) return;

    if (!rejectionReason || !rejectionReason.trim()) {
      toast.error("Rejection reason is required");
      return;
    }

    setRejectDialog({ isOpen: false, po: null });
    setProcessingPO(po.enquireNo);
    try {
      const response = await axios.post(
        `${backendUrl}/api/inventory/purchase-orders/approve`,
        {
          enquireNo: po.enquireNo,
          status: "Rejected",
          items: po.items.map((item) => ({
            SKU_Code: item.SKU_Code,
            approvalStatus: "Rejected",
            rejectionReason: rejectionReason,
            lastPurchaseRate: item.lastPurchaseRate,
            totalPrice: item.totalPrice,
          })),
          poRejectionReason: rejectionReason,
          poVertical: po.poVertical || "",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success(`Purchase Order ${po.purchaseOrderNo || po.enquireNo} rejected successfully!`);
      
      // Refresh data from server to ensure we have the latest information
      updateFilters({ refreshKey: Date.now() });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reject purchase order");
    } finally {
      setProcessingPO(null);
    }
  };

  // Company information for PDF
  const COMPANY_INFO = {
    companyName: "BuildSoftware Pvt Ltd.",
    address: "42, Tech Park Road, Whitefield, Bengaluru",
    gstin: "29AABCB1234F1Z5",
    state: "Karnataka",
    stateCode: "560001",
    email: "purchase@buildsoftware.io",
  };

  // Transform purchase order data to PDF format
  const transformPOToPDFFormat = async (po) => {
    try {
      const vendorDetails = po.vendor || {};
      
      // Fetch vertical details if poVertical is set
      let companyInfo = COMPANY_INFO;
      if (po.poVertical) {
        try {
          const response = await axios.get(`${backendUrl}/api/verticals`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const vertical = response.data.find(v => v.verticalName === po.poVertical);
          if (vertical) {
            companyInfo = {
              companyName: vertical.verticalName,
              address: vertical.address,
              gstin: vertical.gstNumber,
              state: COMPANY_INFO.state, // Keep default state
              stateCode: COMPANY_INFO.stateCode, // Keep default stateCode
              email: COMPANY_INFO.email, // Keep default email
            };
          }
        } catch (err) {
          console.error('Failed to fetch vertical details:', err);
          // Use po.poVertical as company name if API fails
          companyInfo = {
            ...COMPANY_INFO,
            companyName: po.poVertical,
          };
        }
      }
      
      const primaryContact =
        vendorDetails?.contacts?.find((contact) => contact.status === "Active") ||
        vendorDetails?.contacts?.[0] ||
        null;

      let contactPerson = primaryContact?.contactPerson || "";
      let mobile = primaryContact?.phone || "";
      let email = primaryContact?.email || vendorDetails?.email || "";

      if ((!contactPerson || !mobile || !email) && vendorDetails?.contact) {
        const contactStr = String(vendorDetails.contact);
        const phoneMatch = contactStr.match(/(\+?\d[\d\s-]{8,})/);
        const emailMatch = contactStr.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (!mobile && phoneMatch) mobile = phoneMatch[1];
        if (!email && emailMatch) email = emailMatch[1];
        if (!contactPerson) contactPerson = contactStr.split(/[,\n]/)[0].trim();
      }
      
      // Format vendor address - use available fields (address only, city/state/pincode shown separately in PDF)
      const vendorAddress = vendorDetails?.address || "";

      // Transform items - show all items for approved POs, or only approved items for pending POs
      const pdfItems = po.items
        .filter(item => {
          if (po.status === "Approved") {
            // For approved POs, show all items
            return true;
          } else {
            // For pending POs, show only approved items
            return item.itemStatus === "Approved";
          }
        })
        .map((item) => ({
          itemCode: item.SKU_Code || "",
          itemName: item.itemName || "",
          description: item.description || "",
          category: item.hsnSac || "",
          quantity: item.quantity || 0,
          uom: item.uom || "",
          rate: item.lastPurchaseRate || 0,
          amount: item.totalPrice || 0,
          deliveryDate: formatDateOnly(po.lastDeliveryDate) || "",
        }));

      // Calculate totals - calculate GST per item if gstPercentage is available
      const subtotal = pdfItems.reduce((sum, item) => sum + (item.amount || 0), 0);
      // Note: GST calculation per item would require gstPercentage in item data
      // For now, we'll use a default or calculate based on first item's GST if available
      const gstPercentage = po.items[0]?.gstPercentage || 0;
      const gstAmount = (subtotal * gstPercentage) / 100;
      const totalAmount = subtotal + gstAmount;

      return {
        invoiceTo: {
          companyName: companyInfo.companyName,
          address: companyInfo.address,
          gstin: companyInfo.gstin,
          state: companyInfo.state,
          stateCode: companyInfo.stateCode,
          email: companyInfo.email,
        },
        supplier: {
          companyName: vendorDetails?.vendorName || "",
          address: vendorAddress,
          city: vendorDetails?.city || "",
          pinCode: vendorDetails?.postalCode || "",
          state: vendorDetails?.state || "",
          country: vendorDetails?.country || "",
          gstin: vendorDetails?.gstin || "",
          vendorCode: vendorDetails?.vendorCode || "",
          contactPerson: contactPerson || "",
          mobile: mobile || "",
          email: email || vendorDetails?.email || "",
          priceTerms: vendorDetails?.priceTerms || "", // Include priceTerms from vendor master
          paymentTerms: vendorDetails?.paymentTerms || "", // Include paymentTerms from vendor master
        },
        consignee: {
          companyName: companyInfo.companyName,
        },
        purchaseOrderNo: po.purchaseOrderNo || po.enquireNo || "",
        enquireNo: po.enquireNo || "",
        date: po.date || formatDateOnly(po.createdAt) || new Date().toLocaleDateString("en-GB"),
        commercialTerms: vendorDetails?.priceTerms || "",
        price: totalAmount > 0 ? `Total: ${totalAmount.toFixed(2)}` : (subtotal > 0 ? `Total: ${subtotal.toFixed(2)}` : ""),
        paymentTerms: vendorDetails?.paymentTerms || "NA",
        jurisdiction: "Bengaluru",
        gstTerms: "Extra as applicable",
        items: pdfItems,
        totals: {
          subtotal,
          gstAmount,
          totalAmount,
        },
      };
    } catch (error) {
      console.error("Error transforming PO to PDF format:", error);
      throw error;
    }
  };

  // Handle PDF generation
  const handleGeneratePDF = async (po, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      toast.info("Generating PDF...", { autoClose: 1000 });
      
      const pdfData = await transformPOToPDFFormat(po);
      await downloadApprovedPO(pdfData);
      
      toast.success("PDF generated successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF. Please try again.");
    }
  };

  // Sort current page rows for stable display
  const filteredPOs = useMemo(() => {
    const filtered = [...purchaseOrders].sort((a, b) => {
      const dateA = new Date(a?.createdAt || 0);
      const dateB = new Date(b?.createdAt || 0);
      return dateB - dateA; // Descending order (newest first)
    });

    return filtered;
  }, [purchaseOrders]);

  return (
    <div className="p-4">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <FileText size={20} />
            <RedTextBadge label="Purchase Order Management" />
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
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by PO Number, Enquiry Number, or Vendor Name"
              value={searchQuery}
              onChange={(e) => updateSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-xs text-gray-700 placeholder-gray-400"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-1.5">
            {["All", "Pending", "Partially Approved", "Approved", "Rejected", "Delivered"].map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  updateFilters({ status: tab });
                }}
                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition whitespace-nowrap shadow-sm ${
                  activeTab === tab
                    ? "bg-blue-600 text-white shadow-blue-500/30"
                    : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      <div
        className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-md rounded-md border border-gray-200 scrollbar-thin"
        style={{ scrollbarWidth: "thin" }}
      >
        <table className="min-w-full table-auto border-collapse text-sm whitespace-nowrap">
          <thead className="sticky top-0 z-5 bg-gray-200 text-nowrap text-xs text-left text-gray-800">
            <tr>
              {[
                "#",
                "Created At",
                "Enquiry",
                "Date",
                "Purchase Order No",
                "Vendor Name",
                "Last Delivery Date",
                "Total Amount",
                "PDF",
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
            {loading ? (
              <TableLoader />
            ) : error ? (
              <TableError message={error} />
            ) : !filteredPOs || filteredPOs.length === 0 ? (
              <TableNoData message="No purchase orders found." />
            ) : (
              filteredPOs.map((po, index) => (
                <React.Fragment key={po.enquireNo}>
                  <tr
                    className={`text-xs border border-b divide-x divide-gray-200 text-gray-700 border-gray-200 hover:bg-red-50 cursor-pointer ${
                      po?.status === "Approved"
                        ? "bg-green-50"
                        : po?.status === "Rejected"
                        ? "bg-red-50"
                        : po?.status === "Partially Approved"
                        ? "bg-blue-50"
                        : "bg-white"
                    }`}
                    onClick={() => toggleRow(po.enquireNo)}
                  >
                    <td className="px-2 py-1">{index + 1}</td>
                    <td className="px-2 py-1 text-nowrap">
                      {formatDateWithTime(po?.createdAt)}
                    </td>
                    <td className="px-2 py-1 font-medium text-gray-700">
                      <div className="flex items-center gap-2">
                        {po?.enquireNo}
                        {isCreatedToday(po?.createdAt) && (
                          <span className="px-2 py-0.5 text-[10px] bg-green-100 text-green-700 rounded-md font-semibold">
                            NEW
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-1 text-nowrap">
                      {(po?.date)}
                    </td>
                    <td className="px-2 py-1 font-medium">
                      {po?.purchaseOrderNo || '-'}
                    </td>
                    <td className="px-2 py-1">{po?.vendor?.vendorName}</td>
                    <td className="px-2 py-1">
                      {formatDateOnly(po?.lastDeliveryDate) || "Not set"}
                    </td>
                    <td className="px-2 py-1">
                      ₹{(po?.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={(e) => handleGeneratePDF(po, e)}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 cursor-pointer"
                        title="Generate Purchase Order PDF"
                      >
                        <FaFilePdf size={14} />
                      </button>
                    </td>
                    <td className="px-2 py-1">
                      <span
                        className={`${
                          po?.status === "Approved"
                            ? "text-green-600"
                            : po?.status === "Rejected"
                            ? "text-red-600"
                            : po?.status === "Pending"
                            ? "text-yellow-600"
                            : po?.status === "Delivered"
                            ? "text-purple-600"
                            : "text-gray-600"
                        } font-medium`}
                      >
                        {po?.status}
                      </span>
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex gap-1">
                        {(po?.status === "Pending" || po?.status === "Partially Approved") && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcceptPO(po);
                              }}
                              disabled={processingPO === po.enquireNo}
                              className="text-green-600 hover:text-green-700 disabled:text-gray-400 disabled:cursor-not-allowed transition text-xs"
                              title="Approve PO"
                            >
                              <CheckCircle size={14} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRejectPO(po);
                              }}
                              disabled={processingPO === po.enquireNo}
                              className="text-red-600 hover:text-red-700 disabled:text-gray-400 disabled:cursor-not-allowed transition text-xs"
                              title="Reject PO"
                            >
                              <XCircle size={14} />
                            </button>
                          </>
                        )}
                        {processingPO === po.enquireNo && (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedRows[po?.enquireNo] && (
                    <tr>
                      <td colSpan="11" className="p-2">
                        <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
                          <table className="min-w-full table-auto border-collapse text-xs">
                            <thead className="bg-gray-200 text-nowrap text-xs text-left text-gray-700">
                              <tr>
                                <th className="p-2 font-medium">#</th>
                                <th className="p-2 font-medium">SKU Code</th>
                                <th className="p-2 font-medium">Item Name</th>
                                <th className="p-2 font-medium">Desc.</th>
                                <th className="p-2 font-medium">HSN/SAC</th>
                                <th className="p-2 font-medium">Type</th>
                                <th className="p-2 font-medium" title="Short Stock">S. S.</th>
                                <th className="p-2 font-medium" title="Stock Uom">Stk. Uom</th>
                                <th className="p-2 font-medium" title="Purchase Qty">Pur. Qty.</th>
                                <th className="p-2 font-medium" title="Purchase Uom">Pur. Uom</th>
                                <th className="p-2 font-medium" title="Sugg. MIP Stock">S.M. Stock</th>
                                <th className="p-2 font-medium" title="Stock Uom">Stk. Uom</th>
                                <th className="p-2 font-medium" title="Last Purchase Price">Rate</th>
                                <th className="p-2 font-medium">Total</th>
                                <th className="p-2 font-medium">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {po?.items.map((item, index) => (
                                <tr
                                  key={`${item.SKU_Code}-${index}`}
                                  className="text-xs border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-gray-50"
                                >
                                  <td className="px-2 py-1">{index + 1}</td>
                                  <td className="px-2 py-1 font-bold">
                                    {item?.SKU_Code}
                                  </td>
                                  <td className="px-2 py-1 min-w-64">
                                    {item?.itemName}
                                  </td>
                                  <td className="px-2 py-1">
                                    {item?.description}
                                  </td>
                                  <td className="px-2 py-1">{item?.hsnSac}</td>
                                  <td className="px-2 py-1">{item.type}</td>
                                  <td className="px-2 py-1 text-red-600">
                                    {Math.round(Number(item?.availableStock) || 0)}
                                  </td>
                                  <td className="px-2 py-1">
                                    {item?.conversionUom}
                                  </td>
                                  <td className="px-2 py-1 text-blue-600 font-medium">
                                    {item?.quantity}
                                  </td>
                                  <td className="px-2 py-1">{item.uom}</td>
                                  <td className="px-2 py-1 text-green-600 font-medium">
                                    {item?.suggestedMipStock != null ? Number(Number(item.suggestedMipStock).toFixed(4)) : ""}
                                  </td>
                                  <td className="px-2 py-1">
                                    {item?.conversionUom}
                                  </td>
                                  <td className="px-2 py-1">
                                    ₹{(item?.lastPurchaseRate || 0).toFixed(2)}
                                  </td>
                                  <td className="px-2 py-1">
                                    ₹{(item?.totalPrice || 0).toFixed(2)}
                                  </td>
                                  <td className="px-2 py-1">
                                    <span
                                      className={`${
                                        item?.itemStatus === "Approved"
                                          ? "text-green-600"
                                          : item?.itemStatus === "Rejected"
                                          ? "text-red-600"
                                          : "text-yellow-600"
                                      } font-medium`}
                                    >
                                      {item?.itemStatus}
                                      {item?.rejectionReason &&
                                        ` (${item?.rejectionReason})`}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
        <div className="text-xs text-gray-700">
          Showing {totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
          {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
        </div>
        <ReactPaginate
          previousLabel={"Prev"}
          nextLabel={"Next"}
          breakLabel={"..."}
          pageCount={totalPages}
          onPageChange={({ selected }) => handlePageChange(selected + 1)}
          forcePage={Math.max(currentPage - 1, 0)}
        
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
      
      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={closeConfirmDialog}
        onConfirm={confirmApproval}
        title="Confirm Approval"
        message={`Are you sure you want to approve Purchase Order ${confirmDialog.po?.purchaseOrderNo || confirmDialog.po?.enquireNo}?`}
        confirmText="Approve"
        cancelText="Cancel"
        isLoading={processingPO === confirmDialog.po?.enquireNo}
      />

      {/* Rejection Dialog */}
      <RejectDialog
        isOpen={rejectDialog.isOpen}
        onClose={closeRejectDialog}
        onConfirm={confirmRejection}
        title="Reject Purchase Order"
        message={`Please provide a reason for rejecting Purchase Order ${rejectDialog.po?.purchaseOrderNo || rejectDialog.po?.enquireNo}:`}
        confirmText="Reject"
        cancelText="Cancel"
        isLoading={processingPO === rejectDialog.po?.enquireNo}
      />

      <ToastContainer />
    </div>
  );
}

export default PurchaseOrderManagement;
