import React from "react";
import { HiOutlineX, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { FaFilePdf } from "react-icons/fa";
import SFGNestedDetails from "../SFG/SFGNestedDetails";
import { canAccessRoute } from "../../utils/rolePermissions";

const FGDetailModal = ({
  fg,
  onClose,
  onEdit,
  onDelete,
  role,
  openImageModal,
}) => {
  const isImage = (url) => /\.(jpg|jpeg|png|gif)$/i.test(url);
  const isPDF = (url) => /\.pdf$/i.test(url);
  const canEditFg = canAccessRoute(role, "/fg-master", "edit");
  const canDeleteFg = canAccessRoute(role, "/fg-master", "delete");

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="relative bg-white p-4 rounded-lg w-11/12 max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl text-gray-800 font-bold underline underline-offset-4">
            FG Details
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
                  {new Date(fg.createdAt).toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Updated At:</td>
                <td className="py-1">
                  {new Date(fg.updatedAt).toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">SKU Code:</td>
                <td className="py-1">{fg.SKU_Code}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Item Name:</td>
                <td className="py-1">{fg.itemName}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Description:</td>
                <td className="py-1">{fg.description}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">HSN/SAC:</td>
                <td className="py-1">{fg.hsnSac}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Type:</td>
                <td className="py-1">{fg.type}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">UOM:</td>
                <td className="py-1">{fg.uom}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Status:</td>
                <td className="py-1">{fg.status}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">File:</td>
                <td className="py-1">
                  {fg.file ? (
                    isPDF(fg.file) ? (
                      <a
                        href={fg.file}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <FaFilePdf size={20} className="text-red-600" />
                      </a>
                    ) : isImage(fg.file) ? (
                      <img
                        src={fg.file}
                        alt="Attachment"
                        className="w-20 h-20 object-cover cursor-pointer"
                        onClick={() => openImageModal(fg.file)}
                      />
                    ) : (
                      fg.file
                    )
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
              <tr>
                <td colSpan="2">
                  <div className="p-2 bg-gray-100 overflow-x-auto overflow-y-auto w-full">
                    <table className="w-full">
                      <tbody>
                        <SFGNestedDetails item={fg} quantity="-" />
                      </tbody>
                    </table>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {(canEditFg || canDeleteFg) && (
            <>
              {canEditFg && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(fg);
                    onClose();
                  }}
                  className="flex items-center justify-center py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  <HiOutlinePencil size={18} className="mr-2" />
                  Edit
                </button>
              )}
              {canDeleteFg && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(fg._id);
                    onClose();
                  }}
                  className="flex items-center justify-center py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                >
                  <HiOutlineTrash size={18} className="mr-2" />
                  Delete
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default FGDetailModal;
