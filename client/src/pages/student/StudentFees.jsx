import { useEffect, useState } from 'react';
import { CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';
import api, { formatCurrency, formatDate } from '../../services/api';
import DashboardCard from '../../components/DashboardCard';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function StudentFees() {
  const [data, setData] = useState({ summary: { total: 0, paid: 0, balance: 0 }, fees: [], payments: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/students/me/fees').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'grid', placeItems: 'center', padding: '4rem' }}><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Fee Details</h1>
          <p>Tuition invoices, payment statuses, and transaction receipts.</p>
        </div>
      </div>

      <div className="grid-3 mb-3">
        <DashboardCard label="Total Billed" value={formatCurrency(data.summary.total)} icon={CreditCard} />
        <DashboardCard label="Total Paid" value={formatCurrency(data.summary.paid)} icon={CheckCircle2} color="#059669" bg="var(--success-bg)" />
        <DashboardCard label="Outstanding Balance" value={formatCurrency(data.summary.balance)} icon={AlertCircle} color={data.summary.balance > 0 ? '#dc2626' : '#059669'} bg={data.summary.balance > 0 ? 'var(--danger-bg)' : 'var(--success-bg)'} />
      </div>

      <h3 className="mb-2">Fee Invoices</h3>
      <div className="mb-3">
        <DataTable
          data={data.fees}
          searchKeys={['title', 'status']}
          columns={[
            { key: 'title', label: 'Fee Description', sortable: true },
            { key: 'academic_year', label: 'Academic Year' },
            { key: 'total_amount', label: 'Total', render: (r) => formatCurrency(r.total_amount) },
            { key: 'paid_amount', label: 'Paid', render: (r) => formatCurrency(r.paid_amount) },
            { key: 'due_date', label: 'Due Date', render: (r) => formatDate(r.due_date) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </div>

      <h3 className="mb-2">Payment History</h3>
      <DataTable
        data={data.payments}
        emptyMessage="No payments recorded yet."
        columns={[
          { key: 'paid_at', label: 'Date', render: (r) => formatDate(r.paid_at) },
          { key: 'fee_title', label: 'Invoice' },
          { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount) },
          { key: 'payment_method', label: 'Method' },
          { key: 'transaction_ref', label: 'Reference' },
        ]}
      />
    </div>
  );
}
