// The patient card's buttons (form_ux.js) as popups over the patient: record the few things a visit needs without
// leaving the page. For a patient referred by outreach, booking and starting the visit go through the referral's own
// actions, so both stay linked to it.
(() => {
	const S = () => spice_facility.form_ux.strings;
	const OPEN_REFERRAL = ["Requested", "Acknowledged", "Missed"];
	const VISIT = "outreach.processing.visit";

	const now = () => ({ date: frappe.datetime.get_today(), time: frappe.datetime.now_time() });
	const company = () => frappe.defaults.get_user_default("Company");

	async function my_practitioner() {
		const r = await frappe.db.get_value("Healthcare Practitioner", { user_id: frappe.session.user }, "name");
		return r.message?.name;
	}

	// The patient's open referral, where outreach is installed and this user may see it.
	async function open_referral(patient) {
		if (!frappe.boot.versions?.outreach || !frappe.model.can_read("Outreach Referral")) return null;
		const rows = await frappe.db.get_list("Outreach Referral", {
			filters: { patient, docstatus: 1, status: ["in", OPEN_REFERRAL] }, order_by: "creation desc", limit: 1,
		});
		return rows[0]?.name || null;
	}

	// One popup: `save(values)` does the work; the patient's blocks are redrawn after it.
	function popup({ doctype, frm, fields, save, label = S().quick.save, full_form }) {
		const dialog = new frappe.ui.Dialog({
			title: S().patient.actions[doctype],
			fields,
			primary_action_label: label,
			async primary_action(values) {
				dialog.get_primary_btn().prop("disabled", true);
				try {
					const name = await save(values || {}, dialog);
					if (!name) return;
					dialog.hide();
					frappe.show_alert({ message: S().quick.saved(__(doctype), name, frappe.utils.get_form_link(doctype, name)), indicator: "green" });
					frm.reload_doc();
				} finally {
					dialog.get_primary_btn().prop("disabled", false);
				}
			},
		});
		if (full_form) {
			dialog.set_secondary_action_label(S().quick.full_form);
			dialog.set_secondary_action(() => {
				dialog.hide();
				frappe.new_doc(doctype, { patient: frm.doc.name });
			});
		}
		dialog.show();
		return dialog;
	}

	const insert = async (doc) => (await frappe.db.insert(doc)).name;

	function record_vitals(patient, frm) {
		const F = S().quick;
		popup({
			doctype: "Vital Signs", frm,
			fields: [
				{ fieldname: "bp_systolic", fieldtype: "Int", label: F.bp_systolic },
				{ fieldname: "pulse", fieldtype: "Int", label: F.pulse },
				{ fieldname: "height", fieldtype: "Float", label: F.height },
				{ fieldtype: "Column Break" },
				{ fieldname: "bp_diastolic", fieldtype: "Int", label: F.bp_diastolic },
				{ fieldname: "temperature", fieldtype: "Float", label: F.temperature },
				{ fieldname: "weight", fieldtype: "Float", label: F.weight },
				{ fieldtype: "Section Break" },
				{ fieldname: "vital_signs_note", fieldtype: "Small Text", label: F.notes },
			],
			async save(v) {
				const readings = Object.fromEntries(Object.entries(v).filter(([, value]) => value));
				if (!Object.keys(readings).length) {
					frappe.msgprint(F.nothing_entered);
					return null;
				}
				for (const key of ["bp_systolic", "bp_diastolic", "pulse", "temperature"]) {
					if (readings[key]) readings[key] = String(readings[key]);
				}
				if (v.bp_systolic && v.bp_diastolic) readings.bp = `${v.bp_systolic}/${v.bp_diastolic}`;
				if (v.height && v.weight) readings.bmi = flt(v.weight / (v.height * v.height), 2);
				const { date, time } = now();
				const { message: saved } = await frappe.call("frappe.client.insert", {
					doc: { doctype: "Vital Signs", patient, company: company(), signs_date: date, signs_time: time, ...readings },
				});
				// a reading is a fact once taken; a user who may not submit leaves it as a draft
				if (frappe.model.can_submit("Vital Signs")) await frappe.xcall("frappe.client.submit", { doc: saved });
				return saved.name;
			},
		});
	}

	async function order_lab_test(patient, frm) {
		const F = S().quick;
		popup({
			doctype: "Lab Test", frm,
			fields: [
				{ fieldname: "template", fieldtype: "Link", options: "Lab Test Template", label: F.test, reqd: 1 },
				{ fieldname: "practitioner", fieldtype: "Link", options: "Healthcare Practitioner", label: F.practitioner, default: await my_practitioner() },
			],
			save: (v) => insert({ doctype: "Lab Test", patient, patient_sex: frm.doc.sex, company: company(), ...v }),
		});
	}

	async function book_appointment(patient, frm) {
		const F = S().quick;
		const referral = await open_referral(patient);
		if (referral) return book_for_referral(referral, frm);

		const load_slots = async () => {
			const { practitioner, appointment_date } = dialog.get_values(true);
			dialog.set_df_property("slot", "options", []);
			if (!practitioner || !appointment_date) return;
			const data = await frappe.xcall("healthcare.healthcare.doctype.patient_appointment.patient_appointment.get_availability_data", {
				date: appointment_date, practitioner,
				appointment: { doctype: "Patient Appointment", patient, appointment_date, practitioner },
			});
			dialog.slots = {};
			for (const detail of data.slot_details || []) {
				const taken = new Set((detail.appointments || []).map((a) => a.appointment_time.padStart(8, "0")));
				for (const slot of detail.avail_slot || []) {
					const time = slot.from_time.padStart(8, "0");
					if (!taken.has(time)) dialog.slots[time.slice(0, 5)] = { time, service_unit: detail.service_unit };
				}
			}
			dialog.set_df_property("slot", "options", Object.keys(dialog.slots).sort());
		};
		const dialog = popup({
			doctype: "Patient Appointment", frm, full_form: true,
			fields: [
				{ fieldname: "practitioner", fieldtype: "Link", options: "Healthcare Practitioner", label: F.practitioner, reqd: 1, onchange: () => load_slots() },
				{ fieldname: "appointment_type", fieldtype: "Link", options: "Appointment Type", label: F.visit_type, reqd: 1 },
				{ fieldname: "appointment_date", fieldtype: "Date", label: F.date, reqd: 1, default: frappe.datetime.get_today(), onchange: () => load_slots() },
				{ fieldname: "slot", fieldtype: "Select", label: F.time, reqd: 1 },
			],
			save: ({ slot, ...v }) => insert({
				doctype: "Patient Appointment", patient, company: company(), appointment_for: "Practitioner",
				appointment_time: dialog.slots[slot].time, service_unit: dialog.slots[slot].service_unit, ...v,
			}),
		});
	}

	function book_for_referral(referral, frm) {
		const F = S().quick;
		const dialog = popup({
			doctype: "Patient Appointment", frm,
			fields: [{ fieldname: "date", fieldtype: "Date", label: F.date, reqd: 1 }],
			save: async (v) => (await frappe.xcall(`${VISIT}.book_appointment`, { name: referral, date: v.date })).appointment,
		});
		frappe.xcall(`${VISIT}.first_available`, { name: referral }).then((day) => day && dialog.set_value("date", day));
	}

	async function start_encounter(patient, frm) {
		const F = S().quick;
		const referral = await open_referral(patient);
		if (referral && (await frappe.xcall(`${VISIT}.panels`, { name: referral })).can_start) {
			popup({
				doctype: "Patient Encounter", frm, label: F.start,
				fields: [{ fieldtype: "HTML", options: `<p>${frappe.utils.escape_html(F.start_booked)}</p>` }],
				save: async () => (await frappe.xcall(`${VISIT}.start_encounter`, { name: referral })).encounter,
			});
			return;
		}
		popup({
			doctype: "Patient Encounter", frm, full_form: true,
			fields: [
				{ fieldname: "practitioner", fieldtype: "Link", options: "Healthcare Practitioner", label: F.practitioner, reqd: 1, default: await my_practitioner() },
				{ fieldname: "appointment_type", fieldtype: "Link", options: "Appointment Type", label: F.visit_type, reqd: 1 },
				{ fieldname: "encounter_comment", fieldtype: "Small Text", label: F.notes },
			],
			save: (v) => {
				const { date, time } = now();
				return insert({ doctype: "Patient Encounter", patient, company: company(), encounter_date: date, encounter_time: time, ...v });
			},
		});
	}

	spice_facility.quick_actions = {
		"Patient Appointment": book_appointment,
		"Patient Encounter": start_encounter,
		"Vital Signs": record_vitals,
		"Lab Test": order_lab_test,
	};
})();
