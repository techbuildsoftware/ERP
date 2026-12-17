import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Search, FileText, Briefcase } from "lucide-react";
import { TableError, TableLoader, TableNoData } from "../Universal/TableLoader";
import TrimText from "../Universal/TrimText.jsx";
import { FaSearch, FaFilter } from "react-icons/fa"; // Added FaFilter import
import { useTheme } from "../../context/ThemeContext";
import RedTextBadge from "../Universal/RedTextBadge";

function JobOrderTable({
  searchTerm,
  setSearchTerm,
  isLoading,
  setIsLoading,
  error,
  setError,
  jobData,
  setJobData,
  selectedItems,
  setSelectedItems,
  setIsModalOpen,
}) {
  const [showFilters, setShowFilters] = useState(false); // Added for filter toggle
  const { backendUrl } = useTheme();

  // Fetch SFGs with components (no vendor dependency - vendors will be fetched when modal opens)
  useEffect(() => {
    const fetchSFGs = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${backendUrl}/api/job-orders/sfgs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const sfgData = response.data.map((sfg) => {
          const isFG = (sfg.type || "").toUpperCase() === "FG";
          // Vendor options will be populated when modal opens and vendors are fetched
          const vendorOptions = [];

          const components = Array.isArray(sfg.components)
            ? sfg.components.map((comp) => ({
                consumed: {
                  itemId: comp.consumed?.itemId,
                  SKU_Code: comp.consumed?.SKU_Code,
                  itemName: comp.consumed?.itemName,
                  description: comp.consumed?.description || "",
                  hsnSac: comp.consumed?.hsnSac || "",
                  type: comp.consumed?.type || "RM",
                  uom: comp.consumed?.uom || "unit",
                },
                quantity: comp.quantity || 0,
              }))
            : [];

          const rawMaterials = Array.isArray(sfg.rawMaterials)
            ? sfg.rawMaterials.map((rm) => ({
                consumed: {
                  itemId: rm.consumed?.itemId,
                  SKU_Code: rm.consumed?.SKU_Code,
                  itemName: rm.consumed?.itemName,
                  description: rm.consumed?.description || "",
                  hsnSac: rm.consumed?.hsnSac || "",
                  type: rm.consumed?.type || "RM",
                  uom: rm.consumed?.uom || "unit",
                },
                quantity: rm.quantity || 0,
              }))
            : [];

          return {
            SKU_Code: sfg.SKU_Code,
            customerName: sfg.customerName || "N/A",
            itemName: sfg.itemName,
            description: sfg.description,
            hsnSac: sfg.hsnSac,
            type: sfg.type,
            uom: sfg.uom,
            qty: sfg.pendingQty ?? sfg.requiredQty ?? 0,
            requiredQty: sfg.requiredQty || 0,
            pendingQty: sfg.pendingQty ?? sfg.requiredQty ?? 0,
            vendor: "",
            manufacturingType: "inhouse",
            expectedDeliveryDate: "",
            itemVendors: vendorOptions,
            attachments: [],
            selected: false,
            productionIId: sfg.productionItemId,
            productionItemId: sfg._id,
            poNo: sfg.poNo || "N/A",
            components,
            rawMaterials,
            isFG,
          };
        });
        setJobData(sfgData);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch SFGs");
      } finally {
        setIsLoading(false);
      }
    };
    fetchSFGs();
  }, [backendUrl, setJobData, setError, setIsLoading]);

  // Handle checkbox selection
  const handleCheckboxChange = (productionItemId) => {
    const targetItem = jobData.find((item) => item.productionItemId === productionItemId);
    if (!targetItem) return;

    const selectedProductionId = targetItem.productionIId;
    const willSelect = !targetItem.selected;

    if (willSelect) {
      const hasDifferentProductionSelected = jobData.some(
        (item) => item.selected && item.productionIId !== selectedProductionId
      );

      if (hasDifferentProductionSelected) {
        toast.error("You can create a job order for only one production ID at a time.");
        return;
      }
    }

    const updatedData = jobData.map((item) => {
      if (item.productionItemId === productionItemId) {
        return { ...item, selected: !item.selected };
      }
      return item;
    });
    setJobData(updatedData);
    setSelectedItems(updatedData.filter((item) => item.selected));
  };

  // Handle select all checkbox
  const handleSelectAll = () => {
    const selectedProductionId = selectedItems[0]?.productionIId || filteredData[0]?.productionIId;

    if (!selectedProductionId) {
      return;
    }

    const sameProductionItems = jobData.filter(
      (item) => item.productionIId === selectedProductionId
    );
    const allSameProductionSelected =
      sameProductionItems.length > 0 &&
      sameProductionItems.every((item) => item.selected);

    const updatedData = jobData.map((item) => ({
      ...item,
      selected:
        item.productionIId === selectedProductionId
          ? !allSameProductionSelected
          : false,
    }));

    if (!selectedItems.length && filteredData.some((item) => item.productionIId !== selectedProductionId)) {
      toast.info(`Selected all rows only for production ${selectedProductionId}.`);
    }

    setJobData(updatedData);
    setSelectedItems(updatedData.filter((item) => item.selected));
  };

  // Handle open modal
  const handleOpenModal = () => {
    const selected = jobData.filter((item) => item.selected);
    if (selected.length === 0) {
      toast.error("Please select at least one item.");
      return;
    }
    const uniqueProductionIds = new Set(selected.map((item) => item.productionIId).filter(Boolean));
    if (uniqueProductionIds.size > 1) {
      toast.error("Please select items from only one production ID.");
      return;
    }
    setIsModalOpen(true);
  };

  // Filter data based on search term
  const filteredData = useMemo(() => {
    return jobData.filter(
      (item) =>
        item.SKU_Code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.customerName && item.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.productionIId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.productionItemId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.poNo && item.poNo.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [searchTerm, jobData]);

  return (
    <div className="sm:p-1">
      <div className="flex flex-wrap items-center gap-3 mb-2 relative w-full">
        {/* Title */}
        <div className="flex items-center justify-between w-full sm:w-auto shrink-0">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Briefcase size={20} />
            <RedTextBadge label="Job Orders" />
          </h1>
          <FaFilter
            size={18}
            className="block sm:hidden cursor-pointer text-gray-500"
            onClick={() => setShowFilters(!showFilters)}
          />
        </div>

        {/* Filters and Button */}
        <div
          className={`flex-1 flex flex-col sm:flex-row items-center gap-2 text-sm min-w-[200px] ${
            showFilters ? "flex" : "hidden sm:flex"
          }`}
        >
          <div className="flex-1 flex items-center gap-2 bg-white border border-gray-300 w-full px-2 py-1.5 rounded-md shadow-sm focus-within:ring-1 focus-within:ring-gray-500 transition duration-200">
            <FaSearch className="text-gray-400 text-sm shrink-0" />
            <input
              type="text"
              placeholder="Search by SKU Code, Customer Name, Item Name, Description, Production ID, or PO Number"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400 text-xs sm:text-sm"
            />
          </div>
          <button
            onClick={handleOpenModal}
            className="flex w-full sm:w-auto justify-center items-center gap-1.5 bg-red-600 text-white px-3 py-1.5 text-sm rounded-md hover:bg-red-700 transition cursor-pointer shrink-0 shadow-sm"
          >
            Raise Job Order
            <FileText size={16} />
          </button>
        </div>
      </div>

      <div
        className="overflow-x-auto overflow-y-auto max-h-[36rem] bg-white shadow-lg rounded-md border border-gray-300 scrollbar-thin"
      >
        <table className="min-w-full table-auto border-collapse text-xs">
          <thead className="bg-gray-200 text-nowrap text-xs text-left text-gray-800 font-semibold sticky top-0 z-30">
            <tr>
              <th className="p-2 font-normal">
                <input
                  type="checkbox"
                  checked={jobData.every((item) => item.selected)}
                  onChange={handleSelectAll}
                  className="size-3 cursor-pointer"
                />
              </th>
              {[
                "S. No.",
                "Production ID",
                "PO Number",
                "SKU Code",
                "Customer Name",
                "Item Name",
                "Description",
                "HSN/SAC",
                "Type",
                "Uom",
                "Qty",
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
            ) : !filteredData || filteredData.length === 0 ? (
              <TableNoData message="No pending production items are available for raising job orders." />
            ) : (
              filteredData.map((item, index) => (
                <tr
                  key={`${item.productionItemId}-${item.SKU_Code}-${index}`}
                  className="text-xs border-b divide-x divide-gray-200 text-gray-700 border-gray-200 bg-white hover:bg-red-50"
                >
                  <td className="px-2 py-0.5">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      disabled={
                        selectedItems.length > 0 &&
                        !item.selected &&
                        selectedItems[0]?.productionIId !== item.productionIId
                      }
                      onChange={() =>
                        handleCheckboxChange(item.productionItemId)
                      }
                      className="size-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </td>
                  <td className="px-2 py-0.5">{index + 1}</td>
                  <td className="px-2 py-0.5 text-nowrap">
                    {item.productionIId}
                  </td>
                  <td className="px-2 py-0.5 text-nowrap">
                    {item.poNo || "N/A"}
                  </td>
                  <td className="px-2 py-0.5 text-nowrap font-bold text-gray-800">
                    {item.SKU_Code}
                  </td>
                  <td className="px-2 py-0.5 min-w-48">
                    <TrimText text={item.customerName || "N/A"} maxLen={50} />
                  </td>
                  <td className="px-2 py-0.5 min-w-64">
                    {<TrimText text={item.itemName} maxLen={80} />}
                  </td>
                  <td className="px-2 py-0.5">
                    {<TrimText text={item.description} maxLen={80} />}
                  </td>
                  <td className="px-2 py-0.5">{item.hsnSac}</td>
                  <td className="px-2 py-0.5">{item.type}</td>
                  <td className="px-2 py-0.5">{item.uom}</td>
                  <td className="px-2 py-0.5">{item.qty}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default JobOrderTable;
