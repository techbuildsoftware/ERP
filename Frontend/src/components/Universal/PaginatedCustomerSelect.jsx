import React, { useState, useEffect, useCallback } from "react";
import Select from "react-select";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";

const PaginatedCustomerSelect = ({ value, onChange, placeholder = "Select Customer..." }) => {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const { backendUrl } = useTheme();

  // Fetch customers with pagination and search
  const fetchCustomers = useCallback(async (page = 1, search = "", append = false) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${backendUrl}/api/customers/paginated`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          page,
          limit: 20,
          search: search.trim()
        }
      });

      const newOptions = response.data.data.map(customer => ({
        value: customer._id,
        label: customer.customerName,
        customerCode: customer.customerCode,
        gstin: customer.gstin,
        contacts: customer.contacts,
        deliveryLocations: customer.deliveryLocations,
        status: customer.status
      }));

      if (append) {
        setOptions(prev => [...prev, ...newOptions]);
      } else {
        setOptions(newOptions);
      }

      setHasMore(response.data.page < response.data.totalPages);
      setCurrentPage(response.data.page);
    } catch (error) {
      console.error("Error fetching customers:", error);
      setOptions([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [backendUrl]);

  // Load more customers when scrolling to bottom
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchCustomers(currentPage + 1, searchQuery, true);
    }
  }, [loading, hasMore, currentPage, searchQuery, fetchCustomers]);

  // Handle search input change with debouncing
  const [searchTimeout, setSearchTimeout] = useState(null);
  
  const handleInputChange = useCallback((inputValue) => {
    setSearchQuery(inputValue);
    setCurrentPage(1);
    setHasMore(true);
    
    // Clear existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Set new timeout for debounced search
    const timeoutId = setTimeout(() => {
      fetchCustomers(1, inputValue, false);
    }, 300);
    
    setSearchTimeout(timeoutId);
  }, [fetchCustomers, searchTimeout]);

  // Load initial customers
  useEffect(() => {
    fetchCustomers(1, "", false);
  }, [fetchCustomers]);

  // Custom option component to show more details
  const formatOptionLabel = (option) => (
    <div className="text-sm">
      <div className="font-medium">{option.label}</div>
      <div className="text-gray-500 text-xs">
        {option.customerCode} {option.gstin && `• GST: ${option.gstin}`}
      </div>
    </div>
  );

  // Custom menu list component to handle infinite scroll
  const MenuList = ({ children, ...props }) => {
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const handleScroll = (event) => {
      const { target } = event;
      if (target.scrollTop + target.offsetHeight === target.scrollHeight) {
        if (!isLoadingMore && hasMore) {
          setIsLoadingMore(true);
          loadMore().finally(() => setIsLoadingMore(false));
        }
      }
    };

    return (
      <div {...props} onScroll={handleScroll} className="max-h-60 overflow-y-auto">
        {children}
        {isLoadingMore && (
          <div className="px-3 py-2 text-center text-sm text-gray-500">
            Loading more customers...
          </div>
        )}
        {!hasMore && options.length > 0 && (
          <div className="px-3 py-2 text-center text-sm text-gray-400">
            No more customers to load
          </div>
        )}
      </div>
    );
  };

  return (
    <Select
      value={value}
      onChange={onChange}
      options={options}
      formatOptionLabel={formatOptionLabel}
      placeholder={placeholder}
      isSearchable
      isLoading={loading}
      onInputChange={handleInputChange}
      components={{ MenuList }}
      menuPosition="fixed"
      styles={{
        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
        control: (provided) => ({
          ...provided,
          minHeight: "30px",
          height: "30px",
        }),
        valueContainer: (provided) => ({
          ...provided,
          height: "30px",
          padding: "0 6px",
        }),
        input: (provided) => ({ ...provided, margin: 0 }),
        indicatorsContainer: (provided) => ({
          ...provided,
          height: "30px",
        }),
      }}
    />
  );
};

export default PaginatedCustomerSelect;
