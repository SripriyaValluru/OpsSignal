import csv
from collections import Counter, defaultdict
from datetime import date
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "static" / "hello-world" / "data"


def read_csv(name):
    with (DATA_DIR / name).open("r", newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


equipment = read_csv("equipment.csv")
maintenance = read_csv("maintenance_records.csv")
breakdowns = read_csv("breakdown_events.csv")
utilisation = read_csv("equipment_utilisation.csv")
maintenance_js = (
    ROOT / "static" / "hello-world" / "src" / "maintenanceData.js"
).read_text(encoding="utf-8")
maintenance_seed_json = maintenance_js.split("export const maintenanceSeed = ", 1)[1].rsplit(";", 1)[0]
maintenance_seed = json.loads(maintenance_seed_json)
breakdown_js = (
    ROOT / "static" / "hello-world" / "src" / "breakdownData.js"
).read_text(encoding="utf-8")
breakdown_seed_json = breakdown_js.split("export const breakdownSeed = ", 1)[1].rsplit(";", 1)[0]
breakdown_seed = json.loads(breakdown_seed_json)

equipment_ids = [row["equipment_id"] for row in equipment]
equipment_id_set = set(equipment_ids)

assert len(equipment) == 186, f"Expected 186 equipment, found {len(equipment)}"
assert len(equipment_id_set) == 186, "Equipment IDs are not unique"
assert 300 <= len(maintenance) <= 500, f"Maintenance count out of range: {len(maintenance)}"
assert len(maintenance_seed) == len(maintenance), "Frontend and CSV maintenance counts differ"
assert 150 <= len(breakdowns) <= 250, f"Breakdown count out of range: {len(breakdowns)}"
assert len(breakdown_seed) == len(breakdowns), "Frontend and CSV breakdown counts differ"
assert 1000 <= len(utilisation) <= 2000, f"Utilisation count out of range: {len(utilisation)}"

for name, rows in (
    ("maintenance", maintenance),
    ("breakdown", breakdowns),
    ("utilisation", utilisation),
):
    invalid = sorted({row["equipment_id"] for row in rows if row["equipment_id"] not in equipment_id_set})
    assert not invalid, f"{name} references unknown equipment IDs: {invalid}"

for row in maintenance:
    date.fromisoformat(row["scheduled_date"])
    if row["maintenance_status"] == "Completed":
        assert row["completed_date"], f"{row['maintenance_id']} is completed without a completion date"
        date.fromisoformat(row["completed_date"])
        assert row["completed_date"] <= row["scheduled_date"], (
            f"{row['maintenance_id']} completed after its scheduled date"
        )
    else:
        assert not row["completed_date"], (
            f"{row['maintenance_id']} has a completion date but is not completed"
        )

assert [item["maintenanceId"] for item in maintenance_seed] == [
    row["maintenance_id"] for row in maintenance
], "Frontend maintenance records do not match the CSV records"
assert [item["breakdownId"] for item in breakdown_seed] == [
    row["breakdown_id"] for row in breakdowns
], "Frontend breakdown events do not match the CSV records"

for row in equipment:
    for field in ("installation_date", "last_pm_date", "next_pm_date"):
        date.fromisoformat(row[field])
    assert "Synthetic" in row["data_provenance"]

event_counts = Counter(row["equipment_id"] for row in breakdowns)
event_downtime = defaultdict(float)
for row in breakdowns:
    date.fromisoformat(row["event_date"])
    date.fromisoformat(row["resolution_date"])
    assert row["failure_category"].lower() in row["description"].lower(), (
        f"{row['breakdown_id']} description does not match its failure category"
    )
    assert "Synthetic" in row["data_provenance"]
    event_downtime[row["equipment_id"]] += float(row["downtime_hours"])

for row in equipment:
    equipment_id = row["equipment_id"]
    assert int(row["breakdown_count"]) == event_counts[equipment_id], (
        f"{equipment_id}: equipment count {row['breakdown_count']} != "
        f"events {event_counts[equipment_id]}"
    )
    assert float(row["downtime_hours"]) == event_downtime[equipment_id], (
        f"{equipment_id}: equipment downtime {row['downtime_hours']} != "
        f"events {event_downtime[equipment_id]}"
    )

print("equipment.csv: 186 records")
print(f"maintenance_records.csv: {len(maintenance)} records")
print(f"breakdown_events.csv: {len(breakdowns)} records")
print(f"equipment_utilisation.csv: {len(utilisation)} records")
print("All child IDs, dates, provenance, counts and downtime totals are consistent")
