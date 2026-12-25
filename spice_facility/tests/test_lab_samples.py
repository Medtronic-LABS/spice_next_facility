"""The lab test a PHC visit of the diabetes journey orders exists, so the Order lab test popup has it."""

import unittest

import frappe

from spice_facility.setup.lab_samples import ensure_lab_samples


class TestLabSamples(unittest.TestCase):
	def test_hba1c_can_be_ordered_and_creating_it_twice_changes_nothing(self):
		ensure_lab_samples()
		template = frappe.get_doc("Lab Test Template", "HbA1c")
		self.assertEqual((template.sample, template.lab_test_uom, template.disabled), ("Blood", "%", 0))
		self.assertIn("6.5", template.lab_test_normal_range)
		modified = template.modified
		ensure_lab_samples()
		self.assertEqual(frappe.db.get_value("Lab Test Template", "HbA1c", "modified"), modified)
