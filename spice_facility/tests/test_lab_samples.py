"""The lab tests of a diabetes programme exist, so the Order lab test popup has them."""

import unittest

import frappe

from spice_facility.setup.lab_samples import TESTS, ensure_lab_samples

DIABETES = {
	"HbA1c", "Fasting Plasma Glucose", "Random Plasma Glucose", "2-hour Post-meal Glucose",
	"Oral Glucose Tolerance Test (2-hour)", "Serum Creatinine", "eGFR", "Urine Albumin-Creatinine Ratio",
	"Urine Ketones", "Total Cholesterol", "LDL Cholesterol", "HDL Cholesterol", "Triglycerides",
	"ALT (SGPT)", "Serum Potassium", "Vitamin B12",
}


class TestLabSamples(unittest.TestCase):
	def test_every_diabetes_test_can_be_ordered_and_a_second_run_changes_nothing(self):
		ensure_lab_samples()
		self.assertEqual({t["lab_test_name"] for t in TESTS}, DIABETES)
		rows = frappe.get_all("Lab Test Template", filters={"name": ["in", list(DIABETES)]},
			fields=["name", "sample", "disabled", "lab_test_normal_range", "modified"])
		self.assertEqual({r.name for r in rows}, DIABETES)
		for row in rows:
			self.assertTrue(row.sample in ("Blood", "Urine") and row.lab_test_normal_range and not row.disabled, row.name)
		ensure_lab_samples()
		self.assertEqual({r.name: r.modified for r in rows},
			{r.name: r.modified for r in frappe.get_all("Lab Test Template", filters={"name": ["in", list(DIABETES)]},
				fields=["name", "modified"])})
