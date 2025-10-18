# Struktur Project - Manual Mode dengan Tripay

Sistem order manual ChatGPT Plus menggunakan Supabase dan Tripay Payment Gateway.

## 📁 Struktur Folder

```
project/
├── src/                          # Source code frontend
│   ├── components/              # Komponen React
│   │   ├── FAQSection.tsx      # FAQ accordion
│   │   ├── Footer.tsx          # Footer website
│   │   ├── Header.tsx          # Header website
│   │   ├── OrderForm.tsx       # Form pemesanan
│   │   ├── OrderSummary.tsx    # Ringkasan order
│   │   ├── PackageCard.tsx     # Card paket
│   │   └── TestimonialSection.tsx  # Testimonial
│   │
│   ├── contexts/               # React Context
│   │   └── OrderContext.tsx   # State management order
│   │
│   ├── pages/                 # Halaman aplikasi
│   │   ├── AdminDashboard.tsx # Dashboard admin
│   │   ├── AdminLogin.tsx     # Login admin
│   │   ├── ConfirmationPage.tsx # Konfirmasi pembayaran
│   │   ├── LandingPage.tsx    # Halaman utama
│   │   └── OrderPage.tsx      # Halaman order
│   │
│   ├── services/              # Service layer
│   │   └── apiService.ts      # API calls ke Supabase
│   │
│   ├── App.tsx                # Root component
│   └── main.tsx               # Entry point
│
├── supabase/
│   ├── functions/             # Edge Functions
│   │   ├── admin-orders/     # API admin dashboard
│   │   ├── create-order/     # Membuat order baru
│   │   └── tripay-webhook/   # Webhook Tripay
│   │
│   └── migrations/           # Database migrations
│       ├── 20250911152213_autumn_trail.sql
│       ├── 20250930100000_create_orders_tables.sql
│       ├── 20250930104101_create_orders_tables.sql
│       ├── 20250930110019_allow_anonymous_order_status.sql
│       ├── 20251009072433_manual_mode_schema_fixed.sql
│       └── 20251009080515_add_inviter_email_to_orders.sql
│
├── public/                   # Static files
│   ├── .htaccess            # Apache config
│   ├── _redirects           # Netlify redirects
│   └── vercel.json          # Vercel config
│
├── .env                     # Environment variables (local)
├── .env.example            # Template environment
├── package.json            # Dependencies
├── vite.config.ts          # Vite configuration
├── tailwind.config.js      # Tailwind CSS config
├── tsconfig.json           # TypeScript config
└── README.md              # Dokumentasi utama
```

## 🗄️ Database Schema

### Tables

#### **packages**
Tabel paket ChatGPT Plus
- `id` (text, PK)
- `name` (text)
- `price` (numeric)
- `duration` (text)
- `features` (jsonb)
- `is_active` (boolean)

#### **orders**
Tabel pesanan
- `id` (bigint, PK)
- `order_id` (text, unique)
- `customer_email` (text)
- `inviter_email` (text, nullable)
- `full_name` (text)
- `phone_number` (text)
- `package_id` (text, FK)
- `amount` (numeric)
- `payment_status` (text)
- `invitation_status` (text)
- `invite_notes` (text, nullable)
- `evidence_url` (text, nullable)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)
- `invited_at` (timestamptz, nullable)

#### **payment_transactions**
Tabel transaksi pembayaran
- `id` (bigint, PK)
- `order_id` (text, FK)
- `tripay_reference` (text, unique)
- `payment_method` (text)
- `checkout_url` (text)
- `qr_string` (text, nullable)
- `amount` (numeric)
- `status` (text)
- `created_at` (timestamptz)

## 🔐 Security

- Row Level Security (RLS) enabled pada semua tabel
- Admin API menggunakan API key authentication
- Webhook signature verification untuk Tripay
- Input validation di frontend dan backend

## 🚀 Edge Functions

### 1. create-order
**Path**: `/functions/v1/create-order`
**Method**: POST
**Auth**: Supabase Anon Key

Membuat order baru dan transaksi Tripay.

**Request Body**:
```json
{
  "customer_email": "user@example.com",
  "package_id": "chatgpt_plus_1_month",
  "full_name": "John Doe",
  "phone_number": "+6289673706790"
}
```

### 2. tripay-webhook
**Path**: `/functions/v1/tripay-webhook`
**Method**: POST
**Auth**: Signature verification

Menerima notifikasi pembayaran dari Tripay.

### 3. admin-orders
**Path**: `/functions/v1/admin-orders`
**Methods**: GET, POST
**Auth**: X-Admin-Key

API untuk admin dashboard:
- List orders dengan filter
- Mark order as done/failed
- Retry failed orders
- Analytics dan reporting

## 📱 Frontend Pages

### Public Pages
1. **Landing Page** (`/`) - Showcase paket dan fitur
2. **Order Page** (`/order`) - Form pemesanan
3. **Confirmation Page** (`/confirmation`) - Status pembayaran

### Admin Pages
1. **Admin Login** (`/Indramayu1945`) - Login admin
2. **Admin Dashboard** (`/admin`) - Manajemen order

## 🎨 Styling

- **Framework**: Tailwind CSS
- **Icons**: Lucide React
- **Typography**: Inter font family
- **Color Scheme**: Blue primary, responsive design

## 📦 Dependencies

### Production
- `react` & `react-dom` - UI library
- `react-router-dom` - Routing
- `@supabase/supabase-js` - Supabase client
- `lucide-react` - Icons

### Development
- `vite` - Build tool
- `typescript` - Type safety
- `tailwindcss` - Styling
- `eslint` - Code linting

## 🔄 Workflow

### Customer Flow
1. Pilih paket → Order Page
2. Isi form (email, nama, telepon)
3. Redirect ke Tripay checkout
4. Bayar
5. Webhook update status
6. Order masuk admin dashboard

### Admin Flow
1. Login `/Indramayu1945`
2. Lihat order pending
3. Proses invite manual
4. Mark as done dengan info:
   - Inviter email
   - Evidence URL
   - Notes
5. Order pindah ke tab "Done"

## 🚀 Deployment

### Frontend
- **Platform**: Netlify / Vercel
- **Build**: `npm run build`
- **Output**: `dist/`

### Backend
- **Platform**: Supabase
- **Edge Functions**: Already deployed
- **Database**: PostgreSQL dengan RLS

## 📝 Environment Variables

```env
VITE_SUPABASE_URL=https://[project-ref].supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

## 🔧 Development

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📞 Support

WhatsApp: +6289673706790

---

**Note**: Ini adalah sistem manual mode. Tidak ada otomatisasi invite atau backend Python/Flask. Semua proses invite dilakukan manual melalui admin dashboard.
