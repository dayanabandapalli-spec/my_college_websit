import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, User, BookOpen, CalendarCheck, Award, Calendar,
  ClipboardList, Bell, CreditCard, MessageSquare, Settings,
  Users, GraduationCap, Building2, FileSpreadsheet, BarChart3,
} from 'lucide-react';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import SettingsView from './components/SettingsView';

// Public Pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import DepartmentsPage from './pages/public/DepartmentsPage';
import CoursesPage from './pages/public/CoursesPage';
import FacultyDirectoryPage from './pages/public/FacultyDirectoryPage';
import AdmissionsPage from './pages/public/AdmissionsPage';
import NoticesPage from './pages/public/NoticesPage';
import EventsPage from './pages/public/EventsPage';
import GalleryPage from './pages/public/GalleryPage';
import ContactPage from './pages/public/ContactPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Shared Messaging
import CampusConnectPage from './pages/shared/CampusConnectPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';
import StudentCourses from './pages/student/StudentCourses';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentResults from './pages/student/StudentResults';
import StudentTimetable from './pages/student/StudentTimetable';
import StudentAssignments from './pages/student/StudentAssignments';
import StudentNotices from './pages/student/StudentNotices';
import StudentFees from './pages/student/StudentFees';

// Faculty Pages
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import FacultyProfile from './pages/faculty/FacultyProfile';
import FacultySubjects from './pages/faculty/FacultySubjects';
import FacultyStudents from './pages/faculty/FacultyStudents';
import FacultyAttendance from './pages/faculty/FacultyAttendance';
import FacultyResults from './pages/faculty/FacultyResults';
import FacultyAssignments from './pages/faculty/FacultyAssignments';
import FacultyTimetable from './pages/faculty/FacultyTimetable';
import FacultyNotices from './pages/faculty/FacultyNotices';
import FacultyReports from './pages/faculty/FacultyReports';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudents from './pages/admin/AdminStudents';
import AdminFaculty from './pages/admin/AdminFaculty';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminCourses from './pages/admin/AdminCourses';
import AdminSubjects from './pages/admin/AdminSubjects';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminExaminations from './pages/admin/AdminExaminations';
import AdminTimetable from './pages/admin/AdminTimetable';
import AdminAssignments from './pages/admin/AdminAssignments';
import AdminFees from './pages/admin/AdminFees';
import AdminNotices from './pages/admin/AdminNotices';
import AdminReports from './pages/admin/AdminReports';
import AdminProfile from './pages/admin/AdminProfile';

const STUDENT_NAV = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/courses', label: 'My Courses', icon: BookOpen },
  { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/student/results', label: 'Exam Results', icon: Award },
  { to: '/student/timetable', label: 'Timetable', icon: Calendar },
  { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/student/notices', label: 'Notices', icon: Bell },
  { to: '/student/fees', label: 'Fee Details', icon: CreditCard },
  { to: '/student/connect', label: 'Campus Connect', icon: MessageSquare },
  { to: '/student/settings', label: 'Settings', icon: Settings },
];

const FACULTY_NAV = [
  { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/faculty/profile', label: 'Faculty Profile', icon: User },
  { to: '/faculty/subjects', label: 'Assigned Subjects', icon: BookOpen },
  { to: '/faculty/students', label: 'Students', icon: Users },
  { to: '/faculty/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/faculty/results', label: 'Marks & Results', icon: Award },
  { to: '/faculty/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/faculty/timetable', label: 'Timetable', icon: Calendar },
  { to: '/faculty/notices', label: 'Notices', icon: Bell },
  { to: '/faculty/reports', label: 'Student Reports', icon: BarChart3 },
  { to: '/faculty/connect', label: 'Campus Connect', icon: MessageSquare },
  { to: '/faculty/settings', label: 'Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/faculty', label: 'Faculty', icon: GraduationCap },
  { to: '/admin/departments', label: 'Departments', icon: Building2 },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/subjects', label: 'Subjects', icon: FileSpreadsheet },
  { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/admin/examinations', label: 'Exams & Results', icon: Award },
  { to: '/admin/timetable', label: 'Timetable', icon: Calendar },
  { to: '/admin/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/admin/fees', label: 'Fee Management', icon: CreditCard },
  { to: '/admin/notices', label: 'Notices', icon: Bell },
  { to: '/admin/reports', label: 'Reports & Insights', icon: BarChart3 },
  { to: '/admin/connect', label: 'Campus Connect', icon: MessageSquare },
  { to: '/admin/profile', label: 'Admin Profile', icon: User },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function App() {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/faculty-directory" element={<FacultyDirectoryPage />} />
        <Route path="/admissions" element={<AdmissionsPage />} />
        <Route path="/notices" element={<NoticesPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      {/* Auth */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Student Portal */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout navItems={STUDENT_NAV} roleLabel="Student Portal" />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="courses" element={<StudentCourses />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="results" element={<StudentResults />} />
        <Route path="timetable" element={<StudentTimetable />} />
        <Route path="assignments" element={<StudentAssignments />} />
        <Route path="notices" element={<StudentNotices />} />
        <Route path="fees" element={<StudentFees />} />
        <Route path="connect" element={<CampusConnectPage />} />
        <Route path="settings" element={<SettingsView />} />
      </Route>

      {/* Faculty Portal */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={['faculty']}>
            <DashboardLayout navItems={FACULTY_NAV} roleLabel="Faculty Portal" />
          </ProtectedRoute>
        }
      >
        <Route index element={<FacultyDashboard />} />
        <Route path="profile" element={<FacultyProfile />} />
        <Route path="subjects" element={<FacultySubjects />} />
        <Route path="students" element={<FacultyStudents />} />
        <Route path="attendance" element={<FacultyAttendance />} />
        <Route path="results" element={<FacultyResults />} />
        <Route path="assignments" element={<FacultyAssignments />} />
        <Route path="timetable" element={<FacultyTimetable />} />
        <Route path="notices" element={<FacultyNotices />} />
        <Route path="reports" element={<FacultyReports />} />
        <Route path="connect" element={<CampusConnectPage />} />
        <Route path="settings" element={<SettingsView />} />
      </Route>

      {/* Admin Portal */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout navItems={ADMIN_NAV} roleLabel="Admin Console" />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="faculty" element={<AdminFaculty />} />
        <Route path="departments" element={<AdminDepartments />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="subjects" element={<AdminSubjects />} />
        <Route path="attendance" element={<AdminAttendance />} />
        <Route path="examinations" element={<AdminExaminations />} />
        <Route path="timetable" element={<AdminTimetable />} />
        <Route path="assignments" element={<AdminAssignments />} />
        <Route path="fees" element={<AdminFees />} />
        <Route path="notices" element={<AdminNotices />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="connect" element={<CampusConnectPage />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="settings" element={<SettingsView />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
