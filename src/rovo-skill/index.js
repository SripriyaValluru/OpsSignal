import Resolver from '@forge/resolver';

const resolver = new Resolver();

const equipment = [
  { id: 'EQ-101', name: 'Infusion Pump A', risk: 'Critical', score: 88, department: 'ICU', breakdowns: 4, downtime: 12 },
  { id: 'EQ-102', name: 'Ventilator B', risk: 'High', score: 67, department: 'Emergency', breakdowns: 2, downtime: 6 },
  { id: 'EQ-103', name: 'MRI Cooling Unit', risk: 'Critical', score: 82, department: 'Radiology', breakdowns: 3, downtime: 18 },
  { id: 'EQ-104', name: 'Patient Monitor C', risk: 'Moderate', score: 45, department: 'General Ward', breakdowns: 1, downtime: 2 },
  { id: 'EQ-105', name: 'Defibrillator D', risk: 'Low', score: 18, department: 'ICU', breakdowns: 0, downtime: 0 },
];

resolver.define('getEquipmentList', () => {
  return { equipment };
});

resolver.define('getCriticalEquipment', () => {
  const critical = equipment.filter(e => e.risk === 'Critical' || e.risk === 'High');
  return { equipment: critical, count: critical.length };
});

resolver.define('getEquipmentById', (req) => {
  const { id } = req.input || {};
  const item = equipment.find(e => e.id === id);
  return { equipment: item || null };
});

export const handler = resolver.getDefinitions();
