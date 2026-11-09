import { calculateShipping } from './shipping';

export const orderSubtotal = (order) =>
  order.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

export const orderTotal = (order) => orderSubtotal(order) + order.shipping;

export const orderTotalFormatted = (order, formatPrice) =>
  formatPrice(orderTotal(order));

export const calculateTax = (taxableAmount, taxRate) => {
  const rate = Number(taxRate ?? 0);
  return (Number(taxableAmount) * rate) / 100;
};

/**
 * Single calculation point for the cart/checkout Order Summary.
 * Returns null until the public settings are loaded so the UI can render
 * placeholders instead of guessing values.
 *
 *   taxable subtotal = subtotal - discount
 *   shipping         = 0 when pickup; otherwise free when subtotal >= threshold, else fee
 *   tax              = taxable subtotal * tax_rate%
 *   total            = subtotal - discount + shipping + tax
 */
export const calculateOrderTotals = (subtotal = 0, discount = 0, settings = null, orderType = 'delivery') => {
  if (!settings) return null;

  const taxable = Math.max(0, subtotal - discount);
  const shipping = (orderType === 'pickup')
    ? 0
    : calculateShipping(subtotal, settings);
  const tax = calculateTax(taxable, settings.tax_rate);

  return {
    subtotal,
    discount,
    shipping,
    tax,
    taxRate: Number(settings.tax_rate ?? 0),
    freeShippingThreshold: Number(settings.free_shipping_threshold ?? 0),
    total: subtotal - discount + shipping + tax,
    orderType,
  };
};
