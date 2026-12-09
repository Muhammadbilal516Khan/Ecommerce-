-- Seed Data for OmniMart Multi-Category Ecommerce
-- Departments: Grocery, Clothing, Footwear, Home & Kitchen, Electronics

insert into public.departments (slug, name, description, icon, sort_order, is_active, delivery_type, return_policy, exchange_policy, custom_field_schema)
values
  (
    'grocery',
    'Grocery & Fresh',
    'Daily essentials, farm produce, dairy, beverages and pantry staples',
    'ShoppingBasket',
    1,
    true,
    'grocery',
    'Same-day replacement or refund for damaged or expired items.',
    'Fresh items cannot be exchanged after delivery; instant refund for quality issues.',
    '[{"key":"storage","label":"Storage Notes","type":"text"},{"key":"origin","label":"Origin","type":"text"},{"key":"shelf_life","label":"Shelf Life","type":"text"}]'::jsonb
  ),
  (
    'clothing',
    'Clothing & Apparel',
    'Everyday wear, seasonal styles, menswear and womenswear',
    'Shirt',
    2,
    true,
    'standard',
    '7 days unused return with original tags intact.',
    '7 days free size or color exchange subject to variant stock.',
    '[{"key":"fabric","label":"Fabric","type":"text"},{"key":"fit","label":"Fit","type":"text"},{"key":"care","label":"Care Instructions","type":"text"}]'::jsonb
  ),
  (
    'footwear',
    'Footwear',
    'Running shoes, sneakers, formal footwear and sandals',
    'Footprints',
    3,
    true,
    'standard',
    '7 days unworn return in original shoebox.',
    '7 days size exchange in original packaging.',
    '[{"key":"material","label":"Upper Material","type":"text"},{"key":"sole","label":"Sole Type","type":"text"}]'::jsonb
  ),
  (
    'home-kitchen',
    'Home & Kitchen',
    'Cookware, appliances, storage and home essentials',
    'Home',
    4,
    true,
    'special',
    '7 days return for unopened or defective items.',
    'Replacement within 7 days for transit damage.',
    '[{"key":"dimensions","label":"Dimensions","type":"text"},{"key":"material","label":"Material","type":"text"},{"key":"warranty","label":"Warranty","type":"text"}]'::jsonb
  ),
  (
    'electronics',
    'Electronics',
    'Audio, smart accessories, chargers and everyday tech',
    'Cpu',
    5,
    true,
    'special',
    '7 days sealed-box return; warranty claim applies after opening.',
    '1-to-1 replacement within 7 days for manufacturing defect.',
    '[{"key":"model","label":"Model Number","type":"text"},{"key":"warranty","label":"Warranty","type":"text"},{"key":"power","label":"Power / Specs","type":"text"}]'::jsonb
  )
on conflict (slug) do nothing;

insert into public.delivery_zones (city, area, delivery_charge, free_delivery_threshold, estimated_minutes_min, estimated_minutes_max, supports_grocery_same_day)
values
  ('Lahore', 'Gulberg', 150, 2500, 45, 90, true),
  ('Lahore', 'DHA Phase 1-6', 180, 3000, 60, 120, true),
  ('Lahore', 'Johar Town', 150, 2500, 45, 90, true),
  ('Karachi', 'Clifton & DHA', 200, 3500, 60, 120, true),
  ('Islamabad', 'F-6 / F-7 / F-8', 180, 3000, 60, 120, true)
on conflict (city, area) do nothing;

insert into public.delivery_slots (label, department_type, start_time, end_time, max_orders)
values
  ('Morning Express (9 AM - 12 PM)', 'grocery', '09:00', '12:00', 40),
  ('Afternoon Slot (1 PM - 4 PM)', 'grocery', '13:00', '16:00', 50),
  ('Evening Slot (5 PM - 8 PM)', 'grocery', '17:00', '20:00', 60),
  ('Standard Parcel (1-2 Days)', 'standard', '09:00', '18:00', 200);

insert into public.coupons (code, discount_type, discount_value, min_order_amount, max_discount, is_active)
values
  ('WELCOME10', 'percent', 10, 1000, 1000, true),
  ('FRESH200', 'fixed', 200, 1500, 200, true)
on conflict (code) do nothing;

insert into public.store_settings (id, store_name, currency, default_language, enabled_languages)
values (1, 'OmniMart', 'PKR', 'en', '{en,ur}')
on conflict (id) do nothing;
