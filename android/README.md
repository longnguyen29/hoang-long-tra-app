# Hoàng Long Sync · Android 10+

Install the signed test APK alongside the previous recorder. The package vn.hoanglong.sync has its own storage permissions and uses a disposable CI test key. Keep existing recordings and the previous app. A new CI signing key cannot update a previous installation in place.

On the authenticated admin website open Bán hàng → Cuộc gọi → Ghép Android → Tạo mã. Enter that one-use code within ten minutes in the Android app. Use only your own admin code. One paired recorder per account. Pairing a replacement invalidates the previous device. Revoke on the website if lost. Newly recorded audio is uploaded over any network after consent and stop. Old files are never scanned for upload.

Place the recorder near the iPhone loudspeaker. Confirm consent, optionally name the contact and choose channel. Start and stop manually. Monophonic AAC at 96 kbps, maximum 29:50. Local copies remain in shared Music/HoangLong. Keep the device locked when unattended. Sharing to Drive is optional and manual.

Test with a short conversation, verify audio, transcript, summary and facts marked for review. Repeat offline, then restore network. Android JobScheduler retries with backoff across reboot. A force-stop can require reopening the app. Keep local files until confirmed. When pairing is revoked or a recording is too large for automatic processing, import manually in the admin page.

Build with JDK 17 and Android SDK platform 35, build-tools 35.0.0. Run bash android/build.sh. Only the signed test APK goes into the Actions artifact.
