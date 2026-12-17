import React, { useState } from "react";
import {
  HiOutlineX,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineEye,
  HiOutlineEyeOff,
} from "react-icons/hi";
import { FaFilePdf } from "react-icons/fa";
import SFGNestedDetails from "./SFGNestedDetails";
import { formatDateWithTime } from "../Universal/formatDate";
import { canAccessRoute } from "../../utils/rolePermissions";

const SFGDetailModal = ({
  sfg,
  onClose,
  onEdit,
  onDelete,
  role,
  openImageModal,
}) => {
  const [isNestedDetailsVisible, setIsNestedDetailsVisible] = useState(false);
  const isImage = (url) => /\.(jpg|jpeg|png|gif)$/i.test(url);
  const isPDF = (url) => /\.pdf$/i.test(url);
  const canEditSfg = canAccessRoute(role, "/sfg-master", "edit");
  const canDeleteSfg = canAccessRoute(role, "/sfg-master", "delete");

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="relative bg-white p-4 rounded-lg w-11/12 max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl text-gray-800 font-bold underline underline-offset-4">
            SFG Details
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
                <td className="py-1">{formatDateWithTime(sfg.createdAt)}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Updated At:</td>
                <td className="py-1">{formatDateWithTime(sfg.updatedAt)}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">SKU Code:</td>
                <td className="py-1">{sfg.SKU_Code}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Item Name:</td>
                <td className="py-1">{sfg.itemName}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Description:</td>
                <td className="py-1">{sfg.description}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">HSN/SAC:</td>
                <td className="py-1">{sfg.hsnSac}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Quality Inspection:</td>
                <td className="py-1">{sfg.qualityInspection || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Location:</td>
                <td className="py-1">{sfg.location || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Base Price:</td>
                <td className="py-1">{sfg.basePrice || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">GST Percentage:</td>
                <td className="py-1">{sfg.gstPercentage || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">MOQ:</td>
                <td className="py-1">{sfg.moq || "-"}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Type:</td>
                <td className="py-1">{sfg.type}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">UOM:</td>
                <td className="py-1">{sfg.uom}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium">Status:</td>
                <td className="py-1">{sfg.status}</td>
              </tr>
              <tr>
                <td className="py-1 font-medium ">Created By:</td>
                <td className="py-1 capitalize">
                  {sfg.createdBy?.name || "-"}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-medium">File:</td>
                <td className="py-1">
                  {sfg.file ? (
                    isPDF(sfg.file) ? (
                      <a
                        href={sfg.file}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <FaFilePdf size={20} className="text-red-600" />
                      </a>
                    ) : isImage(sfg.file) ? (
                      <img
                        src={sfg.file}
                        alt="Attachment"
                        className="w-20 h-20 object-cover cursor-pointer"
                        onClick={() => openImageModal(sfg.file)}
                      />
                    ) : (
                      sfg.file
                    )
                  ) : (
                    "-"
                  )}
                </td>
              </tr>

              <tr>
                <td colSpan={10}>
                  <button
                    onClick={() =>
                      setIsNestedDetailsVisible(!isNestedDetailsVisible)
                    }
                    className="flex items-center w-full justify-center py-1 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                  >
                    {isNestedDetailsVisible ? (
                      <>
                        <HiOutlineEyeOff size={18} className="mr-2" />
                        Hide Nested Details
                      </>
                    ) : (
                      <>
                        <HiOutlineEye size={18} className="mr-2" />
                        Show Nested Details
                      </>
                    )}
                  </button>
                </td>
              </tr>
              {isNestedDetailsVisible && (
                <tr>
                  <td colSpan="2">
                    <div className="p-2 bg-gray-100 overflow-x-auto overflow-y-auto w-full">
                      <table className="">
                        <tbody>
                          <SFGNestedDetails item={sfg} quantity="-" />
                        </tbody>
                      </table>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {(canEditSfg || canDeleteSfg) && (
            <>
              {canEditSfg && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(sfg);
                    onClose();
                  }}
                  className="flex items-center justify-center py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  <HiOutlinePencil size={18} className="mr-2" />
                  Edit
                </button>
              )}
              {canDeleteSfg && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(sfg._id);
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

export default SFGDetailModal;
