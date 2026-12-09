/**
 * Pickup option (Nigeria only for now). Change the details here and everywhere updates:
 * checkout, order page, confirmation email, "ready for pickup" email and admin.
 */
export const PICKUP = {
  market: "NG",
  feeMinor: 30300, // ₦303.00, charged instead of delivery shipping
  state: "Lagos State",
  lga: "Amuwo Odofin",
  busStop: "Peace Mass Transit",
  street: "Muritala Street",
  houseNo: "11",
} as const;

export const pickupAvailable = (market: string) => market === PICKUP.market;

export const pickupAddressText = `${PICKUP.houseNo} ${PICKUP.street}, nearest bus stop: ${PICKUP.busStop}, ${PICKUP.lga}, ${PICKUP.state}`;

/** What the customer must do to collect. Edit freely. */
export const PICKUP_STEPS = [
  "Wait for our \"ready for pickup\" email. Please do not come before you receive it.",
  "Bring your receipt: the order confirmation email, or your order page, on your phone or printed.",
  "Bring your order number and the name and phone number you used at checkout.",
  "Bring a valid ID. If someone collects for you, they must show your order number and receipt.",
  "Check your items before you leave the pickup point.",
  "If anything is wrong, or you cannot find the place, contact us on WhatsApp: +234 807 901 5057.",
];

export const isPickupOrder = (o: { shipping_method?: string | null }) => o.shipping_method === "pickup";