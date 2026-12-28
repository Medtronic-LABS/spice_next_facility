"""The records a PHC visit touches, cut down to what the visit needs.

Every other field gets a `hidden` Property Setter: the data and Health's own logic are untouched, and removing a
name from `VISIBLE` (or adding one) is the only edit needed. Layout fields and the `sf_*` Overview blocks are left
alone."""

import frappe
from frappe.custom.doctype.property_setter.property_setter import delete_property_setter, make_property_setter

VISIBLE = {
	"Patient Appointment": (
		"patient", "appointment_type", "appointment_for", "company", "practitioner", "department", "appointment_date",
		"appointment_time", "status", "notes",
	),
	"Patient Encounter": (
		"patient", "practitioner", "appointment_type", "company", "encounter_date", "encounter_time", "symptoms",
		"diagnosis", "lab_test_prescription", "drug_prescription", "encounter_comment",
	),
	"Vital Signs": (
		"patient", "signs_date", "signs_time", "bp_systolic", "bp_diastolic", "pulse", "temperature", "height",
		"weight", "bmi", "vital_signs_note",
	),
	"Lab Test": (
		"template", "patient", "patient_sex", "practitioner", "date", "status", "normal_test_items", "descriptive_test_items",
		"organism_test_items", "sensitivity_test_items", "lab_test_comment",
	),
}
LAYOUT = ("Section Break", "Column Break", "Tab Break")


def apply_simple_forms():
	for doctype, visible in VISIBLE.items():
		if not frappe.db.exists("DocType", doctype):
			continue
		for field in frappe.get_meta(doctype).fields:
			if field.fieldtype in LAYOUT or field.fieldname.startswith("sf_"):
				continue
			hide = 0 if field.fieldname in visible else 1
			if int(field.hidden or 0) != hide:
				make_property_setter(doctype, field.fieldname, "hidden", hide, "Check",
					validate_fields_for_doctype=False, is_system_generated=True)
		frappe.clear_cache(doctype=doctype)


def remove_simple_forms():
	for doctype in VISIBLE:
		for name in frappe.get_all("Property Setter", {"doc_type": doctype, "property": "hidden",
				"is_system_generated": 1}, pluck="field_name"):
			delete_property_setter(doctype, "hidden", name)
		frappe.clear_cache(doctype=doctype)
