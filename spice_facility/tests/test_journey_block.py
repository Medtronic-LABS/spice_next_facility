"""The patient page carries the journey strip directly under its header."""

import unittest

import frappe

from spice_facility.form_ux.apply import apply_form_ux


class TestJourneyBlock(unittest.TestCase):
	def test_the_patient_overview_has_the_journey_under_the_header(self):
		apply_form_ux()
		names = [f.fieldname for f in frappe.get_meta("Patient").fields if f.fieldtype == "HTML" and f.fieldname.startswith("sf_")]
		self.assertEqual(names[:2], ["sf_patient_header", "sf_patient_journey"])
		self.assertTrue(frappe.db.exists("Custom HTML Block", "SF Patient Journey"))
