"""The four records a PHC visit touches show only what the visit needs (form_ux/simple_forms.py)."""

import unittest

import frappe

from spice_facility.form_ux.simple_forms import VISIBLE, apply_simple_forms

LAYOUT = ("Section Break", "Column Break", "Tab Break")


class TestSimpleForms(unittest.TestCase):
	def setUp(self):
		apply_simple_forms()

	def test_only_the_listed_fields_are_shown(self):
		for doctype, visible in VISIBLE.items():
			shown = {f.fieldname for f in frappe.get_meta(doctype).fields
				if not f.hidden and f.fieldtype not in LAYOUT and not f.fieldname.startswith("sf_")}
			self.assertEqual(shown, set(visible), doctype)

	def test_nothing_a_user_must_type_is_hidden(self):
		for doctype in VISIBLE:
			stuck = [f.fieldname for f in frappe.get_meta(doctype).fields
				if f.reqd and f.hidden and not (f.default or f.fetch_from or f.fieldname == "naming_series")]
			self.assertEqual(stuck, [], doctype)

	def test_applying_twice_changes_nothing(self):
		before = frappe.db.count("Property Setter", {"property": "hidden", "doc_type": ["in", list(VISIBLE)]})
		apply_simple_forms()
		self.assertEqual(frappe.db.count("Property Setter", {"property": "hidden", "doc_type": ["in", list(VISIBLE)]}), before)
