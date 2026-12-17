import React from "react";
import { HiExclamation, HiCheck } from "react-icons/hi";
import { FiBox, FiAlertTriangle, FiTrash2, FiXCircle } from "react-icons/fi";
import StatCard from "../Universal/StatCard";

function StockReconciliationForm({
  // Item search props
  searchQuery,
  handleSearchChange,
  selectedItem,
  setSelectedItem,
  items,
  showDropdown,
  setShowDropdown,
  isSearching,
  handleSelectItem,
  // Form field props
  openingQty,
  setOpeningQty,
  openingDate,
  setOpeningDate,
  damagedQty,
  setDamagedQty,
  lostQty,
  setLostQty,
  rejectedQty,
  setRejectedQty,
  remarks,
  setRemarks,
  // Inventory data
  inventoryData,
  loadingInventory,
  calculatedData,
  // Actions
  clearForm,
  handleSubmit,
  isSubmitting,
  setInventoryData,
  setCalculatedData,
}) {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      
      {/* Header 1: Item Details */}
      <div className="bg-gray-50 border-b border-gray-200 px-3 py-2 flex items-center justify-between">
         <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <span className="bg-red-100 text-red-600 rounded-full w-5 h-5 flex items-center justify-center text-xs">1</span>
            Item Details
         </h2>
      </div>

      <div className="p-3">
        {/* Item Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-1">
          {/* Item Search */}
          <div className="relative md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Item Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const value = e.target.value;
                handleSearchChange(value);
                if (!value) {
                  setSelectedItem(null);
                  setInventoryData(null);
                  setCalculatedData(null);
                }
              }}
              onFocus={() => searchQuery && searchQuery.length >= 2 && setShowDropdown(true)}
              placeholder="Type at least 2 characters to search..."
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 transition-shadow shadow-sm"
            />
            {showDropdown && items.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded shadow-xl max-h-48 overflow-y-auto">
                {isSearching ? (
                  <div className="p-3 text-center text-gray-500 text-xs">
                    Searching...
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item._id}
                      onClick={() => handleSelectItem(item)}
                      className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-xs border-b border-gray-100 last:border-b-0 transition-colors"
                    >
                      <div className="font-semibold text-gray-800">
                        {item.SKU_Code} - {item.itemName}
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        {item.type} | {item.stockUom || item.uom || item.conversionUom}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Item Description (Display Only) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={selectedItem?.description || "-"}
              disabled
              className="w-full px-3 py-1.5 border border-gray-200 rounded text-xs bg-gray-50 text-gray-500 shadow-inner"
            />
          </div>

          {/* Stock UOM (Display Only) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Stock UoM
            </label>
            <input
              type="text"
              value={selectedItem?.stockUom || selectedItem?.uom || selectedItem?.conversionUom || "-"}
              disabled
              className="w-full px-3 py-1.5 border border-gray-200 rounded text-xs bg-gray-50 text-gray-500 shadow-inner"
            />
          </div>
        </div>
      </div>

      {/* Header 2: System Stock */}
      <div className="bg-gray-50 border-y border-gray-200 px-3 py-2">
         <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <span className="bg-red-100 text-red-600 rounded-full w-5 h-5 flex items-center justify-center text-xs">2</span>
            Current System Stock
         </h2>
      </div>

      {/* Present Physical Qty Display - Upgraded to StatCards */}
      <div className="p-3 pb-1">
        <div className="stat-cards-row">
          <StatCard 
            icon={<FiBox />} 
            iconBg="bg-blue-100" 
            iconColor="text-blue-600"
            label="Physical Qty" 
            value={loadingInventory ? "..." : inventoryData ? Number(inventoryData.physicalQty).toFixed(3) : "-"} 
          />
          <StatCard 
            icon={<FiAlertTriangle />} 
            iconBg="bg-yellow-100" 
            iconColor="text-yellow-600"
            label="Damaged Qty" 
            value={loadingInventory ? "-" : inventoryData ? Number(inventoryData.damagedQty).toFixed(3) : "-"} 
          />
          <StatCard 
            icon={<FiTrash2 />} 
            iconBg="bg-orange-100" 
            iconColor="text-orange-600"
            label="Lost/Theft Qty" 
            value={loadingInventory ? "-" : inventoryData ? Number(inventoryData.lostQty).toFixed(3) : "-"} 
          />
          <StatCard 
            icon={<FiXCircle />} 
            iconBg="bg-red-100" 
            iconColor="text-red-600"
            label="Rejected Qty" 
            value={loadingInventory ? "-" : inventoryData ? Number(inventoryData.rejectedQty).toFixed(3) : "-"} 
          />
        </div>
      </div>

      {/* Header 3: Enter Actual Quantities */}
      <div className="bg-gray-50 border-y border-gray-200 px-3 py-2 mt-2">
         <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <span className="bg-red-100 text-red-600 rounded-full w-5 h-5 flex items-center justify-center text-xs">3</span>
            Enter Actual Quantities
         </h2>
      </div>

      <div className="p-3">
        {/* Entry Fields */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-3">
          {/* Opening Qty */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Opening Qty
            </label>
            <input
              type="number"
              value={openingQty}
              onChange={(e) => setOpeningQty(e.target.value)}
              placeholder="0"
              min="0"
              step="0.001"
              disabled={!selectedItem}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400 shadow-sm transition-shadow"
            />
          </div>

          {/* Date of Opening Qty */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Opening Date
            </label>
            <input
              type="date"
              value={openingDate}
              onChange={(e) => setOpeningDate(e.target.value)}
              disabled={!selectedItem || openingQty === ""}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400 shadow-sm transition-shadow"
            />
          </div>

          {/* Damaged Qty */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Damaged Qty
            </label>
            <input
              type="number"
              value={damagedQty}
              onChange={(e) => setDamagedQty(e.target.value)}
              placeholder="0"
              min="0"
              step="0.001"
              disabled={!selectedItem}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400 shadow-sm transition-shadow"
            />
          </div>

          {/* Lost/Theft Qty */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Lost/Theft Qty
            </label>
            <input
              type="number"
              value={lostQty}
              onChange={(e) => setLostQty(e.target.value)}
              placeholder="0"
              min="0"
              step="0.001"
              disabled={!selectedItem}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400 shadow-sm transition-shadow"
            />
          </div>

          {/* Rejected Qty */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Rejected Qty
            </label>
            <input
              type="number"
              value={rejectedQty}
              onChange={(e) => setRejectedQty(e.target.value)}
              placeholder="0"
              min="0"
              step="0.001"
              disabled={!selectedItem}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400 shadow-sm transition-shadow"
            />
          </div>
        </div>

        {/* Calculated Physical Qty Display */}
        {selectedItem && calculatedData && (
          <div className="p-3 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 rounded-lg border border-emerald-100 mb-3 shadow-inner">
            <h3 className="text-xs font-bold text-emerald-800 mb-2 uppercase tracking-wide">
              Calculated Impact
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white/80 backdrop-blur px-3 py-2 rounded shadow-sm border border-emerald-50/50">
                <label className="block text-[10px] uppercase font-bold text-gray-500">
                  Current Physical
                </label>
                <div className="text-sm font-black text-gray-700 mt-0.5">
                  {Number(calculatedData.currentPhysicalQty).toFixed(3)}
                </div>
              </div>
              <div className="bg-white/80 backdrop-blur px-3 py-2 rounded shadow-sm border border-emerald-50/50">
                <label className="block text-[10px] uppercase font-bold text-gray-500">
                  New Physical
                </label>
                <div className="text-sm font-black text-emerald-600 mt-0.5">
                  {Number(calculatedData.newPhysicalQty).toFixed(3)}
                </div>
              </div>
              <div className="bg-white/80 backdrop-blur px-3 py-2 rounded shadow-sm border border-emerald-50/50">
                <label className="block text-[10px] uppercase font-bold text-gray-500">
                  Deductions
                </label>
                <div className="text-sm font-black text-red-500 mt-0.5">
                  -{Number(calculatedData.totalDeductions).toFixed(3)}
                </div>
              </div>
              <div className="bg-white/80 backdrop-blur px-3 py-2 rounded shadow-sm border border-emerald-50/50">
                <label className="block text-[10px] uppercase font-bold text-gray-500">
                  New Available
                </label>
                <div className="text-sm font-black text-indigo-600 mt-0.5">
                  {Number(calculatedData.newAvailableQty).toFixed(3)}
                </div>
              </div>
            </div>
            <div className="mt-2 p-2 bg-yellow-50/80 border border-yellow-200 rounded text-xs text-yellow-800 flex items-center gap-1.5 shadow-sm">
              <HiExclamation className="text-yellow-600 shrink-0" size={14} />
              <span className="font-medium">Verify the new Physical Qty matches actual stock in stores before accepting.</span>
            </div>
          </div>
        )}

        {/* Remarks and Buttons in one row */}
        <div className="flex flex-col sm:flex-row gap-3 items-end pt-1">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter remarks..."
              disabled={!selectedItem}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-50 shadow-sm transition-shadow"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={clearForm}
              className="px-4 py-1.5 text-xs font-medium bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors shadow-sm"
            >
              Clear
            </button>
            <button
              onClick={handleSubmit}
              disabled={!selectedItem || isSubmitting}
              className="px-4 py-1.5 text-xs font-medium bg-gradient-to-r from-red-600 to-red-500 text-white rounded hover:from-red-700 hover:to-red-600 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              <HiCheck size={14} />
              Accept & Update
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StockReconciliationForm;
