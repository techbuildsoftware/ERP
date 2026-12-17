import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook for server-side pagination with background preloading
 * @param {Object} config - Configuration object
 * @param {Function} config.fetchData - Function to fetch data from server
 * @param {Object} config.initialFilters - Initial filter values
 * @param {number} config.itemsPerPage - Number of items per page
 * @param {number} config.preloadPages - Number of pages to preload in background
 * @param {number} config.debounceMs - Debounce delay for search/filter changes
 * @returns {Object} Pagination state and methods
 */
const useServerPagination = ({
  fetchData,
  initialFilters = {},
  itemsPerPage = 30,
  preloadPages = 2,
  debounceMs = 500
}) => {
  // Core state
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [meta, setMeta] = useState({});
  
  // Filter state
  const [filters, setFilters] = useState(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Background preloading state
  const [preloadedData, setPreloadedData] = useState(new Map());
  const [preloadingPages, setPreloadingPages] = useState(new Set());
  
  // Refs for debouncing and cleanup
  const debounceTimeoutRef = useRef(null);
  const abortControllerRef = useRef(null);
  const lastFetchParamsRef = useRef({});

  // Debounced fetch function
  const debouncedFetch = useCallback((params) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Set searching state if there's a search query
    if (params.searchQuery && params.searchQuery.trim() !== '') {
      setSearching(true);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      fetchDataWithParams(params);
    }, debounceMs);
  }, [debounceMs]);

  // Main fetch function
  const fetchDataWithParams = useCallback(async (params, isBackground = false) => {
    try {
      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      // Create new abort controller
      abortControllerRef.current = new AbortController();
      
      if (!isBackground) {
        setLoading(true);
        setError(null);
        setSearching(false); // Clear searching state when actual fetch starts
      }

      const response = await fetchData({
        ...params,
        signal: abortControllerRef.current.signal
      });

      if (!isBackground) {
        setData(response.data || []);
        setTotalPages(response.totalPages || 0);
        setTotalItems(response.total || 0);
        setCurrentPage(response.page || 1);
        setMeta(response || {});
      } else {
        // Store preloaded data
        setPreloadedData(prev => {
          const newMap = new Map(prev);
          newMap.set(params.page, response.data || []);
          return newMap;
        });
      }

      // Store fetch parameters for comparison
      lastFetchParamsRef.current = params;
      
    } catch (err) {
      if (err.name !== 'AbortError') {
        if (!isBackground) {
          setError(err.message);
        }
      } else {
        if (!isBackground) {
          setError(null); // Clear error for aborted requests
        }
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  }, [fetchData]);

  // Background preloading function
  const preloadAdjacentPages = useCallback(async (currentPageNum, totalPagesNum) => {
    // Skip preloading if there's an active search query
    if (searchQuery && searchQuery.trim() !== '') {
      return;
    }
    
    if (!totalPagesNum || totalPagesNum <= 1) return;
    
    const pagesToPreload = [];
    
    // Calculate pages to preload (previous and next pages)
    for (let i = Math.max(1, currentPageNum - preloadPages); i <= Math.min(totalPagesNum, currentPageNum + preloadPages); i++) {
      if (i !== currentPageNum && !preloadedData.has(i) && !preloadingPages.has(i)) {
        pagesToPreload.push(i);
      }
    }

    if (pagesToPreload.length === 0) return;

    // Mark pages as being preloaded
    setPreloadingPages(prev => {
      const newSet = new Set(prev);
      pagesToPreload.forEach(page => newSet.add(page));
      return newSet;
    });

    // Preload pages in parallel with better error handling
    const preloadPromises = pagesToPreload.map(async (page) => {
      try {
        const params = {
          ...lastFetchParamsRef.current,
          page,
          limit: itemsPerPage
        };
        
        const response = await fetchData(params);
        
        // Store preloaded data
        setPreloadedData(prev => {
          const newMap = new Map(prev);
          newMap.set(page, response.data || []);
          return newMap;
        });
        
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Silent error handling for preloading
        }
      }
    });

    await Promise.allSettled(preloadPromises);

    // Remove pages from preloading set
    setPreloadingPages(prev => {
      const newSet = new Set(prev);
      pagesToPreload.forEach(page => newSet.delete(page));
      return newSet;
    });
  }, [preloadedData, preloadingPages, preloadPages, itemsPerPage, fetchData, searchQuery]);

  // Initial data fetch
  useEffect(() => {
    const params = {
      page: 1,
      limit: itemsPerPage,
      ...filters,
      searchQuery
    };
    
    debouncedFetch(params);
  }, []);

  // Trigger initial preloading after first data load (only if no search)
  useEffect(() => {
    if (totalPages > 1 && currentPage === 1 && (!searchQuery || searchQuery.trim() === '')) {
      // Small delay to ensure first page is loaded
      setTimeout(() => {
        preloadAdjacentPages(1, totalPages);
      }, 500);
    }
  }, [totalPages, currentPage, preloadAdjacentPages, searchQuery]);

  // Handle filter changes
  useEffect(() => {
    const params = {
      page: 1,
      limit: itemsPerPage,
      ...filters,
      searchQuery
    };
    
    debouncedFetch(params);
  }, [filters, searchQuery, itemsPerPage]);

  // Handle page changes
  const handlePageChange = useCallback((newPage) => {
    // Prevent unnecessary page changes
    if (newPage === currentPage) return;
    
    // Check if we have preloaded data for this page
    if (preloadedData.has(newPage)) {
      setData(preloadedData.get(newPage));
      setCurrentPage(newPage);
      
      // Remove from preloaded data to free memory
      setPreloadedData(prev => {
        const newMap = new Map(prev);
        newMap.delete(newPage);
        return newMap;
      });
      
      // Trigger background preloading for new page immediately (only if no search)
      if (!searchQuery || searchQuery.trim() === '') {
        preloadAdjacentPages(newPage, totalPages);
      }
    } else {
      // Fetch the page normally
      const params = {
        page: newPage,
        limit: itemsPerPage,
        ...filters,
        searchQuery
      };
      
      fetchDataWithParams(params);
      
      // Trigger background preloading after a short delay (only if no search)
      if (!searchQuery || searchQuery.trim() === '') {
        setTimeout(() => {
          preloadAdjacentPages(newPage, totalPages);
        }, 200);
      }
    }
  }, [preloadedData, itemsPerPage, filters, searchQuery, fetchDataWithParams, preloadAdjacentPages, totalPages, currentPage]);

  // Update filters
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setPreloadedData(new Map()); // Clear preloaded data when filters change
  }, []);

  // Update search query
  const updateSearchQuery = useCallback((query) => {
    setSearchQuery(query);
    setPreloadedData(new Map()); // Clear preloaded data when search changes
  }, []);

  // Reset pagination
  const resetPagination = useCallback(() => {
    setCurrentPage(1);
    setPreloadedData(new Map());
    setPreloadingPages(new Set());
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    // Data
    data,
    loading,
    searching,
    error,
    
    // Pagination
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    meta,
    
    // Filters
    filters,
    searchQuery,
    
    // Methods
    handlePageChange,
    updateFilters,
    updateSearchQuery,
    resetPagination,
    
    // Background preloading info
    preloadedPages: Array.from(preloadedData.keys()),
    preloadingPages: Array.from(preloadingPages)
  };
};

export default useServerPagination;
