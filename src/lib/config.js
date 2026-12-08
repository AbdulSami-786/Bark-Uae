// Your Google Apps Script Web App URL (Deploy ▸ Web app ▸ copy the URL ending in /exec).
// Leave it empty ('') to run the site in demo mode with sample data.
export const API_URL = 'https://script.google.com/macros/s/AKfycbzU2S-FqkNDo0Xvs_rakey_wXd7wgu2OqBXMu5cQy74X4sddNLTLuwOv-9FXDrndZL69w/exec'
export const DEMO = !API_URL

export const DEFAULT_SETTINGS = {
  storeName: 'BARQ',
  storeNameAr: 'برق',
  tagline: 'Smart Electronics • Super Fast Services',
  phone: '+971 50 000 0000',
  whatsapp: '971500000000',
  email: 'hello@barq.ae',
  address: 'Dubai, United Arab Emirates',
  hours: 'Sat – Thu: 10:00 AM – 10:00 PM · Fri: 2:00 PM – 10:00 PM',
  instagram: '',
  facebook: '',
  tiktok: '',
  announcement: 'Free delivery across the UAE on orders over AED 500 · Cash on delivery available',
  freeDeliveryThreshold: '500',
  deliveryFee: '25',
  deliveryNote: 'Same-day delivery in Dubai & Sharjah, 1–2 days across the rest of the UAE.',
  warrantyNote: 'Every device is tested before sale and comes with Barq store warranty.',
  taglineAr: '',
  announcementAr: '',
  addressAr: '',
  hoursAr: '',
  deliveryNoteAr: '',
  warrantyNoteAr: '',
}

export const DEFAULT_CATEGORIES = [
  { id: 'iPhones', icon: 'smartphone', blurb: 'Latest to oldest' },
  { id: 'Android Phones', icon: 'smartphone', blurb: 'Samsung, Google & more' },
  { id: 'Tablets', icon: 'tablet', blurb: 'iPad & Android tablets' },
  { id: 'Smart Watches', icon: 'watch', blurb: 'Apple Watch & more' },
  { id: 'Accessories', icon: 'headphones', blurb: 'Cases, chargers, audio' },
  { id: 'Laptops', icon: 'laptop', blurb: 'MacBook & Windows' },
]

export const CONDITIONS = ['Brand New', 'Open Box', 'Like New', 'Good', 'Fair']
export const ORDER_STATUSES = ['New', 'Confirmed', 'Out for delivery', 'Ready for pickup', 'Delivered', 'Cancelled']
export const REQUEST_STATUSES = ['New', 'Contacted', 'Quoted', 'Accepted', 'Declined', 'Completed', 'Rejected']
export const EMIRATES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah']

export const COLOR_SWATCHES = {
  black: '#1f2023', 'space black': '#2b2b2d', 'space gray': '#5c5c60', graphite: '#4b4c50',
  silver: '#d9dadc', white: '#f4f4f2', starlight: '#efe8dc', gold: '#e6cfa8', 'natural titanium': '#b9b2a6',
  'black titanium': '#3a3a3c', 'white titanium': '#e4e2dd', 'blue titanium': '#4c5668', 'desert titanium': '#c2a98b',
  blue: '#4f7fc7', 'sierra blue': '#a7c1d9', 'pacific blue': '#2f6a86', purple: '#a58fd0', 'deep purple': '#5b4a73',
  pink: '#f3c8d0', red: '#c9342f', green: '#6f9a82', midnight: '#232a3a', yellow: '#f2dd7a', teal: '#6bb7b6', orange: '#e8864a',
}
