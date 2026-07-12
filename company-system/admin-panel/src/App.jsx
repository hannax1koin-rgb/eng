import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Activity, ShieldAlert, Terminal, Cpu, Database, RefreshCw, Settings, Globe, Key, Plug, Play, Square, Download } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './index.css';

const API_URL = 'http://localhost:5000/api/admin';
const SOCKET_URL = 'http://localhost:5000';

function Dashboard({ apiKey }) {
  const [metrics, setMetrics] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [logs, setLogs] = useState([]);

  const fetchLogs = async () => {
    try {
      const res = await fetch(`${API_URL}/logs`, { headers: { 'x-admin-api-key': apiKey } });
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) { console.error(err); }
  };

  const setSystemMode = async (mode) => {
    try {
      await fetch(`${API_URL}/mode`, {
        method: 'POST',
        headers: { 'x-admin-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode })
      });
    } catch (err) { console.error(err); }
  };

  const processQueue = async () => {
    try {
      await fetch(`${API_URL}/queue/process`, {
        method: 'POST',
        headers: { 'x-admin-api-key': apiKey }
      });
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    const socket = io(SOCKET_URL);
    socket.on('metrics', (data) => {
      setMetrics(data);
      setChartData(prev => {
        const newPoint = { time: new Date().toLocaleTimeString(), cpu: parseFloat(data.cpu), ram: parseFloat(data.ramUsagePercentage) };
        const updated = [...prev, newPoint];
        if (updated.length > 20) updated.shift();
        return updated;
      });
    });
    const logInterval = setInterval(fetchLogs, 5000);
    return () => { socket.disconnect(); clearInterval(logInterval); };
  }, []);

  return (
    <div className="main-content">
      <h1 style={{ marginTop: 0 }}><ShieldAlert size={28} style={{ verticalAlign: 'middle', marginRight: '12px', color: 'var(--primary)' }}/> لوحة الأمان</h1>
      
      <div className="grid">
        <div className="card">
          <h3><Cpu size={20}/> استخدام المعالج والذاكرة</h3>
          <div style={{ height: '300px', marginTop: '20px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="time" stroke="#94A3B8" />
                <YAxis stroke="#94A3B8" />
                <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: '8px' }} />
                <Line type="monotone" dataKey="cpu" stroke="#8B5CF6" strokeWidth={2} name="CPU Load" />
                <Line type="monotone" dataKey="ram" stroke="#F472B6" strokeWidth={2} name="RAM %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3><Terminal size={20}/> سجلات النظام المباشرة</h3>
          <div className="log-viewer">
            {logs.map((log, i) => (
              <div key={i} className={`log-entry ${log.level}`}>
                [{log.timestamp}] {log.level.toUpperCase()}: {log.message}
              </div>
            ))}
            {logs.length === 0 && <div style={{ color: 'var(--text-muted)' }}>لا توجد سجلات متاحة</div>}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h3>الوضع الحالي: {metrics?.mode || 'غير معروف'}</h3>
        <div className="controls">
          <button className="button success" onClick={() => setSystemMode('FULL')}>تعيين وضع FULL</button>
          <button className="button warning" onClick={() => setSystemMode('SILENT')}>تعيين وضع SILENT</button>
          <button className="button danger" onClick={() => setSystemMode('CRITICAL')}>تعيين وضع CRITICAL</button>
        </div>
      </div>

      <div className="card">
        <h3><RefreshCw size={20}/> مدير قائمة الانتظار</h3>
        <p>قيد الانتظار: {metrics?.queueSize || 0} | الطلبات النشطة: {metrics?.activeRequests || 0}</p>
        <button className="button" onClick={processQueue} style={{ maxWidth: '200px' }}>
          <RefreshCw size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }}/> معالجة قائمة الانتظار
        </button>
      </div>
    </div>
  );
}

function ServerSetup({ apiKey }) {
  const [status, setStatus] = useState(null);
  const [backendPort, setBackendPort] = useState('5000');
  const [frontendPort, setFrontendPort] = useState('5173');
  const [licenseKey, setLicenseKey] = useState('');
  const [licenseResult, setLicenseResult] = useState(null);
  const [networkIps, setNetworkIps] = useState('');
  const [networkResult, setNetworkResult] = useState(null);
  const [installLogs, setInstallLogs] = useState([]);
  const [installRunning, setInstallRunning] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/setup/status`, { headers: { 'x-admin-api-key': apiKey } })
      .then(r => r.json())
      .then(data => {
        setStatus(data);
        setBackendPort(data.ports.backend);
        setFrontendPort(data.ports.frontend);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const savePorts = async () => {
    await fetch(`${API_URL}/setup/port`, {
      method: 'POST',
      headers: { 'x-admin-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ backendPort, frontendPort })
    });
    alert('تم حفظ المنافذ. أعد تشغيل الخدمات لتفعيل التغييرات.');
  };

  const applyLicense = async () => {
    const res = await fetch(`${API_URL}/setup/license`, {
      method: 'POST',
      headers: { 'x-admin-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey })
    });
    const result = await res.json();
    setLicenseResult(result);
  };

  const configureNetwork = async () => {
    const ips = networkIps.split(',').map(s => s.trim()).filter(Boolean);
    if (ips.length === 0) {
      setNetworkResult({ error: 'أدخل عنوان IP واحد على الأقل' });
      return;
    }
    const res = await fetch(`${API_URL}/setup/network`, {
      method: 'POST',
      headers: { 'x-admin-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ips })
    });
    const result = await res.json();
    setNetworkResult(result);
  };

  const runInstall = async () => {
    setInstallLogs([]);
    setInstallRunning(true);
    const eventSource = new EventSource(`${API_URL}/setup/install/stream?token=${apiKey}`);
    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setInstallLogs(prev => [...prev, data]);
      if (data.type === 'done' || data.type === 'error') {
        eventSource.close();
        setInstallRunning(false);
      }
    };
    eventSource.onerror = () => {
      eventSource.close();
      setInstallRunning(false);
    };
  };

  const startServices = async () => {
    await fetch(`${API_URL}/setup/start`, {
      method: 'POST',
      headers: { 'x-admin-api-key': apiKey }
    });
    alert('جاري بدء الخدمات عبر PM2...');
  };

  const stopServices = async () => {
    await fetch(`${API_URL}/setup/stop`, {
      method: 'POST',
      headers: { 'x-admin-api-key': apiKey }
    });
    alert('تم إيقاف الخدمات.');
  };

  if (loading) return <div className="main-content"><p>جاري التحميل...</p></div>;

  return (
    <div className="main-content">
      <h1 style={{ marginTop: 0 }}><Settings size={28} style={{ verticalAlign: 'middle', marginRight: '12px', color: 'var(--primary)' }}/> إعدادات الخادم</h1>

      <div className="setup-grid">
        {/* Port Configuration */}
        <div className="card">
          <h3><Globe size={20}/> إعدادات المنافذ</h3>
          <div className="form-group">
            <label>منفذ الخادم الخلفي</label>
            <input className="input" type="number" value={backendPort} onChange={e => setBackendPort(e.target.value)} />
          </div>
          <div className="form-group">
            <label>منفذ الواجهة الأمامية</label>
            <input className="input" type="number" value={frontendPort} onChange={e => setFrontendPort(e.target.value)} />
          </div>
          <button className="button" onClick={savePorts}>حفظ المنافذ</button>
        </div>

        {/* License Settings */}
        <div className="card">
          <h3><Key size={20}/> الترخيص</h3>
          <div className="form-group">
            <label>مفتاح الترخيص</label>
            <textarea className="input textarea" rows={4} value={licenseKey} onChange={e => setLicenseKey(e.target.value)} placeholder="الصق JSON الترخيص المشفر..." />
          </div>
          <button className="button" onClick={applyLicense}>تطبيق الترخيص</button>
          {licenseResult && (
            <div className={`license-status ${licenseResult.valid ? 'valid' : 'invalid'}`}>
              {licenseResult.valid ? 'صالح' : 'غير صالح'}: {licenseResult.reason}
            </div>
          )}
          {status?.license?.valid && (
            <div className="license-status valid">
              الحالي: صالح (الحد الأقصى {status.license.maxLicenses} نسخ)
            </div>
          )}
        </div>

        {/* Network Broadcast */}
        <div className="card">
          <h3><Activity size={20}/> بث الشبكة</h3>
          <div className="form-group">
            <label>عناوين IP للخادم</label>
            <input className="input" type="text" value={networkIps} onChange={e => setNetworkIps(e.target.value)} placeholder="192.168.1.37,192.168.1.93" />
            <small style={{ color: 'var(--text-muted)' }}>عناوين IPv4 مفصولة بفواصل</small>
          </div>
          {status?.network && (
            <div className="network-info">
              <p style={{ margin: '8px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>الواجهات المتاحة:</p>
              {status.network.map((iface, i) => (
                <div key={i} className="iface-entry" onClick={() => setNetworkIps(prev => prev ? prev + ',' + iface.address : iface.address)}>
                  <code>{iface.name}</code>: {iface.address}
                </div>
              ))}
            </div>
          )}
          <button className="button" onClick={configureNetwork} style={{ marginTop: '12px' }}>تطبيق إعدادات الشبكة</button>
          {networkResult && (
            <div className={`license-status ${networkResult.error ? 'invalid' : 'valid'}`} style={{ marginTop: '8px' }}>
              {networkResult.error || `تم التكوين لـ: ${networkResult.ips.join(', ')}`}
            </div>
          )}
        </div>

        {/* Install & Services */}
        <div className="card">
          <h3><Plug size={20}/> التثبيت والخدمات</h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <button className="button" onClick={runInstall} disabled={installRunning}>
              <Download size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }}/>
              {installRunning ? 'جاري التثبيت...' : 'تثبيت التبعيات'}
            </button>
            <button className="button success" onClick={startServices}>
              <Play size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }}/> بدء الخدمات
            </button>
            <button className="button danger" onClick={stopServices}>
              <Square size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }}/> إيقاف الخدمات
            </button>
          </div>
          {installLogs.length > 0 && (
            <div className="log-viewer install-log">
              {installLogs.map((log, i) => (
                <div key={i} className={`log-entry ${log.type === 'error' ? 'error' : log.type === 'success' ? 'info' : ''}`}>
                  {log.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function App() {
  const [apiKey, setApiKey] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/mode`, { headers: { 'x-admin-api-key': apiKey } });
      if (res.ok) {
        setIsAuthenticated(true);
        setError('');
      } else {
        setError('مفتاح API غير صالح أو IP غير مسموح');
      }
    } catch (err) {
        setError('فشل الاتصال');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h1>بوابة المشرف</h1>
          <p style={{ color: 'var(--text-muted)' }}>دخول آمن للنظام</p>
          <form onSubmit={handleLogin}>
            <input type="password" className="input" placeholder="أدخل مفتاح API للمشرف" value={apiKey} onChange={e => setApiKey(e.target.value)} />
            <button className="button" type="submit">تسجيل الدخول</button>
            {error && <p style={{ color: 'var(--danger)', marginTop: '16px' }}>{error}</p>}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <div className="sidebar">
        <h2>لوحة المشرف</h2>
        <nav className="nav-tabs">
          <button className={`nav-tab ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>
            <ShieldAlert size={18}/> لوحة المعلومات
          </button>
          <button className={`nav-tab ${tab === 'setup' ? 'active' : ''}`} onClick={() => setTab('setup')}>
            <Settings size={18}/> إعدادات الخادم
          </button>
        </nav>
      </div>

      {tab === 'dashboard' && <Dashboard apiKey={apiKey} />}
      {tab === 'setup' && <ServerSetup apiKey={apiKey} />}
    </div>
  );
}

export default App;