"""The lab tests of a diabetes programme: diagnosis, control, and the yearly kidney, lipid and liver checks.

Each is created once and then left alone, so a site's own changes (price, range, item group) are kept. The ranges
are common adult reference values for a demo; a site's laboratory and clinical lead own the real ones."""

import frappe

BLOOD, URINE = "Blood", "Urine"
# millilitres: a standard blood tube, a spot urine pot
SAMPLE_QTY = {BLOOD: 3, URINE: 10}
DEPARTMENT = "Pathology"
ITEM_GROUP = "Laboratory"


def _test(name, sample, uom, normal_range):
	return {"lab_test_name": name, "sample": sample, "lab_test_uom": uom, "lab_test_normal_range": normal_range}


TESTS = (
	# diagnosis and glucose control
	_test("HbA1c", BLOOD, "%", "Normal: below 5.7 %. Prediabetes: 5.7 to 6.4 %. Diabetes: 6.5 % or higher."),
	_test("Fasting Plasma Glucose", BLOOD, "mg/dL", "Normal: below 100 mg/dL. Prediabetes: 100 to 125. Diabetes: 126 or higher."),
	_test("Random Plasma Glucose", BLOOD, "mg/dL", "Normal: below 140 mg/dL. Diabetes with symptoms: 200 or higher."),
	_test("2-hour Post-meal Glucose", BLOOD, "mg/dL", "Normal: below 140 mg/dL. Target in diabetes: below 180."),
	_test("Oral Glucose Tolerance Test (2-hour)", BLOOD, "mg/dL",
		"Normal: below 140 mg/dL. Prediabetes: 140 to 199. Diabetes: 200 or higher."),
	# kidneys
	_test("Serum Creatinine", BLOOD, "mg/dL", "Men 0.7 to 1.3 mg/dL. Women 0.6 to 1.1 mg/dL."),
	_test("eGFR", BLOOD, "mL/min/1.73m2", "Normal: 90 or higher. Below 60 for 3 months suggests kidney disease."),
	_test("Urine Albumin-Creatinine Ratio", URINE, "mg/g", "Normal: below 30 mg/g. Raised: 30 to 300. Severely raised: above 300."),
	_test("Urine Ketones", URINE, None, "Negative."),
	# heart risk
	_test("Total Cholesterol", BLOOD, "mg/dL", "Desirable: below 200 mg/dL."),
	_test("LDL Cholesterol", BLOOD, "mg/dL", "Target in diabetes: below 100 mg/dL."),
	_test("HDL Cholesterol", BLOOD, "mg/dL", "Men above 40 mg/dL. Women above 50 mg/dL."),
	_test("Triglycerides", BLOOD, "mg/dL", "Normal: below 150 mg/dL."),
	# medicine safety
	_test("ALT (SGPT)", BLOOD, "U/L", "7 to 56 U/L."),
	_test("Serum Potassium", BLOOD, "mmol/L", "3.5 to 5.1 mmol/L."),
	_test("Vitamin B12", BLOOD, "pg/mL", "200 to 900 pg/mL."),
)


def _ensure(doctype, field, value):
	if value and not frappe.db.exists(doctype, value):
		frappe.get_doc({"doctype": doctype, field: value}).insert(ignore_permissions=True)


def ensure_lab_samples():
	if not frappe.db.exists("Item Group", ITEM_GROUP):
		return
	_ensure("Medical Department", "department", DEPARTMENT)
	for test in TESTS:
		name = test["lab_test_name"]
		if frappe.db.exists("Lab Test Template", name):
			continue
		_ensure("Lab Test Sample", "sample", test["sample"])
		_ensure("Lab Test UOM", "lab_test_uom", test["lab_test_uom"])
		frappe.get_doc({
			"doctype": "Lab Test Template", "lab_test_code": name, "lab_test_description": name,
			"lab_test_template_type": "Single", "department": DEPARTMENT, "lab_test_group": ITEM_GROUP,
			"sample_qty": SAMPLE_QTY[test["sample"]],
			"is_billable": 0,  # no price is set here; a site that charges for it sets the rate and ticks this
			**test,
		}).insert(ignore_permissions=True)
