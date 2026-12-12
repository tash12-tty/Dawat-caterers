# Dawat Caterers handover

Based on GitHub main at `92624ab`. The customer page is `index.html`. The private CaterPro dashboard is `caterpro_auth.html`. Serve both pages and `firebase-client.js` over HTTPS with the same relative paths. For local development use an HTTP server on localhost. Opening the HTML as a local file prevents normal module loading.

## How one order travels

1. The booking form checks the required contact and event details, package and selected extras. It assigns a reference the customer can quote on the phone.
2. Firestore stores one document in `orders` with that reference, name, phone, email, event type, guest count, date, time, venue, menu, extras, special requests, Pending status, priority and creation time. The receipt appears after the write succeeds. Pending means the owner still needs to confirm the booking.
3. The owner signs in with Firebase Authentication. Firestore checks for an `owners/{uid}` document when the dashboard requests orders. Firestore rules enforce access independently of the page.
4. A Firestore listener on the owner page receives new and changed orders while the page is open. Opening a card shows its details. Editing or confirming updates the same document. Customer orders are retained when editing their source and priority.
5. The rate buttons use the original time-to-event and guest-count thresholds locally. No external AI account is needed. Read badges are session-local. The customer receipt is a submission acknowledgment. The existing contact workflow is a phone call.

## Live owner access verified on 12 December 2026

Email/Password sign-in is enabled. The designated account has a document in the owners collection at its Firebase UID. Published Firestore rules allow order management for that membership. In the Rules Playground, reading the same order succeeded for the owner UID and was denied for a signed-out visitor and an unrelated signed-in UID. The deployed rules validate the customer field list, values and server timestamp. App Check is enforced for Firestore. Owner membership requires the string field `role` set to `owner` on the matching UID document. The hosted order flow passed a two-tab test on 12 December 2026.

## Pre-launch work in order

| Work | How to finish and check |
|---|---|
| Inspect the existing project | Review the published Firestore rules, existing collections and a redacted historical order. Compare field names and types. Preserve any existing permissions required by other applications when merging the supplied rules. Review deployed website URLs and hosting source. |
| Set up owner access | Enable Email/Password in Authentication. Create the owner's account and copy its UID. In the console create a document in the owners collection with that UID as its document ID and the string field `role` set to `owner`. Delete the membership document to revoke the role. Arrange owner account recovery and test sign-out. |
| Configure App Check | Check that the web app and the reCAPTCHA v3 site key in firebase-client.js belong together. Check both website domains in the provider settings and Firebase Auth authorized domains. Verify successful token requests on each approved domain. Review failed requests, usage alerts and spam controls. |
| Test database rules | In the emulator or staging project verify a valid anonymous submission succeeds. Check that anonymous and ordinary signed-in users cannot list, read, modify or delete orders or grant themselves owner access. Check invalid submissions are rejected. Verify owner reads and manual writes. Publish reviewed rules with the Firebase console or CLI after confirming the target project. |
| Confirm the business details | The form accepts 10 guests but the booking note advertises 50. Agree the minimum and align the form, message and rules. Verify the phone number, email, menu portions, service area, testimonials or claims, promised callback time and booking terms. Explain how customer contact and venue data are used and how long orders are retained. |
| Test both pages together | Sign in as owner in one browser and submit a synthetic customer booking in another. Compare the receipt ID and every field, including quantities and special requests. Edit the order, change status, refresh, disconnect and reconnect. Check a historical order, filters, calendar, mobile navigation, keyboard use and failed submissions. Check retry behavior after an interrupted submission for duplicate orders. |
| Publish and hand over | Deploy both pages with firebase-client.js to their intended HTTPS domains. Repeat the paired-browser test there. Verify quota alerts, access recovery, backup/restore and the owner's procedure for confirming a request. |

## Verification in this workspace

JavaScript syntax was checked for both pages and the shared Firebase module. A synthetic test ran the actual customer submit function with an in-memory write, compared its confirmation ID to the saved record and checked the owner card for contact, event, time, package, venue, extras and special requests. It also checked display of an older order using alternate field names. Run `node check-access.cjs` to exercise simulated authentication, permission, connectivity and sign-out cases.

## Hosting and access recovery

Both pages are deployed on Firebase Hosting at https://dawat-caterers.web.app/ and https://dawat-caterers.web.app/caterpro_auth.html. The published files were verified against the local release. The public reCAPTCHA key matches the registered site and its allowed domains include dawat-caterers.web.app. The owner document previously pointed to a retired UID. After the membership was moved to the current account UID, the signed-in dashboard opened with Retry connection. A test booking arrived without refresh, including extras and special requests. The owner marked it Cancelled. If an account is recreated, verify the new UID in Authentication and transfer the existing membership to that exact UID. Verify the old UID no longer grants access. Never grant access based only on a typed email address.

To reproduce the hosting release, run these commands from the repository root with Node.js and the Firebase CLI installed. The first command stages only the public website files.

~~~sh
node stage-hosting.cjs
firebase deploy --only hosting --project dawat-caterers
~~~

Run the synthetic booking check with `node --experimental-vm-modules check.cjs`.

## Security checks

Owner sessions use tab-scoped Firebase persistence. Each staged page includes a script policy generated from the exact application scripts. Regenerate the public files after editing HTML. Only the two HTML pages and shared Firebase module belong in the hosting directory.

Run `node check-access.cjs` and `node --experimental-vm-modules check.cjs` for the offline checks. For the database checks, install `firebase` and `@firebase/rules-unit-testing` locally with npm and start a Firestore emulator on 127.0.0.1 port 8491 for project `demo-dawat`. Run `node check-rules.cjs`. It clears only that local demo database. The suite covers valid bookings, field validation, owner permissions, and denial of ordinary access to private orders and membership changes.
