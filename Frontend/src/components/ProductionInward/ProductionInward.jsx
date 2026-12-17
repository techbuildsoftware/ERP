import React, { useEffect, useMemo, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext.jsx";
import { Package, FileText, Calendar, Search } from "lucide-react";
import ReactPaginate from "react-paginate";
import RedTextBadge from "../Universal/RedTextBadge";
import TrimText from "../Universal/TrimText";
import { TableNoData, TableLoader } from "../Universal/TableLoader";
import ProductionInwardModal from "./ProductionInwardModal";

function ProductionInward() {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inwards, setInwards] = useState([]);
  const [expandedRow, setExpandedRow] = useState(null);
  const [loading, setLoading] = useState(false);
  const [consumedMaterials, setConsumedMaterials] = useState({});
  const itemsPerPage = 25;

  const fetchInwards = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${backendUrl}/api/production-inward`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const formatted = (Array.isArray(res.data.data) ? res.data.data : []).map((inward) => ({
        ...inward,
        items: (inward.items || []).map((item) => ({
          ...item,
          productionItemId: item.productionItemId || '-',
          type: (item.type || '').toString().toUpperCase(),
        })),
        consumedRawMaterials: (inward.consumedRawMaterials || []).map((rm) => ({
          ...rm,
          consumedQty: Number(rm.consumedQty || 0),
          sourceType: rm.sourceType || (rm.type === 'FG' ? 'FG' : 'SFG'),
        })),
      }));
      setInwards(formatted);
    } catch (err) {
      toast.error("Failed to load production inward data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInwards();
  }, []);

  const filteredData = useMemo(() => {
    return inwards.filter((it) => {
      const dateOk =
        (!dateFrom || it.date >= dateFrom) &&
        (!dateTo || it.date <= dateTo);
      const searchOk =
        it.inwardNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        it.jobOrderNo?.toLowerCase().includes(searchQuery.toLowerCase());
      return dateOk && searchOk;
    });
  }, [inwards, searchQuery, dateFrom, dateTo]);

  const pageCount = Math.ceil(filteredData.length / itemsPerPage);
  const offset = currentPage * itemsPerPage;
  const currentItems = useMemo(
    () => filteredData.slice(offset, offset + itemsPerPage),
    [filteredData, currentPage]
  );

  const handlePageChange = ({ selected }) => {
    setCurrentPage(selected);
    setExpandedRow(null);
  };

  const normalizeProductionIds = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) {
      return value
        .flatMap((val) => {
          if (!val) return [];
          if (typeof val === "string") {
            return val.split(",").map((v) => v.trim()).filter(Boolean);
          }
          if (val._id) return [val._id.toString()];
          if (val.toString) return [val.toString()];
          return [];
        })
        .filter(Boolean);
    }
    if (typeof value === "string") {
      return value.split(",").map((v) => v.trim()).filter(Boolean);
    }
    if (value._id) return [value._id.toString()];
    if (value.toString) return [value.toString()];
    return [];
  };

  const toggleRowExpansion = async (id) => {
    if (expandedRow === id) {
      setExpandedRow(null);
      return;
    }
    
    setExpandedRow(id);
    
    // Fetch consumed raw materials for this production inward
    const inward = inwards.find((inv) => inv._id === id);
    if (!inward) return;

    if (inward.consumedRawMaterials && inward.consumedRawMaterials.length > 0) {
      setConsumedMaterials({
        ...consumedMaterials,
        [id]: inward.consumedRawMaterials.map((rm) => ({
          ...rm,
          consumedQty: Number(rm.consumedQty || 0),
          sourceType: rm.sourceType || (rm.type === 'FG' ? 'FG' : 'SFG'),
        })),
      });
      return;
    }

    if (!inward.jobOrderId) {
      setConsumedMaterials({
        ...consumedMaterials,
        [id]: [],
      });
      return;
    }
    
    try {
      const jobOrderRes = await axios.get(
        `${backendUrl}/api/job-orders/${inward.jobOrderId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const jobOrder = jobOrderRes.data?.data || jobOrderRes.data?.jobOrder;

      if (!jobOrder || !jobOrder.items) {
        setConsumedMaterials({
          ...consumedMaterials,
          [id]: [],
        });
        return;
      }

      const jobOrderItems = Array.isArray(jobOrder.items) ? jobOrder.items : [];
      const jobOrderRawMaterials = Array.isArray(jobOrder.rawMaterials) ? jobOrder.rawMaterials : [];
      const consumedMap = new Map();

      const addConsumption = (rm, qty, sourceType) => {
        const parsedQty = Number(qty || 0);
        if (!parsedQty) return;
        const skuOrId = rm.SKU_Code || (rm.itemId?._id || rm.itemId || '').toString();
        if (!skuOrId) return;
        const key = `${sourceType || 'SFG'}:${skuOrId}`;
        if (!key) return;
        const existing = consumedMap.get(key);
        if (existing) {
          existing.consumedQty += parsedQty;
          existing.sourceType = existing.sourceType || sourceType;
        } else {
          consumedMap.set(key, {
            SKU_Code: rm.SKU_Code || skuOrId,
            itemName: rm.itemName || '',
            description: rm.description || '',
            type: rm.type || 'RM',
            uom: rm.uom || 'Nos',
            consumedQty: parsedQty,
            sourceType,
          });
        }
      };

      const matchJobOrderItem = (inwardItem) => {
        const productionIds = normalizeProductionIds(inwardItem.productionItemId);
        const sku = (inwardItem.SKU_Code || '').toString().trim().toLowerCase();
        const itemIdStr =
          inwardItem.itemId && typeof inwardItem.itemId === 'string'
            ? inwardItem.itemId
            : inwardItem.itemId?._id || inwardItem.itemId;
        return jobOrderItems.find((joItem) => {
          const joProductionIds = normalizeProductionIds(joItem.productionItemId);
          const joSku = (joItem.SKU_Code || joItem.itemCode || '').toString().trim().toLowerCase();
          const joItemIdStr = joItem.itemId ? joItem.itemId.toString() : null;
          const productionMatch =
            productionIds.length > 0 && joProductionIds.some((pid) => productionIds.includes(pid));
          const itemMatch = itemIdStr && joItemIdStr && itemIdStr === joItemIdStr;
          const skuMatch = sku && joSku && sku === joSku;
          return productionMatch || itemMatch || skuMatch;
        });
      };

      (inward.items || []).forEach((inwardItem) => {
        const receiveQty = Number(inwardItem.receiveQty || 0);
        if (!receiveQty) return;
        const itemType = (inwardItem.type || '').toString().toUpperCase();
        const jobOrderItem = matchJobOrderItem(inwardItem);
        if (!jobOrderItem) return;

        if (itemType === 'SFG') {
          const baseQty =
            parseFloat(jobOrderItem.productionQty || jobOrderItem.quantity || jobOrderItem.requiredQty || 0) || 0;
          if (!baseQty) return;
          const ratio = receiveQty / baseQty;
          if (!Number.isFinite(ratio) || ratio <= 0) return;

          (jobOrderItem.components || []).forEach((component) => {
            const consumed = component?.consumed;
            if (!consumed || (consumed.type && consumed.type !== 'RM')) return;
            const componentQty = parseFloat(component.quantity || 0) || 0;
            if (!componentQty) return;
            addConsumption(consumed, componentQty * ratio, 'SFG');
          });
        } else if (itemType === 'FG') {
          const baseQty =
            parseFloat(jobOrderItem.productionQty || jobOrderItem.quantity || jobOrderItem.requiredQty || 0) || 0;
          if (!baseQty) return;
          const ratio = receiveQty / baseQty;
          if (!Number.isFinite(ratio) || ratio <= 0) return;

          const productionIds = normalizeProductionIds(jobOrderItem.productionItemId || inwardItem.productionItemId);
          let relevantRawMaterials = jobOrderRawMaterials.filter((rm) => {
            const rmProductionIds = normalizeProductionIds(rm.productionItemIds);
            if (!rmProductionIds.length) return false;
            return productionIds.some((pid) => rmProductionIds.includes(pid));
          });
          if (!relevantRawMaterials.length && jobOrderRawMaterials.length) {
            relevantRawMaterials = jobOrderRawMaterials;
          }

          relevantRawMaterials.forEach((rm) => {
            const requiredQty = Number(rm.requiredQty || 0) || 0;
            if (!requiredQty) return;
            addConsumption(rm, requiredQty * ratio, 'FG');
          });
        }
      });

      setConsumedMaterials({
        ...consumedMaterials,
        [id]: Array.from(consumedMap.values()).map((rm) => ({
          ...rm,
          consumedQty: Number((rm.consumedQty || 0).toFixed(4)),
        })),
      });
    } catch (err) {
      console.error('Error fetching consumed materials:', err);
      setConsumedMaterials({
        ...consumedMaterials,
        [id]: [],
      });
    }
  };

  return (
    <div className="sm:p-2 p-2 min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-3 sm:mb-3 relative">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <h1 className="text-xl font-bold flex items-center gap-2 text-red-600">
            <Package size={20} />
            <RedTextBadge label="Production Inward List" />
          </h1>
        </div>

        <div className="w-full lg:w-auto flex-1 flex flex-col xl:flex-row items-stretch xl:items-center justify-end gap-2 text-sm transition-all duration-200">
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 w-full xl:w-auto flex-1 min-w-[200px] px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Inward No or Job Order No..."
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
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(0);
                  setExpandedRow(null);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2 py-1.5 rounded-lg shadow-sm focus-within:ring-2 focus-within:ring-blue-500 transition-all duration-200">
              <Calendar className="h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(0);
                  setExpandedRow(null);
                }}
                className="bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition shadow-sm whitespace-nowrap"
            >
              Production Inward
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] bg-white shadow-lg rounded-md border border-gray-100 scrollbar-thin">
        <table className="min-w-full border-collapse border-spacing-0 text-sm">
          <thead className="bg-gray-200 text-gray-800 text-xs font-semibold sticky top-0 z-30">
            <tr>
              <th className="px-2 py-1 text-left font-semibold">#</th>
              <th className="px-2 py-1 text-left font-semibold">Created At</th>
              <th className="px-2 py-1 text-left font-semibold">Inward No.</th>
              <th className="px-2 py-1 text-left font-semibold">Date</th>
              <th className="px-2 py-1 text-left font-semibold">Job Order No.</th>
              <th className="px-2 py-1 text-left font-semibold">Production ID</th>
              <th className="px-2 py-1 text-left font-semibold">Items</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="h-16 text-center">
                  <div className="flex justify-center items-center h-full w-full">
                    <TableLoader />
                  </div>
                </td>
              </tr>
            ) : currentItems.length > 0 ? (
              currentItems.map((item, index) => (
                <React.Fragment key={item._id}>
                  <tr
                    className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 text-xs hover:bg-red-50 transition-all duration-200 cursor-pointer"
                    onClick={() => toggleRowExpansion(item._id)}
                  >
                    <td className="px-2 py-1">{index + offset + 1}</td>
                    <td className="px-2 py-1 text-nowrap">{new Date(item.createdAt).toLocaleString()}</td>
                    <td className="px-2 py-1">{item.inwardNo}</td>
                    <td className="px-2 py-1">{item.date}</td>
                    <td className="px-2 py-1">{item.jobOrderNo}</td>
                    <td className="px-2 py-1">
                      {item.items && item.items.length > 0
                        ? item.items.map((it, idx) => (
                            <div key={idx} className="text-xs">
                              {it.productionItemId || '-'}
                            </div>
                          ))
                        : '-'}
                    </td>
                    <td className="px-2 py-1">{item.items?.length || 0}</td>
                  </tr>
                  {expandedRow === item._id && (
                    <tr>
                      <td colSpan="7" className="p-2">
                        <div className="space-y-4">
                          {/* Received Items Table */}
                          <div>
                            <h4 className="text-xs font-semibold text-gray-700 mb-2">Received Items</h4>
                            <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
                              <table className="min-w-full table-auto border-collapse text-xs">
                                <thead className="bg-gray-200 text-gray-700">
                                  <tr>
                                    {[
                                      "SKU Code",
                                      "Item Name",
                                      "Description",
                                      "Type",
                                      "Source",
                                      "UOM",
                                      "Rcv. Qty",
                                    ].map((header) => (
                                      <th key={header} className="px-2 py-1 text-left font-medium">
                                        {header}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.items.map((subItem, i) => (
                                    <tr
                                      key={`${subItem.SKU_Code}-${i}`}
                                      className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                      <td className="px-2 py-1">{subItem.SKU_Code}</td>
                                      <td className="px-2 py-1">
                                        <TrimText text={subItem.itemName} maxLen={30} />
                                      </td>
                                      <td className="px-2 py-1">
                                        <TrimText text={subItem.description || "-"} maxLen={30} />
                                      </td>
                                      <td className="px-2 py-1">{(subItem.type || "").toString().toUpperCase()}</td>
                                      <td className="px-2 py-1">
                                        {(subItem.type || "").toString().toUpperCase() === "FG" ? "FG" : "SFG"}
                                      </td>
                                      <td className="px-2 py-1">{subItem.uom}</td>
                                      <td className="px-2 py-1 bg-green-50 text-green-600 font-medium">
                                        {Number(subItem.receiveQty).toFixed(3)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                          
                          {/* Consumed Raw Materials Table */}
                          {consumedMaterials[item._id] && consumedMaterials[item._id].length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-700 mb-2">Consumed Raw Materials</h4>
                              <div className="border border-gray-300 shadow-md rounded-md overflow-x-auto">
                                <table className="min-w-full table-auto border-collapse text-xs">
                                  <thead className="bg-gray-200 text-gray-700">
                                    <tr>
                                      {[
                                        "SKU Code",
                                        "Item Name",
                                        "Description",
                                        "Type",
                                        "Source",
                                        "UOM",
                                        "Consumed Qty",
                                      ].map((header) => (
                                        <th key={header} className="px-2 py-1 text-left font-medium">
                                          {header}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {consumedMaterials[item._id].map((rm, i) => (
                                      <tr
                                        key={`rm-${rm.SKU_Code}-${i}`}
                                        className="border-b border-gray-200 divide-x divide-gray-200 text-gray-700 bg-white hover:bg-gray-50"
                                      >
                                        <td className="px-2 py-1 font-medium">{rm.SKU_Code}</td>
                                        <td className="px-2 py-1">
                                          <TrimText text={rm.itemName} maxLen={30} />
                                        </td>
                                        <td className="px-2 py-1">
                                          <TrimText text={rm.description || "-"} maxLen={30} />
                                        </td>
                                        <td className="px-2 py-1">{rm.type}</td>
                                        <td className="px-2 py-1">{rm.sourceType || "SFG"}</td>
                                        <td className="px-2 py-1">{rm.uom}</td>
                                        <td className="px-2 py-1 bg-orange-50 text-orange-600 font-medium">
                                          {Number(rm.consumedQty).toFixed(4)}
                                        </td>
                                      </tr>
                                    ))}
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
              <TableNoData message="No production inward records found for the selected criteria." />
            )}
          </tbody>
        </table>
      </div>

      {filteredData.length > 0 && (
        <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
          <div>
            Showing {filteredData.length === 0 ? 0 : offset + 1} to {offset + currentItems.length} of {filteredData.length} entries
          </div>
          <ReactPaginate
            previousLabel={"Prev"}
            nextLabel={"Next"}
            breakLabel={"..."}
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
      )}

      {isModalOpen && (
        <ProductionInwardModal
          onClose={() => {
            setIsModalOpen(false);
            fetchInwards();
          }}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default ProductionInward;

