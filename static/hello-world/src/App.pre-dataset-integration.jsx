
import React, { useMemo, useState } from 'react';
import './App.css';
import { evaluateEquipmentRisk } from './riskEngine';

const equipmentSeed = [
  { id: 'PM-1042', name: 'Patient Monitor', type: 'Patient Monitoring', department: 'ICU', manufacturer: 'Philips', model: 'IntelliVue MX450', criticality: 'Critical', backup: false, lastPM: '2026-09-12', nextPM: '2026-12-12', score: 92, risk: 'Critical', breakdowns: 3, downtime: 19 },
  { id: 'VC-2031', name: 'Ventilator', type: 'Respiratory', department: 'ICU', manufacturer: 'Dräger', model: 'Evita V600', criticality: 'Critical', backup: true, lastPM: '2026-10-10', nextPM: '2027-01-10', score: 76, risk: 'High', breakdowns: 3, downtime: 14 },
  { id: 'XR-1008', name: 'X-Ray Machine', type: 'Imaging', department: 'Radiology', manufacturer: 'Siemens', model: 'Multix Impact', criticality: 'High', backup: false, lastPM: '2026-08-20', nextPM: '2026-11-20', score: 64, risk: 'High', breakdowns: 2, downtime: 16 },
  { id: 'IN-3012', name: 'Infusion Pump', type: 'Infusion', department: 'Emergency', manufacturer: 'B. Braun', model: 'Infusomat Space', criticality: 'High', backup: true, lastPM: '2026-10-15', nextPM: '2027-01-15', score: 48, risk: 'Moderate', breakdowns: 1, downtime: 5 },
  { id: 'US-2014', name: 'Ultrasound', type: 'Imaging', department: 'Cardiology', manufacturer: 'GE Healthcare', model: 'LOGIQ P9', criticality: 'Medium', backup: true, lastPM: '2026-11-01', nextPM: '2027-02-01', score: 22, risk: 'Low', breakdowns: 0, downtime: 0 },
  { id: 'EC-4010', name: 'ECG Machine', type: 'Diagnostic', department: 'Emergency', manufacturer: 'GE Healthcare', model: 'MAC 2000', criticality: 'Medium', backup: true, lastPM: '2026-10-22', nextPM: '2027-01-22', score: 35, risk: 'Moderate', breakdowns: 1, downtime: 3 },
  { id: 'AN-5011', name: 'Anaesthesia Workstation', type: 'Anaesthesia', department: 'Operating Theatre', manufacturer: 'Dräger', model: 'Fabius Plus', criticality: 'Critical', backup: false, lastPM: '2026-07-15', nextPM: '2026-10-15', score: 83, risk: 'Critical', breakdowns: 2, downtime: 12 },
  { id: 'CT-6015', name: 'CT Scanner', type: 'Imaging', department: 'Radiology', manufacturer: 'Siemens', model: 'SOMATOM go', criticality: 'High', backup: true, lastPM: '2026-11-10', nextPM: '2027-02-10', score: 18, risk: 'Low', breakdowns: 0, downtime: 0 },
  { id: 'DF-7012', name: 'Defibrillator', type: 'Emergency', department: 'ICU', manufacturer: 'Zoll', model: 'R Series', criticality: 'Critical', backup: true, lastPM: '2026-09-20', nextPM: '2026-12-20', score: 57, risk: 'Moderate', breakdowns: 1, downtime: 4 },
  { id: 'LB-8010', name: 'Blood Gas Analyser', type: 'Laboratory', department: 'Laboratory', manufacturer: 'Radiometer', model: 'ABL90 FLEX', criticality: 'High', backup: false, lastPM: '2026-08-05', nextPM: '2026-11-05', score: 68, risk: 'High', breakdowns: 2, downtime: 9 },
];

// Calculate reliability scores dynamically for every equipment record.
const equipment = equipmentSeed.map((item) => {
  const evaluation = evaluateEquipmentRisk({
    nextPmDate: item.nextPM,
    breakdownCount: item.breakdowns,
    downtimeHours: item.downtime,
    repairDurationHours: 0,
    criticality: item.criticality,
    hasBackup: item.backup,
  });

  return {
    ...item,
    score: evaluation.score,
    risk: evaluation.category,
    riskEvaluation: evaluation,
  };
});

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

function RiskBadge({ risk }) {
  return (
    <span className="risk-badge" style={{
      color: riskColors[risk],
      background: `${riskColors[risk]}15`
    }}>
      {risk}
    </span>
  );
}

function App() {
  const [page, setPage] = useState('Dashboard');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [risk, setRisk] = useState('All');
  const [sortOrder, setSortOrder] = useState('highest');
  const [selectedEquipment, setSelectedEquipment] = useState(null);

  const departments = [...new Set(equipment.map(item => item.department))];

  const filteredEquipment = useMemo(() => {
    return equipment
      .filter(item => {
        const query = search.toLowerCase();
        const matchesSearch =
          item.id.toLowerCase().includes(query) ||
          item.name.toLowerCase().includes(query) ||
          item.manufacturer.toLowerCase().includes(query);

        return matchesSearch &&
          (department === 'All' || item.department === department) &&
          (risk === 'All' || item.risk === risk);
      })
      .sort((a, b) => sortOrder === 'highest'
        ? b.score - a.score
        : a.score - b.score);
  }, [search, department, risk, sortOrder]);

  const openEquipment = (item) => {
    setSelectedEquipment(item);
  };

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
          {['Dashboard', 'Equipment', 'Maintenance', 'Breakdown Insights', 'Jira Investigations'].map(item => (
            <button
              key={item}
              className={`nav-item ${page === item ? 'active' : ''}`}
              onClick={() => {
                setPage(item);
                setSelectedEquipment(null);
              }}
            >
              {item === 'Dashboard' ? '▦' :
                item === 'Equipment' ? '▣' :
                item === 'Maintenance' ? '◷' :
                item === 'Breakdown Insights' ? '⌁' : '✓'}
              {' '}{item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Demo environment
        </div>
      </aside>

      <main className="main-content">
        {page === 'Dashboard' && (
          <>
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
                ].map(item => (
                  <div className="risk-row" key={item.label}>
                    <div className="risk-info">
                      <span className="risk-dot" style={{ background: riskColors[item.label] }} />
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{
                        width: `${item.percent}%`,
                        background: riskColors[item.label]
                      }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="panel insight-panel">
                <h2>Key Observation</h2>
                <div className="insight-number">12</div>
                <strong>Equipment requiring priority review</strong>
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
                <button className="text-button" onClick={() => setPage('Equipment')}>
                  View all equipment →
                </button>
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
                    {equipment.slice(0, 5).map(item => (
                      <tr key={item.id} onClick={() => {
                        setPage('Equipment');
                        openEquipment(item);
                      }}>
                        <td><strong>{item.id}</strong><span className="equipment-name">{item.name}</span></td>
                        <td>{item.department}</td>
                        <td><strong>{item.score}/100</strong></td>
                        <td><RiskBadge risk={item.risk} /></td>
                        <td>{item.breakdowns} breakdown(s), {item.downtime}h downtime</td>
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
          </>
        )}

        {page === 'Equipment' && (
          <>
            <header className="topbar">
              <div>
                <div className="breadcrumb">Workspace / Equipment</div>
                <h1>Equipment Explorer</h1>
                <p>Search, filter and review registered healthcare equipment.</p>
              </div>
              <div className="period-tag">Synthetic demo dataset</div>
            </header>

            <section className="metrics-grid equipment-metrics">
              <MetricCard label="Equipment Records" value={equipment.length} note="Sample inventory" color="#172B4D" />
              <MetricCard label="Critical" value={equipment.filter(x => x.risk === 'Critical').length} note="Priority review" color="#DC2626" />
              <MetricCard label="High Attention" value={equipment.filter(x => x.risk === 'High').length} note="Needs assessment" color="#EA580C" />
              <MetricCard label="With No Backup" value={equipment.filter(x => !x.backup).length} note="Backup unavailable" color="#172B4D" />
            </section>

            <section className="panel equipment-panel">
              <div className="panel-heading">
                <div>
                  <h2>Equipment Inventory</h2>
                  <p>{filteredEquipment.length} of {equipment.length} sample records</p>
                </div>
                <span className="subtle-tag">Demo data</span>
              </div>

              <div className="equipment-filters">
                <input
                  type="search"
                  placeholder="Search ID, equipment or manufacturer..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <select value={department} onChange={e => setDepartment(e.target.value)}>
                  <option value="All">All departments</option>
                  {departments.map(value => <option key={value} value={value}>{value}</option>)}
                </select>

                <select value={risk} onChange={e => setRisk(e.target.value)}>
                  <option value="All">All attention levels</option>
                  {['Critical', 'High', 'Moderate', 'Low'].map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>

                <select value={sortOrder} onChange={e => setSortOrder(e.target.value)}>
                  <option value="highest">Highest score first</option>
                  <option value="lowest">Lowest score first</option>
                </select>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Equipment</th>
                      <th>Department</th>
                      <th>Criticality</th>
                      <th>Backup</th>
                      <th>Attention Score</th>
                      <th>Category</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEquipment.map(item => (
                      <tr key={item.id} className="clickable-row" onClick={() => openEquipment(item)}>
                        <td><strong>{item.id}</strong><span className="equipment-name">{item.name}</span></td>
                        <td>{item.department}</td>
                        <td>{item.criticality}</td>
                        <td>{item.backup ? 'Available' : 'Unavailable'}</td>
                        <td><strong>{item.score}/100</strong></td>
                        <td><RiskBadge risk={item.risk} /></td>
                      </tr>
                    ))}
                    {filteredEquipment.length === 0 && (
                      <tr><td colSpan="6" className="empty-state">No equipment matches these filters.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {selectedEquipment && (
              <>
              <div
                className="detail-backdrop"
                onClick={() => setSelectedEquipment(null)}
              />
              <section className="panel detail-panel detail-drawer">
                <div className="panel-heading">
                  <div>
                    <div className="breadcrumb">Equipment details</div>
                    <h2>{selectedEquipment.name} · {selectedEquipment.id}</h2>
                    <p>{selectedEquipment.manufacturer} · {selectedEquipment.model}</p>
                  </div>
                  <button className="close-button" onClick={() => setSelectedEquipment(null)}>Close ✕</button>
                </div>

                <div className="detail-grid">
                  <div><span>Department</span><strong>{selectedEquipment.department}</strong></div>
                  <div><span>Equipment type</span><strong>{selectedEquipment.type}</strong></div>
                  <div><span>Criticality</span><strong>{selectedEquipment.criticality}</strong></div>
                  <div><span>Backup availability</span><strong>{selectedEquipment.backup ? 'Available' : 'Unavailable'}</strong></div>
                  <div><span>Last preventive maintenance</span><strong>{selectedEquipment.lastPM}</strong></div>
                  <div><span>Next maintenance due</span><strong>{selectedEquipment.nextPM}</strong></div>
                  <div><span>Recorded breakdowns</span><strong>{selectedEquipment.breakdowns}</strong></div>
                  <div><span>Recorded downtime</span><strong>{selectedEquipment.downtime} hours</strong></div>
                </div>

                <div className="detail-score">
                  <div>
                    <span>Illustrative attention score</span>
                    <strong>{selectedEquipment.score}/100</strong>
                  </div>
                  <RiskBadge risk={selectedEquipment.risk} />
                </div>
                <div className="risk-evidence">
                  <h3>Why this equipment needs attention</h3>
                  <p className="evidence-subtitle">
                    Score breakdown · Ruleset v{selectedEquipment.riskEvaluation.rulesetVersion}
                  </p>

                  {selectedEquipment.riskEvaluation.factors.map((factor) => (
                    <div className="evidence-row" key={factor.name}>
                      <div className="evidence-heading">
                        <strong>{factor.name}</strong>
                        <span>{factor.points}/{factor.maxPoints} points</span>
                      </div>

                      <div className="evidence-bar">
                        <div
                          className="evidence-fill"
                          style={{
                            width: `${(factor.points / factor.maxPoints) * 100}%`,
                          }}
                        />
                      </div>

                      <p>{factor.evidence}</p>
                    </div>
                  ))}
                </div>
                <p className="detail-disclaimer">
                  Demo record only. This score is illustrative and is not a validated prediction or clinical safety assessment.
                  A biomedical engineer must review the underlying maintenance evidence.
                </p>
              </section>
              </>
            )}
          </>
        )}

        {page !== 'Dashboard' && page !== 'Equipment' && (
          <section className="panel coming-soon">
            <div className="breadcrumb">Workspace / {page}</div>
            <h1>{page}</h1>
            <p>This section is planned for a later implementation phase.</p>
            <span className="subtle-tag">Coming in the next phase</span>
            <p><button className="text-button" onClick={() => setPage('Dashboard')}>← Back to Dashboard</button></p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
