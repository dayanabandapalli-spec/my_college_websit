import { useEffect, useState } from 'react';
import { Plus, DollarSign, Trash2 } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';

export default function AdminFees() {
  const toast = useToast();
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [form, setForm] = useState({ student_id: '', title: 'Semester Tuition Fee', total_amount: 6000, paid_amount: 0, due_date: '', academic_year: '2026-2027' });
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'Online', transaction_ref: '' });

  const load = () => api.get('/admin/fees').then((r) => setFees(r.data));
  useEffect(() => { load(); api.get('/admin/students').then((r) => setStudents(r.data)); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/fees', form); toast.success('Fee invoice created.'); setCreateOpen(false); load(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/fees/${payModal.id}/pay`, payForm);
      toast.success('Payment recorded!');
      setPayModal(null);
      load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Fee Management</h1><p>Create student fee structures, record payments, and track pending balances.</p></div>
        <button className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={16} /> Create Fee Invoice</button>
      </div>

      <DataTable
        data={fees}
        searchKeys={['student_name', 'hall_ticket_no', 'title', 'status']}
        columns={[
          { key: 'student_name', label: 'Student', sortable: true },
          { key: 'hall_ticket_no', label: 'Hall Ticket' },
          { key: 'title', label: 'Invoice' },
          { key: 'total_amount', label: 'Total', render: (r) => formatCurrency(r.total_amount) },
          { key: 'paid_amount', label: 'Paid', render: (r) => formatCurrency(r.paid_amount) },
          { key: 'due_date', label: 'Due Date', render: (r) => formatDate(r.due_date) },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="flex gap-1">
              {r.status !== 'paid' && (
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => {
                    const rem = Math.max(0, Number(r.total_amount) - Number(r.paid_amount));
                    setPayModal(r);
                    setPayForm({ amount: rem, payment_method: 'Online', transaction_ref: '' });
                  }}
                >
                  <DollarSign size={14} /> Pay
                </button>
              )}
              <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { if (window.confirm('Delete invoice?')) { await api.delete(`/admin/fees/${r.id}`); load(); } }}><Trash2 size={14} /></button>
            </div>
          )},
        ]}
      />

      <Modal open={createOpen} title="Create Fee Invoice" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="form-group"><label className="form-label">Student *</label>
            <select className="form-control" required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
              <option value="">Select student...</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.hall_ticket_no})</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Title *</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Total Amount ($)</label><input type="number" className="form-control" required value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Due Date *</label><input type="date" className="form-control" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
          </div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Invoice</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(payModal)} title={`Record Payment — ${payModal?.student_name || ''}`} onClose={() => setPayModal(null)}>
        <form onSubmit={handlePay}>
          <div className="form-group"><label className="form-label">Amount ($)</label><input type="number" step="0.01" className="form-control" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Method</label>
            <select className="form-control" value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}>
              <option>Online</option><option>Card</option><option>UPI</option><option>Bank Transfer</option><option>Cash</option><option>Cheque</option>
            </select>
          </div>
          <div className="form-group"><label className="form-label">Transaction Reference (Optional)</label><input className="form-control" value={payForm.transaction_ref} onChange={(e) => setPayForm({ ...payForm, transaction_ref: e.target.value })} /></div>
          <div className="flex justify-between mt-2">
            <button type="button" className="btn btn-outline" onClick={() => setPayModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-success">Record Payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
