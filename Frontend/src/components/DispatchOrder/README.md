# Dispatch Order Module

## Overview
The Dispatch Order module allows users to create dispatch orders for Raw Material (RM) items from Purchase Orders. It filters POs to show only those containing RM items and provides a comprehensive interface for managing dispatch operations.

## Features
- **RM Item Filtering**: Only displays Purchase Orders that contain Raw Material items
- **Multi-level Selection**: Users can select individual RM items or entire POs
- **Pre-filled Dispatch Modal**: Automatically populates item details and quantities
- **Validation**: Ensures dispatch quantities don't exceed schedule quantities
- **Comprehensive Dispatch Information**: Captures vehicle, driver, and delivery details

## Data Structure

### Input Data (from API)
The component expects Purchase Orders with the following structure:
```javascript
{
  _id: "po_id",
  porNo: "PO-001",
  typeOfPO: "single-po" | "rc-po",
  customer: {
    _id: "customer_id",
    customerName: "Customer Name"
  },
  poOrRcNo: "PO123456",
  poDate: "2024-01-15",
  poOrRcValue: 50000,
  createdBy: {
    _id: "user_id",
    name: "User Name"
  },
  items: [
    {
      _id: "item_id",
      itemId: {
        _id: "master_item_id",
        SKU_Code: "RM-001",
        itemName: "Raw Material Name",
        type: "RM" | "SFG" | "FG"
      },
      ratePerUnit: 100,
      scheduleQty: 50,
      lastDeliveryDate: "2024-02-15",
      batchQtyTotal: 50,
      fAndIPerUnit: 10,
      gstPerUnit: 18
    }
  ]
}
```

### Dispatch Order Payload
When creating a dispatch order, the following payload is sent to the API:

```javascript
{
  dispatchDate: "2024-01-20",
  dispatchMode: "road" | "rail" | "air" | "sea" | "courier",
  vehicleNumber: "MH12AB1234",
  driverName: "Driver Name",
  driverPhone: "+919876543210",
  remarks: "Special instructions",
  poId: "po_id",
  porNo: "PO-001",
  customerId: "customer_id",
  customerName: "Customer Name",
  items: [
    {
      itemId: "master_item_id",
      itemCode: "RM-001",
      itemName: "Raw Material Name",
      itemType: "RM",
      scheduleQty: 50,
      dispatchQty: 25,
      ratePerUnit: 100,
      lastDeliveryDate: "2024-02-15",
      batchQtyTotal: 50,
      poId: "po_id",
      porNo: "PO-001"
    }
  ],
  createdBy: "user_id",
  createdAt: "2024-01-20T10:30:00.000Z"
}
```

## API Endpoints

### Fetch Purchase Orders
```
GET /api/purchaseOrders
Headers: Authorization: Bearer <token>
```

### Create Dispatch Order
```
POST /api/dispatchOrders
Headers: 
  - Authorization: Bearer <token>
  - Content-Type: application/json
Body: Dispatch Order Payload (as shown above)
```

## Component Structure

### DispatchOrder.jsx
- Main component that displays the list of POs with RM items
- Handles filtering, pagination, and selection logic
- Manages state for selected items and modal visibility

### DispatchOrderModal.jsx
- Modal component for creating dispatch orders
- Pre-fills item details from selected items
- Handles form validation and submission
- Displays comprehensive dispatch information

## Usage Flow

1. **Page Load**: Fetches all purchase orders from API
2. **Filtering**: Automatically filters to show only POs with RM items
3. **Selection**: Users can select individual items or entire POs using checkboxes
4. **Dispatch**: Click "Dispatch Order" button to open modal
5. **Form Fill**: Modal pre-fills with selected item details
6. **Validation**: Ensures all required fields are filled and quantities are valid
7. **Submission**: Sends dispatch order data to API

## Key Features Explained

### RM Item Filtering
```javascript
const filteredPOs = useMemo(() => {
  return purchaseOrders.filter(po => 
    po.items && po.items.some(item => item.itemId?.type === "RM")
  );
}, [purchaseOrders, searchQuery]);
```

### Selection Management
- **Individual Item Selection**: Users can select specific RM items
- **PO-level Selection**: Users can select all RM items in a PO at once
- **Partial Selection**: Visual indication when only some items in a PO are selected

### Pre-filled Data
The modal automatically populates:
- Item codes and names
- Schedule quantities (as default dispatch quantities)
- Rate per unit
- Delivery dates
- All item metadata

### Validation Rules
- Dispatch date is required
- Dispatch mode must be selected
- Vehicle number and driver name are mandatory
- Dispatch quantity cannot exceed schedule quantity
- Dispatch quantity must be greater than 0

## Error Handling
- API errors are displayed using toast notifications
- Form validation errors are shown inline
- Network errors are handled gracefully with retry options

## Responsive Design
- Table is responsive with horizontal scrolling on mobile
- Modal adapts to different screen sizes
- Checkboxes and buttons are touch-friendly

## Future Enhancements
- Bulk dispatch operations
- Dispatch history and tracking
- Integration with inventory management
- PDF generation for dispatch documents
- Email notifications for dispatch confirmations
