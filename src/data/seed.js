// DEMO DATA – only used when API_URL in src/lib/config.js is empty. Replace with your real products in Google Sheets.
const now = Date.now()
const day = 86400000
let n = 0
const mk = (o) => ({
  id: `DEMO${String(++n).padStart(3, '0')}`,
  oldPrice: 0,
  featured: false,
  active: true,
  badge: '',
  images: [],
  specs: [],
  warranty: '6 months Barq warranty',
  createdAt: new Date(now - n * day * 2).toISOString(),
  updatedAt: new Date(now - n * day * 2).toISOString(),
  ...o,
})

const iphoneSpecs = (display, chip, camera, battery) => [
  { k: 'Display', v: display },
  { k: 'Chip', v: chip },
  { k: 'RAM', v: /A17|A16/.test(chip) ? '8GB' : '6GB' },
  { k: 'Camera', v: camera },
  { k: 'Video', v: '4K up to 60fps' },
  { k: 'Battery', v: /6\.7/.test(display) ? '4422 mAh' : /6\.1/.test(display) ? '3274 mAh' : '3200 mAh' },
  { k: 'Battery Health', v: battery },
  { k: 'SIM', v: 'Dual (nano-SIM + eSIM)' },
]

export const SEED_PRODUCTS = [
  mk({ name: 'iPhone 15 Pro Max', brand: 'Apple', category: 'iPhones', price: 4299, oldPrice: 4699, condition: 'Brand New', storage: '256GB', color: 'Natural Titanium', stock: 6, featured: true, badge: 'Hot', warranty: '1 year Apple international warranty', description: 'Brand new, sealed iPhone 15 Pro Max with titanium design, A17 Pro chip and the most advanced Pro camera system.', specs: iphoneSpecs('6.7" Super Retina XDR 120Hz', 'A17 Pro', '48MP Main + 12MP Ultra Wide + 12MP 5x Telephoto', '100%') }),
  mk({ name: 'iPhone 15 Pro', brand: 'Apple', category: 'iPhones', price: 3599, oldPrice: 3899, condition: 'Brand New', storage: '128GB', color: 'Blue Titanium', stock: 4, featured: true, warranty: '1 year Apple international warranty', description: 'Brand new iPhone 15 Pro in Blue Titanium. Lightweight, powerful and built for pros.', specs: iphoneSpecs('6.1" Super Retina XDR 120Hz', 'A17 Pro', '48MP Main + 12MP Ultra Wide + 12MP 3x Telephoto', '100%') }),
  mk({ name: 'iPhone 14 Pro Max', brand: 'Apple', category: 'iPhones', price: 2999, oldPrice: 3499, condition: 'Like New', storage: '256GB', color: 'Deep Purple', stock: 3, featured: true, badge: 'Best seller', description: 'Like-new iPhone 14 Pro Max in Deep Purple with Dynamic Island. Fully tested, battery health above 90%.', specs: iphoneSpecs('6.7" Super Retina XDR 120Hz', 'A16 Bionic', '48MP Main + 12MP Ultra Wide + 12MP Telephoto', '92%') }),
  mk({ name: 'iPhone 14', brand: 'Apple', category: 'iPhones', price: 2149, oldPrice: 2399, condition: 'Like New', storage: '128GB', color: 'Blue', stock: 5, featured: true, description: 'Like-new iPhone 14 in Blue. Great camera, all-day battery.', specs: iphoneSpecs('6.1" Super Retina XDR', 'A15 Bionic', '12MP Main + 12MP Ultra Wide', '91%') }),
  mk({ name: 'iPhone 13', brand: 'Apple', category: 'iPhones', price: 1699, oldPrice: 1899, condition: 'Good', storage: '128GB', color: 'Midnight', stock: 7, description: 'Good-condition iPhone 13 in Midnight. Light signs of use, 100% working and fully tested.', specs: iphoneSpecs('6.1" Super Retina XDR', 'A15 Bionic', '12MP Dual camera', '88%') }),
  mk({ name: 'iPhone 12', brand: 'Apple', category: 'iPhones', price: 1199, oldPrice: 1399, condition: 'Good', storage: '64GB', color: 'Green', stock: 2, badge: 'Low stock', description: 'Affordable iPhone 12 with 5G and OLED display.', specs: iphoneSpecs('6.1" Super Retina XDR', 'A14 Bionic', '12MP Dual camera', '86%') }),
  mk({ name: 'iPhone 11', brand: 'Apple', category: 'iPhones', price: 849, condition: 'Good', storage: '64GB', color: 'Black', stock: 8, description: 'Budget-friendly iPhone 11. Tested, cleaned and ready to use.', specs: iphoneSpecs('6.1" Liquid Retina', 'A13 Bionic', '12MP Dual camera', '85%') }),
  mk({ name: 'iPhone XR', brand: 'Apple', category: 'iPhones', price: 549, condition: 'Fair', storage: '64GB', color: 'Red', stock: 3, description: 'Entry-level iPhone XR in Red. Visible signs of use, fully working.', specs: iphoneSpecs('6.1" Liquid Retina', 'A12 Bionic', '12MP Wide', '82%') }),
  mk({ name: 'Galaxy S24 Ultra', brand: 'Samsung', category: 'Android Phones', price: 3799, oldPrice: 4199, condition: 'Brand New', storage: '256GB', color: 'Black', stock: 3, featured: true, warranty: '1 year Samsung warranty', description: 'Brand new Samsung Galaxy S24 Ultra with Galaxy AI, titanium frame and S Pen.', specs: [{ k: 'Display', v: '6.8" Dynamic AMOLED 2X 120Hz' }, { k: 'Chip', v: 'Snapdragon 8 Gen 3' }, { k: 'Camera', v: '200MP Main + 12MP + 50MP + 10MP' }, { k: 'Video', v: '8K at 30fps' }, { k: 'Battery', v: '5000 mAh' }, { k: 'RAM', v: '12GB' }] }),
  mk({ name: 'iPad Air (5th Gen) Wi-Fi', brand: 'Apple', category: 'Tablets', price: 1899, oldPrice: 2199, condition: 'Like New', storage: '64GB', color: 'Space Gray', stock: 2, description: 'Like-new iPad Air with M1 chip. Perfect for work, study and play.', specs: [{ k: 'Display', v: '10.9" Liquid Retina' }, { k: 'Chip', v: 'Apple M1' }, { k: 'Connectivity', v: 'Wi-Fi' }] }),
  mk({ name: 'iPad (9th Gen) Wi-Fi', brand: 'Apple', category: 'Tablets', price: 1099, condition: 'Good', storage: '64GB', color: 'Silver', stock: 4, description: 'Reliable iPad 9th generation for everyday use.', specs: [{ k: 'Display', v: '10.2" Retina' }, { k: 'Chip', v: 'A13 Bionic' }, { k: 'Connectivity', v: 'Wi-Fi' }] }),
  mk({ name: 'Apple Watch Series 9 (45mm)', brand: 'Apple', category: 'Smart Watches', price: 1499, oldPrice: 1699, condition: 'Like New', storage: '64GB', color: 'Midnight', stock: 3, featured: true, description: 'Like-new Apple Watch Series 9 GPS with aluminium case and Sport Band.', specs: [{ k: 'Case', v: '45mm Aluminium' }, { k: 'Connectivity', v: 'GPS' }, { k: 'Battery Health', v: '97%' }] }),
  mk({ name: 'Apple Watch SE (2nd Gen) 40mm', brand: 'Apple', category: 'Smart Watches', price: 749, condition: 'Brand New', storage: '32GB', color: 'Starlight', stock: 5, description: 'Brand new Apple Watch SE with all the essential features.', specs: [{ k: 'Case', v: '40mm Aluminium' }, { k: 'Connectivity', v: 'GPS' }] }),
  mk({ name: 'AirPods Pro (2nd Gen) USB-C', brand: 'Apple', category: 'Accessories', price: 799, oldPrice: 899, condition: 'Brand New', storage: '', color: 'White', stock: 12, featured: true, badge: 'Deal', description: 'Brand new AirPods Pro 2 with Active Noise Cancellation and USB-C MagSafe case.', specs: [{ k: 'Noise Control', v: 'Active Noise Cancellation' }, { k: 'Charging', v: 'USB-C / MagSafe' }] }),
  mk({ name: 'Apple 20W USB-C Power Adapter', brand: 'Apple', category: 'Accessories', price: 79, condition: 'Brand New', storage: '', color: 'White', stock: 25, description: 'Original Apple 20W USB-C power adapter for fast charging.', specs: [{ k: 'Output', v: '20W USB-C' }] }),
  mk({ name: 'MacBook Air 13" M1', brand: 'Apple', category: 'Laptops', price: 2899, oldPrice: 3299, condition: 'Like New', storage: '256GB', color: 'Space Gray', stock: 2, description: 'Like-new MacBook Air with Apple M1 chip, 8GB RAM and 256GB SSD.', specs: [{ k: 'Display', v: '13.3" Retina' }, { k: 'Chip', v: 'Apple M1' }, { k: 'RAM', v: '8GB' }] }),
]

export const SEED_SETTINGS = {}
