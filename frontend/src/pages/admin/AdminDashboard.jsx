import React, { useEffect, useState, useMemo } from 'react';
import { getAnalytics, getAllComplaints, updateComplaintStatus, closeComplaint } from '../../api/api.js';
import toast from 'react-hot-toast';
import {
  FaHome, FaClipboardList, FaUsers, FaBuilding,
  FaChartBar, FaCog, FaBullhorn, FaSearch,
  FaEllipsisV, FaArrowRight, FaExclamationCircle,
  FaArrowDown, FaArrowUp, FaSignOutAlt
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import './AdminDashboard.css';

function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState('dashboard'); // 'dashboard', 'complaints', 'staff', 'departments'
  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [deptsList, setDeptsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  // Filters for Complaints
  const [filters, setFilters] = useState({
    department: 'All',
    status: 'All',
    startDate: '',
    endDate: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [analyticsData, complaintsData] = await Promise.all([
        getAnalytics(),
        getAllComplaints(filters)
      ]);
      setAnalytics(analyticsData);
      setComplaints(complaintsData);

      // Fetch extra data based on active view
      if (view === 'staff') {
        const users = await getAllUsers();
        setUsersList(users);
      } else if (view === 'departments') {
        const depts = await getDepartments();
        setDeptsList(depts);
      }
    } catch (err) {
      console.error("Failed to fetch admin data", err);
      toast.error("Error loading dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [view, filters]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const ComplaintDetailModal = ({ complaint, onClose }) => {
    if (!complaint) return null;
    return (
      <div className="admin-modal-overlay" onClick={onClose}>
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="admin-modal-content"
          onClick={e => e.stopPropagation()}
        >
          <div className="modal-header">
            <h3 className="font-bold">Complaint Details - {complaint.id}</h3>
            <button onClick={onClose} className="text-white hover:opacity-70 transition-opacity">✕</button>
          </div>
          <div className="modal-body">
            <div className="grid grid-cols-2 gap-6">
              <div className="detail-row">
                <span className="detail-label">Title</span>
                <span className="detail-value font-bold">{complaint.title}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className={`status-badge ${complaint.status === 'RESOLVED' ? 'status-resolved' : 'status-pending'}`}>
                  {complaint.status}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Citizen</span>
                <span className="detail-value">{complaint.citizen}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Category</span>
                <span className="detail-value">{complaint.category}</span>
              </div>
              <div className="detail-row col-span-2">
                <span className="detail-label">Assigned To</span>
                <span className="detail-value">{complaint.assignedTo}</span>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button onClick={onClose} className="px-4 py-2 text-slate-500 font-bold">Close</button>
            <button className="primary-btn" onClick={() => toast.success("Feature coming soon")}>Update Status</button>
          </div>
        </motion.div>
      </div>
    );
  };

  const StaffManagementView = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="view-header">
        <h2 className="view-title">Staff Management</h2>
        <button className="primary-btn"><FaUsers /> Add New Staff</button>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {usersList.length > 0 ? usersList.map(u => (
              <tr key={u.id}>
                <td className="font-bold text-slate-700">{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`user-role-badge ${u.role === 'ADMIN' ? 'role-admin' : 'role-officer'}`}>
                    {u.role}
                  </span>
                </td>
                <td>
                  <span className="active-dot"></span> Active
                </td>
                <td>
                  <button className="text-blue-600 font-bold text-xs" onClick={() => toast.success("Edit coming soon")}>Edit</button>
                </td>
              </tr>
            )) : <tr><td colSpan="5" className="text-center py-10">Loading users...</td></tr>}
          </tbody>
        </table>
      </div>
    </motion.div>
  );

  const DepartmentsView = () => {
    const list = deptsList.length > 0 ? deptsList : (analytics?.departments || []);
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="view-header">
          <h2 className="view-title">Department Administration</h2>
          <button className="primary-btn"><FaBuilding /> Add Department</button>
        </div>
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Dept Name</th>
                <th>Head of Dept</th>
                <th>SLA Target</th>
                <th>Total Complaints</th>
              </tr>
            </thead>
            <tbody>
              {list.map(d => (
                <tr key={d.name}>
                  <td className="font-bold text-slate-700">{d.name}</td>
                  <td>{d.adminOfficerId?.name || "Unassigned"}</td>
                  <td className="text-emerald-600 font-bold">{d.slaHours || d.sla} Hours</td>
                  <td>{d.count || 0}</td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan="4" className="text-center py-10">No departments found</td></tr>}
            </tbody>
          </table>
        </div>
      </motion.div>
    );
  };

  const DashboardView = () => {
    if (!analytics) return <div className="p-10 text-center">Loading Stats...</div>;

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="dashboard-overview"
      >
        {/* Stats Cards */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card blue">
            <div>
              <p className="stat-label">Total Complaints Today</p>
              <p className="stat-value">{analytics.stats.today}</p>
            </div>
            <FaClipboardList className="text-3xl text-blue-100" />
          </div>
          <div className="admin-stat-card yellow">
            <div>
              <p className="stat-label">Pending</p>
              <p className="stat-value">{analytics.stats.pending}</p>
            </div>
            <div className="h-10 w-10 rounded-full border-4 border-yellow-100 flex items-center justify-center font-bold text-yellow-600">
              {analytics.stats.pending}
            </div>
          </div>
          <div className="admin-stat-card green">
            <div>
              <p className="stat-label">Resolved</p>
              <p className="stat-value">{analytics.stats.resolved}</p>
            </div>
            <div className="h-10 w-10 rounded-full border-4 border-green-100 flex items-center justify-center font-bold text-green-600">
              {analytics.stats.resolved}
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="admin-charts-grid">
          <div className="admin-chart-container">
            <div className="chart-header">
              <h3 className="chart-title">Complaints by Department</h3>
              <FaEllipsisV className="text-slate-300 pointer" />
            </div>
            <div className="donut-chart-box">
              <svg className="donut-svg" viewBox="0 0 100 100">
                {analytics.charts.department.length > 0 ? analytics.charts.department.map((d, i) => {
                  const total = analytics.charts.department.reduce((a, b) => a + b.count, 0);
                  let offset = 0;
                  for (let j = 0; j < i; j++) offset += (analytics.charts.department[j].count / total) * 100;
                  const color = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#a855f7'][i % 5];
                  return (
                    <circle
                      key={d.name}
                      className="donut-segment"
                      cx="50" cy="50" r="40"
                      stroke={color}
                      strokeDasharray={`${(d.count / total) * 251.2} 251.2`}
                      strokeDashoffset={-(offset / 100) * 251.2}
                      strokeWidth="20"
                      fill="none"
                    />
                  );
                }) : <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="20" fill="none" />}
              </svg>
              <div className="donut-legend">
                {analytics.charts.department.slice(0, 5).map((d, i) => (
                  <div key={d.name} className="legend-item">
                    <div className="legend-color" style={{ backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#a855f7'][i % 5] }} />
                    <span>{d.name.substring(0, 15)}... ({d.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="admin-chart-container">
            <div className="chart-header">
              <h3 className="chart-title">Monthly Complaints Trend</h3>
              <FaEllipsisV className="text-slate-300 pointer" />
            </div>
            <div className="bar-chart-box">
              {analytics.charts.trend.slice(-6).map((m, i) => {
                const max = Math.max(...analytics.charts.trend.map(x => x.count), 1);
                return (
                  <div key={m.month} className="bar-item">
                    <div className="bar-rect" style={{ height: `${(m.count / max) * 150}px`, backgroundColor: i === 5 ? '#1e3a8a' : '#3b82f6' }} />
                    <span className="bar-label">{m.month}</span>
                  </div>
                );
              })}
              {analytics.charts.trend.length === 0 && <p className="text-xs text-slate-400 w-full text-center pb-10">No trend data available</p>}
            </div>
          </div>
        </div>

        {/* Lists Row */}
        <div className="admin-info-grid">
          <div className="admin-info-box">
            <h3 className="chart-title mb-4">Overdue Complaints</h3>
            <div className="info-list">
              {analytics.overdue.length > 0 ? analytics.overdue.map(c => (
                <div key={c.id} className="info-item">
                  <div className="info-main">
                    <span className="info-id">{c.id}</span>
                    <span className="info-title">{c.title}</span>
                    <span className="info-meta">{c.location}</span>
                  </div>
                  <span className="overdue-badge">Due: {new Date(c.date).toLocaleDateString()}</span>
                </div>
              )) : <p className="text-sm text-slate-400 py-4">No overdue complaints</p>}
            </div>
          </div>

          <div className="admin-info-box">
            <h3 className="chart-title mb-4">Top Problem Areas (This Month)</h3>
            <div className="info-list">
              {analytics.problemAreas.length > 0 ? analytics.problemAreas.map(l => (
                <div key={l.name} className="info-item">
                  <span className="text-sm font-medium text-slate-700">{l.name}</span>
                  <div className="flex items-center gap-4">
                    <div className="progress-bar-container">
                      <div className="progress-bar-fill" style={{ width: `${Math.min(100, (l.count / 10) * 100)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-slate-600">{l.count}</span>
                  </div>
                </div>
              )) : <p className="text-sm text-slate-400 py-4">No problem areas tracked yet</p>}
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const ComplaintsView = () => {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="complaints-view"
      >
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Department</label>
            <select name="department" value={filters.department} onChange={handleFilterChange} className="filter-select">
              <option value="All">All Departments</option>
              {analytics?.departments.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select name="status" value={filters.status} onChange={handleFilterChange} className="filter-select">
              <option value="All">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From</label>
            <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="filter-input" />
          </div>
          <div className="filter-group">
            <label className="filter-label">To</label>
            <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="filter-input" />
          </div>
          <button onClick={fetchData} className="search-btn">Search</button>
        </div>

        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Citizen</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {complaints.length > 0 ? complaints.map(c => (
                <tr key={c.id}>
                  <td className="font-bold text-blue-600">{c.id}</td>
                  <td>{c.title}</td>
                  <td>
                    <span className="px-2 py-1 rounded bg-slate-100 text-[10px] font-bold uppercase tracking-tight text-slate-600">
                      {c.category}
                    </span>
                  </td>
                  <td>{c.citizen}</td>
                  <td className="text-slate-500 font-medium">{c.assignedTo}</td>
                  <td>
                    <span className={`status-badge ${c.status === 'RESOLVED' ? 'status-resolved' :
                      c.status === 'PENDING' ? 'status-pending' : 'bg-blue-50 text-blue-600'
                      }`}>
                      {c.status}
                    </span>
                  </td>
                  <td>
                    <button className="action-btn" onClick={() => setSelectedComplaint(c)}>View Details</button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-slate-400">No complaints found matching filters</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    );
  };

  const renderContent = () => {
    switch (view) {
      case 'dashboard': return <DashboardView />;
      case 'complaints': return <ComplaintsView />;
      case 'staff': return <StaffManagementView />;
      case 'departments': return <DepartmentsView />;
      case 'settings': return <SettingsView />;
      default: return <DashboardView />;
    }
  };

  return (
    <div className="admin-layout-wrapper h-screen">
      <div className="admin-layout h-full">
        {/* Sidebar */}
        <aside className="admin-sidebar">
          <div className="admin-sidebar-logo">
            <div className="bg-white text-blue-900 w-8 h-8 rounded flex items-center justify-center">G</div>
            ADMIN PANEL
          </div>
          <nav className="admin-sidebar-nav">
            <div className={`admin-nav-item ${view === 'dashboard' ? 'active' : ''}`} onClick={() => setView('dashboard')}>
              <FaHome /> Home
            </div>
            <div className={`admin-nav-item ${view === 'complaints' ? 'active' : ''}`} onClick={() => setView('complaints')}>
              <FaClipboardList /> Complaints
            </div>
            <div className={`admin-nav-item ${view === 'staff' ? 'active' : ''}`} onClick={() => setView('staff')}>
              <FaUsers /> Staff Management
            </div>
            <div className={`admin-nav-item ${view === 'departments' ? 'active' : ''}`} onClick={() => setView('departments')}>
              <FaBuilding /> Departments
            </div>
            <div className="admin-nav-item" onClick={() => toast.success("Reports coming soon")}><FaChartBar /> Reports</div>
            <div className={`admin-nav-item ${view === 'settings' ? 'active' : ''}`} onClick={() => setView('settings')}>
              <FaCog /> Settings
            </div>
            <div className="admin-nav-item" onClick={() => toast.success("Announcements coming soon")}><FaBullhorn /> Announcements</div>
          </nav>
        </aside>

        <main className="admin-main">
          {/* Header - Blue Zone GMS style */}
          <header className="admin-header bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-none shadow-md">
            <div className="admin-header-title text-white">
              GMS
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 hover:bg-white/10 p-1.5 rounded-lg transition-colors cursor-pointer">
                <span className="text-sm font-medium tracking-tight whitespace-nowrap hidden sm:inline">
                  {user?.name || "Admin"}
                </span>
                <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center border-2 border-white/40 overflow-hidden shrink-0">
                  {user?.image ? (
                    <img src={user.image} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold">{user?.name ? user.name.charAt(0).toUpperCase() : "A"}</span>
                  )}
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                title="Logout"
              >
                <FaSignOutAlt className="text-lg" />
              </button>
            </div>
          </header>

          <div className="admin-content">
            <AnimatePresence mode="wait">
              <div key={view}>
                {renderContent()}
              </div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {selectedComplaint && <ComplaintDetailModal complaint={selectedComplaint} onClose={() => setSelectedComplaint(null)} />}
    </div>
  );
}

export default AdminDashboard;
