/*
# Seed Data for Smart Inventory & Procurement Suite

Populates the database with sample data for testing:
- Sample categories (Electronics, Groceries, Pharmaceuticals, etc.)
- Sample suppliers with ratings
- Sample warehouses
- Sample products with realistic data
- Sample inventory with expiry dates
- Sample sales history for forecasting
- Sample purchase orders
- Budget settings for current month

This provides a realistic demo environment with:
- 8 categories
- 6 suppliers
- 4 warehouses
- 25 products
- Inventory across warehouses
- Sales history for the past 30 days
- Budget tracking
*/

-- Categories
INSERT INTO categories (id, name, description, color) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Electronics', 'Electronic devices and accessories', '#3b82f6'),
  ('11111111-1111-1111-1111-111111111102', 'Groceries', 'Food and beverage items', '#22c55e'),
  ('11111111-1111-1111-1111-111111111103', 'Pharmaceuticals', 'Medicines and health products', '#ef4444'),
  ('11111111-1111-1111-1111-111111111104', 'Household', 'Home and cleaning supplies', '#f59e0b'),
  ('11111111-1111-1111-1111-111111111105', 'Beverages', 'Drinks and liquids', '#06b6d4'),
  ('11111111-1111-1111-1111-111111111106', 'Personal Care', 'Beauty and hygiene products', '#ec4899'),
  ('11111111-1111-1111-1111-111111111107', 'Dairy', 'Milk and dairy products', '#f97316'),
  ('11111111-1111-1111-1111-111111111108', 'Snacks', 'Chips, cookies, and treats', '#8b5cf6')
ON CONFLICT (id) DO NOTHING;

-- Suppliers
INSERT INTO suppliers (id, name, contact_person, email, phone, city, country, payment_terms, is_active) VALUES
  ('22222222-2222-2222-2222-222222222201', 'TechSource Inc', 'John Smith', 'john@techsource.com', '+1-555-0101', 'Los Angeles', 'USA', 30, true),
  ('22222222-2222-2222-2222-222222222202', 'HealthFirst Supplies', 'Sarah Johnson', 'sarah@healthfirst.com', '+1-555-0102', 'New York', 'USA', 45, true),
  ('22222222-2222-2222-2222-222222222203', 'Global Grocers Ltd', 'Michael Chen', 'michael@globalgrocers.com', '+1-555-0103', 'Chicago', 'USA', 15, true),
  ('22222222-2222-2222-2222-222222222204', 'HomeEssentials Co', 'Emily Davis', 'emily@homeessentials.com', '+1-555-0104', 'Houston', 'USA', 30, true),
  ('22222222-2222-2222-2222-222222222205', 'Beverage Express', 'David Wilson', 'david@bevexpress.com', '+1-555-0105', 'Phoenix', 'USA', 20, true),
  ('22222222-2222-2222-2222-222222222206', 'PharmaWorld', 'Lisa Brown', 'lisa@pharmaworld.com', '+1-555-0106', 'Philadelphia', 'USA', 60, true)
ON CONFLICT DO NOTHING;

-- Supplier Ratings
INSERT INTO supplier_ratings (supplier_id, delivery_rating, quality_rating, communication_rating, on_time_deliveries, total_deliveries, average_delivery_days) VALUES
  ('22222222-2222-2222-2222-222222222201', 4.5, 4.8, 4.2, 45, 48, 3),
  ('22222222-2222-2222-2222-222222222202', 4.2, 4.9, 4.5, 38, 42, 5),
  ('22222222-2222-2222-2222-222222222203', 4.8, 4.3, 4.6, 52, 54, 2),
  ('22222222-2222-2222-2222-222222222204', 4.0, 4.5, 4.0, 30, 35, 4),
  ('22222222-2222-2222-2222-222222222205', 4.6, 4.4, 4.3, 42, 44, 2),
  ('22222222-2222-2222-2222-222222222206', 4.3, 4.7, 4.4, 28, 32, 6)
ON CONFLICT (supplier_id) DO NOTHING;

-- Warehouses
INSERT INTO warehouses (id, name, code, address, city, capacity, is_active) VALUES
  ('33333333-3333-3333-3333-333333333301', 'Main Distribution Center', 'WH-MAIN', '123 Industrial Blvd', 'Los Angeles', 5000, true),
  ('33333333-3333-3333-3333-333333333302', 'East Coast Hub', 'WH-EAST', '456 Harbor Way', 'New York', 3500, true),
  ('33333333-3333-3333-3333-333333333303', 'Central Storage', 'WH-CENT', '789 Depot Ave', 'Chicago', 4000, true),
  ('33333333-3333-3333-3333-333333333304', 'West Coast Annex', 'WH-WEST', '321 Pacific Rd', 'Seattle', 2500, true)
ON CONFLICT DO NOTHING;

-- Products
INSERT INTO products (id, sku, barcode, name, description, category_id, supplier_id, unit, cost_price, selling_price, reorder_level, max_stock, has_expiry) VALUES
  -- Electronics
  ('44444444-4444-4444-4444-444444444401', 'ELEC-001', '8901234567890', 'Wireless Bluetooth Earbuds', 'High-quality wireless earbuds with noise cancellation', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'pcs', 25.00, 49.99, 50, 500, false),
  ('44444444-4444-4444-4444-444444444402', 'ELEC-002', '8901234567891', 'USB-C Car Charger', 'Fast charging car adapter', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'pcs', 8.00, 19.99, 100, 1000, false),
  ('44444444-4444-4444-4444-444444444403', 'ELEC-003', '8901234567892', 'Smartwatch Pro', 'Fitness tracking smartwatch', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'pcs', 75.00, 149.99, 30, 200, false),
  
  -- Groceries
  ('44444444-4444-4444-4444-444444444404', 'GROC-001', '8901234567893', 'Organic Pasta 500g', 'Italian organic wheat pasta', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222203', 'pcs', 1.50, 3.99, 200, 2000, true),
  ('44444444-4444-4444-4444-444444444405', 'GROC-002', '8901234567894', 'Basmati Rice 2kg', 'Premium long grain rice', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222203', 'pcs', 4.00, 8.99, 150, 1500, true),
  ('44444444-4444-4444-4444-444444444406', 'GROC-003', '8901234567895', 'Canned Tomatoes 400g', 'Diced tomatoes in juice', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222203', 'pcs', 0.80, 2.49, 300, 3000, true),
  
  -- Pharmaceuticals
  ('44444444-4444-4444-4444-444444444407', 'PHRM-001', '8901234567896', 'Vitamin D3 1000IU', 'Dietary supplement 60 tablets', '11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222206', 'pcs', 5.00, 12.99, 100, 800, true),
  ('44444444-4444-4444-4444-444444444408', 'PHRM-002', '8901234567897', 'Pain Relief Tablets', 'Acetaminophen 500mg 24 count', '11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222206', 'pcs', 2.00, 7.99, 150, 1200, true),
  ('44444444-4444-4444-4444-444444444409', 'PHRM-003', '8901234567898', 'First Aid Kit', 'Complete emergency kit', '11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222202', 'pcs', 15.00, 34.99, 40, 300, false),
  
  -- Household
  ('44444444-4444-4444-4444-444444444410', 'HOME-001', '8901234567899', 'All-Purpose Cleaner 1L', 'Multi-surface cleaning solution', '11111111-1111-1111-1111-111111111104', '22222222-2222-2222-2222-222222222204', 'pcs', 3.00, 6.99, 100, 800, true),
  ('44444444-4444-4444-4444-444444444411', 'HOME-002', '8901234567900', 'Paper Towels 6-Pack', 'Ultra absorbent kitchen rolls', '11111111-1111-1111-1111-111111111104', '22222222-2222-2222-2222-222222222204', 'pcs', 6.00, 12.99, 80, 600, false),
  ('44444444-4444-4444-4444-444444444412', 'HOME-003', '8901234567901', 'Trash Bags 30ct', 'Heavy duty garbage bags', '11111111-1111-1111-1111-111111111104', '22222222-2222-2222-2222-222222222204', 'pcs', 4.00, 9.99, 120, 900, false),
  
  -- Beverages
  ('44444444-4444-4444-4444-444444444413', 'BEVR-001', '8901234567902', 'Sparkling Water 12-Pack', 'Carbonated water variety', '11111111-1111-1111-1111-111111111105', '22222222-2222-2222-2222-222222222205', 'pcs', 8.00, 14.99, 75, 500, true),
  ('44444444-4444-4444-4444-444444444414', 'BEVR-002', '8901234567903', 'Energy Drink 250ml', 'High caffeine energy drink', '11111111-1111-1111-1111-111111111105', '22222222-2222-2222-2222-222222222205', 'pcs', 1.50, 3.99, 200, 1500, true),
  ('44444444-4444-4444-4444-444444444415', 'BEVR-003', '8901234567904', 'Orange Juice 1L', 'Fresh squeezed orange juice', '11111111-1111-1111-1111-111111111105', '22222222-2222-2222-2222-222222222203', 'pcs', 2.50, 5.99, 100, 700, true),
  
  -- Personal Care
  ('44444444-4444-4444-4444-444444444416', 'CARE-001', '8901234567905', 'Shampoo 400ml', 'Moisturizing hair shampoo', '11111111-1111-1111-1111-111111111106', '22222222-2222-2222-2222-222222222204', 'pcs', 4.00, 9.99, 90, 700, true),
  ('44444444-4444-4444-4444-444444444417', 'CARE-002', '8901234567906', 'Hand Soap 3-Pack', 'Antibacterial liquid soap', '11111111-1111-1111-1111-111111111106', '22222222-2222-2222-2222-222222222204', 'pcs', 5.00, 11.99, 70, 500, true),
  ('44444444-4444-4444-4444-444444444418', 'CARE-003', '8901234567907', 'Toothpaste Mint', 'Fluoride toothpaste 100ml', '11111111-1111-1111-1111-111111111106', '22222222-2222-2222-2222-222222222202', 'pcs', 2.00, 4.99, 150, 1200, true),
  
  -- Dairy
  ('44444444-4444-4444-4444-444444444419', 'DIRY-001', '8901234567908', 'Whole Milk 1L', 'Fresh whole milk', '11111111-1111-1111-1111-111111111107', '22222222-2222-2222-2222-222222222203', 'pcs', 1.00, 2.49, 200, 1500, true),
  ('44444444-4444-4444-4444-444444444420', 'DIRY-002', '8901234567909', 'Greek Yogurt 500g', 'Plain Greek yogurt', '11111111-1111-1111-1111-111111111107', '22222222-2222-2222-2222-222222222203', 'pcs', 3.00, 6.99, 100, 800, true),
  ('44444444-4444-4444-4444-444444444421', 'DIRY-003', '8901234567910', 'Cheddar Cheese 200g', 'Aged cheddar block', '11111111-1111-1111-1111-111111111107', '22222222-2222-2222-2222-222222222203', 'pcs', 4.00, 8.99, 80, 600, true),
  
  -- Snacks
  ('44444444-4444-4444-4444-444444444422', 'SNCK-001', '8901234567911', 'Potato Chips Original', 'Classic salted chips 150g', '11111111-1111-1111-1111-111111111108', '22222222-2222-2222-2222-222222222203', 'pcs', 1.00, 2.99, 300, 2000, true),
  ('44444444-4444-4444-4444-444444444423', 'SNCK-002', '8901234567912', 'Chocolate Bar', 'Milk chocolate 100g', '11111111-1111-1111-1111-111111111108', '22222222-2222-2222-2222-222222222203', 'pcs', 0.80, 2.49, 250, 1800, true),
  ('44444444-4444-4444-4444-444444444424', 'SNCK-003', '8901234567913', 'Cookies Assorted', 'Mixed flavor cookies 300g', '11111111-1111-1111-1111-111111111108', '22222222-2222-2222-2222-222222222203', 'pcs', 2.00, 4.99, 180, 1200, true),
  ('44444444-4444-4444-4444-444444444425', 'SNCK-004', '8901234567914', 'Granola Bars 6-Pack', 'Oats and honey granola bars', '11111111-1111-1111-1111-111111111108', '22222222-2222-2222-2222-222222222203', 'pcs', 2.50, 5.99, 150, 1000, true)
ON CONFLICT DO NOTHING;

-- Inventory (current stock levels)
INSERT INTO inventory (product_id, warehouse_id, quantity, batch_number, expiry_date, last_stocked_at) VALUES
  -- Main Distribution Center
  ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 250, 'BATCH-E001-M', NULL, now() - interval '5 days'),
  ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333301', 450, 'BATCH-E002-M', NULL, now() - interval '3 days'),
  ('44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333301', 120, 'BATCH-E003-M', NULL, now() - interval '7 days'),
  ('44444444-4444-4444-4444-444444444404', '33333333-3333-3333-3333-333333333301', 800, 'BATCH-G001-M', now() + interval '6 months', now() - interval '2 days'),
  ('44444444-4444-4444-4444-444444444419', '33333333-3333-3333-3333-333333333301', 350, 'BATCH-D001-M', now() + interval '10 days', now() - interval '1 day'),
  ('44444444-4444-4444-4444-444444444420', '33333333-3333-3333-3333-333333333301', 200, 'BATCH-D002-M', now() + interval '20 days', now() - interval '4 days'),
  
  -- East Coast Hub
  ('44444444-4444-4444-4444-444444444407', '33333333-3333-3333-3333-333333333302', 300, 'BATCH-P001-E', now() + interval '18 months', now() - interval '10 days'),
  ('44444444-4444-4444-4444-444444444408', '33333333-3333-3333-3333-333333333302', 550, 'BATCH-P002-E', now() + interval '2 years', now() - interval '8 days'),
  ('44444444-4444-4444-4444-444444444413', '33333333-3333-3333-3333-333333333302', 180, 'BATCH-B001-E', now() + interval '25 days', now() - interval '5 days'),
  ('44444444-4444-4444-4444-444444444414', '33333333-3333-3333-3333-333333333302', 650, 'BATCH-B002-E', now() + interval '3 months', now() - interval '3 days'),
  
  -- Central Storage
  ('44444444-4444-4444-4444-444444444410', '33333333-3333-3333-3333-333333333303', 280, 'BATCH-H001-C', now() + interval '8 months', now() - interval '6 days'),
  ('44444444-4444-4444-4444-444444444411', '33333333-3333-3333-3333-333333333303', 200, 'BATCH-H002-C', NULL, now() - interval '4 days'),
  ('44444444-4444-4444-4444-444444444422', '33333333-3333-3333-3333-333333333303', 950, 'BATCH-S001-C', now() + interval '3 months', now() - interval '2 days'),
  ('44444444-4444-4444-4444-444444444423', '33333333-3333-3333-3333-333333333303', 1100, 'BATCH-S002-C', now() + interval '4 months', now() - interval '1 day'),
  
  -- West Coast Annex  
  ('44444444-4444-4444-4444-444444444416', '33333333-3333-3333-3333-333333333304', 210, 'BATCH-C001-W', now() + interval '1 year', now() - interval '12 days'),
  ('44444444-4444-4444-4444-444444444417', '33333333-3333-3333-3333-333333333304', 180, 'BATCH-C002-W', now() + interval '9 months', now() - interval '9 days'),
  ('44444444-4444-4444-4444-444444444424', '33333333-3333-3333-3333-333333333304', 400, 'BATCH-S003-W', now() + interval '2 months', now() - interval '3 days'),
  ('44444444-4444-4444-4444-444444444425', '33333333-3333-3333-3333-333333333304', 320, 'BATCH-S004-W', now() + interval '5 months', now() - interval '5 days')
ON CONFLICT DO NOTHING;

-- Budget for current month
INSERT INTO budget_settings (month, year, total_budget, spent) VALUES
  (EXTRACT(MONTH FROM now())::INTEGER, EXTRACT(YEAR FROM now())::INTEGER, 50000.00, 28500.00)
ON CONFLICT (month, year) DO NOTHING;

-- Sample Purchase Orders
INSERT INTO purchase_orders (id, po_number, supplier_id, warehouse_id, status, total_amount, expected_delivery, created_at) VALUES
  ('55555555-5555-5555-5555-555555555501', 'PO-2026-001', '22222222-2222-2222-2222-222222222201', '33333333-3333-3333-3333-333333333301', 'received', 4250.00, now() - interval '10 days', now() - interval '20 days'),
  ('55555555-5555-5555-5555-555555555502', 'PO-2026-002', '22222222-2222-2222-2222-222222222203', '33333333-3333-3333-3333-333333333303', 'ordered', 3200.00, now() + interval '5 days', now() - interval '7 days'),
  ('55555555-5555-5555-5555-555555555503', 'PO-2026-003', '22222222-2222-2222-2222-222222222206', '33333333-3333-3333-3333-333333333302', 'approved', 1800.00, now() + interval '10 days', now() - interval '3 days'),
  ('55555555-5555-5555-5555-555555555504', 'PO-2026-004', '22222222-2222-2222-2222-222222222204', '33333333-3333-3333-3333-333333333303', 'pending', 1500.00, now() + interval '14 days', now() - interval '1 day')
ON CONFLICT DO NOTHING;

-- Sample historical sales (past 30 days for forecasting)
INSERT INTO sales (transaction_id, product_id, warehouse_id, quantity, unit_price, total_amount, profit, sale_date)
SELECT 
  'TXN-' || substr(md5(random()::text), 1, 12),
  (ARRAY[
    '44444444-4444-4444-4444-444444444401', '44444444-4444-4444-4444-444444444402', '44444444-4444-4444-4444-444444444403',
    '44444444-4444-4444-4444-444444444404', '44444444-4444-4444-4444-444444444405', '44444444-4444-4444-4444-444444444406',
    '44444444-4444-4444-4444-444444444407', '44444444-4444-4444-4444-444444444408', '44444444-4444-4444-4444-444444444409',
    '44444444-4444-4444-4444-444444444410', '44444444-4444-4444-4444-444444444411', '44444444-4444-4444-4444-444444444412',
    '44444444-4444-4444-4444-444444444413', '44444444-4444-4444-4444-444444444414', '44444444-4444-4444-4444-444444444415',
    '44444444-4444-4444-4444-444444444416', '44444444-4444-4444-4444-444444444417', '44444444-4444-4444-4444-444444444418',
    '44444444-4444-4444-4444-444444444419', '44444444-4444-4444-4444-444444444420', '44444444-4444-4444-4444-444444444421',
    '44444444-4444-4444-4444-444444444422', '44444444-4444-4444-4444-444444444423', '44444444-4444-4444-4444-444444444424', '44444444-4444-4444-4444-444444444425'
  ])[(i % 25) + 1]::UUID,
  (ARRAY[
    '33333333-3333-3333-3333-333333333301', '33333333-3333-3333-3333-333333333302',
    '33333333-3333-3333-3333-333333333303', '33333333-3333-3333-3333-333333333304'
  ])[(i % 4) + 1]::UUID,
  (ARRAY[1, 2, 3, 4, 5, 6, 8, 10, 12, 15])[(i % 10) + 1],
  CASE (i % 25) + 1
    WHEN 1 THEN 49.99 WHEN 2 THEN 19.99 WHEN 3 THEN 149.99
    WHEN 4 THEN 3.99 WHEN 5 THEN 8.99 WHEN 6 THEN 2.49
    WHEN 7 THEN 12.99 WHEN 8 THEN 7.99 WHEN 9 THEN 34.99
    WHEN 10 THEN 6.99 WHEN 11 THEN 12.99 WHEN 12 THEN 9.99
    WHEN 13 THEN 14.99 WHEN 14 THEN 3.99 WHEN 15 THEN 5.99
    WHEN 16 THEN 9.99 WHEN 17 THEN 11.99 WHEN 18 THEN 4.99
    WHEN 19 THEN 2.49 WHEN 20 THEN 6.99 WHEN 21 THEN 8.99
    WHEN 22 THEN 2.99 WHEN 23 THEN 2.49 WHEN 24 THEN 4.99 WHEN 25 THEN 5.99
  END,
  (
    CASE (i % 25) + 1
      WHEN 1 THEN 49.99 WHEN 2 THEN 19.99 WHEN 3 THEN 149.99
      WHEN 4 THEN 3.99 WHEN 5 THEN 8.99 WHEN 6 THEN 2.49
      WHEN 7 THEN 12.99 WHEN 8 THEN 7.99 WHEN 9 THEN 34.99
      WHEN 10 THEN 6.99 WHEN 11 THEN 12.99 WHEN 12 THEN 9.99
      WHEN 13 THEN 14.99 WHEN 14 THEN 3.99 WHEN 15 THEN 5.99
      WHEN 16 THEN 9.99 WHEN 17 THEN 11.99 WHEN 18 THEN 4.99
      WHEN 19 THEN 2.49 WHEN 20 THEN 6.99 WHEN 21 THEN 8.99
      WHEN 22 THEN 2.99 WHEN 23 THEN 2.49 WHEN 24 THEN 4.99 WHEN 25 THEN 5.99
    END * (ARRAY[1, 2, 3, 4, 5, 6, 8, 10, 12, 15])[(i % 10) + 1]
  ),
  (
    CASE (i % 25) + 1
      WHEN 1 THEN 24.99 WHEN 2 THEN 11.99 WHEN 3 THEN 74.99
      WHEN 4 THEN 2.49 WHEN 5 THEN 4.99 WHEN 6 THEN 1.69
      WHEN 7 THEN 7.99 WHEN 8 THEN 5.99 WHEN 9 THEN 19.99
      WHEN 10 THEN 3.99 WHEN 11 THEN 6.99 WHEN 12 THEN 5.99
      WHEN 13 THEN 6.99 WHEN 14 THEN 2.49 WHEN 15 THEN 3.49
      WHEN 16 THEN 5.99 WHEN 17 THEN 6.99 WHEN 18 THEN 2.99
      WHEN 19 THEN 1.49 WHEN 20 THEN 3.99 WHEN 21 THEN 4.99
      WHEN 22 THEN 1.99 WHEN 23 THEN 1.69 WHEN 24 THEN 2.99 WHEN 25 THEN 3.49
    END * (ARRAY[1, 2, 3, 4, 5, 6, 8, 10, 12, 15])[(i % 10) + 1]
  ),
  now() - (interval '1 day' * (i % 30))
FROM generate_series(1, 200) as i
ON CONFLICT DO NOTHING;

-- Sample Notifications
INSERT INTO notifications (type, title, message, reference_id, is_read, priority) VALUES
  ('low_stock', 'Low Stock Alert: Milk', 'Whole Milk 1L is below reorder level at Main Distribution Center', '44444444-4444-4444-4444-444444444419', false, 2),
  ('expiry_alert', 'Products Expiring Soon', '3 products are expiring within 30 days', NULL, false, 1),
  ('order_delayed', 'PO-2026-002 Delayed', 'Purchase order from Global Grocers Ltd is delayed', '55555555-5555-5555-5555-555555555502', false, 2),
  ('budget_alert', 'Budget Warning', 'Monthly procurement budget is 57% used', NULL, true, 1)
ON CONFLICT DO NOTHING;
