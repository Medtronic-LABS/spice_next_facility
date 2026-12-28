// frappe_theme draws a form tab several times over when a form opens: from its tab-change and its form-refresh
// handler, and two to four times from the latter when a record is reached inside the desk. Each draw empties the
// Overview blocks and loads them again. The repeats are dropped: the same form, tab, record version and theme
// settings, asked for again straight away. A later refresh, a save or a tab switch draws.
(() => {
	const REPEAT_WINDOW_MS = 1000; // the repeats arrive within a few hundred ms
	$(() => {
		const proto = frappe.ui.form.Form?.prototype;
		const draw = proto?.tabContent;
		if (!draw) return; // frappe_theme is not installed
		let last = null;
		proto.tabContent = function (frm, tab) {
			const key = [frm.doctype, frm.docname, tab, frm.doc?.modified, JSON.stringify(this.dts ?? null)].join("|");
			if (last && last.frm === frm && last.key === key && Date.now() - last.at < REPEAT_WINDOW_MS) {
				return last.run;
			}
			const run = draw.call(this, frm, tab);
			last = { frm, key, at: Date.now(), run };
			return run;
		};
	});
})();
