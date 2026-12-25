// frappe_theme draws a form tab from two places when a form opens (its tab-change and its form-refresh handler),
// so the Overview blocks appeared, collapsed and appeared again. This drops that one repeat: the same form, tab,
// record version and theme settings, asked for again straight away. A later refresh, a save or a tab switch draws.
(() => {
	const REPEAT_WINDOW_MS = 3000;
	$(() => {
		const proto = frappe.ui.form.Form?.prototype;
		const draw = proto?.tabContent;
		if (!draw) return; // frappe_theme is not installed
		let last = null;
		proto.tabContent = function (frm, tab) {
			const key = [frm.doctype, frm.docname, tab, frm.doc?.modified, JSON.stringify(this.dts ?? null)].join("|");
			if (last && last.frm === frm && last.key === key && Date.now() - last.at < REPEAT_WINDOW_MS) {
				const { run } = last;
				last = null; // only the one repeat
				return run;
			}
			const run = draw.call(this, frm, tab);
			last = { frm, key, at: Date.now(), run };
			return run;
		};
	});
})();
