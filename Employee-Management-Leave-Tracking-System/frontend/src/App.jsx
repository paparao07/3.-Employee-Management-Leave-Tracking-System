import { useEffect, useMemo, useState } from 'react'
import { LayoutDashboard, Users, CalendarDays, Plus, Search, Bell, Menu, X, Pencil, Trash2, Check, XCircle, Clock3, CheckCircle2, UserRound, Building2, ArrowUpRight, CalendarCheck } from 'lucide-react'
import api from './api'

const emptyEmployee = { firstName: '', lastName: '', email: '', department: 'Engineering', designation: '', phone: '', joiningDate: '', password: '' }
const today = new Date().toISOString().slice(0, 10)

function App() {
  const [page, setPage] = useState('dashboard')
  const [role, setRole] = useState(() => localStorage.getItem('employee_portal_role') || '')
  const [currentUser, setCurrentUser] = useState(() => { try { return JSON.parse(localStorage.getItem('employee_portal_user') || 'null') } catch { return null } })
  const [loginRole, setLoginRole] = useState('employee')
  const [loginForm, setLoginForm] = useState({ username: '', password: '' })
  const [loginBusy, setLoginBusy] = useState(false)
  const [employees, setEmployees] = useState([])
  const [leaves, setLeaves] = useState([])
  const [summary, setSummary] = useState({})
  const [search, setSearch] = useState('')
  const [showEmployeeForm, setShowEmployeeForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [employeeForm, setEmployeeForm] = useState(emptyEmployee)
  const [leaveForm, setLeaveForm] = useState({ fromDate: '', toDate: '', reason: '' })
  const [selectedEmployee, setSelectedEmployee] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const loadData = async () => {
    try {
      if (role === 'admin') {
        const [e, l, summaryResponse] = await Promise.all([api.get('/employees'), api.get('/leaves'), api.get('/dashboard/summary')])
        setEmployees(e.data); setLeaves(l.data); setSummary(summaryResponse.data)
      } else if (currentUser) {
        const [l] = await Promise.all([api.get('/leaves/me')])
        setEmployees([currentUser]); setLeaves(l.data); setSelectedEmployee(String(currentUser.id))
      }
    } catch {
      setError('Cannot connect to backend. Start Spring Boot and check MySQL configuration.')
    }
  }

  useEffect(() => {
    if (role) loadData()
    // Load the dashboard data whenever a user signs in or the restored role changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role])

  const handleLogin = async (event) => {
    event.preventDefault(); setLoginBusy(true); setError('')
    try {
      const response = await api.post('/auth/login', { ...loginForm, role: loginRole })
      localStorage.setItem('employee_portal_token', response.data.token)
      localStorage.setItem('employee_portal_role', response.data.role)
      if (response.data.employee) localStorage.setItem('employee_portal_user', JSON.stringify(response.data.employee))
      else localStorage.removeItem('employee_portal_user')
      setRole(response.data.role); setCurrentUser(response.data.employee || null)
      setPage('dashboard')
      setLoginForm({ username: '', password: '' })
      notify(`Welcome ${response.data.employee ? response.data.employee.firstName : 'Admin'}!`)
    } catch (e) { setError(e.response?.data?.message || 'Login failed. Check your username/email and password.') }
    finally { setLoginBusy(false) }
  }

  const logout = () => { localStorage.removeItem('employee_portal_token'); localStorage.removeItem('employee_portal_role'); localStorage.removeItem('employee_portal_user'); setRole(''); setCurrentUser(null); setEmployees([]); setLeaves([]); setSummary({}); setPage('dashboard'); setError('') }

  const notify = (text) => {
    setMessage(text); setError('')
    window.setTimeout(() => setMessage(''), 3500)
  }

  const filteredEmployees = useMemo(() => employees.filter(e =>
    `${e.firstName} ${e.lastName} ${e.email} ${e.department}`.toLowerCase().includes(search.toLowerCase())
  ), [employees, search])

  const openAdd = () => {
    setEditing(null); setEmployeeForm(emptyEmployee); setShowEmployeeForm(true)
  }
  const openEdit = (employee) => {
    setEditing(employee.id)
    setEmployeeForm({
      firstName: employee.firstName || '', lastName: employee.lastName || '',
      email: employee.email || '', department: employee.department || '',
      designation: employee.designation || '', phone: employee.phone || '',
      joiningDate: employee.joiningDate || ''
    })
    setShowEmployeeForm(true)
  }

  const saveEmployee = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (editing) await api.put(`/employees/${editing}`, employeeForm)
      else await api.post('/employees', employeeForm)
      setShowEmployeeForm(false); await loadData(); notify(editing ? 'Employee updated successfully.' : 'Employee added successfully.')
    } catch (e) { setError(e.response?.data?.detail || e.response?.data?.message || 'Could not save employee. Check required fields and email uniqueness.') }
    finally { setBusy(false) }
  }

  const deleteEmployee = async (id) => {
    if (!window.confirm('Delete this employee?')) return
    try { await api.delete(`/employees/${id}`); await loadData(); notify('Employee deleted.') }
    catch (e) { setError(e.response?.data?.detail || 'Could not delete employee. Check whether leave requests are linked to this employee.') }
  }

  const submitLeave = async (event) => {
    event.preventDefault(); setBusy(true)
    try {
      await api.post('/leaves', { fromDate: leaveForm.fromDate, toDate: leaveForm.toDate, reason: leaveForm.reason })
      setLeaveForm(f => ({ ...f, fromDate: '', toDate: '', reason: '' }))
      await loadData(); notify('Leave request submitted.')
    } catch (e) { setError(e.response?.data?.detail || e.response?.data?.message || 'Could not submit leave request.') }
    finally { setBusy(false) }
  }

  const changeStatus = async (id, status) => {
    try { await api.put(`/leaves/${id}/status`, { status }); await loadData(); notify(`Leave ${status.toLowerCase()}.`) }
    catch (e) { setError(e.response?.data?.detail || 'Could not update leave status.') }
  }

  const cancelLeave = async (id) => {
    if (!window.confirm('Cancel this pending leave request?')) return
    try { await api.delete(`/leaves/${id}`); await loadData(); notify('Leave request cancelled.') }
    catch (e) { setError(e.response?.data?.detail || 'Could not cancel leave request.') }
  }

  const navItems = role === 'admin'
    ? [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { id: 'employees', label: 'Employees', icon: Users }, { id: 'leaves', label: 'Leave Requests', icon: CalendarDays }]
    : [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { id: 'my-leaves', label: 'My Leave', icon: CalendarDays }]

  const pageTitle = ({ dashboard: 'Dashboard', employees: 'Employees', leaves: 'Leave Requests', 'my-leaves': 'My Leave' })[page]
  const employeeLeaveSummary = {
    total: leaves.length,
    pending: leaves.filter(l => l.status === 'PENDING').length,
    approved: leaves.filter(l => l.status === 'APPROVED').length,
    rejected: leaves.filter(l => l.status === 'REJECTED').length
  }
  const departmentStats = Object.entries(employees.reduce((groups, employee) => {
    const department = employee.department || 'Unassigned'
    groups[department] = (groups[department] || 0) + 1
    return groups
  }, {})).sort((a, b) => b[1] - a[1])

  if (!role) return (
    <div className="login-page"><div className="login-card"><div className="login-brand"><div className="brand-mark">P</div><div><b>PeopleDesk</b><small>EMPLOYEE MANAGEMENT PORTAL</small></div></div><p className="eyebrow">WELCOME BACK</p><h1>Sign in to your workspace</h1><p className="login-subtitle">Choose your account type and enter your credentials.</p><div className="login-tabs"><button type="button" className={loginRole==='employee'?'selected':''} onClick={()=>{setLoginRole('employee');setLoginForm({username:'',password:''});setError('')}}>Employee Login</button><button type="button" className={loginRole==='admin'?'selected':''} onClick={()=>{setLoginRole('admin');setLoginForm({username:'',password:''});setError('')}}>Admin Login</button></div><form onSubmit={handleLogin} className="login-form"><label>{loginRole==='admin'?'Admin username':'Employee email'}<input required value={loginForm.username} onChange={e=>setLoginForm({...loginForm,username:e.target.value})} placeholder={loginRole==='admin'?'Enter admin username':'Enter registered email'} /></label><label>Password<input required type="password" value={loginForm.password} onChange={e=>setLoginForm({...loginForm,password:e.target.value})} placeholder="Enter password" /></label><button className="primary-button login-submit" disabled={loginBusy}>{loginBusy?'Signing in...':'Sign in'}</button></form>{error&&<div className="notice error login-error">{error}</div>}<p className="login-hint">{loginRole==='admin'?'Demo admin: admin / Admin@123':'Use the email and password created by your admin.'}</p></div></div>
  )

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark">P</div><div><b>PeopleDesk</b><small>WORKPLACE PORTAL</small></div><button className="mobile-close" onClick={() => setSidebarOpen(false)}><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navItems.map(item => <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => { setPage(item.id); setSidebarOpen(false) }}><item.icon size={18}/>{item.label}{item.id === 'leaves' && summary.pendingLeaves > 0 && <span className="nav-count">{summary.pendingLeaves}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon">?</div><b>Need a hand?</b><p>Manage your team and leave requests from one place.</p></div><div className="profile-mini"><div className="avatar">AD</div><div><b>{role === 'admin' ? 'Administrator' : 'Employee'}</b><small>{role === 'admin' ? 'Admin workspace' : 'Employee workspace'}</small></div></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setSidebarOpen(true)}><Menu size={20}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{pageTitle}</b></div>
          <div className="top-actions">
            <span className="signed-in-label">{role === 'admin' ? 'Administrator' : `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`}</span><button className="secondary-button logout-button" onClick={logout}>Logout</button>
            <button className="icon-button" title="Notifications"><Bell size={18}/><i/></button>
            <div className="avatar top-avatar">{role === 'admin' ? 'AD' : 'EM'}</div>
          </div>
        </header>

        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>{pageTitle}</h1><p className="subheading">{page === 'dashboard' ? (role === 'admin' ? 'Here is what is happening with your team today.' : 'Your leave requests and employee information at a glance.') : page === 'employees' ? 'Manage your people, roles and employee information.' : page === 'my-leaves' ? 'View your profile, submit a leave request and track its status.' : 'Review and manage employee time-off requests.'}</p></div>
            {page === 'employees' && role === 'admin' && <button className="primary-button" onClick={openAdd}><Plus size={17}/> Add employee</button>}
          </div>

          {message && <div className="notice success"><CheckCircle2 size={17}/>{message}</div>}
          {error && <div className="notice error"><XCircle size={17}/>{error}<button onClick={() => setError('')}><X size={15}/></button></div>}

          {page === 'dashboard' && role === 'admin' && <>
            <div className="stats-grid">
              <Stat icon={<Users/>} label="Total employees" value={summary.totalEmployees ?? employees.length} tone="blue" foot="Registered team members"/>
              <Stat icon={<Clock3/>} label="Pending leaves" value={summary.pendingLeaves ?? 0} tone="orange" foot="Waiting for your review"/>
              <Stat icon={<CheckCircle2/>} label="Approved leaves" value={summary.approvedLeaves ?? 0} tone="green" foot="Successfully approved"/>
              <Stat icon={<XCircle/>} label="Rejected leaves" value={summary.rejectedLeaves ?? 0} tone="purple" foot="Requests not approved"/>
            </div>
            <div className="dashboard-insights">
              <section className="panel"><div className="panel-heading"><div><h2>Leave request overview</h2><p>Current status of all submitted requests</p></div><span className="insight-total">{summary.totalLeaves ?? leaves.length} total</span></div><LeaveBreakdown pending={summary.pendingLeaves ?? 0} approved={summary.approvedLeaves ?? 0} rejected={summary.rejectedLeaves ?? 0}/></section>
              <section className="panel"><div className="panel-heading"><div><h2>Team by department</h2><p>Employee distribution across teams</p></div><Building2 size={18} className="panel-muted-icon"/></div><DepartmentBreakdown departments={departmentStats}/></section>
            </div>
            <div className="dashboard-grid dashboard-lower">
              <section className="panel"><div className="panel-heading"><div><h2>Recent leave requests</h2><p>Latest requests from your employees</p></div><button className="text-button" onClick={() => setPage('leaves')}>View all</button></div><LeaveTable leaves={[...leaves].sort((a,b) => String(b.appliedDate || '').localeCompare(String(a.appliedDate || ''))).slice(0, 5)} admin={true} onStatus={changeStatus} onCancel={cancelLeave}/></section>
              <section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common workspace tasks</p></div></div><button className="quick-action" onClick={openAdd}><span className="quick-icon blue"><Plus/></span><span><b>Add new employee</b><small>Create a team member profile</small></span><ArrowUpRight size={15}/></button><button className="quick-action" onClick={() => setPage('leaves')}><span className="quick-icon purple"><CalendarDays/></span><span><b>Review leave requests</b><small>Approve or reject requests</small></span><ArrowUpRight size={15}/></button><button className="quick-action" onClick={() => setPage('employees')}><span className="quick-icon green"><Users/></span><span><b>View employee directory</b><small>Search and manage your team</small></span><ArrowUpRight size={15}/></button></section>
            </div>
          </>}

          {page === 'dashboard' && role === 'employee' && <>
            <section className="welcome-banner"><div><p className="eyebrow">EMPLOYEE WORKSPACE</p><h2>Welcome back, {currentUser?.firstName || 'there'}!</h2><p>Here is a quick summary of your leave activity.</p></div><div className="welcome-icon"><UserRound size={30}/></div></section>
            <div className="stats-grid employee-stats">
              <Stat icon={<CalendarDays/>} label="Total requests" value={employeeLeaveSummary.total} tone="blue" foot="All your leave applications"/>
              <Stat icon={<Clock3/>} label="Pending" value={employeeLeaveSummary.pending} tone="orange" foot="Awaiting admin review"/>
              <Stat icon={<CalendarCheck/>} label="Approved" value={employeeLeaveSummary.approved} tone="green" foot="Approved leave requests"/>
              <Stat icon={<XCircle/>} label="Rejected" value={employeeLeaveSummary.rejected} tone="purple" foot="Declined requests"/>
            </div>
            <div className="dashboard-grid">
              <section className="panel"><div className="panel-heading"><div><h2>Recent leave activity</h2><p>Your latest leave applications and status</p></div><button className="text-button" onClick={() => setPage('my-leaves')}>View details</button></div><LeaveTable leaves={leaves.slice(0, 5)} admin={false} onCancel={cancelLeave}/></section>
              <section className="panel employee-shortcut"><div className="quick-icon blue"><CalendarDays/></div><h2>Need time off?</h2><p>Submit a leave request with your dates and reason. You can track its approval status here.</p><button className="primary-button" onClick={() => setPage('my-leaves')}><Plus size={16}/> Apply for leave</button><div className="shortcut-note"><CheckCircle2 size={15}/> Your leave history stays available in My Leave.</div></section>
            </div>
            <section className="panel employee-mini-profile"><div className="panel-heading"><div><h2>My profile</h2><p>Your registered employee information</p></div><button className="text-button" onClick={() => setPage('my-leaves')}>View profile</button></div><div className="profile-details-grid"><div><small>Full name</small><b>{currentUser?.firstName} {currentUser?.lastName}</b></div><div><small>Department</small><b>{currentUser?.department || '—'}</b></div><div><small>Designation</small><b>{currentUser?.designation || '—'}</b></div></div></section>
          </>}

          {page === 'employees' && role === 'admin' && <section className="panel"><div className="panel-heading"><div><h2>Employee directory</h2><p>{employees.length} people in your organization</p></div><div className="search-box"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees..."/></div></div><div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>DESIGNATION</th><th>JOINING DATE</th><th>ACTIONS</th></tr></thead><tbody>{filteredEmployees.map(e => <tr key={e.id}><td><div className="person-cell"><div className="avatar">{initials(e.firstName, e.lastName)}</div><div><b>{e.firstName} {e.lastName}</b><small>{e.email}</small></div></div></td><td>{e.department || '—'}</td><td>{e.designation || '—'}</td><td>{e.joiningDate || '—'}</td><td><div className="row-actions"><button title="Edit" onClick={() => openEdit(e)}><Pencil size={16}/></button><button title="Delete" className="danger-action" onClick={() => deleteEmployee(e.id)}><Trash2 size={16}/></button></div></td></tr>)}{filteredEmployees.length === 0 && <EmptyRow colSpan="5" text="No employees found. Add your first employee to get started."/ >}</tbody></table></div></section>}

          {page === 'leaves' && role === 'admin' && <section className="panel"><div className="panel-heading"><div><h2>All leave requests</h2><p>Review employee requests and update their status</p></div><div className="filter-chip"><span className="dot orange-dot"/>{summary.pendingLeaves || 0} pending</div></div><LeaveTable leaves={leaves} admin={true} onStatus={changeStatus} onCancel={cancelLeave}/></section>}

          {page === 'my-leaves' && role === 'employee' && <><section className="panel employee-profile-panel"><div className="panel-heading"><div><h2>My employee details</h2><p>Your registered profile information</p></div></div><div className="profile-details-grid"><div><small>Full name</small><b>{currentUser?.firstName} {currentUser?.lastName}</b></div><div><small>Email</small><b>{currentUser?.email}</b></div><div><small>Department</small><b>{currentUser?.department || '—'}</b></div><div><small>Designation</small><b>{currentUser?.designation || '—'}</b></div><div><small>Phone</small><b>{currentUser?.phone || '—'}</b></div><div><small>Joining date</small><b>{currentUser?.joiningDate || '—'}</b></div></div></section><div className="employee-layout"><section className="panel"><div className="panel-heading"><div><h2>Apply for leave</h2><p>Submit a new time-off request</p></div></div>{!currentUser ? <p className="empty-message">Employee profile not found.</p> : <form className="form-grid" onSubmit={submitLeave}><label>From date<input type="date" min={today} required value={leaveForm.fromDate} onChange={e => setLeaveForm({...leaveForm, fromDate: e.target.value})}/></label><label>To date<input type="date" min={leaveForm.fromDate || today} required value={leaveForm.toDate} onChange={e => setLeaveForm({...leaveForm, toDate: e.target.value})}/></label><label className="full">Reason<textarea required rows="4" maxLength="500" placeholder="Tell us briefly why you need leave..." value={leaveForm.reason} onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})}/></label><div className="full form-footer"><button className="primary-button" disabled={busy}><Plus size={16}/> Submit request</button></div></form>}</section><section className="panel"><div className="panel-heading"><div><h2>My leave history</h2><p>Requests for the selected employee</p></div></div><LeaveTable leaves={leaves} admin={false} onCancel={cancelLeave}/></section></div></>}
        </div>
      </main>

      {showEmployeeForm && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowEmployeeForm(false) }}><div className="modal"><div className="modal-heading"><div><p className="eyebrow">EMPLOYEE PROFILE</p><h2>{editing ? 'Edit employee' : 'Add employee'}</h2></div><button className="icon-button" onClick={() => setShowEmployeeForm(false)}><X/></button></div><form className="form-grid" onSubmit={saveEmployee}><label>First name<input required value={employeeForm.firstName} onChange={e => setEmployeeForm({...employeeForm, firstName: e.target.value})}/></label><label>Last name<input required value={employeeForm.lastName} onChange={e => setEmployeeForm({...employeeForm, lastName: e.target.value})}/></label><label className="full">Email address<input required type="email" value={employeeForm.email} onChange={e => setEmployeeForm({...employeeForm, email: e.target.value})}/></label>{!editing && <label className="full">Employee login password<input required type="password" minLength="6" value={employeeForm.password} onChange={e => setEmployeeForm({...employeeForm, password: e.target.value})} placeholder="Set a password for employee login"/></label>}{editing && <label className="full">New password (optional)<input type="password" minLength="6" value={employeeForm.password} onChange={e => setEmployeeForm({...employeeForm, password: e.target.value})} placeholder="Leave blank to keep current password"/></label>}<label>Department<select value={employeeForm.department} onChange={e => setEmployeeForm({...employeeForm, department: e.target.value})}><option>Engineering</option><option>Human Resources</option><option>Finance</option><option>Marketing</option><option>Sales</option><option>Operations</option></select></label><label>Designation<input value={employeeForm.designation} onChange={e => setEmployeeForm({...employeeForm, designation: e.target.value})} placeholder="e.g. Java Developer"/></label><label>Phone<input value={employeeForm.phone} onChange={e => setEmployeeForm({...employeeForm, phone: e.target.value})}/></label><label>Joining date<input type="date" value={employeeForm.joiningDate} onChange={e => setEmployeeForm({...employeeForm, joiningDate: e.target.value})}/></label><div className="full form-footer"><button type="button" className="secondary-button" onClick={() => setShowEmployeeForm(false)}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Create employee'}</button></div></form></div></div>}
    </div>
  )
}

function Stat({ icon, label, value, tone, foot }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><p>{label}</p><strong>{value}</strong><small>{foot}</small></div>
}
function LeaveBreakdown({ pending, approved, rejected }) {
  const total = pending + approved + rejected
  const pendingPct = total ? pending / total * 100 : 0
  const approvedPct = total ? approved / total * 100 : 0
  const rejectedPct = total ? rejected / total * 100 : 0
  return <div className="leave-breakdown"><div className="donut-wrap"><div className="donut-chart" style={{ background: total ? `conic-gradient(#e9a34b 0 ${pendingPct}%, #43b887 ${pendingPct}% ${pendingPct + approvedPct}%, #df7777 ${pendingPct + approvedPct}% 100%)` : '#edf0f5' }}><div className="donut-hole"><strong>{total}</strong><small>Requests</small></div></div></div><div className="legend-list"><LegendRow tone="orange" label="Pending" value={pending} total={total}/><LegendRow tone="green" label="Approved" value={approved} total={total}/><LegendRow tone="red" label="Rejected" value={rejected} total={total}/></div></div>
}
function LegendRow({ tone, label, value, total }) { return <div className="legend-row"><span className={`legend-dot ${tone}`}/><span>{label}</span><b>{value}</b><small>{total ? Math.round(value / total * 100) : 0}%</small></div> }
function DepartmentBreakdown({ departments }) {
  if (!departments.length) return <div className="chart-empty">Employee departments will appear here after you add employees.</div>
  const max = Math.max(...departments.map(([, count]) => count), 1)
  return <div className="department-list">{departments.slice(0, 6).map(([name, count]) => <div className="department-row" key={name}><div><span>{name}</span><b>{count}</b></div><div className="bar-track"><div className="bar-fill" style={{ width: `${count / max * 100}%` }}/></div></div>)}</div>
}

function initials(first = '', last = '') { return `${first[0] || ''}${last[0] || ''}`.toUpperCase() || 'EM' }
function EmptyRow({ colSpan, text }) { return <tr><td colSpan={colSpan} className="empty-cell">{text}</td></tr> }

function LeaveTable({ leaves, admin, onStatus, onCancel }) {
  if (!leaves.length) return <div className="empty-state"><div className="empty-icon"><CalendarDays/></div><b>No leave requests yet</b><p>Leave requests will appear here when submitted.</p></div>
  return <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>LEAVE DATES</th><th>REASON</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{leaves.map(l => <tr key={l.id}><td><div className="person-cell"><div className="avatar">{initials(l.employee?.firstName, l.employee?.lastName)}</div><div><b>{l.employee?.firstName} {l.employee?.lastName}</b><small>{l.employee?.department || 'Team member'}</small></div></div></td><td><b>{l.fromDate}</b><small className="date-sub">to {l.toDate}</small></td><td className="reason-cell">{l.reason}</td><td><span className={`status ${String(l.status).toLowerCase()}`}>{l.status}</span></td>{admin && <td>{l.status === 'PENDING' ? <div className="row-actions"><button className="approve-action" title="Approve" onClick={() => onStatus(l.id, 'APPROVED')}><Check size={16}/></button><button className="danger-action" title="Reject" onClick={() => onStatus(l.id, 'REJECTED')}><X size={16}/></button></div> : <span className="muted">Reviewed</span>}</td>}{!admin && <td>{l.status === 'PENDING' ? <button className="text-button" onClick={() => onCancel(l.id)}>Cancel</button> : <span className="muted">—</span>}</td>}</tr>)}</tbody></table></div>
}

export default App
