"""Corrections to Frappe Health v16 site data. Each is idempotent and safe to re-run."""

import json

import frappe
from frappe.permissions import add_permission


def allow_workflow_read():
	"""frappe_theme asks for the active Workflow of every list and form it draws, so a clinician got an
	"Insufficient Permission for Workflow" popup. Desk users may read workflow definitions (approval steps, no
	patient data); they cannot change them."""
	# add_permission copies the doctype's standard rows first, so System Manager keeps its own
	if not frappe.db.exists("Custom DocPerm", {"parent": "Workflow", "role": "Desk User", "permlevel": 0}):
		add_permission("Workflow", "Desk User", 0)


def apply_fixes():
	allow_workflow_read()
	fix_lab_test_history_fieldtype()


def fix_lab_test_history_fieldtype():
	"""Health ships the Lab Test patient-history config with `lab_test_comment` typed as Table. It is
	a Text field, so building the history entry looks up a child doctype named None and submitting
	any Lab Test that has a comment fails with "DocType None not found"."""
	row = frappe.db.get_value(
		"Patient History Standard Document Type",
		{"document_type": "Lab Test"},
		["name", "selected_fields"],
		as_dict=True,
	)
	if not row or not row.selected_fields:
		return

	fields = json.loads(row.selected_fields)
	actual = frappe.get_meta("Lab Test").get_field("lab_test_comment")
	changed = False
	for field in fields:
		if field.get("fieldname") == "lab_test_comment" and actual and field.get("fieldtype") != actual.fieldtype:
			field["fieldtype"] = actual.fieldtype
			changed = True
	if changed:
		frappe.db.set_value("Patient History Standard Document Type", row.name, "selected_fields", json.dumps(fields))
