import { expect, test } from "@playwright/test";

import { login, open } from "./fixtures";

test("add a car: Next keeps the draft and moves to step 2 (computer and phone)", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  await open(page, "/dashboard/my-cars/new");
  const plate = `WZ${Date.now().toString().slice(-7)}`;
  await page.getByLabel("Year").fill("1968");
  await page.getByLabel("Make", { exact: true }).fill("Dodge");
  await page.getByLabel("Model", { exact: true }).fill("Charger");
  await page.getByLabel("License plate / registration").fill(plate);
  await page.getByLabel("Transmission").selectOption("automatic");
  await page.getByLabel("Fuel").selectOption("gasoline");
  await page.getByLabel("Condition").selectOption("good");
  await page.getByLabel("Seats").fill("4");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Where is it kept?" })).toBeVisible();
  await expect(page.getByText("Step 2 of 5")).toBeVisible();
  // the state list is filled and a choice can be made
  await page.getByLabel("State").selectOption("ID");
  await page.getByLabel("City").fill("Boise");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Set your price and rules" })).toBeVisible();
  // the draft is kept: it resumes from My cars
  await page.getByRole("button", { name: "Save and finish later" }).click();
  await expect(page).toHaveURL(/\/dashboard\/my-cars$/);
  await expect(
    page.getByTestId("car-row").filter({ hasText: "1968 Dodge Charger" }).first(),
  ).toBeVisible();
});
