/** Demo data for the seller login & onboarding prototype (Figma Batch Update 1.1). */

export const COUNTRY_CODE = { flag: '🇳🇵', dial: '+977' } as const;

/** Shown on the OTP screen when the phone field was left empty. */
export const DEMO_PHONE = '9812345678';

export const STORE_CATEGORIES: readonly string[] = [
  'Electronics',
  'Fashion & Apparel',
  'Groceries',
  'Health & Beauty',
  'Home & Living',
  'Sports & Fitness',
];

export const STORE_TYPES: readonly string[] = ['Retail Store', 'Wholesale', 'Retail & Wholesale', 'Online Only'];

export const DEMO_STORE_DESCRIPTION =
  'Your one-stop shop for the latest tech gadgets and accessories. We offer quality products at competitive prices with excellent customer service.';

/** The demo store's catalogue: two named, plus 23 more, as in the Edit Store Details design. */
export const DEMO_STORE_ITEMS: readonly string[] = [
  'Mobile',
  'Computers',
  ...Array.from({ length: 23 }, (_, i) => `Item ${i + 3}`),
];

export const ITEM_SUGGESTIONS: readonly string[] = [
  'Mobile Phones',
  'Laptops',
  'Headphones',
  'Smartwatches',
  'Televisions',
  'Cameras',
  'Accessories',
];

export const STORE_LOCATION = 'अन्नपूर्ण मार्ग, बाग्मती प्रदेश, NP';

export type DeliveryOption = 'pickup' | 'online' | 'both';

export type DocumentId = 'registration' | 'panVat';

export interface LegalSection {
  heading?: string;
  body: string;
}

export interface LegalDocument {
  title: string;
  updated: string;
  sections: readonly LegalSection[];
}

export const TERMS_OF_USE: LegalDocument = {
  title: 'Terms of Use',
  updated: 'LAST UPDATED: SEPTEMBER 2026',
  sections: [
    {
      body: 'Welcome to brizmarket. By registering a store, you agree to comply with our local seller guidelines. You are solely responsible for all transaction compliance, local taxes, product quality, and consumer dispute resolutions. We reserve the right to suspend any storefront violating community standards or listing prohibited goods.',
    },
    {
      heading: '1. GENERAL UNDERTAKINGS',
      body: 'By creating a store on brizmarket, you covenant that all information submitted is true, accurate, and complies with national standards. You possess all requisite licenses, PAN/VAT registrations, and permits.',
    },
    {
      heading: '2. PROHIBITED ITEMS',
      body: 'You agree not to list or sell any weapons, prescription drugs, counterfeit items, or regulated substances. Any violation will result in immediate storefront termination and potential legal escalation with local law enforcement.',
    },
    {
      heading: '3. PAYMENT & FEES',
      body: 'Platform commission is calculated at a flat 3% per successful transaction. Payouts are dispatched every Friday to your linked local bank account or digital wallet.',
    },
    {
      heading: '4. MERCHANT OBLIGATIONS',
      body: 'You agree to honor all accepted orders, maintain clear return policies, and respect customer privacy. Customer data acquired through the platform must never be shared or sold.',
    },
  ],
};

/** Placeholder copy: the Figma file only designs the Terms tab. */
export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  updated: 'LAST UPDATED: SEPTEMBER 2026',
  sections: [
    {
      body: 'This policy explains what information Briz collects when you register and run a store, and how it is used to operate the marketplace.',
    },
    {
      heading: '1. INFORMATION WE COLLECT',
      body: 'Your name, phone number, store details, location, delivery preferences and the business documents you upload for verification.',
    },
    {
      heading: '2. HOW WE USE IT',
      body: 'To verify your store, match you with customer requests, process payouts and keep the marketplace safe. Verification documents are used only for verification.',
    },
    {
      heading: '3. SHARING',
      body: 'We never sell your data. Store name, category and location are shown to customers; everything else stays private unless the law requires otherwise.',
    },
  ],
};
