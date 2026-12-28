"""frappe_theme looks up `Workflow` while drawing a form; a desk user who may not read it gets a permission popup."""

import unittest

import frappe

from spice_facility.setup.fixes import allow_workflow_read


class TestWorkflowRead(unittest.TestCase):
	def test_a_desk_user_may_read_workflows_and_nothing_more(self):
		allow_workflow_read()
		allow_workflow_read()
		rows = frappe.get_all("Custom DocPerm", filters={"parent": "Workflow", "role": "Desk User"},
			fields=["read", "write", "create", "delete"])
		self.assertEqual([tuple(r.values()) for r in rows], [(1, 0, 0, 0)])
		self.assertTrue(frappe.db.exists("Custom DocPerm", {"parent": "Workflow", "role": "System Manager", "write": 1}))
