import { useEffect, useState } from 'react';
import api, { formatDate } from '../../services/api';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

export default function AdminAttendance() {
  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [deptId, setDeptId] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => { api.get('/admin/departments').then((r) => setDepartments(r.data)); }, []);
  useEffect(() => {
    api.get('/admin/attendance', { params: { departmentId: deptId || undefined, date: date || undefined } })
      .then((r) => setRecords(r.data));
  }, [deptId, date]);

  return (
    <div>
      <div className="page-header"><div><h1>Attendance Oversight</h1><p>Filter and audit campus-wide attendance records.</p></div></div>
      <DataTable
        data={records}
        searchKeys={['student_name', 'hall_ticket_no', 'subject_code', 'status']}
        toolbarExtra={
          <div className="flex gap-2 flex-wrap">
            <select className="form-control" style={{ width: 200 }} value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              <option value="">All Departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <input type="date" className="form-control" style={{ width: 170 }} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        }
        columns={[
          { key: 'attendance_date', label: 'Date', sortable: true, render: (r) => formatDate(r.attendance_date) },
          { key: 'hall_ticket_no', label: 'Hall Ticket' },
          { key: 'student_name', label: 'Student', sortable: true },
          { key: 'department_name', label: 'Department' },
          { key: 'subject_code', label: 'Subject', render: (r) => <span className="badge badge-info">{r.subject_code}</span> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}
