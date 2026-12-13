/**
 * Starter drafts for the information pages. They are NOT public until you edit them in
 * Admin > Pages and tick "Published". Anything in [[double square brackets]] is a
 * placeholder for a fact only you can provide; a page cannot be published while any remain.
 *
 * Formatting: "## Heading", "### Sub-heading", "- list item", **bold**, [link text](/path).
 */
export type PageDef = { slug: string; title: string; group: "Company" | "Help" | "Legal"; body: string };

export const PAGE_DEFAULTS: PageDef[] = [
  {
    slug: "about",
    title: "About NIASEA",
    group: "Company",
    body: `NIASEA is a modern fashion marketplace built around one simple idea: great style should be accessible to everyone.

We believe fashion is more than clothing. It's a way to express individuality, confidence and personality. Whether you're looking for everyday essentials, stylish outfits, footwear or accessories, NIASEA brings different styles together in one convenient shopping destination.

Our collections are designed to serve women, men, children and babies, with a growing range of clothing, shoes, bags and accessories.

We combine modern fashion, accessible pricing and a convenient online shopping experience to make discovering your next favourite look easier.

Our vision is to build a fashion destination where everyone can find something that reflects their personal style without stretching their budget.

**NIASEA — Style Within Reach.**

## What we stand for

- **Accessibility:** Fashion that is accessible to different budgets and lifestyles.
- **Style:** Modern, versatile and fashionable collections.
- **Convenience:** An easy and enjoyable online shopping experience.
- **Variety:** Fashion choices for different ages, preferences and occasions.
- **Customer experience:** Making every interaction with NIASEA simple, reliable and welcoming.

Welcome to NIASEA. We're glad you're here.`,
  },
  {
    slug: "contact",
    title: "Contact us",
    group: "Help",
    body: `Have a question about a product, an order, payment, delivery or anything else? Our customer support team is available to assist you. Send us a message below, or reach us directly:

- **Customer support email:** [support@niasea.com](mailto:support@niasea.com)
- **Phone / WhatsApp:** [+234 807 901 5057](https://wa.me/2348079015057)
- **Support hours:** Monday to Saturday, 9:00 AM to 6:00 PM
- **Response time:** We aim to respond to enquiries within 24 hours during our operating days.

For order-related enquiries, please include your order number so we can assist you faster.

We appreciate your trust in NIASEA.`,
  },
  {
    slug: "faq",
    title: "Frequently asked questions",
    group: "Help",
    body: `## How do I place an order?

Browse our collections, select your preferred products, choose available sizes and colours, add them to your cart and proceed to checkout.

## Which countries does NIASEA serve?

NIASEA is preparing to serve customers in Nigeria, the United Kingdom and the United States. Available destinations will be shown at checkout.

## Can I pay when my order arrives?

No. NIASEA currently requires successful payment before an order can be processed. See our [payment policy](/payment-policy).

## How long does order processing take?

Our normal order processing time is 1–3 working days after payment confirmation.

## How long does delivery take?

For Nigeria, our current estimated delivery window is 7–10 working days. International delivery estimates will be published once confirmed. See our [shipping policy](/shipping-policy).

## Can I return a product?

Eligible products may be returned within 7 days of delivery, provided they meet our conditions. See our [returns and refunds policy](/returns-policy).

## Can I pick up my order?

Yes, in Nigeria. Choose **Pickup** at checkout (a ₦303 pickup fee applies). We email you when your order is ready. Bring your receipt and order number to collect. See our [shipping policy](/shipping-policy) for the address and steps.

## How can I track my order?

Where tracking is available, shipment details will be shared with you. You can also use the private link in your order confirmation email, or sign in and open your account.

## How do I contact customer support?

- **Email:** [support@niasea.com](mailto:support@niasea.com)
- **WhatsApp:** [+234 807 901 5057](https://wa.me/2348079015057)

Our customer support hours are Monday to Saturday, 9am to 6pm. You can also use our [contact page](/contact).

## Will I receive an email after purchasing?

Yes. Once your payment has been successfully verified, we intend to send an order confirmation and appreciation email.

## Will I receive emails about new products?

Customers who subscribe to our marketing emails may receive weekly Wednesday updates about new arrivals, featured products and NIASEA collections. You can unsubscribe at any time using the link in the email.

Thank you for choosing NIASEA. Style Within Reach.`,
  },
  {
    slug: "shipping-policy",
    title: "Shipping policy",
    group: "Help",
    body: `At NIASEA, we aim to make receiving your purchases as convenient as possible.

## Order processing

Orders are generally processed within 1–3 working days after successful payment confirmation.

Processing time covers order verification, preparation and dispatch arrangements. Orders placed during weekends, public holidays or periods of high demand may require additional processing time.

## Delivery locations

NIASEA is preparing to serve customers in:

- Nigeria
- United Kingdom
- United States

Delivery availability will depend on the destination and shipping options available at checkout.

**Nigeria:** we currently deliver to Lagos, Ogun, Ondo, Osun, Oyo, Edo, FCT Abuja, Kebbi, Kogi and Kwara. If you are in another state, you can choose **Pickup** in Lagos (see below). We will add more states over time.

## Estimated delivery times

- **Nigeria:** Approximately 7–10 working days.
- **United Kingdom:** Delivery estimate to be confirmed before international shipping is enabled.
- **United States:** Delivery estimate to be confirmed before international shipping is enabled.

Delivery estimates are not guaranteed and may be affected by courier operations, customs procedures, public holidays and other circumstances outside our control.

## Pickup (Nigeria only)

Customers in Nigeria can choose **Pickup** at checkout instead of delivery to their address. A pickup fee of ₦303 applies. Pickup is not yet available for the United Kingdom or the United States.

**Pickup location:** 11 Muritala Street, nearest bus stop: Peace Mass Transit, Amuwo Odofin, Lagos State.

### How to collect your order

- Wait for our "ready for pickup" email. Please do not come before you receive it.
- Bring your receipt: the order confirmation email, or your order page, on your phone or printed.
- Bring your order number and the name and phone number you used at checkout.
- Bring a valid ID. If someone collects for you, they must show your order number and receipt.
- Check your items before you leave the pickup point.
- If anything is wrong, or you cannot find the place, contact us on WhatsApp: [+234 807 901 5057](https://wa.me/2348079015057).

## Shipping fees

Customers are responsible for applicable shipping charges unless a free-shipping promotion or offer is expressly provided.

The shipping cost will be displayed or communicated before payment is completed.

## Tracking and delivery updates

Where tracking is available, customers will receive shipment information or updates to help them follow their orders.

## Delivery issues

If your order is delayed, appears lost or arrives with a delivery issue, please contact our support team with your order number at [support@niasea.com](mailto:support@niasea.com).

We will work with the relevant delivery partner to investigate and assist.

## Important information

Please ensure that your delivery address, phone number and other contact information are accurate when placing an order. NIASEA cannot guarantee successful delivery where incorrect or incomplete information has been provided.`,
  },
  {
    slug: "returns-policy",
    title: "Returns and refunds",
    group: "Help",
    body: `At NIASEA, we want you to be satisfied with your purchase.

## Returns

If an item does not meet your expectations, you may request a return within 7 days of delivery, subject to the conditions below.

### Return conditions

To qualify for a return:

- The item must be unused and unworn.
- The item must be undamaged.
- Original tags, labels and packaging must remain intact.
- The item must be returned in the same condition in which it was delivered.
- Proof of purchase or an order number must be provided.

Items showing signs of use, washing, alteration or damage caused after delivery may not qualify for a return.

### Items that may not be returned

For hygiene and safety reasons, certain products may be excluded from returns, including underwear, intimate apparel and other hygiene-sensitive products, except where applicable law requires otherwise.

### Incorrect or damaged items

If you receive an incorrect, defective or damaged item, contact us as soon as possible with your order number and clear photographs or videos showing the issue.

We will review the complaint and advise on the appropriate resolution.

### How to request a return

- Contact [support@niasea.com](mailto:support@niasea.com) or our [WhatsApp support number](https://wa.me/2348079015057).
- Provide your order number and reason for the return.
- Share photographs where necessary.
- Wait for return instructions and approval before sending the item back.

Please do not send items to an address without receiving return instructions.

### Return shipping

Return shipping arrangements and responsibility for return costs will be communicated when your return request is reviewed.

Nothing in this policy limits rights customers may have under applicable consumer protection laws.

## Refunds

We aim to handle eligible refund requests fairly and transparently.

### Refund eligibility

Refunds may be considered where:

- An eligible returned item has been received and inspected.
- An order cannot be fulfilled.
- A customer receives an incorrect or defective product.
- A refund is otherwise required under applicable law.

### Refund process

- Contact our customer support team.
- Provide your order number and details of the issue.
- Where a return is required, follow the return instructions.
- Once the returned item has been received and inspected, we will communicate the outcome.
- Approved refunds will be sent to the original payment method where possible.

### Refund processing time

Approved refunds are initiated after the inspection and approval process.

The time it takes for the funds to appear in your account may depend on your payment provider or financial institution.

### Important information

Shipping charges may not be refundable unless the refund relates to an issue for which reimbursement is required under applicable law or has otherwise been approved by NIASEA.

For refund enquiries, contact [support@niasea.com](mailto:support@niasea.com).`,
  },
  {
    slug: "payment-policy",
    title: "Payment policy",
    group: "Help",
    body: `NIASEA aims to provide a convenient and secure payment experience.

## Accepted payment methods

Available payment methods depend on your selected shopping market and will be displayed during checkout.

Our planned payment arrangements include:

- **Nigeria:** Paystack-supported payment methods, subject to availability at checkout.
- **United Kingdom and United States:** Payment methods supported by our configured payment provider, subject to availability at checkout.

## Payment confirmation

Orders are processed after successful payment confirmation.

Customers may receive an order confirmation or appreciation email after their payment has been successfully verified.

## Pay on delivery

NIASEA currently does not offer Pay on Delivery.

All orders must be paid for successfully before processing and dispatch.

## Payment problems

If your payment is successful but your order is not confirmed, please contact our support team with your transaction reference and order details.

We will investigate and assist. Contact: [support@niasea.com](mailto:support@niasea.com)`,
  },
  {
    slug: "privacy-policy",
    title: "Privacy policy",
    group: "Legal",
    body: `NIASEA respects your privacy and is committed to handling personal information responsibly.

This Privacy Policy explains how we collect, use, store and protect information when you visit our website or purchase from us.

## Information we collect

Depending on how you use our website, we may collect:

- Full name
- Email address
- Phone number
- Billing and delivery addresses
- Order and transaction information
- Shopping preferences
- Customer support communications
- Website usage and device information

Payment card information is handled through our payment providers according to their security arrangements. NIASEA does not intend to store customers' complete card details on its own systems.

## How we use your information

We may use your information to:

- Process and fulfil orders.
- Confirm payments and send order updates.
- Arrange delivery.
- Respond to customer enquiries.
- Manage returns, exchanges and refunds.
- Improve our website and services.
- Detect and prevent fraud.
- Send marketing emails where you have given the necessary consent.

## Order and transaction emails

Customers may receive essential emails relating to their purchases, including payment confirmations, order acknowledgements, dispatch notifications and other important service updates.

## Marketing communications

Customers who consent to marketing communications may receive emails about:

- New arrivals.
- Featured products.
- Special promotions.
- Fashion collections.
- Updates and announcements.

We plan to send a weekly Wednesday newsletter to customers who have opted in.

Customers may unsubscribe from marketing emails at any time using the unsubscribe link provided.

## Cookies and analytics

Our website may use cookies, analytics services and advertising technologies to understand website activity, improve performance and measure marketing campaigns.

Where required, we will request consent before using non-essential cookies or similar technologies. See our [cookie notice](/cookie-notice).

## Sharing information

We may share necessary information with trusted service providers, including:

- Payment processors.
- Delivery and logistics companies.
- Website hosting and technology providers.
- Analytics and marketing service providers.

We do not sell customers' personal information to third parties.

## Data security

We use reasonable technical and organisational measures to protect personal information against unauthorised access, loss, misuse or disclosure.

However, no online system can guarantee absolute security.

## Your privacy rights

Depending on applicable law, you may have rights to request access to, correction of or deletion of your personal information, and to withdraw consent for certain uses.

You may contact us with privacy-related requests.

**Privacy contact:** [support@niasea.com](mailto:support@niasea.com)

## Policy updates

We may update this Privacy Policy when our services, technology or legal obligations change. Updated versions will be published on our website.`,
  },
  {
    slug: "terms-of-service",
    title: "Terms of service",
    group: "Legal",
    body: `Welcome to NIASEA. By accessing or purchasing through our website, you agree to these Terms and Conditions.

Please read them carefully before using our services.

## 1. About NIASEA

NIASEA is a fashion marketplace operated by IFENIASSE LIMITED.

## 2. Product information

We aim to provide accurate product descriptions, photographs, prices, sizes and other product information.

Colours may appear slightly different depending on screen settings and lighting.

Product availability may change without notice.

## 3. Prices and payments

All displayed prices and applicable currency information will be shown on the website.

Customers must complete payment before an order can be processed.

NIASEA does not currently offer Pay on Delivery.

We reserve the right to correct genuine pricing or listing errors, subject to applicable law.

## 4. Orders and acceptance

Submitting an order does not automatically guarantee acceptance.

An order may be subject to availability, payment verification and other necessary checks.

If we cannot fulfil a paid order, we will contact the customer and arrange an appropriate resolution, including a refund where applicable.

## 5. Shipping and delivery

Delivery estimates are provided as guidance and may be affected by circumstances outside our control.

Customers are responsible for providing accurate delivery details.

## 6. Returns and refunds

Returns and refunds are handled according to our published [returns and refunds policy](/returns-policy).

Nothing in these Terms removes any mandatory consumer rights.

## 7. Website use

Customers agree not to misuse our website, interfere with its operation, attempt unauthorised access or engage in fraudulent activity.

## 8. Intellectual property

Website content, branding, logos, graphics, product descriptions and other materials belonging to NIASEA may not be copied, reproduced or commercially used without permission.

## 9. Limitation of liability

To the extent permitted by applicable law, NIASEA will not be responsible for indirect losses arising from website interruptions or circumstances beyond our reasonable control.

Nothing in these Terms excludes liability that cannot legally be excluded.

## 10. Changes to these terms

We may update these Terms from time to time. Updated Terms will be published on our website.

## 11. Governing law

These Terms are intended to be governed by the laws of the Federal Republic of Nigeria, subject to mandatory consumer protection laws that may apply in the customer's country.

## 12. Contact

For questions about these Terms:

- **Email:** [support@niasea.com](mailto:support@niasea.com)
- **Phone:** +234 814 692 8382
- **WhatsApp:** [+234 807 901 5057](https://wa.me/2348079015057)`,
  },
  {
    slug: "cookie-notice",
    title: "Cookie notice",
    group: "Legal",
    body: `Cookies are small files stored on your device. We currently use only the essential ones needed for the site to work.

## Cookies we use

- **Sign-in:** keeps you signed in to your account.
- **Cart (niasea_cart):** remembers the items in your cart.
- **Country (niasea_market and niasea_suggested):** remembers the country and currency you chose, and our suggestion based on your approximate location.

## What we do not use

We do not currently use advertising cookies. If this changes, we will update this page and ask for your consent where required.

## Controlling cookies

You can delete cookies in your browser settings. If you block the essential ones, parts of the site such as the cart and sign-in will stop working.`,
  },
  {
    slug: "size-guide",
    title: "Size guide",
    group: "Help",
    body: `At NIASEA, we want you to shop with confidence.

Our products may come from different manufacturers, so sizing can vary between styles and suppliers.

## Clothing sizes

We use standard international size references where available. Common size labels include:

- **XS:** Extra Small
- **S:** Small
- **M:** Medium
- **L:** Large
- **XL:** Extra Large
- **XXL:** Double Extra Large

## Measurements matter

For the best fit, always check the measurements displayed on the individual product page.

Depending on the item, measurements may include:

- Bust or chest
- Waist
- Hips
- Shoulder width
- Sleeve length
- Garment length
- Inseam

We recommend checking the individual product measurements rather than relying on your usual size alone.

## Footwear sizes

Shoe sizes may vary by manufacturer and region.

Where applicable, product pages will display the available size system and conversion information.

## Need help?

If you are unsure about your size, contact our support team before placing your order.

- **Email:** [support@niasea.com](mailto:support@niasea.com)
- **WhatsApp:** [+234 807 901 5057](https://wa.me/2348079015057)`,
  },
];