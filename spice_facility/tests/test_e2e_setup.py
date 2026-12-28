"""The browser-test site is left as a finished setup wizard leaves it."""

import unittest

import frappe

from spice_facility.tests.e2e_setup import _skip_setup_wizard


class TestSkipSetupWizard(unittest.TestCase):
	def test_the_home_page_is_no_longer_the_wizard(self):
		# a fresh install points the home page at the wizard; with the wizard marked done, /desk then reloads forever
		before = frappe.db.get_default("desktop:home_page")
		self.addCleanup(lambda: (frappe.db.set_default("desktop:home_page", before), frappe.db.commit()))
		frappe.db.set_default("desktop:home_page", "setup-wizard")
		_skip_setup_wizard()
		self.assertEqual(frappe.db.get_default("desktop:home_page"), "workspace")
