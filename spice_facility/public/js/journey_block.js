// The patient page's journey strip. outreach owns the rule and the drawing; without it the block stays empty.
frappe.provide("spice_facility.form_ux.custom_mounts");

spice_facility.form_ux.custom_mounts.patient_journey = async (host, frm) => {
	if (!frappe.boot.versions?.outreach || !window.outreach?.journey) return;
	outreach.journey.render(host, await frappe.xcall("outreach.api.journey.for_patient", { patient: frm.doc.name }));
};
