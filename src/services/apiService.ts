const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://pwnzbpkprtvvwrxveixn.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3bnpicGtwcnR2dndyeHZlaXhuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjYwNDEzNDAsImV4cCI6MjA0MTYxNzM0MH0.jShsH6yhswRe1u-qMYQZMKBP8sGFh6fVGkmW-AHpgBA';

interface CreateOrderRequest {
  customer_email: string;
  inviter_email?: string;
  package_id: string;
  full_name?: string;
  phone_number?: string;
}

interface CreateOrderResponse {
  success: boolean;
  order_id: string;
  reference: string;
  checkout_url: string;
  qr_string?: string;
  payment_method: string;
  amount: number;
  status: string;
}

export const apiService = {
  async createOrder(data: CreateOrderRequest): Promise<CreateOrderResponse> {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create order');
    }

    return response.json();
  },

  async getOrderStatus(orderId: string) {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/orders?order_id=eq.${orderId}&select=*,packages(name,duration)`,
      {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch order status');
    }

    const data = await response.json();
    return data[0] || null;
  },
};
