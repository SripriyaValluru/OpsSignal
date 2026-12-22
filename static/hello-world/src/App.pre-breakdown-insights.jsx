
import React, { useMemo, useState } from 'react';
import './App.css';
import { evaluateEquipmentRisk } from './riskEngine';
import { equipmentSeed } from './equipmentData';
import { maintenanceSeed } from './maintenanceData';

// Calculate reliability scores dynamically for every equipment record.
const equipment = equipmentSeed.map((item) => {
  const evaluation = evaluateEquipmentRisk({
    nextPmDate: item.nextPM,
    breakdownCount: item.breakdowns,
    downtimeHours: item.downtime,
    repairDurationHours: item.repairDurationHours,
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

const equipmentById = new Map(equipment.map(item => [item.id, item]));
const maintenanceRecords = maintenanceSeed.map(record => ({
  ...record,
  equipment: equipmentById.get(record.equipmentId),
}));

const riskColors = {
  Critical: '#DC2626',
  High: '#EA580C',
  Moderate: '#CA8A04',
  Low: '#16A34A',
};

const dashboardMetrics = {
  total: equipment.length,
  critical: equipment.filter(item => item.risk === 'Critical').length,
  overdue: equipment.filter(item => {
    const nextPM = new Date(`${item.nextPM}T00:00:00Z`);
    return !Number.isNaN(nextPM.getTime()) && nextPM < new Date();
  }).length,
  downtime: equipment.reduce((total, item) => total + Number(item.downtime || 0), 0),
};

const reliabilityDistribution = ['Critical', 'High', 'Moderate', 'Low'].map(label => {
  const count = equipment.filter(item => item.risk === label).length;
  return {
    label,
    count,
    percent: dashboardMetrics.total ? (count / dashboardMetrics.total) * 100 : 0,
  };
});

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

function isMaintenanceOverdue(nextPM) {
  const dueDate = new Date(`${nextPM}T00:00:00Z`);
  return !Number.isNaN(dueDate.getTime()) && dueDate < new Date();
}

function getMaintenanceState(record, asOfDate = new Date()) {
  if (record.status === 'Completed') return 'Completed';

  const scheduledDate = new Date(`${record.scheduledDate}T00:00:00Z`);
  const today = Date.UTC(
    asOfDate.getUTCFullYear(),
    asOfDate.getUTCMonth(),
    asOfDate.getUTCDate()
  );

  return scheduledDate.getTime() < today ? 'Overdue' : 'Scheduled';
}

function formatMaintenanceDate(value) {
  if (!value) return '—';

  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function App() {
  const [page, setPage] = useState('Dashboard');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [risk, setRisk] = useState('All');
  const [sortOrder, setSortOrder] = useState('highest');
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [maintenanceSearch, setMaintenanceSearch] = useState('');
  const [maintenanceDepartment, setMaintenanceDepartment] = useState('All');
  const [maintenanceStatus, setMaintenanceStatus] = useState('All');
  const [maintenanceType, setMaintenanceType] = useState('All');

  const departments = [...new Set(equipment.map(item => item.department))];

  const filteredEquipment = useMemo(() => {
    return equipment
      .filter(item => {
        const query = search.toLowerCase();
        const matchesSearch =
          item.id.toLowerCase().includes(query) ||
          item.name.toLowerCase().includes(query) ||
          item.manufacturer.toLowerCase().includes(query) ||
          item.hospital.toLowerCase().includes(query) ||
          item.serialNumber.toLowerCase().includes(query);

        return matchesSearch &&
          (department === 'All' || item.department === department) &&
          (risk === 'All' || item.risk === risk);
      })
      .sort((a, b) => sortOrder === 'highest'
        ? b.score - a.score
        : a.score - b.score);
  }, [search, department, risk, sortOrder]);

  const filteredMaintenance = useMemo(() => {
    const query = maintenanceSearch.trim().toLowerCase();
    const statusOrder = { Overdue: 0, Scheduled: 1, Completed: 2 };

    return maintenanceRecords
      .filter(record => {
        const recordStatus = getMaintenanceState(record);
        const equipmentItem = record.equipment;
        const matchesSearch = !query ||
          record.maintenanceId.toLowerCase().includes(query) ||
          record.equipmentId.toLowerCase().includes(query) ||
          equipmentItem.name.toLowerCase().includes(query) ||
          record.hospital.toLowerCase().includes(query);

        return matchesSearch &&
          (maintenanceDepartment === 'All' || equipmentItem.department === maintenanceDepartment) &&
          (maintenanceStatus === 'All' || recordStatus === maintenanceStatus) &&
          (maintenanceType === 'All' || record.maintenanceType === maintenanceType);
      })
      .sort((a, b) => {
        const statusDifference =
          statusOrder[getMaintenanceState(a)] - statusOrder[getMaintenanceState(b)];
        return statusDifference || a.scheduledDate.localeCompare(b.scheduledDate);
      });
  }, [maintenanceSearch, maintenanceDepartment, maintenanceStatus, maintenanceType]);

  const maintenanceSummary = {
    total: maintenanceRecords.length,
    overdue: maintenanceRecords.filter(record => getMaintenanceState(record) === 'Overdue').length,
    upcoming: maintenanceRecords.filter(record => getMaintenanceState(record) === 'Scheduled').length,
    completed: maintenanceRecords.filter(record => getMaintenanceState(record) === 'Completed').length,
  };

  const openEquipment = (item) => {
    setSelectedEquipment(item);
  };

  const viewEquipmentFromMaintenance = (item) => {
    setSearch('');
    setDepartment('All');
    setRisk('All');
    setSortOrder('highest');
    setPage('Equipment');
    openEquipment(item);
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
              <MetricCard label="Total Equipment" value={dashboardMetrics.total} note="Registered equipment" color="#172B4D" />
              <MetricCard label="Critical Attention" value={dashboardMetrics.critical} note="Requires immediate review" color="#DC2626" />
              <MetricCard label="Overdue Maintenance" value={dashboardMetrics.overdue} note="Maintenance pending" color="#EA580C" />
              <MetricCard label="Downtime" value={`${dashboardMetrics.downtime} hrs`} note="Recorded breakdown downtime" color="#172B4D" />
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

                {reliabilityDistribution.map(item => (
                  <div className="risk-row" key={item.label}>
                    <div className="risk-info">
                      <span className="risk-dot" style={{ background: riskColors[item.label] }} />
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{
                      width: `${item.percent.toFixed(1)}%`,
                        background: riskColors[item.label]
                      }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="panel insight-panel">
                <h2>Key Observation</h2>
                <div className="insight-number">{dashboardMetrics.critical}</div>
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
                    {[...equipment]
                      .sort((a, b) => b.score - a.score)
                      .slice(0, 5)
                      .map(item => (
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
                  placeholder="Search ID, name, manufacturer, hospital or serial..."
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
                  <div><span>Hospital / Facility</span><strong>{selectedEquipment.hospital}</strong></div>
                  <div><span>Serial number</span><strong>{selectedEquipment.serialNumber}</strong></div>
                  <div><span>Department</span><strong>{selectedEquipment.department}</strong></div>
                  <div><span>Equipment type</span><strong>{selectedEquipment.type}</strong></div>
                  <div><span>Criticality</span><strong>{selectedEquipment.criticality}</strong></div>
                  <div><span>Backup availability</span><strong>{selectedEquipment.backup ? 'Available' : 'Unavailable'}</strong></div>
                  <div><span>Working status</span><strong>{selectedEquipment.status}</strong></div>
                  <div><span>Installation date</span><strong>{selectedEquipment.installationDate}</strong></div>
                  <div><span>Last preventive maintenance</span><strong>{selectedEquipment.lastPM}</strong></div>
                  <div>
                    <span>Next maintenance due</span>
                    <strong className={isMaintenanceOverdue(selectedEquipment.nextPM) ? 'overdue-value' : ''}>
                      {selectedEquipment.nextPM}
                    </strong>
                    {isMaintenanceOverdue(selectedEquipment.nextPM) && (
                      <small className="overdue-label">Overdue</small>
                    )}
                  </div>
                  <div><span>Recorded breakdowns</span><strong>{selectedEquipment.breakdowns}</strong></div>
                  <div><span>Recorded downtime</span><strong>{selectedEquipment.downtime} hours</strong></div>
                  <div><span>Average repair duration</span><strong>{selectedEquipment.repairDurationHours} hours</strong></div>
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
                <div className="data-provenance">
                  <strong>Data provenance</strong>
                  <span>{selectedEquipment.dataProvenance}</span>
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

        {page === 'Maintenance' && (
          <>
            <header className="topbar">
              <div>
                <div className="breadcrumb">Workspace / Maintenance</div>
                <h1>Maintenance Schedule</h1>
                <p>Review upcoming, overdue and completed equipment maintenance.</p>
              </div>
              <div className="period-tag">Synthetic demo records</div>
            </header>

            <section className="metrics-grid maintenance-metrics">
              <MetricCard label="Maintenance Records" value={maintenanceSummary.total} note="Across all equipment" color="#172B4D" />
              <MetricCard label="Overdue" value={maintenanceSummary.overdue} note="Scheduled date has passed" color="#DC2626" />
              <MetricCard label="Upcoming" value={maintenanceSummary.upcoming} note="Due today or later" color="#EA580C" />
              <MetricCard label="Completed" value={maintenanceSummary.completed} note="Completion recorded" color="#168B8C" />
            </section>

            <section className="panel equipment-panel maintenance-panel">
              <div className="panel-heading">
                <div>
                  <h2>Maintenance Records</h2>
                  <p>{filteredMaintenance.length} of {maintenanceSummary.total} records</p>
                </div>
                <span className="subtle-tag">Read-only demo data</span>
              </div>

              <div className="equipment-filters">
                <input
                  type="search"
                  placeholder="Search ID, equipment or hospital..."
                  value={maintenanceSearch}
                  onChange={event => setMaintenanceSearch(event.target.value)}
                />

                <select
                  value={maintenanceDepartment}
                  onChange={event => setMaintenanceDepartment(event.target.value)}
                  aria-label="Filter by department"
                >
                  <option value="All">All departments</option>
                  {departments.map(value => <option key={value} value={value}>{value}</option>)}
                </select>

                <select
                  value={maintenanceStatus}
                  onChange={event => setMaintenanceStatus(event.target.value)}
                  aria-label="Filter by maintenance status"
                >
                  <option value="All">All statuses</option>
                  {['Overdue', 'Scheduled', 'Completed'].map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>

                <select
                  value={maintenanceType}
                  onChange={event => setMaintenanceType(event.target.value)}
                  aria-label="Filter by maintenance type"
                >
                  <option value="All">All types</option>
                  {['Preventive maintenance', 'Corrective maintenance'].map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Record</th>
                      <th>Equipment</th>
                      <th>Type</th>
                      <th>Scheduled date</th>
                      <th>Technician team</th>
                      <th>Status</th>
                      <th>Equipment details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMaintenance.map(record => {
                      const recordStatus = getMaintenanceState(record);
                      return (
                        <tr key={record.maintenanceId}>
                          <td><strong>{record.maintenanceId}</strong></td>
                          <td>
                            <strong>{record.equipment.name}</strong>
                            <span className="equipment-name">
                              {record.equipmentId} · {record.equipment.department} · {record.hospital}
                            </span>
                          </td>
                          <td>{record.maintenanceType}</td>
                          <td>{formatMaintenanceDate(record.scheduledDate)}</td>
                          <td>{record.technicianTeam}</td>
                          <td>
                            <span className={`maintenance-status maintenance-status-${recordStatus.toLowerCase()}`}>
                              {recordStatus}
                            </span>
                          </td>
                          <td>
                            <button
                              className="text-button"
                              onClick={() => viewEquipmentFromMaintenance(record.equipment)}
                            >
                              View equipment
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredMaintenance.length === 0 && (
                      <tr>
                        <td colSpan="7" className="empty-state">No maintenance records match these filters.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="maintenance-disclaimer">
                All maintenance records are synthetic demonstration data. Overdue status is derived from the scheduled date and current date.
              </p>
            </section>
          </>
        )}

        {page !== 'Dashboard' && page !== 'Equipment' && page !== 'Maintenance' && (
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
