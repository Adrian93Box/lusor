---
name: my-business-by-gl
description: Create a new customer record in the My Business by GL iOS app. Use when the task asks to add a client or customer with contact, billing, and optional separate service address details.
keywords: [my business, my business by gl, client, customer, create client, new customer, contacts, ios]
platform: ios
bundle_id: com.evolvedbygl.GLSmallBusiness
author: Adrian93Box
---

# Create a new customer in My Business by GL

Use only when explicitly asked to add a customer in the My Business by GL iOS app. Customer contact and address records are private: never read or report other customers in the list, and never invent missing fields.

If iOS shows a contacts, notifications, or system permission prompt, stop and ask the user which option they want.

## Gather required details first

Before opening the form, make sure you have every required field from the prompt or by asking the user via `request_human`:

- Required: First name, Last name, Email, Phone number, Billing street address, Billing city, Billing state, Billing postal code, and whether the service address matches the billing address (`Yes` or `No`).
- Required when service address is `No`: Service street address, Service city, Service state, and Service postal code.
- Optional (leave blank if not provided): Middle name, Business name, Additional phone number, Billing Apt or Suite, and Service Apt or Suite.

Ask only for details that are missing from the user's prompt. Do not tap `Import from Phone Contacts` unless the user explicitly asks to import from iOS Contacts.

## Open New Customer

1. Open `com.evolvedbygl.GLSmallBusiness` and ensure you are on the `Contacts` tab landing screen.
2. Tap the `+` button in the top navigation bar, to the left of `Select`, to push the `New Customer` form.

## Fill the form

1. Starting below `Import from Phone Contacts`, fill each provided text field from top to bottom.
2. When a lower field is covered by the iOS keyboard, dismiss the keyboard or scroll above the keyboard before filling it so focus stays on the intended field.
3. Scroll down to the `Same as billing address` toggle (enabled by default):
   - If the service address matches the billing address, leave the toggle enabled.
   - If the service address is different, tap the toggle once to disable it, then fill the revealed Service Address fields from top to bottom.

## Save and verify

1. Confirm all entered values match the user's details before saving.
2. Once `Save` in the top-right navigation bar is enabled, tap `Save` once.
3. Read the saved customer detail screen and confirm the contact and address sections display the values you entered before reporting success. Do not tap `Save` a second time if the form has already closed.
