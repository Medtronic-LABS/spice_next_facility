// The patient card's buttons (public/js/quick_actions.js) open a popup over the patient instead of leaving it.
import { expect, test, type Page } from "@playwright/test";

async function openNewPatient(page: Page) {
	await page.goto("/desk");
	await page.waitForFunction(() => window.frappe?.csrf_token);
	const patient = await page.evaluate(async () => {
		const doc = await frappe.db.insert({ doctype: "Patient", first_name: `Overview ${Date.now()}`, sex: "Male" });
		return doc.name;
	});
	await page.goto(`/desk/patient/${encodeURIComponent(patient)}`);
	await expect(page.locator(".sf-pt-actions button").first()).toBeVisible();
	// a clinical user may get a late "no permission" message from another app's script; it would cover the buttons
	await page.waitForLoadState("networkidle");
	await page.evaluate(() => frappe.msg_dialog?.hide());
	await expect(page.locator(".modal.show")).toHaveCount(0);
}

const popup = (page: Page) => page.locator(".modal.show");
const button = (page: Page, name: string) => page.locator(".sf-pt-actions").getByRole("button", { name, exact: true });

test("each patient action opens a popup and stays on the patient", async ({ page }) => {
	await openNewPatient(page);
	const address = page.url();
	for (const name of ["Book appointment", "Start encounter", "Record vitals", "Order lab test"]) {
		await button(page, name).click();
		await expect(popup(page).locator(".modal-title")).toHaveText(name);
		expect(page.url()).toBe(address);
		await popup(page).locator(".btn-modal-close").click();
		await expect(popup(page)).toHaveCount(0);
	}
});

test("vitals recorded in the popup show on the card", async ({ page }) => {
	await openNewPatient(page);
	await button(page, "Record vitals").click();
	await popup(page).locator('[data-fieldname="bp_systolic"] input').fill("128");
	await popup(page).locator('[data-fieldname="bp_diastolic"] input').fill("82");
	await popup(page).getByRole("button", { name: "Save", exact: true }).click();
	await expect(popup(page)).toHaveCount(0);
	await expect(page.locator(".sf-pt-records")).toContainText("1 vitals record");
});
