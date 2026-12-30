export type ApiSuccess<T = unknown> = {
  success: true;
  code: string;
  message: string;
  data: T;
  meta: Record<string, unknown>;
  errors: Record<string, unknown>;
};

export type ApiErrorBody = {
  success: false;
  code: string;
  message: string;
  data: unknown | null;
  meta: Record<string, unknown>;
  errors: Record<string, string[]>;
};

export type StorefrontLocale = "en" | "ar";

export type StorefrontVariant = {
  id: number;
  sku?: string | null;
  barcode?: string | null;
  manager_barcode?: string | null;
  title?: string | null;
  option_values?: Record<string, unknown> | null;
  weight_grams?: number | null;
  price?: string | number | null;
  compare_at_price?: string | number | null;
  available_qty?: number;
  in_stock?: boolean;
};

export type StorefrontLinkedIngredient = {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
};

export type StorefrontProductMedia = {
  id: number;
  url: string;
  alt_text?: string | null;
  sort_order?: number;
};

/** Public product payload from GET /storefront/products… */
export type StorefrontProduct = {
  id: number;
  slug: string;
  badges?: string[];
  locale?: string;
  name: string;
  name_ar?: string | null;
  short_description?: string | null;
  description?: string | null;
  description_ar?: string | null;
  ingredients?: string | null;
  linked_ingredients?: StorefrontLinkedIngredient[];
  usage_instructions?: string | null;
  currency_code?: string;
  review_count?: number;
  average_rating?: number | null;
  variants?: StorefrontVariant[];
  image_url?: string | null;
  media?: StorefrontProductMedia[];
  brand_id?: number | null;
  brand_slug?: string | null;
  brand_name?: string | null;
  category_id?: number | null;
  category_slug?: string | null;
  category_name?: string | null;
};

export type StorefrontMarket = {
  id: number;
  code: string;
  name: string;
  country_code: string;
  currency_code: string;
  is_default?: boolean;
};

export type StorefrontCheckoutReadiness = {
  ready?: boolean;
  reason_code?: string | null;
  blockers?: string[];
  tax_status?: string;
  is_final_payable_total?: boolean;
};

export type StorefrontSettings = {
  default_market_id?: number | null;
  default_market_code?: string | null;
  market_id?: number | null;
  market_code?: string | null;
  currency_code?: string | null;
  features?: {
    production_checkout_enabled?: boolean;
    sandbox_checkout_enabled?: boolean;
    customer_accounts_enabled?: boolean;
    wishlist_enabled?: boolean;
    coupons_enabled?: boolean;
    local_mock_checkout?: boolean;
  };
  sandbox_checkout?: StorefrontCheckoutReadiness;
  checkout?: StorefrontCheckoutReadiness;
};

export type StorefrontDestinations = {
  market_id: number;
  country_code: string;
  currency_code: string;
  cities: string[];
  other_cities_supported?: boolean;
  has_shipping_rules?: boolean;
};

export type StorefrontCustomer = {
  id: number;
  first_name: string;
  last_name?: string | null;
  email: string;
  phone?: string | null;
  full_name?: string;
};

export type StorefrontAuthSession = {
  token: string;
  token_type?: string;
  customer: StorefrontCustomer;
};

export type StorefrontAddress = {
  id: number;
  type: "shipping" | "billing";
  first_name: string;
  last_name?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postal_code?: string | null;
  country_code: string;
  is_default?: boolean;
};

export type StorefrontWishlistItem = {
  id: number;
  slug: string;
  name: string;
  name_ar?: string | null;
};

export type StorefrontOrderSummary = {
  id?: number;
  order_number: string;
  status?: string;
  payment_status?: string;
  fulfillment_status?: string;
  currency_code?: string;
  grand_total?: string | number;
  placed_at?: string | null;
  items_count?: number;
  created_at?: string;
};

export type StorefrontOrderPaymentRecovery = {
  payment_status?: string;
  initiation_status?: string | null;
  can_resume_payment?: boolean;
  payment_url?: string | null;
  requires_reconciliation?: boolean;
};

export type StorefrontOrderItem = {
  id?: number;
  product_id?: number | null;
  variant_id?: number | null;
  sku?: string | null;
  name?: string | null;
  product_name?: string | null;
  quantity?: number | null;
  unit_price?: string | number | null;
  discount_total?: string | number | null;
  tax_total?: string | number | null;
  line_total?: string | number | null;
  product_slug?: string | null;
  image_url?: string | null;
  product_image_url?: string | null;
  image?: string | null;
  product?: {
    image_url?: string | null;
    media?: Array<{ url?: string | null }>;
  } | null;
  media?: Array<{ url?: string | null }> | null;
};

export type StorefrontOrderDetail = {
  order_number: string;
  status?: string;
  payment_status?: string;
  fulfillment_status?: string;
  market_id?: number;
  currency_code?: string;
  subtotal?: string | number;
  discount_total?: string | number;
  shipping_total?: string | number;
  tax_total?: string | number;
  grand_total?: string | number;
  placed_at?: string | null;
  items?: StorefrontOrderItem[];
  shipping_address?: StorefrontAddress | Record<string, unknown> | null;
  payment_recovery?: StorefrontOrderPaymentRecovery;
  shipments?: Array<{
    carrier?: string | null;
    tracking_number?: string | null;
    status?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
  }>;
};

export type StorefrontCheckoutResult = {
  order_number?: string;
  payment_url?: string | null;
  payment_status?: string;
  initiation_status?: string;
  currency_code?: string;
  amount?: string | number;
  sandbox?: boolean;
};

export type StorefrontBrand = {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  origin_country?: string | null;
  logo_url?: string | null;
};

export type StorefrontCategory = {
  id: number;
  slug: string;
  parent_id?: number | null;
  name: string;
  name_ar?: string | null;
  description?: string | null;
  description_ar?: string | null;
  image_url?: string | null;
  sort_order?: number;
  children?: StorefrontCategory[];
};

export type StorefrontCategoryDetail = {
  category: StorefrontCategory;
  products: Array<{ id: number; slug: string; name: string }>;
};

export type StorefrontBrandDetail = {
  brand: StorefrontBrand;
  products: Array<{ id: number; slug: string; name: string }>;
};

export type StorefrontIngredient = {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
};

export type StorefrontRitual = {
  id: number;
  slug: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  steps?: Array<{
    id: number;
    title: string;
    instructions: string;
    sort_order?: number;
  }>;
  products?: Array<{ id: number; slug: string; name: string }>;
};

export type StorefrontHomepageHeroSlide = {
  heading?: string | null;
  heading_en?: string | null;
  heading_ar?: string | null;
  subheading?: string | null;
  subheading_en?: string | null;
  subheading_ar?: string | null;
  button_text?: string | null;
  button_text_en?: string | null;
  button_text_ar?: string | null;
  button_url?: string | null;
  background_image_url?: string | null;
  sort_order?: number;
};

export type StorefrontHomepageRoutineCategory = {
  id: number;
  slug: string;
  name: string;
  name_en?: string | null;
  name_ar?: string | null;
  image_url?: string | null;
  sort_order?: number;
};

export type StorefrontHomepageSection = {
  id?: number;
  key: string;
  type: string;
  title: string;
  title_en?: string | null;
  title_ar?: string | null;
  subtitle?: string | null;
  subtitle_en?: string | null;
  subtitle_ar?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  content?: Record<string, unknown> | null;
  sort_order?: number;
};

export type StorefrontCommunity = {
  locale: string;
  title: string;
  intro: string;
  sections: Array<{
    key?: string | null;
    title: string;
    body: string;
    image_url?: string | null;
    link_url?: string | null;
  }>;
  links?: Array<
    | string
    | {
        label?: string | null;
        title?: string | null;
        name?: string | null;
        url?: string | null;
        href?: string | null;
        link_url?: string | null;
      }
  > | null;
};

export type StorefrontReviewSummary = {
  reviews: Array<{
    id: number;
    rating: number;
    title?: string | null;
    body?: string | null;
    reviewer_name?: string;
    verified_purchase?: boolean;
    created_at?: string;
  }>;
  review_count: number;
  average_rating: number | null;
};

export type StorefrontQuizQuestion = {
  id: number;
  question: string;
  options: Array<{ id: number; label: string }>;
};

export type StorefrontQuizRecommendation = {
  id: number;
  slug: string;
  name: string;
  score: number;
};

export type StorefrontQuoteItem = {
  variant_id: number;
  quantity: number;
  product_name?: string;
  variant_title?: string | null;
};

export type StorefrontQuote = {
  locale?: string;
  items: StorefrontQuoteItem[];
  market_id: number;
  currency_code: string;
  subtotal: string | number;
  discount_total: string | number;
  net_subtotal: string | number;
  shipping: {
    shipping_total?: string | number;
    city?: string;
    country_code?: string;
    currency_code?: string;
    matched?: boolean;
    free_shipping_applied?: boolean;
    free_shipping_threshold?: string | number | null;
    [key: string]: unknown;
  };
  total_before_tax: string | number;
  tax_status?: string;
  tax_total?: string | number | null;
  tax_calculation_method?: "inclusive" | "exclusive" | string | null;
  estimated_total?: string | number | null;
  is_final_payable_total: boolean;
  final_payable_total?: string | number | null;
  checkout_ready?: boolean;
  checkout_blockers?: string[];
};

export type PartnerApplicationInput = {
  contact_name: string;
  email: string;
  phone?: string | null;
  company_name: string;
  website?: string | null;
  partner_type:
    | "retailer"
    | "distributor"
    | "influencer"
    | "corporate"
    | "other";
  message?: string | null;
};

/** @deprecated Use Storefront* types — kept for gradual migration aliases */
export type StoreProduct = StorefrontProduct;
export type StoreBrand = StorefrontBrand;
export type StoreIngredient = StorefrontIngredient;
export type StoreRitual = StorefrontRitual;
export type CartQuote = StorefrontQuote;
