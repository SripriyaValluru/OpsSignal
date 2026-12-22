
import React, { useMemo, useState } from 'react';
import { requestJira, router } from '@forge/bridge';
import './App.css';
import { evaluateEquipmentRisk } from './riskEngine';
import { equipmentSeed } from './equipmentData';
import { maintenanceSeed } from './maintenanceData';
import { breakdownSeed } from './breakdownData';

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
const breakdownEvents = breakdownSeed.map(event => ({
  ...event,
  equipment: equipmentById.get(event.equipmentId),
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

function summarizeBreakdowns(events, getLabel) {
  const summaries = new Map();

  events.forEach(event => {
    const label = getLabel(event);
    const summary = summaries.get(label) || { label, count: 0, downtime: 0 };
    summary.count += 1;
    summary.downtime += Number(event.downtimeHours);
    summaries.set(label, summary);
  });

  return [...summaries.values()];
}

function formatMonth(value) {
  return new Date(`${value}-01T00:00:00Z`).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function BreakdownSummaryPanel({ title, description, items, formatLabel = value => value }) {
  const maxCount = Math.max(1, ...items.map(item => item.count));

  return (
    <section className="panel breakdown-summary-panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {items.length > 0 ? items.map(item => (
        <div className="breakdown-summary-row" key={item.label}>
          <div className="breakdown-summary-heading">
            <span>{formatLabel(item.label)}</span>
            <strong>{item.count} · {item.downtime}h</strong>
          </div>
          <div
            className="breakdown-summary-track"
            role="progressbar"
            aria-label={`${formatLabel(item.label)} breakdowns`}
            aria-valuemin="0"
            aria-valuemax={maxCount}
            aria-valuenow={item.count}
          >
            <div
              className="breakdown-summary-fill"
              style={{ width: `${(item.count / maxCount) * 100}%` }}
            />
          </div>
        </div>
      )) : (
        <p className="empty-state">No events match these filters.</p>
      )}
    </section>
  );
}

function createOpsSignalLabel(equipmentId) {
  return `opssignal-equipment-${equipmentId.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`;
}

function createDescriptionDocument(equipment) {
  const evidence = [
    `Equipment: ${equipment.id} - ${equipment.name}`,
    `Facility: ${equipment.hospital}`,
    `Department: ${equipment.department}`,
    `Manufacturer / Model: ${equipment.manufacturer} / ${equipment.model}`,
    `Serial number: ${equipment.serialNumber}`,
    `Attention score: ${equipment.score}/100 (${equipment.risk})`,
    `Recorded breakdowns: ${equipment.breakdowns}`,
    `Recorded downtime: ${equipment.downtime} hours`,
    `Average repair duration: ${equipment.repairDurationHours} hours`,
    `Next preventive maintenance: ${equipment.nextPM}`,
  ];

  return {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'OpsSignal reliability investigation' }],
      },
      ...evidence.map(text => ({
        type: 'paragraph',
        content: [{ type: 'text', text }],
      })),
      {
        type: 'paragraph',
        content: [{
          type: 'text',
          text: 'This investigation is based on synthetic demonstration data and an illustrative reliability score, not a clinically validated assessment.',
        }],
      },
    ],
  };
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
  const [breakdownSearch, setBreakdownSearch] = useState('');
  const [breakdownDepartment, setBreakdownDepartment] = useState('All');
  const [breakdownSeverity, setBreakdownSeverity] = useState('All');
  const [breakdownCategory, setBreakdownCategory] = useState('All');
  const [investigations, setInvestigations] = useState([]);
  const [investigationsLoading, setInvestigationsLoading] = useState(false);
  const [investigationError, setInvestigationError] = useState('');
  const [investigationSearch, setInvestigationSearch] = useState('');
  const [investigationStatus, setInvestigationStatus] = useState('All');
  const [jiraHost, setJiraHost] = useState('ops-signal.atlassian.net');
  const [creatingEquipmentId, setCreatingEquipmentId] = useState('');
  const [agentMessages, setAgentMessages] = useState([
    { role: 'agent', text: 'Hi! Ask me about equipment risk, critical devices, or downtime.' },
  ]);
  const [agentInput, setAgentInput] = useState('');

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

  const filteredBreakdowns = useMemo(() => {
    const query = breakdownSearch.trim().toLowerCase();

    return breakdownEvents
      .filter(event => {
        const equipmentItem = event.equipment;
        const matchesSearch = !query ||
          event.breakdownId.toLowerCase().includes(query) ||
          event.equipmentId.toLowerCase().includes(query) ||
          equipmentItem.name.toLowerCase().includes(query) ||
          event.hospital.toLowerCase().includes(query);

        return matchesSearch &&
          (breakdownDepartment === 'All' || equipmentItem.department === breakdownDepartment) &&
          (breakdownSeverity === 'All' || event.severity === breakdownSeverity) &&
          (breakdownCategory === 'All' || event.failureCategory === breakdownCategory);
      })
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  }, [breakdownSearch, breakdownDepartment, breakdownSeverity, breakdownCategory]);

  const breakdownSummary = {
    events: filteredBreakdowns.length,
    downtime: filteredBreakdowns.reduce((total, event) => total + Number(event.downtimeHours), 0),
    highSeverity: filteredBreakdowns.filter(event => event.severity === 'High').length,
    affectedEquipment: new Set(filteredBreakdowns.map(event => event.equipmentId)).size,
  };

  const breakdownByMonth = summarizeBreakdowns(
    filteredBreakdowns,
    event => event.eventDate.slice(0, 7)
  ).sort((a, b) => a.label.localeCompare(b.label));
  const breakdownByCategory = summarizeBreakdowns(
    filteredBreakdowns,
    event => event.failureCategory
  ).sort((a, b) => b.count - a.count);
  const breakdownByDepartment = summarizeBreakdowns(
    filteredBreakdowns,
    event => event.equipment.department
  ).sort((a, b) => b.count - a.count);
  const breakdownCategories = [...new Set(breakdownEvents.map(event => event.failureCategory))].sort();

  const loadInvestigations = async () => {
    setInvestigationsLoading(true);
    setInvestigationError('');

    try {
      const response = await requestJira('/rest/api/3/search/jql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jql: 'project = OM AND labels = opssignal ORDER BY updated DESC',
          fields: ['summary', 'status', 'labels', 'updated', 'description'],
          maxResults: 100,
        }),
      });

      if (!response.ok) {
        throw new Error(`Jira search failed (${response.status})`);
      }

      const result = await response.json();
      setInvestigations(result.issues || []);
    } catch (error) {
      setInvestigationError(error.message || 'Unable to load Jira investigations.');
    } finally {
      setInvestigationsLoading(false);
    }
  };

  const answerAgentQuestion = (question) => {
    const q = question.toLowerCase();
    if (q.includes('critical')) {
      const critical = equipment.filter(e => e.risk === 'Critical');
      return `Critical equipment (${critical.length}): ${critical.map(e => `${e.id} ${e.name} (score ${e.score})`).join(', ')}. Scores are illustrative.`;
    }
    if (q.includes('highest') || q.includes('top') || q.includes('risk')) {
      const top = [...equipment].sort((a, b) => b.score - a.score).slice(0, 3);
      return `Highest risk: ${top.map(e => `${e.id} ${e.name} — ${e.risk} (${e.score})`).join('; ')}.`;
    }
    const idMatch = q.match(/eq-\d+/i);
    if (idMatch) {
      const item = equipment.find(e => e.id.toLowerCase() === idMatch[0].toUpperCase());
      if (item) return `${item.id} ${item.name}: ${item.risk} (score ${item.score}), ${item.department}, ${item.breakdowns} breakdowns, ${item.downtime}h downtime.`;
    }
    if (q.includes('downtime')) {
      const total = equipment.reduce((s, e) => s + e.downtime, 0);
      return `Total recorded downtime: ${total} hours across ${equipment.length} devices.`;
    }
    return 'Try asking: "which equipment is critical?", "highest risk?", "tell me about EQ-101", or "total downtime?".';
  };

  const sendAgentMessage = () => {
    const text = agentInput.trim();
    if (!text) return;
    const answer = answerAgentQuestion(text);
    setAgentMessages(prev => [...prev, { role: 'user', text }, { role: 'agent', text: answer }]);
    setAgentInput('');
  };

  const createInvestigation = async (item) => {
    setCreatingEquipmentId(item.id);
    setInvestigationError('');

    try {
      const equipmentLabel = createOpsSignalLabel(item.id);
      const searchResponse = await requestJira('/rest/api/3/search/jql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jql: `project = OM AND labels = "${equipmentLabel}"`,
          fields: ['summary', 'status', 'labels', 'updated'],
          maxResults: 10,
        }),
      });

      if (!searchResponse.ok) {
        throw new Error(`Could not check existing investigations (${searchResponse.status})`);
      }

      const existing = await searchResponse.json();
      if ((existing.issues || []).length > 0) {
        setInvestigations(existing.issues);
        setPage('Jira Investigations');
        return;
      }

      const createResponse = await requestJira('/rest/api/3/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            project: { key: 'OM' },
            issuetype: { name: 'Task' },
            summary: `OpsSignal investigation: ${item.name} (${item.id})`,
            description: createDescriptionDocument(item),
            labels: ['opssignal', equipmentLabel],
          },
        }),
      });

      if (!createResponse.ok) {
        const errorBody = await createResponse.json().catch(() => ({}));
        const details = errorBody.errorMessages?.join(' ') ||
          Object.values(errorBody.errors || {}).join(' ');
        throw new Error(details || `Jira issue creation failed (${createResponse.status})`);
      }

      await createResponse.json();
      await loadInvestigations();
      setPage('Jira Investigations');
    } catch (error) {
      setInvestigationError(error.message || 'Unable to create Jira investigation.');
    } finally {
      setCreatingEquipmentId('');
    }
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

  const viewEquipmentFromBreakdown = (item) => {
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
          {['Dashboard', 'Equipment', 'Maintenance', 'Breakdown Insights', 'Jira Investigations', 'Ask Agent'].map(item => (
            <button
              key={item}
              className={`nav-item ${page === item ? 'active' : ''}`}
              onClick={() => {
                setPage(item);
                setSelectedEquipment(null);
                if (item === 'Jira Investigations') {
                  loadInvestigations();
                }
              }}
            >
{item === 'Dashboard' ? '▦' :
                item === 'Equipment' ? '▣' :
                item === 'Maintenance' ? '◷' :
                item === 'Breakdown Insights' ? '⌁' :
                item === 'Jira Investigations' ? '✓' : '💬'}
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
                <button
                  className="investigation-button"
                  type="button"
                  disabled={creatingEquipmentId === selectedEquipment.id}
                  onClick={() => createInvestigation(selectedEquipment)}
                >
                  {creatingEquipmentId === selectedEquipment.id
                    ? 'Checking investigation…'
                    : 'Create Jira investigation'}
                </button>
                {investigationError && (
                  <p className="investigation-error">{investigationError}</p>
                )}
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

        {page === 'Breakdown Insights' && (
          <>
            <header className="topbar">
              <div>
                <div className="breadcrumb">Workspace / Breakdown Insights</div>
                <h1>Breakdown Insights</h1>
                <p>Explore breakdown patterns, downtime and affected equipment.</p>
              </div>
              <div className="period-tag">Synthetic demo events</div>
            </header>

            <section className="metrics-grid breakdown-metrics">
              <MetricCard label="Breakdown Events" value={breakdownSummary.events} note="Events in current view" color="#172B4D" />
              <MetricCard label="Recorded Downtime" value={`${breakdownSummary.downtime} hrs`} note="Across visible events" color="#EA580C" />
              <MetricCard label="High Severity" value={breakdownSummary.highSeverity} note="Events in current view" color="#DC2626" />
              <MetricCard label="Equipment Affected" value={breakdownSummary.affectedEquipment} note="Unique equipment items" color="#168B8C" />
            </section>

            <section className="panel equipment-panel breakdown-filter-panel">
              <div className="panel-heading">
                <div>
                  <h2>Filter breakdown events</h2>
                  <p>{filteredBreakdowns.length} of {breakdownEvents.length} synthetic events</p>
                </div>
                <span className="subtle-tag">Read-only demo data</span>
              </div>

              <div className="equipment-filters">
                <input
                  type="search"
                  placeholder="Search event, equipment or hospital..."
                  value={breakdownSearch}
                  onChange={event => setBreakdownSearch(event.target.value)}
                />
                <select
                  value={breakdownDepartment}
                  onChange={event => setBreakdownDepartment(event.target.value)}
                  aria-label="Filter by department"
                >
                  <option value="All">All departments</option>
                  {departments.map(value => <option key={value} value={value}>{value}</option>)}
                </select>
                <select
                  value={breakdownSeverity}
                  onChange={event => setBreakdownSeverity(event.target.value)}
                  aria-label="Filter by severity"
                >
                  <option value="All">All severities</option>
                  {[...new Set(breakdownEvents.map(event => event.severity))].sort().map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <select
                  value={breakdownCategory}
                  onChange={event => setBreakdownCategory(event.target.value)}
                  aria-label="Filter by failure category"
                >
                  <option value="All">All failure categories</option>
                  {breakdownCategories.map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>
            </section>

            <section className="breakdown-summary-grid">
              <BreakdownSummaryPanel
                title="Events over time"
                description="Monthly breakdown count · downtime hours"
                items={breakdownByMonth}
                formatLabel={formatMonth}
              />
              <BreakdownSummaryPanel
                title="Failure categories"
                description="Events · downtime hours"
                items={breakdownByCategory}
              />
              <BreakdownSummaryPanel
                title="By department"
                description="Events · downtime hours"
                items={breakdownByDepartment}
              />
            </section>

            <section className="panel equipment-panel breakdown-events-panel">
              <div className="panel-heading">
                <div>
                  <h2>Breakdown Event Records</h2>
                  <p>Newest events first · select equipment to inspect its reliability evidence</p>
                </div>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Date</th>
                      <th>Equipment</th>
                      <th>Failure category</th>
                      <th>Severity</th>
                      <th>Downtime</th>
                      <th>Resolved on</th>
                      <th>Equipment details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBreakdowns.map(event => (
                      <tr key={event.breakdownId}>
                        <td><strong>{event.breakdownId}</strong></td>
                        <td>{formatMaintenanceDate(event.eventDate)}</td>
                        <td>
                          <strong>{event.equipment.name}</strong>
                          <span className="equipment-name">
                            {event.equipmentId} · {event.equipment.department} · {event.hospital}
                          </span>
                        </td>
                        <td>{event.failureCategory}</td>
                        <td>
                          <span className={`breakdown-severity breakdown-severity-${event.severity.toLowerCase()}`}>
                            {event.severity}
                          </span>
                        </td>
                        <td>{event.downtimeHours} hrs</td>
                        <td>{formatMaintenanceDate(event.resolutionDate)}</td>
                        <td>
                          <button
                            className="text-button"
                            onClick={() => viewEquipmentFromBreakdown(event.equipment)}
                          >
                            View equipment
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredBreakdowns.length === 0 && (
                      <tr>
                        <td colSpan="8" className="empty-state">No breakdown events match these filters.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="maintenance-disclaimer">
                All events are synthetic demonstration data and are not actual hospital breakdown records.
              </p>
            </section>
          </>
        )}

        {page === 'Jira Investigations' && (
          <>
            <header className="topbar">
              <div>
                <div className="breadcrumb">Workspace / Jira Investigations</div>
                <h1>Jira Investigations</h1>
                <p>Review and track equipment reliability investigations in Jira project OM.</p>
              </div>
              <div className="period-tag">Live Jira issues</div>
            </header>

            <section className="metrics-grid investigation-metrics">
              <MetricCard
                label="Linked Investigations"
                value={investigations.length}
                note="Issues labelled for OpsSignal"
                color="#172B4D"
              />
              <MetricCard
                label="Open"
                value={investigations.filter(issue => !['Done', 'Closed', 'Resolved'].includes(issue.fields.status?.name)).length}
                note="Current Jira status"
                color="#EA580C"
              />
              <MetricCard
                label="Resolved"
                value={investigations.filter(issue => ['Done', 'Closed', 'Resolved'].includes(issue.fields.status?.name)).length}
                note="Completed investigations"
                color="#168B8C"
              />
              <MetricCard
                label="Project"
                value="OM"
                note="OpsSignal Maintenance"
                color="#172B4D"
              />
            </section>

            <section className="panel equipment-panel investigations-panel">
              <div className="panel-heading">
                <div>
                  <h2>Linked Jira issues</h2>
                  <p>
                    {investigationsLoading
                      ? 'Loading investigations…'
                      : `${investigations.length} issue(s) linked to OpsSignal`}
                  </p>
                </div>
                <button className="text-button" type="button" onClick={loadInvestigations} disabled={investigationsLoading}>
                  {investigationsLoading ? 'Refreshing…' : 'Refresh'}
                </button>
              </div>

              <div className="investigation-filters">
                <input
                  type="search"
                  placeholder="Search issue key, summary or equipment label..."
                  value={investigationSearch}
                  onChange={event => setInvestigationSearch(event.target.value)}
                />
                <select
                  value={investigationStatus}
                  onChange={event => setInvestigationStatus(event.target.value)}
                  aria-label="Filter by Jira status"
                >
                  <option value="All">All statuses</option>
                  {[...new Set(investigations.map(issue => issue.fields.status?.name).filter(Boolean))].sort().map(value => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>

              {investigationError && (
                <p className="investigation-error">{investigationError}</p>
              )}

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Summary</th>
                      <th>Equipment</th>
                      <th>Status</th>
                      <th>Updated</th>
                      <th>Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {investigations
                      .filter(issue => {
                        const query = investigationSearch.trim().toLowerCase();
                        const statusName = issue.fields.status?.name || '';
                        const labels = issue.fields.labels || [];
                        const matchesSearch = !query ||
                          issue.key.toLowerCase().includes(query) ||
                          issue.fields.summary?.toLowerCase().includes(query) ||
                          labels.some(label => label.toLowerCase().includes(query));
                        return matchesSearch &&
                          (investigationStatus === 'All' || statusName === investigationStatus);
                      })
                      .map(issue => {
                        const equipmentLabel = (issue.fields.labels || [])
                          .find(label => label.startsWith('opssignal-equipment-'));
                        const equipmentId = equipmentLabel
                          ? equipmentLabel.replace('opssignal-equipment-', '').toUpperCase()
                          : '';
                        const equipmentItem = equipment.find(item =>
                          item.id.toLowerCase().replace(/[^a-z0-9-]/g, '-') ===
                          equipmentId.toLowerCase()
                        );
                        let issueUrl = '';
                        if (jiraHost) {
                          issueUrl = `https://${jiraHost}/jira/software/projects/OM/boards/179?filter=&groupBy=none&selectedIssue=${encodeURIComponent(issue.key)}`;
                        }

                        return (
                          <tr key={issue.id || issue.key}>
                            <td><strong>{issue.key}</strong></td>
                            <td>{issue.fields.summary}</td>
                            <td>
                              {equipmentItem ? (
                                <button
                                  className="text-button"
                                  type="button"
                                  onClick={() => viewEquipmentFromMaintenance(equipmentItem)}
                                >
                                  {equipmentItem.id} · {equipmentItem.name}
                                </button>
                              ) : (
                                equipmentId || 'Unknown'
                              )}
                            </td>
                            <td>
                              <span className="investigation-status">
                                {issue.fields.status?.name || 'Unknown'}
                              </span>
                            </td>
                            <td>{issue.fields.updated ? formatMaintenanceDate(issue.fields.updated.slice(0, 10)) : '—'}</td>
                            <td>
                              {issueUrl ? (
                                <a
                                  className="text-link"
                                  href={issueUrl}
                                  onClick={event => openJiraIssue(event, issueUrl)}
                                >
                                  Open in Jira
                                </a>
                              ) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    {!investigationsLoading &&
                      !investigationError &&
                      investigations.length === 0 && (
                        <tr>
                          <td colSpan="6" className="empty-state">No Jira investigations found.</td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {page === 'Ask Agent' && (
          <>
            <header className="topbar">
              <div>
                <div className="breadcrumb">Workspace / Ask Agent</div>
                <h1>Equipment Assistant</h1>
                <p>Ask questions about equipment risk, critical devices, and downtime.</p>
              </div>
              <div className="period-tag">Local demo assistant</div>
            </header>
            <section className="panel" style={{ maxWidth: 720 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 320 }}>
                {agentMessages.map((m, i) => (
                  <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', background: m.role === 'user' ? '#172B4D' : '#f1f5f9', color: m.role === 'user' ? '#fff' : '#172B4D', padding: '8px 12px', borderRadius: 8, maxWidth: '80%' }}>
                    {m.text}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input
                  type="text"
                  value={agentInput}
                  onChange={e => setAgentInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') sendAgentMessage(); }}
                  placeholder="Ask about equipment..."
                  style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid #cbd5e1' }}
                />
                <button className="text-button" type="button" onClick={sendAgentMessage}>Send</button>
              </div>
            </section>
          </>
        )}

        {page !== 'Dashboard' &&
          page !== 'Equipment' &&
          page !== 'Maintenance' &&
          page !== 'Breakdown Insights' &&
          page !== 'Jira Investigations' &&
          page !== 'Ask Agent' && (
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
