// Shipping rules driven by the backend Settings (SystemSettingController):
//   shipping_fee            — cost below the free-shipping threshold
//   free_shipping_threshold — orders at/over this subtotal ship free

export const calculateShipping = (subtotal, settings = {}) => {
  const fee = Number(settings?.shipping_fee ?? 0);
  const threshold = Number(settings?.free_shipping_threshold ?? 0);
  return subtotal >= threshold ? 0 : fee;
};

export const getDeliveryCost = (subtotal, settings) =>
  calculateShipping(subtotal, settings);
