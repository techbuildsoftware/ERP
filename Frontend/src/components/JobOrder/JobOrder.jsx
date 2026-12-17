import React, { useState } from "react";
import JobOrderTable from "./JobOrderTable";
import JobOrderModal from "./JobOrderModal";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function JobOrder() {
  const [searchTerm, setSearchTerm] = useState("");
  const [vendors, setVendors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [jobData, setJobData] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  console.log(jobData);

  return (
    <div className="p-4">
      <JobOrderTable
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        error={error}
        setError={setError}
        jobData={jobData}
        setJobData={setJobData}
        selectedItems={selectedItems}
        setSelectedItems={setSelectedItems}
        setIsModalOpen={setIsModalOpen}
      />
      {isModalOpen && (
        <JobOrderModal
          setIsModalOpen={setIsModalOpen}
          selectedItems={selectedItems}
          vendors={vendors}
          setVendors={setVendors}
          setJobData={setJobData}
        />
      )}
      <ToastContainer />
    </div>
  );
}

export default JobOrder;
