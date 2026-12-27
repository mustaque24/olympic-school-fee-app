OLYMPIC SCHOOL FEE SEARCH — ANDROID INSTALLABLE WEB APP

IMPORTANT
- This package is an installable PWA (web app), not a compiled APK.
- It uses Supabase Auth and your existing students / fee_payments tables.
- It uses the Supabase Publishable key only. Never use a service_role or secret key.
- Your existing Row Level Security policies must remain enabled.
- Offline records are saved in the browser's local storage on the phone. Protect the phone with a screen lock.

STEP 1 — Configure
Open config.js in Notepad.
Replace:
  https://YOUR_PROJECT_REF.supabase.co
with your Supabase Project URL.
Replace:
  YOUR_PUBLISHABLE_KEY
with the Supabase Publishable key.
Save config.js.
Do not send anyone the key or your .env file.

STEP 2 — Host over HTTPS
The app must be hosted on an HTTPS website for Android installation and service-worker offline support.
You can use a free static host such as GitHub Pages. Upload all files in this folder to the site root.
Do not upload your .env file or Excel workbook.

STEP 3 — Android installation
Open the HTTPS app URL in Chrome on Android.
Sign in using the Supabase Auth email and password.
Tap Chrome menu (three dots) > Install app or Add to Home screen.

STEP 4 — First offline refresh
While online and signed in, tap Refresh records.
Wait for the completion message. This stores a local copy for offline searching.
When new fee records have been synced from the laptop to Supabase, open the app online and tap Refresh records again.

DATA NOTES
- The app searches by student ID or student name.
- It displays payment rows associated with the selected student ID.
- The balance shown is the latest recorded payment-row balance, not a recalculated total.
- Students with no linked Student ID in Data Stock may not show payment history.
- If student ID is missing in an old payment row, the app cannot safely match it by name.

SECURITY
The app requires Supabase sign-in. Do not make tables public and do not disable RLS.
Keep your Supabase password private. The Publishable key is designed for client-side use only when RLS is correctly configured.
