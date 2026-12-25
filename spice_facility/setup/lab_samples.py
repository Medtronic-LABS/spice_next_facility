"""The sample lab test a new site can order: HbA1c, for the diabetes visit.

Created once and then left alone, so a site's own changes (price, range, item group) are kept."""

import frappe

SAMPLE = "Blood"
DEPARTMENT = "Pathology"
UOM = "%"
HBA1C = {
	"lab_test_name": "HbA1c",
	"lab_test_code": "HbA1c",
	"lab_test_description": "Glycated haemoglobin (HbA1c)",
	"lab_test_template_type": "Single",
	"department": DEPARTMENT,
	"lab_test_group": "Laboratory",
	"is_billable": 0,  # no price is set here; a site that charges for it sets the rate and ticks this
	"sample": SAMPLE,
	"sample_qty": 3,  # millilitres of whole blood, a standard EDTA tube
	"lab_test_uom": UOM,
	"lab_test_normal_range": "Normal: below 5.7 %. Prediabetes: 5.7 to 6.4 %. Diabetes: 6.5 % or higher.",
}


def ensure_lab_samples():
	if frappe.db.exists("Lab Test Template", HBA1C["lab_test_name"]) or not frappe.db.exists("Item Group", "Laboratory"):
		return
	for doctype, field, value in (("Lab Test Sample", "sample", SAMPLE), ("Medical Department", "department", DEPARTMENT),
			("Lab Test UOM", "lab_test_uom", UOM)):
		if not frappe.db.exists(doctype, value):
			frappe.get_doc({"doctype": doctype, field: value}).insert(ignore_permissions=True)
	frappe.get_doc({"doctype": "Lab Test Template", **HBA1C}).insert(ignore_permissions=True)
