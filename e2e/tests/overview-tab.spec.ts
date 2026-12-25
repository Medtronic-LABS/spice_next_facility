// The Overview tab of a health form is drawn once per opening (public/js/overview_dedupe.js): frappe_theme asks
// for it from both its tab-change and its form-refresh handler. Anything that really changes it must still redraw.
import { expect, test, type Page } from "@playwright/test";

const SETTLE_MS = 4_000;

// Block keys requested since the last call, e.g. ["patient_header", ...].
function blockRequests(page: Page) {
	let keys: string[] = [];
	page.on("request", (request) => {
		if (!request.url().includes("form_summary.get_block")) return;
		const params = new URLSearchParams(request.postData() || new URL(request.url()).search);
		keys.push(params.get("block") || params.get("key") || request.postData() || request.url());
	});
	return async () => {
		await page.waitForTimeout(SETTLE_MS);
		const seen = keys.sort();
		keys = [];
		return seen;
	};
}

test("opening a patient draws each Overview block once, and later changes still redraw", async ({ page }) => {
	await page.goto("/desk");
	await page.waitForFunction(() => window.frappe?.csrf_token);
	const patient = await page.evaluate(async () => {
		const doc = await frappe.db.insert({ doctype: "Patient", first_name: `Overview ${Date.now()}`, sex: "Male" });
		return doc.name;
	});
	const drawn = blockRequests(page);

	await page.goto(`/desk/patient/${encodeURIComponent(patient)}`);
	const first = await drawn();
	expect(first.length).toBeGreaterThan(0);
	expect(first).toEqual([...new Set(first)]);

	// a message popup (a missing permission, for a clinical user) would cover the tabs
	await page.evaluate(() => frappe.msg_dialog?.hide());
	await page.getByRole("tab", { name: "Details", exact: true }).click();
	await drawn();
	await page.evaluate(() => frappe.msg_dialog?.hide());
	await page.getByRole("tab", { name: "Overview", exact: true }).click();
	expect(await drawn()).toEqual(first);

	await page.evaluate(() => cur_frm.reload_doc());
	expect(await drawn()).toEqual(first);

	// inside the desk, coming from the list or back to a record the theme asks for the tab several times over
	await page.evaluate(() => frappe.set_route("List", "Patient"));
	await drawn();
	await page.evaluate((name) => frappe.set_route("Form", "Patient", name), patient);
	expect(await drawn()).toEqual(first);
});

test("a block shows a placeholder while its data loads, then fades the content in", async ({ page }) => {
	await page.goto("/desk");
	await page.waitForFunction(() => window.frappe?.csrf_token);
	const patient = await page.evaluate(async () => {
		const doc = await frappe.db.insert({ doctype: "Patient", first_name: `Overview ${Date.now()}`, sex: "Male" });
		return doc.name;
	});
	await page.route("**/*form_summary.get_block*", async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 3_000));
		await route.continue();
	});

	await page.goto(`/desk/patient/${encodeURIComponent(patient)}`);
	const placeholders = page.locator(".sf-skeleton");
	await expect(placeholders.first()).toBeVisible();
	await expect(placeholders).toHaveCount(0);
	await expect(page.locator(".sf-block.sf-ready").first()).toHaveCSS("animation-name", "sf-fade-in");
});
