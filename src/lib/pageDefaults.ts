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
    body: `NIASEA is an international fashion destination built around accessibility, personal style and convenient shopping.

Our goal is to make fashionable choices available to customers across Nigeria, the United States and the United Kingdom.

## What we offer

Curated fashion for women, men, children and babies, across budget, mid-range and premium price points.

## Our story

[[ADD YOUR STORY: who you are and why you started NIASEA]]

## Get in touch

Questions? Visit our [contact page](/contact).`,
  },
  {
    slug: "contact",
    title: "Contact us",
    group: "Help",
    body: `Questions about an order, a product or delivery? Send us a message below and we will reply by email.

[[ADD YOUR BUSINESS EMAIL, PHONE NUMBER AND OPENING HOURS]]`,
  },
  {
    slug: "faq",
    title: "Frequently asked questions",
    group: "Help",
    body: `## How do I pay?

All orders are paid in full online before we process them. We do not offer pay on delivery. See our [payment policy](/payment-policy).

## Which countries do you deliver to?

[[LIST THE COUNTRIES YOU DELIVER TO TODAY]]

## How long does delivery take?

[[DELIVERY TIMES PER COUNTRY]] See our [shipping policy](/shipping-policy) for details.

## How can I check my order?

Use the private link in your order confirmation email, or sign in and open your account.

## Can I return an item?

See our [returns policy](/returns-policy).

## How do I contact you?

Use our [contact page](/contact). [[ADD YOUR BUSINESS EMAIL AND REPLY TIME]]`,
  },
  {
    slug: "shipping-policy",
    title: "Shipping policy",
    group: "Help",
    body: `## Processing time

[[HOW MANY WORKING DAYS BEFORE AN ORDER SHIPS]]

## Nigeria

- Delivery time: [[DAYS]]
- Delivery cost: shown at checkout
- Couriers: [[NAMES OF COURIERS]]

## United States

- Delivery time: [[DAYS]]
- Delivery cost: shown at checkout
- Couriers: [[NAMES OF COURIERS]]
- Customs, duties and taxes: [[WHO PAYS AND WHEN]]

## United Kingdom

- Delivery time: [[DAYS]]
- Delivery cost: shown at checkout
- Couriers: [[NAMES OF COURIERS]]
- Customs, duties and taxes: [[WHO PAYS AND WHEN]]

## Tracking

When your order ships we email you, with tracking details where they are available.

## Late, damaged or lost orders

[[WHAT CUSTOMERS SHOULD DO AND HOW QUICKLY YOU WILL RESPOND]]

## Shipping restrictions

[[ANY ITEMS OR PLACES YOU CANNOT SHIP TO]]`,
  },
  {
    slug: "returns-policy",
    title: "Returns and refunds",
    group: "Help",
    body: `## Return window

You can request a return within [[NUMBER]] days of delivery.

## What can be returned

[[CONDITION REQUIRED, FOR EXAMPLE UNWORN WITH TAGS]]

## What cannot be returned

[[ITEMS NOT ELIGIBLE, FOR EXAMPLE UNDERWEAR OR SWIMWEAR FOR HYGIENE REASONS]]

## How to request a return

Sign in, open your account, find your order and choose Request return. We will reply by email with the next steps.

## Return shipping

[[WHO PAYS FOR RETURN SHIPPING AND WHERE ITEMS ARE SENT]]

## Refunds

[[HOW LONG REFUNDS TAKE AND HOW THEY ARE PAID, FOR EXAMPLE BACK TO THE ORIGINAL PAYMENT METHOD]]

## Damaged or wrong items

[[WHAT TO DO IF AN ITEM ARRIVES DAMAGED OR INCORRECT]]`,
  },
  {
    slug: "payment-policy",
    title: "Payment policy",
    group: "Help",
    body: `## All orders are prepaid

Every order at NIASEA is paid in full online before it is processed.

We do **not** offer pay on delivery, cash on delivery, payment on receipt, payment after delivery or any other deferred payment option.

## When your order is confirmed

Your order is confirmed only after your payment has been verified by our payment provider. We then email you a confirmation.

## Prices and currency

Prices are set separately for each country and shown in that country's currency: Nigerian naira (NGN), US dollars (USD) or British pounds (GBP).

## Payment methods

[[LIST THE PAYMENT METHODS YOU ACCEPT IN EACH COUNTRY]]

## Card security

Payments are handled by secure third-party payment providers. We never see or store your full card number or security code.

## If something goes wrong

If your payment is not confirmed, your order is not processed. If money left your account but your order shows as unpaid, contact us at [[YOUR SUPPORT EMAIL]] with your order number.`,
  },
  {
    slug: "privacy-policy",
    title: "Privacy policy",
    group: "Legal",
    body: `[[LEGAL REVIEW: have this policy checked by a qualified lawyer for Nigeria, the UK and the US, then delete this line]]

## Who we are

[[YOUR LEGAL BUSINESS NAME, ADDRESS AND PRIVACY CONTACT EMAIL]]

## What we collect

- Account details: name, email address and password (stored securely, never in plain text).
- Order details: items, delivery address, phone number and payment reference. We do not store card numbers.
- Messages you send us through the contact form.
- Technical data needed to run the site, such as cookies that keep you signed in and remember your cart and country.

## How we use it

- To process and deliver your orders and send order emails.
- To manage your account and answer your questions.
- To keep the site secure and prevent fraud.
- [[ADD MARKETING USE ONLY IF YOU SEND MARKETING EMAILS, AND EXPLAIN HOW TO OPT OUT]]

## Who we share it with

We share only what is needed with: payment providers, our email provider, our hosting and database providers, image hosting, and delivery and fulfilment partners. [[LIST YOUR ACTUAL PROVIDERS]]

## International transfers

Your data may be processed in countries other than your own. [[EXPLAIN SAFEGUARDS]]

## How long we keep it

[[RETENTION PERIODS]]

## Your rights

Depending on where you live, you may have the right to access, correct or delete your data, or to object to some uses. To make a request, contact us at [[PRIVACY CONTACT EMAIL]].

## Children

[[YOUR POSITION ON CHILDREN'S DATA]]

## Changes

We may update this policy and will change the date below when we do.`,
  },
  {
    slug: "terms-of-service",
    title: "Terms of service",
    group: "Legal",
    body: `[[LEGAL REVIEW: have these terms checked by a qualified lawyer, then delete this line]]

## About these terms

These terms apply when you use this website and buy from us. [[YOUR LEGAL BUSINESS NAME AND ADDRESS]]

## Orders and prices

Prices are set separately for each country. An order is confirmed only after your payment has been verified. We may cancel an order if an item is unavailable or a price was shown in error, and we will refund any payment you made for it.

## Payment

All orders are paid in full online before processing. We do not offer pay on delivery. See our [payment policy](/payment-policy).

## Delivery

See our [shipping policy](/shipping-policy).

## Returns and refunds

See our [returns policy](/returns-policy).

## Your account

Keep your login details safe. You are responsible for activity on your account.

## Acceptable use

Do not misuse the site, attempt to access areas you are not allowed to, or copy our photography and content without permission.

## Product information

[[ANY STATEMENT ABOUT COLOURS, SIZES AND PRODUCT DESCRIPTIONS BEING APPROXIMATE]]

## Our responsibility

[[LIMITS OF LIABILITY, WRITTEN OR APPROVED BY A LAWYER]]

## Governing law

[[WHICH COUNTRY'S LAW APPLIES]]

## Changes

We may update these terms. The version published here applies to new orders.

## Contact

Use our [contact page](/contact).`,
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

We do not currently use advertising cookies. [[UPDATE THIS PAGE IF YOU ADD ANALYTICS OR ADVERTISING TOOLS]]

## Controlling cookies

You can delete cookies in your browser settings. If you block the essential ones, parts of the site such as the cart and sign-in will stop working.`,
  },
  {
    slug: "size-guide",
    title: "Size guide",
    group: "Help",
    body: `Sizes can vary between brands, so check the product page for details before you order.

## Women's clothing

[[ADD YOUR SIZE CHART]]

## Men's clothing

[[ADD YOUR SIZE CHART]]

## Children's and baby clothing

[[ADD YOUR SIZE CHART]]

## Shoes

[[ADD YOUR SHOE SIZE CONVERSION: NIGERIA/UK, US AND EU]]

## How to measure

[[ADD MEASURING TIPS]]`,
  },
];