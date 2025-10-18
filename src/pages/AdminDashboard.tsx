import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, RefreshCw, Clock, Copy, ExternalLink, DollarSign, TrendingUp, Download, BarChart3, LogOut } from 'lucide-react';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://pwnzbpkprtvvwrxveixn.supabase.co';
const ADMIN_API_KEY = 'admin-secret-key-12345';

interface Order {
  id: number;
  order_id: string;
  customer_email: string;
  inviter_email: string | null;
  full_name: string;
  phone_number: string;
  package_id: string;
  amount: number;
  payment_status: string;
  invitation_status: string;
  created_at: string;
  invited_at: string | null;
  invite_notes: string | null;
  evidence_url: string | null;
  packages: {
    name: string;
    duration: string;
  };
}

interface OrdersResponse {
  items: Order[];
  total: number;
  limit: number;
  offset: number;
}

interface Analytics {
  today: { revenue: number; paidOrders: number; successRate: number };
  week: { revenue: number; paidOrders: number; successRate: number };
  month: { revenue: number; paidOrders: number; successRate: number };
  orders: Array<{ amount: number; payment_status: string; invitation_status: string; created_at: string }>;
}

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'pending' | 'sent' | 'failed'>('pending');
  const [total, setTotal] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'done' | 'failed'>('done');
  const [notes, setNotes] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [inviterEmail, setInviterEmail] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('adminAuth') === 'true';
    if (!isAuthenticated) {
      navigate('/Indramayu1945', { replace: true });
    }
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem('adminAuth');
    navigate('/Indramayu1945');
  };

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-orders/analytics`, {
        headers: {
          'X-Admin-Key': ADMIN_API_KEY,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const apiUrl = `${SUPABASE_URL}/functions/v1/admin-orders?status=${status}&limit=50&offset=0`;

      const response = await fetch(apiUrl, {
        headers: {
          'X-Admin-Key': ADMIN_API_KEY,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Failed to fetch orders: ${response.status}`);
      }

      const data: OrdersResponse = await response.json();
      setOrders(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchAnalytics();
    const interval = setInterval(() => {
      fetchOrders();
      fetchAnalytics();
    }, 30000);
    return () => clearInterval(interval);
  }, [status]);

  const handleMarkDone = async (order: Order) => {
    setSelectedOrder(order);
    setModalType('done');
    setShowModal(true);
    setNotes('');
    setEvidenceUrl('');
    setInviterEmail(order.inviter_email || '');
  };

  const handleMarkFailed = async (order: Order) => {
    setSelectedOrder(order);
    setModalType('failed');
    setShowModal(true);
    setNotes('');
  };

  const handleRetry = async (order: Order) => {
    if (!confirm(`Retry invitation for ${order.customer_email}?`)) return;

    setProcessing(true);
    try {
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/admin-orders/${order.order_id}/retry`,
        {
          method: 'POST',
          headers: {
            'X-Admin-Key': ADMIN_API_KEY,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to retry invitation');
      }

      alert('Order moved back to pending');
      fetchOrders();
    } catch (error) {
      console.error('Error retrying:', error);
      alert('Failed to retry invitation');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmitModal = async () => {
    if (!selectedOrder) return;

    setProcessing(true);
    try {
      const endpoint = modalType === 'done' ? 'mark-done' : 'mark-failed';
      const body = modalType === 'done'
        ? { notes, evidence_url: evidenceUrl, inviter_email: inviterEmail }
        : { reason: notes };

      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/admin-orders/${selectedOrder.order_id}/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'X-Admin-Key': ADMIN_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to ${endpoint}`);
      }

      alert(`Order marked as ${modalType === 'done' ? 'done' : 'failed'}`);
      setShowModal(false);
      fetchOrders();
      fetchAnalytics();
    } catch (error) {
      console.error('Error submitting:', error);
      alert('Failed to update order');
    } finally {
      setProcessing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const exportToCSV = () => {
    if (orders.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = ['Order ID', 'Customer Email', 'Inviter Email', 'Name', 'Phone', 'Package', 'Amount', 'Payment Status', 'Invitation Status', 'Created At', 'Invited At', 'Notes'];
    const rows = orders.map(order => [
      order.order_id,
      order.customer_email,
      order.inviter_email || '-',
      order.full_name,
      order.phone_number,
      order.packages?.name || '-',
      order.amount,
      order.payment_status,
      order.invitation_status,
      new Date(order.created_at).toLocaleString('id-ID'),
      order.invited_at ? new Date(order.invited_at).toLocaleString('id-ID') : '-',
      order.invite_notes || '-'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `orders_${status}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getChartData = () => {
    if (!analytics?.orders) return [];

    const groupedData: { [key: string]: { revenue: number; count: number } } = {};

    analytics.orders.forEach(order => {
      if (order.payment_status !== 'paid') return;

      const date = new Date(order.created_at);
      let key = '';

      if (chartPeriod === 'daily') {
        key = date.toISOString().split('T')[0];
      } else if (chartPeriod === 'weekly') {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split('T')[0];
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      if (!groupedData[key]) {
        groupedData[key] = { revenue: 0, count: 0 };
      }
      groupedData[key].revenue += order.amount;
      groupedData[key].count += 1;
    });

    return Object.entries(groupedData)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10);
  };

  const chartData = getChartData();
  const maxRevenue = Math.max(...chartData.map(([, data]) => data.revenue), 1);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
            <p className="text-gray-600">Manage orders and track performance</p>
          </div>
          <div className="flex space-x-3">
            <a
              href="/"
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Back to Home
            </a>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:text-red-700 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {analytics && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-500">Today</h3>
                  <Clock className="h-5 w-5 text-blue-500" />
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(analytics.today.revenue)}</p>
                    <p className="text-xs text-gray-500">Revenue</p>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Paid Orders:</span>
                    <span className="font-semibold">{analytics.today.paidOrders}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Success Rate:</span>
                    <span className="font-semibold">{analytics.today.successRate.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-500">This Week</h3>
                  <TrendingUp className="h-5 w-5 text-green-500" />
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(analytics.week.revenue)}</p>
                    <p className="text-xs text-gray-500">Revenue</p>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Paid Orders:</span>
                    <span className="font-semibold">{analytics.week.paidOrders}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Success Rate:</span>
                    <span className="font-semibold">{analytics.week.successRate.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-gray-500">This Month</h3>
                  <DollarSign className="h-5 w-5 text-purple-500" />
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(analytics.month.revenue)}</p>
                    <p className="text-xs text-gray-500">Revenue</p>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Paid Orders:</span>
                    <span className="font-semibold">{analytics.month.paidOrders}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Success Rate:</span>
                    <span className="font-semibold">{analytics.month.successRate.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-gray-600" />
                  <h3 className="text-lg font-semibold text-gray-900">Revenue & Orders</h3>
                </div>
                <div className="flex gap-2">
                  {(['daily', 'weekly', 'monthly'] as const).map((period) => (
                    <button
                      key={period}
                      type="button"
                      onClick={() => setChartPeriod(period)}
                      className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                        chartPeriod === period
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {period.charAt(0).toUpperCase() + period.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {chartData.map(([date, data]) => (
                  <div key={date} className="flex items-center gap-4">
                    <div className="w-24 text-sm text-gray-600 font-medium">
                      {new Date(date).toLocaleDateString('id-ID', {
                        month: 'short',
                        day: 'numeric',
                        ...(chartPeriod === 'monthly' ? { year: 'numeric' } : {})
                      })}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div
                          className="bg-blue-500 h-8 rounded transition-all"
                          style={{ width: `${(data.revenue / maxRevenue) * 100}%`, minWidth: '20px' }}
                        />
                        <span className="text-sm font-semibold text-gray-700">
                          {formatCurrency(data.revenue)}
                        </span>
                        <span className="text-sm text-gray-500">
                          ({data.count} orders)
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Clock className="inline h-4 w-4 mr-1" />
                  Pending ({status === 'pending' ? total : '...'})
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('sent')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    status === 'sent'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <CheckCircle className="inline h-4 w-4 mr-1" />
                  Done ({status === 'sent' ? total : '...'})
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('failed')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    status === 'failed'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <XCircle className="inline h-4 w-4 mr-1" />
                  Failed ({status === 'failed' ? total : '...'})
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={exportToCSV}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="inline h-4 w-4 mr-1" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    fetchOrders();
                    fetchAnalytics();
                  }}
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    className={`inline h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`}
                  />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {error && (
              <div className="p-4 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
                <strong>Error:</strong> {error}
              </div>
            )}
            {loading ? (
              <div className="p-8 text-center text-gray-500">
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No orders found
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Package</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">{order.order_id}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(order.order_id)}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">{order.full_name}</div>
                          <div className="text-gray-500">{order.customer_email}</div>
                          <div className="text-gray-500">{order.phone_number}</div>
                          {order.inviter_email && (
                            <div className="text-blue-600 text-xs mt-1">
                              Inviter: {order.inviter_email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{order.packages?.name}</div>
                        <div className="text-sm text-gray-500">{order.packages?.duration}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(order.amount)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-semibold rounded-full ${
                            order.payment_status === 'paid'
                              ? 'bg-green-100 text-green-800'
                              : order.payment_status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {order.payment_status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(order.created_at).toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          {status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleMarkDone(order)}
                                className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 font-medium transition-colors"
                              >
                                Done
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMarkFailed(order)}
                                className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 font-medium transition-colors"
                              >
                                Failed
                              </button>
                            </>
                          )}
                          {status === 'failed' && (
                            <button
                              type="button"
                              onClick={() => handleRetry(order)}
                              className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 font-medium transition-colors"
                            >
                              Retry
                            </button>
                          )}
                          {order.evidence_url && (
                            <a
                              href={order.evidence_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {showModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">
              {modalType === 'done' ? 'Mark as Done' : 'Mark as Failed'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {modalType === 'done' ? 'Notes (Optional)' : 'Reason'}
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder={modalType === 'done' ? 'Add any notes...' : 'Reason for failure...'}
                />
              </div>
              {modalType === 'done' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Inviter Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={inviterEmail}
                      onChange={(e) => setInviterEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="email@example.com"
                    />
                    <p className="text-xs text-gray-500 mt-1">Email akun yang mengirim invite ChatGPT</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Evidence URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={evidenceUrl}
                      onChange={(e) => setEvidenceUrl(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://..."
                    />
                  </div>
                </>
              )}
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={processing}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitModal}
                  disabled={processing}
                  className={`px-4 py-2 text-white rounded-lg transition-colors disabled:opacity-50 ${
                    modalType === 'done'
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {processing ? 'Processing...' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
