import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "static" / "hello-world" / "data"
JAVASCRIPT_PATH = ROOT / "static" / "hello-world" / "src" / "equipmentData.js"
MAINTENANCE_JAVASCRIPT_PATH = ROOT / "static" / "hello-world" / "src" / "maintenanceData.js"
BREAKDOWN_JAVASCRIPT_PATH = ROOT / "static" / "hello-world" / "src" / "breakdownData.js"
PROVENANCE = "Synthetic demonstration data - not real NHSRC or hospital records"

random.seed(20261217)
DATA_DIR.mkdir(parents=True, exist_ok=True)

equipment_types = [
    ("Patient Monitor", "Patient Monitoring"),
    ("Ventilator", "Respiratory"),
    ("Infusion Pump", "Infusion"),
    ("Defibrillator", "Emergency"),
    ("ECG Machine", "Diagnostic"),
    ("X-Ray Machine", "Imaging"),
    ("CT Scanner", "Imaging"),
    ("Ultrasound", "Imaging"),
    ("Anaesthesia Workstation", "Anaesthesia"),
    ("Hematology Analyzer", "Laboratory"),
    ("Blood Gas Analyzer", "Laboratory"),
    ("Biochemistry Analyzer", "Laboratory"),
    ("Echocardiography System", "Diagnostic"),
    ("Suction Machine", "Respiratory"),
    ("Electrosurgical Unit", "Surgical"),
]

departments = [
    "ICU",
    "Emergency",
    "Radiology",
    "Operating Theatre",
    "Laboratory",
    "Cardiology",
    "General Ward",
]

hospitals = [
    ("Alappuzha District Hospital", "Alappuzha"),
    ("Government Medical College Alappuzha", "Alappuzha"),
    ("Cherthala Taluk Hospital", "Alappuzha"),
    ("Mavelikara Medical Centre", "Alappuzha"),
    ("Kochi Metro General Hospital", "Ernakulam"),
    ("Ernakulam Specialist Hospital", "Ernakulam"),
    ("Kottayam Institute of Medical Sciences", "Kottayam"),
    ("Pathanamthitta District Hospital", "Pathanamthitta"),
    ("Kollam Coastal Medical Centre", "Kollam"),
    ("Thrissur Care Hospital", "Thrissur"),
    ("Palakkad Regional Hospital", "Palakkad"),
    ("Kannur Government Hospital", "Kannur"),
]

manufacturers = [
    ("Philips", ["IntelliVue MX450", "V60"]),
    ("Drager", ["Evita V600", "Fabius Plus"]),
    ("GE Healthcare", ["MAC 2000", "LOGIQ P9"]),
    ("Siemens Healthineers", ["SOMATOM go", "Multix Impact"]),
    ("B. Braun", ["Infusomat Space", "Infusomat P"]),
    ("Zoll", ["R Series", "X Series"]),
    ("Mindray", ["BeneVision N22", "SV300"]),
    ("Roche", ["Cobas e411", "Cobas c311"]),
    ("Radiometer", ["ABL90 FLEX", "AQT90 FLEX"]),
]

existing = [
    ("PM-1042", "Patient Monitor", "Patient Monitoring", "ICU", "Philips", "IntelliVue MX450", "Critical", False, "2026-09-12", "2026-12-12", 3, 19, 6),
    ("VC-2031", "Ventilator", "Respiratory", "ICU", "Drager", "Evita V600", "Critical", True, "2026-10-10", "2027-01-10", 3, 14, 5),
    ("XR-1008", "X-Ray Machine", "Imaging", "Radiology", "Siemens Healthineers", "Multix Impact", "High", False, "2026-08-20", "2026-11-20", 2, 16, 8),
    ("IN-3012", "Infusion Pump", "Infusion", "Emergency", "B. Braun", "Infusomat Space", "High", True, "2026-10-15", "2027-01-15", 1, 5, 3),
    ("US-2014", "Ultrasound", "Imaging", "Cardiology", "GE Healthcare", "LOGIQ P9", "Medium", True, "2026-11-01", "2027-02-01", 0, 0, 2),
    ("EC-4010", "ECG Machine", "Diagnostic", "Emergency", "GE Healthcare", "MAC 2000", "Medium", True, "2026-10-22", "2027-01-22", 1, 3, 2),
    ("AN-5011", "Anaesthesia Workstation", "Anaesthesia", "Operating Theatre", "Drager", "Fabius Plus", "Critical", False, "2026-07-15", "2026-10-15", 2, 12, 7),
    ("CT-6015", "CT Scanner", "Imaging", "Radiology", "Siemens Healthineers", "SOMATOM go", "High", True, "2026-11-10", "2027-02-10", 0, 0, 4),
    ("DF-7012", "Defibrillator", "Emergency", "ICU", "Zoll", "R Series", "Critical", True, "2026-09-20", "2026-12-20", 1, 4, 2),
    ("LB-8010", "Blood Gas Analyzer", "Laboratory", "Laboratory", "Radiometer", "ABL90 FLEX", "High", False, "2026-08-05", "2026-11-05", 2, 9, 5),
]

equipment = []
for index in range(186):
    hospital, district = hospitals[index % len(hospitals)]
    if index < len(existing):
        (equipment_id, name, equipment_type, department, manufacturer,
         model, criticality, backup, last_pm, next_pm,
         breakdown_count, downtime_hours, repair_duration) = existing[index]
    else:
        name, equipment_type = equipment_types[(index - 10) % len(equipment_types)]
        department = departments[(index * 3 + 1) % len(departments)]
        manufacturer, models = manufacturers[(index * 5) % len(manufacturers)]
        model = random.choice(models)
        criticality = ["Low", "Medium", "High", "Critical"][random.choices(range(4), weights=[20, 35, 30, 15])[0]]
        backup = random.random() >= 0.42
        equipment_id = f"EQ-{2000 + index}"
        last_pm = date(2026, 7 + ((index * 2) % 5), 1 + (index % 20)).isoformat()
        next_pm = (date.fromisoformat(last_pm) + timedelta(days=random.choice([90, 180, 365]))).isoformat()
        breakdown_count = [0, 1, 1, 2, 0, 1, 3, 1, 2, 0][index % 10]
        downtime_hours = 0
        repair_duration = random.choice([2, 3, 4, 5, 6, 8, 10])

    install_date = date(2019 + (index % 6), 1 + (index % 11), 1 + (index % 27)).isoformat()
    serial_number = f"SYN-{2026}-{index + 1:04d}-{random.randint(1000, 9999)}"
    equipment.append({
        "equipment_id": equipment_id,
        "equipment_name": name,
        "department": department,
        "hospital": hospital,
        "district": district,
        "manufacturer": manufacturer,
        "model": model,
        "serial_number": serial_number,
        "criticality": criticality,
        "installation_date": install_date,
        "last_pm_date": last_pm,
        "next_pm_date": next_pm,
        "working_status": "Working" if random.random() >= 0.08 else "Idle",
        "has_backup": backup,
        "breakdown_count": breakdown_count,
        "downtime_hours": downtime_hours,
        "avg_repair_duration_hours": repair_duration,
        "data_provenance": PROVENANCE,
        "_equipment_type": equipment_type,
    })

with (DATA_DIR / "equipment.csv").open("w", newline="", encoding="utf-8") as handle:
    fields = [
        "equipment_id", "equipment_name", "department", "hospital", "district",
        "manufacturer", "model", "serial_number", "criticality",
        "installation_date", "last_pm_date", "next_pm_date", "working_status",
        "has_backup", "breakdown_count", "downtime_hours",
        "avg_repair_duration_hours", "data_provenance",
    ]
    writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(equipment)

breakdowns = []
breakdown_downtime = {item["equipment_id"]: 0 for item in equipment}
failure_categories = ["Power supply", "Sensor fault", "Mechanical wear", "Software fault", "Calibration drift"]
existing_downtime = {
    "PM-1042": 19, "VC-2031": 14, "XR-1008": 16, "IN-3012": 5,
    "US-2014": 0, "EC-4010": 3, "AN-5011": 12, "CT-6015": 0,
    "DF-7012": 4, "LB-8010": 9,
}
for item in equipment:
    count = item["breakdown_count"]
    for event_index in range(count):
        if item["equipment_id"] in existing_downtime:
            target = existing_downtime[item["equipment_id"]]
            base, remainder = divmod(target, count)
            downtime = base + (1 if event_index < remainder else 0)
        else:
            downtime = random.choice([2, 3, 4, 6, 8, 10, 12])

        event_date = date(2026, 3 + ((event_index * 2 + len(item["equipment_id"])) % 9),
                          1 + random.randint(0, 27))
        resolution_date = event_date + timedelta(hours=random.randint(6, 72))
        breakdown_id = f"BD-{len(breakdowns) + 1:04d}"
        failure_category = random.choice(failure_categories)
        breakdowns.append({
            "breakdown_id": breakdown_id,
            "equipment_id": item["equipment_id"],
            "hospital": item["hospital"],
            "event_date": event_date.isoformat(),
            "failure_category": failure_category,
            "severity": "High" if item["criticality"] in ("Critical", "High") else "Medium",
            "downtime_hours": downtime,
            "resolution_status": "Resolved",
            "resolution_date": resolution_date.isoformat(),
            "description": f"Synthetic {failure_category.lower()} event",
            "data_provenance": PROVENANCE,
        })
        breakdown_downtime[item["equipment_id"]] += downtime

# Resolve downtime for existing records first, then for new records.
for item in equipment:
    if item["equipment_id"] not in {row[0] for row in existing[:10]}:
        item["downtime_hours"] = breakdown_downtime[item["equipment_id"]]

with (DATA_DIR / "breakdown_events.csv").open("w", newline="", encoding="utf-8") as handle:
    fields = [
        "breakdown_id", "equipment_id", "hospital", "event_date",
        "failure_category", "severity", "downtime_hours", "resolution_status",
        "resolution_date", "description", "data_provenance",
    ]
    writer = csv.DictWriter(handle, fieldnames=fields)
    writer.writeheader()
    writer.writerows(breakdowns)

breakdown_seed = [
    {
        "breakdownId": item["breakdown_id"],
        "equipmentId": item["equipment_id"],
        "hospital": item["hospital"],
        "eventDate": item["event_date"],
        "failureCategory": item["failure_category"],
        "severity": item["severity"],
        "downtimeHours": item["downtime_hours"],
        "resolutionStatus": item["resolution_status"],
        "resolutionDate": item["resolution_date"],
        "description": item["description"],
        "dataProvenance": item["data_provenance"],
    }
    for item in breakdowns
]
BREAKDOWN_JAVASCRIPT_PATH.write_text(
    "// Synthetic breakdown demonstration events; not real hospital data.\n"
    "export const breakdownSeed = "
    + json.dumps(breakdown_seed, indent=2, ensure_ascii=True)
    + ";\n",
    encoding="utf-8",
)

with (DATA_DIR / "equipment.csv").open("w", newline="", encoding="utf-8") as handle:
    fields = [
        "equipment_id", "equipment_name", "department", "hospital", "district",
        "manufacturer", "model", "serial_number", "criticality",
        "installation_date", "last_pm_date", "next_pm_date", "working_status",
        "has_backup", "breakdown_count", "downtime_hours",
        "avg_repair_duration_hours", "data_provenance",
    ]
    writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(equipment)

maintenance = []
for index in range(400):
    item = equipment[index % len(equipment)]
    month = 1 + ((index * 3) % 12)
    day = 1 + ((index * 7) % 27)
    scheduled = date(2026, month, day)
    status = "Completed" if index % 7 else "Scheduled"
    if status == "Completed" and scheduled > date.today():
        scheduled = date.today()
    completed = scheduled if status == "Completed" else ""
    repair_duration = item["avg_repair_duration_hours"] if status == "Completed" else 0
    maintenance.append({
        "maintenance_id": f"MT-{index + 1:04d}",
        "equipment_id": item["equipment_id"],
        "hospital": item["hospital"],
        "maintenance_type": "Preventive maintenance" if index % 3 else "Corrective maintenance",
        "scheduled_date": scheduled.isoformat(),
        "completed_date": completed.isoformat() if completed else "",
        "maintenance_status": status,
        "technician_team": random.choice(["Biomedical Team A", "Biomedical Team B", "Equipment Support Unit"]),
        "repair_duration_hours": repair_duration,
        "estimated_cost_inr": random.choice([3500, 5000, 7500, 12000, 18000]),
        "data_provenance": PROVENANCE,
    })

with (DATA_DIR / "maintenance_records.csv").open("w", newline="", encoding="utf-8") as handle:
    fields = [
        "maintenance_id", "equipment_id", "hospital", "maintenance_type",
        "scheduled_date", "completed_date", "maintenance_status",
        "technician_team", "repair_duration_hours", "estimated_cost_inr",
        "data_provenance",
    ]
    writer = csv.DictWriter(handle, fieldnames=fields)
    writer.writeheader()
    writer.writerows(maintenance)

maintenance_seed = [
    {
        "maintenanceId": item["maintenance_id"],
        "equipmentId": item["equipment_id"],
        "hospital": item["hospital"],
        "maintenanceType": item["maintenance_type"],
        "scheduledDate": item["scheduled_date"],
        "completedDate": item["completed_date"],
        "status": item["maintenance_status"],
        "technicianTeam": item["technician_team"],
        "repairDurationHours": item["repair_duration_hours"],
        "estimatedCostInr": item["estimated_cost_inr"],
        "dataProvenance": item["data_provenance"],
    }
    for item in maintenance
]
MAINTENANCE_JAVASCRIPT_PATH.write_text(
    "// Synthetic maintenance demonstration records; not real hospital data.\n"
    "export const maintenanceSeed = "
    + json.dumps(maintenance_seed, indent=2, ensure_ascii=True)
    + ";\n",
    encoding="utf-8",
)

utilisation = []
for item in equipment:
    for day_offset in range(10):
        record_date = date(2026, 12, 1) + timedelta(days=day_offset)
        available_hours = 24
        downtime = 0 if day_offset % 5 else random.choice([1, 2, 3])
        utilisation_hours = max(0, available_hours - downtime - random.choice([0, 1, 2]))
        utilisation.append({
            "record_date": record_date.isoformat(),
            "equipment_id": item["equipment_id"],
            "hospital": item["hospital"],
            "department": item["department"],
            "utilisation_hours": utilisation_hours,
            "available_hours": available_hours,
            "downtime_hours": downtime,
            "data_provenance": PROVENANCE,
        })

with (DATA_DIR / "equipment_utilisation.csv").open("w", newline="", encoding="utf-8") as handle:
    fields = [
        "record_date", "equipment_id", "hospital", "department",
        "utilisation_hours", "available_hours", "downtime_hours",
        "data_provenance",
    ]
    writer = csv.DictWriter(handle, fieldnames=fields)
    writer.writeheader()
    writer.writerows(utilisation)

js_rows = []
for item in equipment:
    backup = "true" if item["has_backup"] else "false"
    model = str(item["model"]).replace("'", "\\'")
    js_rows.append(
        "  { "
        f"id: '{item['equipment_id']}', "
        f"name: '{item['equipment_name']}', "
        f"type: '{item['_equipment_type']}', "
        f"department: '{item['department']}', "
        f"hospital: '{item['hospital']}', "
        f"manufacturer: '{item['manufacturer']}', "
        f"model: '{model}', "
        f"criticality: '{item['criticality']}', "
        f"backup: {backup}, "
        f"lastPM: '{item['last_pm_date']}', "
        f"nextPM: '{item['next_pm_date']}', "
        f"breakdowns: {item['breakdown_count']}, "
        f"downtime: {item['downtime_hours']}, "
        f"repairDurationHours: {item['avg_repair_duration_hours']}, "
        f"status: '{item['working_status']}', "
        f"installationDate: '{item['installation_date']}', "
        f"serialNumber: '{item['serial_number']}', "
        f"dataProvenance: '{PROVENANCE}'"
        " }"
    )

JAVASCRIPT_PATH.write_text(
    "// Synthetic demonstration data. This inventory is not real NHSRC or hospital data.\n"
    "export const equipmentSeed = [\n"
    + ",\n".join(js_rows)
    + "\n];\n",
    encoding="utf-8",
)

print(f"Generated {len(equipment)} equipment records")
print(f"Generated {len(maintenance)} maintenance records")
print(f"Generated {len(breakdowns)} breakdown events")
print(f"Generated {len(utilisation)} utilisation records")
