# Linen Khadi mobile apps

## Open on Windows or your phone

The store stays in demo mode. Connect Windows and the phone to the same Tailscale account. Keep the PC awake. The private gateway checks the device list when it starts, so restart the launcher after adding a new device.

| App | Windows browser | Expo Go | Installed folder |
| --- | --- | --- | --- |
| Customer | http://127.0.0.1:4180 | exp://100.91.238.97:8444 | Desktop\LKB-App |
| Owner and staff | http://127.0.0.1:4190 | exp://100.91.238.97:8445 | Desktop\LKB-Admin |

Scan Scan-with-Expo.png in the appropriate folder using Camera on iPhone or the Expo Go scanner on Android. Use SDK 58 compatible Expo Go. If the QR opens an older view, close that project in Expo Go and rescan. Re-enter your login after the backend restarts. Use fictional details for checkout. User actions change the shared preview inventory. The automated test data is separate.

After reboot, start Desktop\LKB-Mobile\start.cmd first. Wait for the website at http://127.0.0.1:4174/shop/. Then run Start app.cmd in each app folder and leave both launchers open. Windows does not need to be accessible over the public internet. Do not enable a public tunnel. The first run was started in the background. Do not start duplicate copies.

## Admin workflows

- Open Store for reports, inventory, staff, customer notes, store policies, system health, queued notifications, email retries and security. Security shows owner activity and password change. Use a separate test account to try each role.
- Add stock or dispatch staff under Store → Staff. Sign out of the owner account, select Staff sign in, then open the appropriate workspace. End shift closes the staff session. Revoke unused accounts under Staff.
- Under Bulk inventory, search by SKU, set stock, price or cost, and confirm the selected batch. Purchases increases stock and records supplier and cost. Stock history shows movements. Use the camera scanner on phones with permission or type a SKU.
- Reports uses India calendar months, excludes refunded orders and recognises COD on delivery. Missing unit costs prevent a complete estimated profit. CSV exports are initiated by the user. Open an order to print a practice invoice.
- Import CSV accepts up to 100 new drafts. Use the exact first row below. The second and third rows are examples. Choose photos before publishing.

```csv
id,name,color,price,weight,type,options,quantity
FAB01,Cotton,Ivory,700,200,fabric,1.5|2|2.5,20
KUR01,Kurta,Blue,1400,350,garment,S|M|L,3|5|4
```

- In Shop details & checkout, edit contact details, banners, delivery, policy text and feature switches. Store rules controls COD, tax fields, return period and low stock. Provider-dependent features still need provider configuration. No live charges, payouts or courier bookings were enabled.
- Use Inbox to handle cancellation, return, exchange and review decisions. A COD return can start a simulated payout after inspection. The dashboard refreshes on foreground or manual refresh.

## Biometrics and notification readiness

App lock is opt-in in Account or Store under This device on a supported phone. The lock protects an already signed-in session after backgrounding. Device passcode fallback can be offered by the OS for app unlock. For password sign-in in a signed build, the optional Save this login switch protects the username and password (owner password only for admin) with device biometric authentication through Expo SecureStore. It performs normal sign-in and still requires a fresh authenticator code if enabled. Email OTP remains separate. Forget biometric login or explicitly sign out to remove the saved login. A change to enrolled biometrics may require fresh enrolment. Use it only on a trusted personal device.

Remote notifications and saved biometric sign-in are intentionally unavailable in this Expo Go preview. Face ID requires a separate iPhone build. The native integration uses the same backend event queue as browser push. It supports new orders, COD and low stock for the owner, plus order changes and watched product restocks for members. It sends a generic alert, event type and delivery token to Expo without order IDs, names, prices or addresses. The token is private. The Windows server needs outbound internet to send through Expo, FCM and APNs. No public inbound port is required. Notification taps open Orders, low stock, Shop or order updates. The store remains private.

## Private signed builds still needed

No cloud project was created or uploaded. Before any build submission, agree on the account and private build provider. You can keep the API on Tailscale for internal testing.

1. Provide two Expo project IDs under your Expo account, one for each app. Use the customer identifier com.linenkhadibhandar.shop and admin identifier com.linenkhadibhandar.admin unless new identifiers are agreed.
2. Register both Android packages in Firebase. Supply the corresponding google-services.json as a private build file via LKB_FIREBASE_FILE for each Android build. Configure the FCM v1 service account through the build provider. Keep private keys out of the repository and chat.
3. For iOS, use Apple Developer membership and register both app IDs, push entitlements, signing certificates, APNs credentials and test iPhones for internal distribution. Use a Mac or an authorised remote builder.
4. For each app set LKB_EXPO_PROJECT_ID and EXPO_PUBLIC_STORE_URL in its build environment. The URLs for the current Windows PC are http://100.91.238.97:8444 for customer and http://100.91.238.97:8445 for admin. These private HTTP endpoints use the encrypted Tailscale connection. The network plugin restricts the Android cleartext exception to the configured host. Set the Android configuration file as a build environment file outside the repository. Do not put provider secrets into EXPO_PUBLIC variables.
5. A private internal distribution profile is supplied in eas.json. Review the build inputs before authorised submission. An internal build still transfers source to the chosen builder. No store listing is needed. Keep both Windows gateways running for API access.
6. When credentials and test phones are ready, restart only the backend with LKB_NATIVE_PUSH=yes in its environment. Set EXPO_ACCESS_TOKEN privately on the server if Expo push access security is enabled. Neither is set by this installation. Existing browser alerts use the separate web push transport.
7. Install the signed builds on real devices. Opt in under This device, allow alerts and test a member order from a different device. Lock the admin phone, check the incoming order alert, then pack it and check the customer phone. Repeat for shipment, stock and order changes. Verify opt-out and logout stop delivery. Check biometric cancellation, re-entry, disabled biometrics, fresh MFA, network loss, print, camera and photo picker on both platforms.

## Repeat automated checks

Node 24 and Edge with Playwright are used on this PC. Each app has qa.cjs and device-test.cjs. Use npm ci after extracting a source copy. Build the optional browser view in each app folder with node node_modules/expo/bin/cli export --platform web --output-dir web-build. Set LKB_TEST_STORE to the full store source folder and LKB_CUSTOMER_APP to the customer app folder for the linked admin test. With Playwright installed run node qa.cjs then node device-test.cjs in each app. The admin test uses ports 4192–4194 and customer uses 4178 and 4182. Tests create temporary demo databases. Device tests substitute native modules and cannot validate a real phone.

The backend changes in the archive are a patch for the existing store. The installed copy is already updated. Run node --test test/*.test.mjs in the existing backend folder with SHOP_DB=:memory: and SHOP_MODE=demo in a separate test process. Never change these settings in the normal store launcher.

