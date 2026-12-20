import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api, { formatDateTime } from '../../services/api';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function AdminAssignments() {
  const [items, setItems] = useState([]);
  const load = () => api.get('/admin/assignments').then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  return (
    <div>
      <div className="page-header"><div><h1>Assignment Oversight</h1><p>All coursework assignments posted across departments.</p></div></div>
      <DataTable
        data={items}
        searchKeys={['title', 'subject_code', 'faculty_name']}
        columns={[
          { key: 'subject_code', label: 'Subject', render: (r) => <span className="badge badge-info">{r.subject_code}</span> },
          { key: 'title', label: 'Assignment', sortable: true },
          { key: 'faculty_name', label: 'Faculty' },
          { key: 'due_date', label: 'Due Date', render: (r) => formatDateTime(r.due_date) },
          { key: 'submission_count', label: 'Submissions' },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'actions', label: '', render: (r) => <button className="btn btn-danger btn-sm btn-icon" onClick={async () => { if (window.confirm('Delete assignment?')) { await api.delete(`/admin/assignments/${r.id}`); load(); } }}><Trash2 size={14} /></button> },
        ]}
      />
    </div>
  );
}
