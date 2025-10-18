import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ADMIN_API_KEY = 'admin-secret-key-12345';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Key',
};

function verifyAdminAuth(req: Request): boolean {
  const adminKey = req.headers.get('X-Admin-Key');
  return adminKey === ADMIN_API_KEY;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    if (!verifyAdminAuth(req)) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const url = new URL(req.url);
    const path = url.pathname;

    if (req.method === 'GET' && path.includes('/analytics')) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);

      const { data: todayOrders } = await supabase
        .from('orders')
        .select('amount, payment_status, invitation_status')
        .gte('created_at', today.toISOString());

      const { data: weekOrders } = await supabase
        .from('orders')
        .select('amount, payment_status, invitation_status')
        .gte('created_at', weekAgo.toISOString());

      const { data: monthOrders } = await supabase
        .from('orders')
        .select('amount, payment_status, invitation_status')
        .gte('created_at', monthAgo.toISOString());

      const { data: allOrders } = await supabase
        .from('orders')
        .select('amount, payment_status, invitation_status, created_at')
        .order('created_at', { ascending: true });

      const calculateStats = (orders: any[]) => {
        const paid = orders?.filter(o => o.payment_status === 'paid') || [];
        const revenue = paid.reduce((sum, o) => sum + (o.amount || 0), 0);
        const inviteSent = paid.filter(o => o.invitation_status === 'sent').length;
        const successRate = paid.length > 0 ? (inviteSent / paid.length) * 100 : 0;
        return { revenue, paidOrders: paid.length, successRate };
      };

      return new Response(
        JSON.stringify({
          today: calculateStats(todayOrders || []),
          week: calculateStats(weekOrders || []),
          month: calculateStats(monthOrders || []),
          orders: allOrders || []
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (req.method === 'GET' && (path === '/admin-orders' || path.endsWith('/admin-orders'))) {
      const status = url.searchParams.get('status') || 'pending';
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const offset = parseInt(url.searchParams.get('offset') || '0');

      let query = supabase
        .from('orders')
        .select('id, order_id, customer_email, inviter_email, full_name, phone_number, package_id, amount, payment_status, invitation_status, created_at, invited_at, invite_notes, evidence_url, packages(name, duration)', { count: 'exact' })
        .eq('invitation_status', status)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      return new Response(
        JSON.stringify({
          items: data,
          total: count,
          limit,
          offset
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (req.method === 'POST' && path.includes('/mark-done')) {
      const orderId = path.split('/')[2];
      const body = await req.json();
      const { notes, evidence_url, inviter_email } = body;

      const { data: order, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('order_id', orderId)
        .maybeSingle();

      if (fetchError || !order) {
        return new Response(
          JSON.stringify({ error: 'Order not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      if (order.invitation_status !== 'pending') {
        return new Response(
          JSON.stringify({ error: 'Order is not in pending status' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      const updateData: any = {
        invitation_status: 'sent',
        invited_at: new Date().toISOString(),
        invite_notes: notes,
        evidence_url: evidence_url,
        updated_at: new Date().toISOString()
      };

      if (inviter_email) {
        updateData.inviter_email = inviter_email;
      }

      const { error: updateError } = await supabase
        .from('orders')
        .update(updateData)
        .eq('order_id', orderId);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: updateError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      await supabase
        .from('order_events')
        .insert({
          order_id: order.id,
          event_type: 'MANUAL_DONE',
          actor_type: 'ADMIN',
          event_data: {
            notes: notes,
            evidence_url: evidence_url,
            inviter_email: inviter_email
          }
        });

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Invitation marked as done',
          order_id: orderId
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (req.method === 'POST' && path.includes('/mark-failed')) {
      const orderId = path.split('/')[2];
      const body = await req.json();
      const { reason } = body;

      const { data: order, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('order_id', orderId)
        .maybeSingle();

      if (fetchError || !order) {
        return new Response(
          JSON.stringify({ error: 'Order not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      const { error: updateError } = await supabase
        .from('orders')
        .update({
          invitation_status: 'failed',
          invite_notes: reason,
          updated_at: new Date().toISOString()
        })
        .eq('order_id', orderId);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: updateError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      await supabase
        .from('order_events')
        .insert({
          order_id: order.id,
          event_type: 'MANUAL_FAILED',
          actor_type: 'ADMIN',
          event_data: {
            reason: reason
          }
        });

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Invitation marked as failed',
          order_id: orderId
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (req.method === 'POST' && path.includes('/retry')) {
      const orderId = path.split('/')[2];

      const { data: order, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('order_id', orderId)
        .maybeSingle();

      if (fetchError || !order) {
        return new Response(
          JSON.stringify({ error: 'Order not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      const { error: updateError } = await supabase
        .from('orders')
        .update({
          invitation_status: 'pending',
          updated_at: new Date().toISOString()
        })
        .eq('order_id', orderId);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: updateError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      await supabase
        .from('order_events')
        .insert({
          order_id: order.id,
          event_type: 'MANUAL_RETRY',
          actor_type: 'ADMIN',
          event_data: {}
        });

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Order moved back to pending',
          order_id: orderId
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Not found' }),
      {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Admin API error:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});