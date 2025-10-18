# Quick Start - Manual Mode

## Akses Admin Dashboard

```
URL: https://aksesgptmurah.tech/admin
API Key: admin-secret-key-12345
```

## Flow Singkat

1. **Customer Bayar** → Order masuk dengan status "Pending Invite"
2. **Admin Process:**
   - Buka https://aksesgptmurah.tech/admin
   - Tab "Pending" → Lihat order baru
   - Login ChatGPT Team: cucbichvu34@gmail.com / cobainduluja11
   - Invite customer email
   - Klik "Done" di dashboard
3. **Customer Auto-Update** → Status jadi "Already Invited"

## ChatGPT Team Admin

```
URL: https://chatgpt.com/admin?tab=members
Email: cucbichvu34@gmail.com
Password: cobainduluja11
```

## Webhook Tripay

```
URL: https://pwnzbpkprtvvwrxveixn.supabase.co/functions/v1/tripay-webhook

Setup:
1. Login tripay.co.id/member
2. Settings → Developer
3. Callback URL → Paste URL di atas
4. Save
```

## Test Order

```bash
npm run dev
# Open http://localhost:5173
# Create order dengan Rp 1.000
# Bayar via QRIS
# Check admin dashboard
```

## Deploy Production

```bash
npm run build
# Upload dist/ folder ke public_html/
```

## Check Database

```sql
-- Lihat pending invites
SELECT order_id, customer_email, payment_status, invitation_status
FROM orders
WHERE invitation_status = 'pending'
ORDER BY created_at DESC;

-- Lihat event log
SELECT o.order_id, oe.event_type, oe.created_at
FROM order_events oe
JOIN orders o ON oe.order_id = o.id
ORDER BY oe.created_at DESC
LIMIT 10;
```

## Important URLs

- Customer: https://aksesgptmurah.tech
- Admin: https://aksesgptmurah.tech/admin
- ChatGPT Team: https://chatgpt.com/admin?tab=members
- Supabase: https://supabase.com/dashboard/project/pwnzbpkprtvvwrxveixn

## Status Flow

```
Customer Order → PENDING_PAYMENT
↓ (Bayar)
PAID → invitation_status: PENDING
↓ (Admin klik Done)
invitation_status: SENT
↓
Customer sees: "Already Invited"
```

**Build berhasil! Project ready untuk deploy.**
