import React from "react";
import { X, AlertCircle } from "lucide-react";

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", cancelText = "Cancel", isLoading = false, variant = "default" }) => {
  if (!isOpen) return null;

  const isDeleteVariant = variant === "delete";
  const iconColor = isDeleteVariant ? "text-red-600" : "text-blue-600";
  const confirmButtonClass = isDeleteVariant 
    ? "px-4 py-2 bg-red-600 text-white rounded-sm text-xs hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    : "px-4 py-2 bg-blue-500 text-white rounded-sm text-xs hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors";

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-md p-4 max-w-md w-full mx-4 shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-5 h-5 ${iconColor}`} />
            <h2 className="text-lg font-semibold text-gray-700">
              {title}
            </h2>
          </div>
          <button 
            onClick={onClose}
            disabled={isLoading}
            className="text-gray-400 hover:text-gray-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="mb-4">
          <p className="text-sm text-gray-700">
            {message}
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-sm text-xs hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={confirmButtonClass}
          >
            {isLoading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;

