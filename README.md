# Linen Khadi Admin

## Open the private preview

Keep the Windows PC awake with Tailscale connected. On your phone connect Tailscale under the same account as this PC. Use Expo Go compatible with SDK 58. Scan Desktop\LKB-Admin\Scan-with-Expo.png with the iPhone Camera or Android Expo Go scanner. Allow local network access if prompted. If you just added a new device, restart the admin launcher to refresh its same-owner device list.

Use your existing store owner password. If your backend requires an authenticator code, enter it in the second field. The admin app has its own sign-in cookie. Passwords are not saved by the app. Sign out from Store when finished.

You can also open http://127.0.0.1:4190 on this PC. The customer preview stays separate at http://127.0.0.1:4180.

## Restart after a reboot

1. Connect Tailscale on Windows. Open Desktop\LKB-Mobile\start.cmd if the original backend is stopped. Wait for http://127.0.0.1:4174/shop/ to load.
2. Open Desktop\LKB-Admin\Start app.cmd. Keep its window open. This refreshes the admin QR. No need to run the customer Expo launcher for admin tasks.
3. Optionally run Desktop\LKB-App\Start app.cmd for the separate customer preview.
4. Use Ctrl+C in the admin launcher window to stop it. Avoid starting a second copy. The initial background run can also be stopped by restarting Windows.

The admin launcher requires demo mode. It binds Metro to loopback 8082 and the PC web view to loopback 4190. It exposes the mobile preview only on the PC's Tailscale IPv4 address at port 8445 to same-owner Tailscale device addresses known at startup. Traffic uses HTTP inside Tailscale. Do not expose the launcher or Metro publicly. No public tunnel, hosted build or live payment configuration is needed.

## Check the app on a phone

Changes after login affect the shared demo database. Use sample data. To test without a sale, start with a hidden product.

- Today shows demo order value for the current Indian calendar day, the fulfilment queue, inventory alerts and customer care. Pull down to refresh or tap Refresh. The app also refreshes on return to the foreground when no edits are in progress.
- Products lets you filter by type, stock and visibility or search by SKU. Create a hidden sample with a unique SKU, price, weight and cover. Try the phone photo picker, gallery, keyboard and back navigation. Add up to three gallery photos. Fabric uses half-metre increments and a shared roll. Garments have quantities per size. Switch on visibility and verify the item in the customer app after refresh. Hide it when finished.
- Orders shows customer details, line items and totals. Place a simulated order from the customer app, refresh Orders, pack it, enter fictional tracking details and mark it shipped and delivered. Confirm the customer sees each status. Refunds here are simulated.
- Inbox handles customer requests and review publication. Use a member order to try cancellation before shipping or a review after delivery. Confirm actions only on sample data.
- Store manages contact information, delivery fees and PINs, feature flags, slider selections, coupons and the customer directory. Blank delivery PINs keep the demo format-only. Turning on a provider flag alone cannot enable an unconfigured service.
- Sign out and reopen to confirm the owner sign-in page returns.

See PRIVATE-MOBILE.md for the new owner tools, staff roles, native build requirements and updated test procedures.
