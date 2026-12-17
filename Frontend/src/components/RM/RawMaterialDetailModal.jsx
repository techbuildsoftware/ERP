import React from "react";
import { HiOutlineX, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { FaFilePdf, FaFileImage, FaDownload } from "react-icons/fa";
import { formatDateWithTime } from "../Universal/formatDate";
import { useTheme } from "../../context/ThemeContext";

const RawMaterialDetailModal = ({
  rawMaterial,
  onClose,
  onEdit,
  onDelete,
  role,
  openImageModal,
}) => {
  const { backendUrl } = useTheme();
  const isImage = (url) => /\.(jpg|jpeg|png|gif)$/i.test(url);
  const isPDF = (url) => /\.pdf$/i.test(url);

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="relative bg-white p-4 rounded-lg w-11/12 max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl text-gray-800 font-bold underline underline-offset-4">
            Raw Material Details
          </h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-800"
          >
            <HiOutlineX size={24} />
          </button>
        </div>

        <div className="overflow-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <tbody className="bg-white divide-y divide-gray-200">
              <tr>
                <td className="py-1 font-medium">Created At:</td>
                <td className="py-1">
                  {formatDateWithTime(rawMaterial.createdAt)}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Updated At:</td>
                <td className="py-1">
                  {formatDateWithTime(rawMaterial.updatedAt)}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">SKU Code:</td>
                <td className="py-1">{rawMaterial.SKU_Code}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Item Name:</td>
                <td className="py-1">{rawMaterial.itemName}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Description:</td>
                <td className="py-1">{rawMaterial.description || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">HSN/SAC:</td>
                <td className="py-1">{rawMaterial.hsnSac || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Type:</td>
                <td className="py-1">{rawMaterial.type}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Quality Inspection:</td>
                <td className="py-1">{rawMaterial.qualityInspection}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Location:</td>
                <td className="py-1">{rawMaterial.location}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Base Quantity:</td>
                <td className="py-1">{rawMaterial.baseQuantity || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Packaging Quantity:</td>
                <td className="py-1">{rawMaterial.packagingQuantity || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">MOQ:</td>
                <td className="py-1">{rawMaterial.moq || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Purchase Uom:</td>
                <td className="py-1">{rawMaterial.uom}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">GST %:</td>
                <td className="py-1">{rawMaterial.gstPercentage || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Stock Uom:</td>
                <td className="py-1">{rawMaterial.conversionUom || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Stock Qty:</td>
                <td className="py-1">{rawMaterial.conversionQty || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Attachment:</td>
                <td className="py-1">
                  {rawMaterial.file && (
                    <a
                      href={`${backendUrl}${rawMaterial.file}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center text-blue-500 hover:underline"
                    >
                      {isPDF(rawMaterial.file) ? (
                        <>
                          <FaFilePdf className="mr-2" />
                          View PDF
                        </>
                      ) : isImage(rawMaterial.file) ? (
                        <>
                          <FaFileImage className="mr-2" />
                          View Image
                        </>
                      ) : (
                        rawMaterial.file
                      )}
                    </a>
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Preview:</td>
                <td className="py-1">
                  {rawMaterial.file &&
                  rawMaterial.file.toLowerCase().endsWith(".pdf") ? (
                    <FaFilePdf size={50} />
                  ) : (
                    <img
                      src={`${backendUrl}${rawMaterial.file}`}
                      alt="Raw Material"
                      className="w-32 h-32 object-cover"
                    />
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Download:</td>
                <td className="py-1">
                  <a
                    href={`${backendUrl}${rawMaterial.file}`}
                    download
                    className="flex items-center text-blue-500 hover:underline"
                  >
                    <FaDownload className="mr-2" />
                    Download File
                  </a>
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Status:</td>
                <td className="py-1">{rawMaterial.status}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Created By:</td>
                <td className="py-1">{rawMaterial.createdBy?.name || "-"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {role === "admin" ? (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(rawMaterial);
                  onClose();
                }}
                className="flex items-center justify-center py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
              >
                <HiOutlinePencil size={18} className="mr-2" />
                Edit
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(rawMaterial._id);
                  onClose();
                }}
                className="flex items-center justify-center py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
              >
                <HiOutlineTrash size={18} className="mr-2" />
                Delete
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default RawMaterialDetailModal;
