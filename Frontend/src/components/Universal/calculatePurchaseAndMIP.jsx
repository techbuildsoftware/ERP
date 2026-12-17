// Calculation function
function calculatePurchaseAndMIP(
  requiredQty,
  baseQuantity,
  conversionQty,
  packQty,
  moq
) {
  // Safety checks for invalid or missing values
  const safeRequiredQty = requiredQty || 0;
  const safeBaseQuantity = baseQuantity || 1;
  const safeConversionQty = conversionQty || 1;
  const safePackQty = packQty || 1;
  const safeMoq = moq || 0;

  // Calculate how many stock units per purchase unit
  // Example: If 1 KG (baseQuantity) = 48 NOS (conversionQty), then stockUnitPerPurchaseUnit = 48
  const stockUnitPerPurchaseUnit = safeConversionQty / safeBaseQuantity;
  
  // Calculate raw purchase quantity needed
  // Example: If we need 2732 NOS and 1 KG = 3.57 NOS, then we need 2732 / 3.57 = 765 KG
  const rawPurchaseQty = safeRequiredQty / stockUnitPerPurchaseUnit;
  
  // Round up to packaging quantity and ensure MOQ is met
  const suggestedPurchaseQty = Math.max(
    Math.ceil(rawPurchaseQty / safePackQty) * safePackQty,
    safeMoq
  );
  
  // Calculate how much stock (in stock UOM) we'll get from this purchase
  // Example: If we buy 765 KG and 1 KG = 3.57 NOS, we'll get 765 * 3.57 = 2730.45 NOS
  const suggestedMIPQty = suggestedPurchaseQty * stockUnitPerPurchaseUnit;

  return {
    rawPurchaseQty: Math.ceil(rawPurchaseQty) || 0,
    suggestedPurchaseQty: suggestedPurchaseQty || 0,
    suggestedMIPQty: suggestedMIPQty || 0,
  };
}

export default calculatePurchaseAndMIP;
