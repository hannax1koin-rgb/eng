import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Activity, Server, Database, Clock } from 'lucide-react';
import './index.css';

// In production, this would be the actual server URL
const SOCKET_URL = 'http://localhost:5000';

function App() {
  const [metrics, setMetrics] = useState(null);
  const [connected, setConnected] = useState(false);
  const [inputData, setInputData] = useState('');
  const [submitStatus, setSubmitStatus] = useState('');

  useEffect(() => {
    const socket = io(SOCKET_URL);

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
      setMetrics(null);
    });

    socket.on('metrics', (data) => {
      setMetrics(data);
    });

    return () => socket.disconnect();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputData) return;
    
    setSubmitStatus('Sending...');
    try {
      const res = await fetch(`${SOCKET_URL}/api/record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: inputData })
      });
      
      const data = await res.json();
      if (data.silentMode) {
        setSubmitStatus('Data queued for processing.');
      } else {
        setSubmitStatus('Data saved successfully!');
      }
      setInputData('');
    } catch (err) {
      setSubmitStatus('Failed to send data (System Offline).');
    }
    
    setTimeout(() => setSubmitStatus(''), 3000);
  };

  const getStatusColor = (mode) => {
    switch(mode) {
      case 'FULL': return 'full';
      case 'SILENT': return 'silent';
      case 'CRITICAL': return 'critical';
      default: return 'offline';
    }
  };

  if (!connected || !metrics) {
    return (
      <div className="loading">
        <div className="status-indicator offline"></div>
        Connecting to System...
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="header">
        <h1>Enterprise Portal</h1>
        <p>Internal Company System</p>
      </div>

      <div className="dashboard">
        <div className="card">
          <h2><Activity size={20} /> System Mode</h2>
          <div className="value" style={{ display: 'flex', alignItems: 'center', fontSize: '1.5rem' }}>
            <span className={`status-indicator ${getStatusColor(metrics.mode)}`}></span>
            {metrics.mode} MODE
          </div>
        </div>

        <div className="card">
          <h2><Server size={20} /> CPU Load (1m)</h2>
          <div className="value">{metrics.cpu ? metrics.cpu.toFixed(2) : '0.00'}</div>
        </div>

        <div className="card">
          <h2><Database size={20} /> Pending Queue</h2>
          <div className="value">{metrics.queueSize} items</div>
        </div>

        <div className="card">
          <h2><Clock size={20} /> Uptime</h2>
          <div className="value">{metrics.uptime}s</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px', width: '100%', maxWidth: '1000px' }}>
        <h2>Submit Data</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
          <input 
            type="text" 
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
            placeholder="Enter operation data..." 
            style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
          />
          <button type="submit" className="button" style={{ marginTop: 0 }}>Submit</button>
        </form>
        {submitStatus && <p style={{ color: 'var(--text-muted)', marginTop: '12px' }}>{submitStatus}</p>}
      </div>
    </div>
  );
}

export default App;
