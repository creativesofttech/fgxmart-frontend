export const cartItemPrice = item => {
  const product = item.product || {}
  const variation = (product.attribute_values || []).find(option => String(option.id) === String(item.options?.variation_id))
  return Number(variation
    ? (variation.pivot?.price ?? Number(product.base_price || 0) + Number(variation.pivot?.price_adjustment || 0))
    : (product.discount_price ?? product.base_price ?? product.price ?? 0))
}
