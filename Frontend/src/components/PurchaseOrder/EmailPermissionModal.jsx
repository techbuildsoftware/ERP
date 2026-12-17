import React, { useEffect, useState } from "react";
import { Mail, X, AlertCircle, Loader2 } from "lucide-react";

const EmailPermissionModal = ({ isOpen, onClose, onConfirm, onCancel, vendorName, itemCount, isSendingEmail = false, isSubmitting = false }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showAllVendors, setShowAllVendors] = useState(false);
  
  // Clean vendor name - remove undefined and clean up the string
  const vendorNames = vendorName 
    ? vendorName.split(',').filter(name => name && name.trim() !== 'undefined').map(name => name.trim())
    : [];
  
  const cleanVendorName = vendorNames.length > 0 ? vendorNames.join(', ') : 'Vendor';
  const displayVendors = showAllVendors ? vendorNames : vendorNames.slice(0, 5);
  const hasMoreVendors = vendorNames.length > 5;

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setShowAllVendors(false); // Reset to show only 5 vendors when modal opens
    } else {
      setIsVisible(false);
      setShowAllVendors(false); // Reset when modal closes
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 bg-black/30 flex items-center justify-center z-50 transition-opacity duration-300 ${
      isVisible ? 'opacity-100' : 'opacity-0'
    }`}>
      <div className={`bg-white/95 backdrop-blur-sm rounded-lg shadow-2xl max-w-md w-full mx-4 border border-gray-200 transform transition-all duration-300 ${
        isVisible ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <Mail className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Send Email to Supplier
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSendingEmail ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="flex items-center gap-3 mb-4">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Sending Enquiry...</h3>
                  <p className="text-sm text-gray-500">
                    Please wait while we send the enquiry to {cleanVendorName}
                  </p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
              </div>
              <p className="text-xs text-gray-400 text-center">
                This may take a few moments depending on the email size and attachments.
              </p>
            </div>
          ) : isSubmitting ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="flex items-center gap-3 mb-4">
                <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Creating Enquiry...</h3>
                  <p className="text-sm text-gray-500">
                    Please wait while we create the enquiry
                  </p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                <div className="bg-green-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
              </div>
              <p className="text-xs text-gray-400 text-center">
                This will only take a moment...
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3 mb-4">
                <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-gray-700 mb-2">
                    Do you want to send the {itemCount > 1 ? 'enquiries' : 'enquiry'} 
                    via email to {vendorNames.length > 0 ? (
                      <span className="font-semibold text-blue-600">
                        {displayVendors.join(', ')}
                        {hasMoreVendors && !showAllVendors && ` and ${vendorNames.length - 5} more`}
                      </span>
                    ) : (
                      <span className="font-semibold text-blue-600">Vendor</span>
                    )}?
                  </p>
                  {hasMoreVendors && (
                    <button
                      type="button"
                      onClick={() => setShowAllVendors(!showAllVendors)}
                      className="text-xs text-blue-600 hover:text-blue-800 underline mt-1 mb-2"
                    >
                      {showAllVendors ? 'Show Less' : 'View More'}
                    </button>
                  )}
                  {showAllVendors && vendorNames.length > 5 && (
                    <div className="mt-2 p-2 bg-gray-50 rounded border border-gray-200 max-h-32 overflow-y-auto">
                      <p className="text-xs font-medium text-gray-700 mb-1">All Vendors ({vendorNames.length}):</p>
                      <ul className="text-xs text-gray-600 space-y-1">
                        {vendorNames.map((name, index) => (
                          <li key={index} className="pl-2">• {name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="text-sm text-gray-500">
                    The email will include the enquiry details and PDF attachment.
                  </p>
                </div>
              </div>
            </>
          )}

          {!isSendingEmail && !isSubmitting && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-blue-900 mb-2">What will be included:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Enquiry number and details</li>
                <li>• Item specifications and quantities</li>
                <li>• Delivery date and terms</li>
                <li>• PDF attachment of the enquiry</li>
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onCancel}
            disabled={isSubmitting || isSendingEmail}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              "No, Don't Send"
            )}
          </button>
          <button
            onClick={onConfirm}
            disabled={isSendingEmail || isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSendingEmail ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Yes, Send Email"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailPermissionModal;
