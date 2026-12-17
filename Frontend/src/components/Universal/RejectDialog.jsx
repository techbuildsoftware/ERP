import React, { useState, useEffect } from "react";
import { X, AlertCircle } from "lucide-react";

const RejectDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Reject", cancelText = "Cancel", isLoading = false }) => {
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    if (isOpen) {
      setRejectionReason("");
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (!rejectionReason || !rejectionReason.trim()) {
      return;
    }
    onConfirm(rejectionReason);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-md p-4 max-w-md w-full mx-4 shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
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
          <p className="text-sm text-gray-700 mb-3">
            {message}
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Please provide a reason for rejection..."
              className="w-full px-3 py-2 border border-gray-300 rounded-sm text-sm focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 resize-none"
              rows="3"
              disabled={isLoading}
            />
            {!rejectionReason.trim() && (
              <p className="text-xs text-red-500 mt-1">Rejection reason is required</p>
            )}
          </div>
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
            onClick={handleConfirm}
            disabled={isLoading || !rejectionReason.trim()}
            className="px-4 py-2 bg-red-500 text-white rounded-sm text-xs hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Rejecting..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RejectDialog;

