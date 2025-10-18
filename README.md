# ChatGPT Plus Order System

Sistem order manual untuk ChatGPT Plus dengan integrasi Tripay payment gateway dan proses invite manual melalui admin dashboard.

## Fitur Utama

### Frontend (React + TypeScript)
- Landing Page modern dengan showcase paket ChatGPT Plus
- Order Form dengan validasi real-time
- Status Tracking pembayaran
- Responsive Design untuk semua device
- FAQ Section interaktif

### Admin Dashboard
- Manajemen order dengan status filter (Pending, Done, Failed)
- Proses invite manual dengan tracking
- Analytics dan reporting (daily, weekly, monthly)
- Export data ke CSV
- Refresh otomatis setiap 30 detik

### Backend (Supabase)
- Edge Functions untuk API endpoints
- PostgreSQL Database dengan Row Level Security
- Integrasi Tripay Payment Gateway
- Webhook handler untuk payment notifications

## Teknologi

- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite
- **Backend**: Supabase Edge Functions (Deno)
- **Database**: Supabase PostgreSQL
- **Payment**: Tripay Gateway
- **Deployment**: Netlify / Vercel

## Prerequisites

- Node.js 18+
- Supabase Account
- Tripay Account

## Installation & Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd chatgpt-plus-order-system
```

### 2. Environment Variables

Create `.env` file:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Supabase Setup

#### Database Migrations

Migrations sudah tersedia di folder `supabase/migrations/`. Jalankan migrations melalui Supabase Dashboard atau CLI.

#### Edge Functions

Deploy edge functions ke Supabase:

1. **create-order** - Membuat order dan transaksi Tripay
2. **tripay-webhook** - Menerima notifikasi pembayaran
3. **admin-orders** - API untuk admin dashboard

### 5. Tripay Configuration

Whitelist IP Supabase di Tripay Dashboard:
- Masuk ke [Tripay Dashboard](https://tripay.co.id/member/merchant/callback)
- Tambahkan IP: `35.240.231.1`
- Atur Callback URL: `https://[project-ref].supabase.co/functions/v1/tripay-webhook`

### 6. Run Development

```bash
npm run dev
```

Frontend akan berjalan di http://localhost:5173

## Workflow

### Customer Flow
1. Customer memilih paket di landing page
2. Mengisi form order (email, nama, telepon)
3. Diarahkan ke Tripay checkout
4. Melakukan pembayaran
5. Webhook memproses payment notification
6. Order masuk ke admin dashboard dengan status "Pending"

### Admin Flow
1. Login ke admin dashboard di `/Indramayu1945`
2. Melihat daftar order yang sudah dibayar (status: Pending)
3. Proses invite manual ke ChatGPT Team
4. Klik "Done" dan isi:
   - Email inviter (opsional)
   - Evidence URL (opsional)
   - Notes (opsional)
5. Order berpindah ke tab "Done"

## API Endpoints

### Create Order
```
POST /functions/v1/create-order
```

### Payment Webhook
```
POST /functions/v1/tripay-webhook
```

### Admin Orders
```
GET /functions/v1/admin-orders?status=pending&limit=50&offset=0
POST /functions/v1/admin-orders/{order_id}/mark-done
POST /functions/v1/admin-orders/{order_id}/mark-failed
POST /functions/v1/admin-orders/{order_id}/retry
GET /functions/v1/admin-orders/analytics
```

## Database Schema

### Tables

**packages**
- Paket ChatGPT Plus (1 Month, 3 Months, 6 Months)

**orders**
- Order details
- Payment status (pending, paid, failed, expired)
- Invitation status (pending, sent, failed)
- Customer information
- Timestamps

**payment_transactions**
- Tripay transaction details
- Reference dan checkout URL

## Security

- Row Level Security (RLS) enabled di semua tabel
- Admin API key untuk proteksi endpoints
- Webhook signature verification
- Input validation dan sanitization

## Admin Credentials

Akses admin dashboard: `/Indramayu1945`

Default credentials:
- Username: `admin`
- Password: `admin123`

**Penting**: Ubah credentials di `src/pages/AdminLogin.tsx` sebelum deploy ke production.

## Deployment

### Frontend (Netlify/Vercel)

1. Connect repository ke Netlify/Vercel
2. Set environment variables
3. Build command: `npm run build`
4. Publish directory: `dist`

### Backend (Supabase)

Edge functions sudah ter-deploy di Supabase project Anda.

## Support

WhatsApp: +6289673706790

## License

MIT License
