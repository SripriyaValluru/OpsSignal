
import React from 'react';
import './App.css';

const equipment = [
  { id: 'PM-1042', name: 'Patient Monitor', department: 'ICU', score: 92, risk: 'Critical', issue: 'Overdue maintenance · 3 breakdowns' },
  { id: 'VC-2031', name: 'Ventilator', department: 'ICU', score: 76, risk: 'High', issue: 'Recurring breakdowns' },
  { id: 'XR-1008', name: 'X-Ray Machine', department: 'Radiology', score: 64, risk: 'High', issue: 'High downtime' },
  { id: 'IN-3012', name: 'Infusion Pump', department: 'Emergency', score: 48, risk: 'Moderate', issue: 'Preventive maintenance due' },
  { id: 'US-2014', name: 'Ultrasound', department: 'Cardiology', score: 22, risk: 'Low', issue: 'No immediate concerns' },
];

const riskColors = {
  Critical: '#DC2626',
  High: '#EA580C',
  Moderate: '#CA8A04',
  Low: '#16A34A',
};

function MetricCard({ label, value, note, color }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color }}>{value}</div>
      <div className="metric-note">{note}</div>
    </div>
  );
}

function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">O</div>
          <div>
            <strong>OpsSignal</strong>
            <span>Equipment Intelligence</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav>
          <div className="nav-item active">▦ Dashboard</div>
          <div className="nav-item">▣ Equipment</div>
          <div className="nav-item">◷ Maintenance</div>
          <div className="nav-item">⌁ Breakdown Insights</div>
          <div className="nav-item">✓ Jira Investigations</div>
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Demo environment
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / Overview</div>
            <h1>Equipment Reliability Dashboard</h1>
            <p>Monitor equipment health and identify maintenance priorities.</p>
          </div>
          <div className="period-tag">Demo data · December 2026</div>
        </header>

        <section className="metrics-grid">
          <MetricCard label="Total Equipment" value="186" note="Registered equipment" color="#172B4D" />
          <MetricCard label="Critical Attention" value="12" note="Requires immediate review" color="#DC2626" />
          <MetricCard label="Overdue Maintenance" value="23" note="Maintenance pending" color="#EA580C" />
          <MetricCard label="Downtime" value="142 hrs" note="Illustrative reporting period" color="#172B4D" />
        </section>

        <section className="content-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h2>Reliability Attention</h2>
                <p>Equipment grouped by attention score</p>
              </div>
              <span className="subtle-tag">Illustrative</span>
            </div>

            {[
              { label: 'Critical', count: 12, percent: 6.5 },
              { label: 'High', count: 28, percent: 15.1 },
              { label: 'Moderate', count: 54, percent: 29 },
              { label: 'Low', count: 92, percent: 49.4 },
            ].map((item) => (
              <div className="risk-row" key={item.label}>
                <div className="risk-info">
                  <span className="risk-dot" style={{ background: riskColors[item.label] }} />
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${item.percent}%`, background: riskColors[item.label] }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="panel insight-panel">
            <h2>Key Observation</h2>
            <div className="insight-number">12</div>
            <strong>Equipment need priority review</strong>
            <p>These equipment records have critical illustrative attention scores. Biomedical engineers should review the underlying evidence.</p>
            <span className="subtle-tag">Human review required</span>
          </div>
        </section>

        <section className="panel equipment-panel">
          <div className="panel-heading">
            <div>
              <h2>Equipment Requiring Attention</h2>
              <p>Prioritised using illustrative reliability scores</p>
            </div>
            <span className="subtle-tag">5 sample records</span>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Department</th>
                  <th>Attention Score</th>
                  <th>Category</th>
                  <th>Primary Evidence</th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.id}</strong>
                      <span className="equipment-name">{item.name}</span>
                    </td>
                    <td>{item.department}</td>
                    <td><strong>{item.score}/100</strong></td>
                    <td>
                      <span className="risk-badge" style={{
                        color: riskColors[item.risk],
                        background: `${riskColors[item.risk]}15`
                      }}>
                        {item.risk}
                      </span>
                    </td>
                    <td>{item.issue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="dashboard-footer">
          OpsSignal · Healthcare Equipment Reliability & Maintenance Intelligence
          <span>Scores are illustrative, not clinically validated predictions.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
