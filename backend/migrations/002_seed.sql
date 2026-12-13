INSERT INTO tiers (name, min_points, benefits, sort_order) VALUES
('Bronze', 0, '["Akses program membership","Pengumpulan poin transaksi","Promo khusus member"]', 1),
('Silver', 1000, '["Semua benefit Bronze","Promo eksklusif bulanan","Bonus poin program tertentu"]', 2),
('Gold', 2500, '["Semua benefit Silver","Bonus poin transaksi","Akses reward eksklusif","Prioritas promo member"]', 3),
('Platinum', 3000, '["Semua benefit Gold","Undangan program VIP","Reward spesial Platinum","Benefit prioritas tertinggi"]', 4)
ON DUPLICATE KEY UPDATE
  min_points = VALUES(min_points),
  benefits = VALUES(benefits),
  sort_order = VALUES(sort_order);

INSERT INTO vouchers (name, description, type, value, points_cost, min_tier, validity_days, is_active) VALUES
('Voucher Diskon 10%', 'Potongan 10% untuk pembelian menu pilihan.', 'percent', 10, 300, 'Bronze', 30, 1),
('Voucher Rp25.000', 'Potongan langsung sebesar Rp25.000.', 'fixed', 25000, 500, 'Bronze', 30, 1),
('Free Signature Drink', 'Satu minuman signature gratis dari BIRONA.', 'free_item', 0, 750, 'Bronze', 30, 1),
('Exclusive Member Gift', 'Hadiah eksklusif khusus member setia.', 'exclusive', 0, 1000, 'Bronze', 30, 1),
('Voucher Diskon 20%', 'Diskon spesial untuk transaksi berikutnya.', 'percent', 20, 1500, 'Bronze', 30, 1),
('Premium Dining Experience', 'Pengalaman makan spesial dengan benefit eksklusif.', 'exclusive', 0, 2500, 'Bronze', 30, 1)
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  type = VALUES(type),
  value = VALUES(value),
  points_cost = VALUES(points_cost),
  min_tier = VALUES(min_tier),
  validity_days = VALUES(validity_days),
  is_active = VALUES(is_active);
