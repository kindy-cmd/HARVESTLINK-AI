# EthioFarm free setup

Use the existing **ethiofarm-preview** service. Keep Render on **Free** and Supabase on **Free**. No SMS provider, domain purchase, paid disk, Supabase service-role key or new Render service is needed. Do not enable billing or accept a paid upgrade. If a provider requires billing, stop and use the demo or the offline guides.

## 1. Create a new Supabase database

1. Open [Supabase](https://supabase.com/dashboard) and sign in. Choose a free organization, then **New project**.
2. Name the project **EthioFarm**. Choose a nearby region where you are allowed to store the data. Use a new project dedicated to EthioFarm.
3. Generate a long, unique database password. Save it in a password manager. Select **Create new project**.
4. When ready, open **Connect**. Choose **Connection string**, **URI**, **Session pooler** (port **5432**). Copy the full PostgreSQL URI. Use the pooler host displayed by Supabase. Keep the password placeholder. The project web URL, direct IPv6 host and transaction pooler are different.
5. Leave the Data API disabled if offered. Never expose the ethiofarm schema through the API. The backend creates the schema and tables automatically at startup. No SQL paste or storage bucket is required.

## 2. Set secrets in Render

In [Render](https://dashboard.render.com/), open the existing **ethiofarm-preview** web service, then **Environment** → **Edit** or **Add Environment Variable**. Enter the following five rows as separate key and value pairs. Do not include quotes or paste these into GitHub or chat.

| Key | Value |
| --- | --- |
| DATABASE_URL | Supabase Session pooler URI, leaving [YOUR-DATABASE-PASSWORD] or [YOUR-PASSWORD] in place |
| SUPABASE_DB_PASSWORD | The original database password, including any symbols, with no URL encoding |
| SESSION_SECRET | Generate a new random 48-character value. Keep it stable across deployments |
| KINDYE_SETUP_CODE | A different random 48-character value, privately given only to Kindye |
| NAHOM_SETUP_CODE | Another independent random 48-character value, privately given only to Nahom |

Use Render’s generator if available, or a password manager. Protect the Render account with two-factor authentication. Anyone with dashboard secret access could claim an unused owner account. Keep HTTPS_ONLY set to 1. Do not add an SMS or OpenAI key.

Choose **Save, rebuild, and deploy** or the equivalent. If needed, use **Manual Deploy → Deploy latest commit** on main. Keep the existing start command ending in preview_site:app. Verify the latest deployment completed successfully.

Check [the status page](https://ethiofarm-preview.onrender.com/status). Look for `"mode":"shared"` and `"database":"connected"`. The value `"gemini":"off"` is expected for school use. The status page reports configuration only for Gemini and never sends an AI request.

## 3. Activate the owners

1. Open [EthioFarm](https://ethiofarm-preview.onrender.com/) in a fresh private browser tab. Look for **Shared market**. If you still see sample roles, stop and check the deployment. Do not enter private information in the test website.
2. Each owner selects **Sign in → Owner setup**, chooses their own name, enters only their private setup code and sets a new personal password with at least 10 characters. Do not use the activation code as the password.
3. Save the recovery code privately when it appears. It is displayed once. For subsequent sign-ins, use the full owner name and the new password. Keep SESSION_SECRET stable or recovery codes and sessions will be invalidated.
4. After both owners have signed in successfully, remove the two setup variables from Render and redeploy. Existing accounts keep their access. No setup code can be used to sign in or reset an existing owner.
5. The username signup does not use SMS. The named owner accounts are authorized by possession of their respective setup codes. Regular members get no admin privileges. The public phone numbers cannot activate a privileged account.

## 4. Test across two devices

- On device A create a Farmer using **Sign in → Create account**. Save the recovery code. On the owner dashboard open **Admin panel**, check the applicant and select **Approve**.
- Sign back in as the farmer and publish a test listing. Use a picture you can share publicly and fictional contact details.
- On device B register as a Buyer. Find the listing, save it, message the seller and make an offer. On A open **Offers → Refresh** and counter or accept. Refresh B and verify the matching status.
- Restart the service after the pilot test and confirm that both accounts and an active test listing with its photo survive. The demonstration's temporary data is deliberately not imported.
- Use **Forgot password** with the username and recovery code if needed. Save the replacement recovery code. Old sessions and the previous code are invalidated.

## 5. Test the free Crop Doctor

No AI account or API key is needed. The shared service includes [two local models](models/README.md). On the [status page](https://ethiofarm-preview.onrender.com/status), look under `leaf_models` for `"potato":"Husain MobileNetV2"`. The other crops use CropGuard. The top-level `crop_doctor` value stays `CropGuard` for older browsers. Check that `gemini` is `off`. If you see the old page, close all EthioFarm tabs and reopen the site.

1. Open [Crop Doctor](https://ethiofarm-preview.onrender.com/?page=crop-doctor) and sign in as an approved member or owner. Look for **AI leaf check**.
2. Select maize, potato, tomato or bell pepper. Choose a sharp daylight photo of one leaf. Keep people and identifying details out of the photo.
3. Read the notice and select **Analyze photo**. For a classroom example, try this [PlantVillage maize photo](https://raw.githubusercontent.com/spMohanty/PlantVillage-Dataset/master/raw/color/Corn_%28maize%29___Common_rust_/RS_Rust%201563.JPG) with **Maize**. It is labeled common rust.
4. Check **Your name → Diagnosis history**. Only written advice from a match is saved. To test a mismatch, try the same photo with **Bell pepper** selected. A request for another picture should leave history unchanged.

To check the potato update, select **Potato**. Try the [PlantVillage early-blight example](https://raw.githubusercontent.com/spMohanty/PlantVillage-Dataset/master/raw/color/Potato___Early_blight/001187a0-57ab-4329-baff-e7246a9edeb0___RS_Early.B%208178.JPG) or the [Holeta late-blight example](https://raw.githubusercontent.com/yardimciserdar/Potato-Leaf-Project/cf3e0e5b4926905e988fd72dd9948eb73f49a7df/Potato_health/Late%20Blight/Late_Blight%20%28457%29.jpg). Both produced possible matches in our mobile browser test. Most Holeta photos gave no clear answer. An unclear result cannot rule out disease.

If the result is unclear, follow the tip and tap **Try another photo**. The form keeps the selected crop. Choose a different photo and review the consent checkbox again before submitting. If the button is missing, open the [updated Crop Doctor page](https://ethiofarm-preview.onrender.com/?page=crop-doctor&guide=10) while online.

For a classroom example of uncertainty, try [this Holeta photo labeled late blight](https://raw.githubusercontent.com/yardimciserdar/Potato-Leaf-Project/cf3e0e5b4926905e988fd72dd9948eb73f49a7df/Potato_health/Late%20Blight/Late_Blight%20%28459%29.jpg) with **Potato** selected. In our browser test the model could not identify the disease confidently. The **Potato field guide** shows both sets of symptoms for comparison. Neither is a diagnosis, and the scan stays out of history.

A match is a suggestion. Confirm it with a local extension worker before treating a crop. With no connection, use the Field guide and Academy.

## 6. Optional Google Gemini integration

**For a Grade 11 or other minor-facing website, leave Gemini disabled.** Keep the local models, the Field guide and EthioFarm Academy available. An adult owning a key alone does not make a school-facing deployment eligible.

For a separate, eligible deployment restricted to adults, first review [Google’s terms](https://ai.google.dev/gemini-api/terms), [availability](https://ai.google.dev/gemini-api/docs/available-regions) and [free quotas](https://ai.google.dev/gemini-api/docs/pricing). Only proceed if the account, region, audience and intended use qualify.

1. An eligible adult opens [Google AI Studio](https://aistudio.google.com/apikey), chooses **Create API key**, selects a project without billing and saves the key privately. Keep billing disabled. Use a dedicated project with API restrictions where supported.
2. For that adult deployment only, add GEMINI_API_KEY in Render. Set GEMINI_MODEL to a currently available free, image-capable model ID shown by Google. The code defaults to gemini-2.5-flash-lite if no model is supplied. Model availability changes. Set GEMINI_ADULT_PILOT to 1 only after restricting participation to eligible adults and reviewing consent. The flag itself is not age verification.
3. Redeploy. Approved adults can open Crop doctor, review the notice and try a plant-only photo or farming question. Avoid personal data. Free submissions may be reviewed or used for product improvement. Responses are uncertain. Confirm severe issues with a local extension worker.
4. If quota runs out, use the guides and wait. No automatic paid provider fallback exists on the free service. To turn it off, remove GEMINI_ADULT_PILOT and the key.

## Troubleshooting

- **Crop Doctor only shows the guide** — Open [status](https://ethiofarm-preview.onrender.com/status). With `mode` set to `shared` and `leaf_models.potato` set to `Husain MobileNetV2`, reopen the [direct Crop Doctor link](https://ethiofarm-preview.onrender.com/?page=crop-doctor) to load the current page. With `mode` set to `demo`, check DATABASE_URL. If `leaf_models` is missing in shared mode, check the live commit in Render. Deploy the latest main commit if needed. If the build cannot find ai-edge-litert, check whether a PYTHON_VERSION setting overrides the project's Python 3.12 selection.

- **Demo still visible** — Check DATABASE_URL is on the web service, not only in the Blueprint. Verify main deployed. Close old tabs and open a private tab to clear the previous service worker.
- **Build or startup failure** — Check that SESSION_SECRET has at least 32 characters, the project is active and the URI is the session pooler. Verify the database password. Do not disable TLS verification. Share only redacted error text.
- **No listings** — A new shared database is empty. Example prices and temporary sample accounts stay in the demo.
- **Owner setup rejected** — Use two distinct random setup values at least 32 characters long. Check the selected name. If already registered, use sign-in or recovery.
- **Data quotas** — Compressed marketplace photos count toward database storage. The pilot caps photo payloads collectively at 100 MB. Monitor the full database and bandwidth in Supabase. Free services may pause. Export encrypted backups regularly and practice restoring them before using real records.


### If Render reports a DB error

Read the first DB code in the latest deployment's logs. Requests from the old instance can still return HTTP 200 during a failed deployment. Share only the short code. Never share a connection string, setup code or password.

| Code | What to check |
| --- | --- |
| DB-URI, DB-POOLER, DB-PROJECT, DB-DNS | Copy the complete connection string again from Supabase → Connect → Session pooler. Check the current project's username, host and port 5432. |
| DB-PASSWORD, DB-AUTH | Set SUPABASE_DB_PASSWORD to the database password as originally generated, without URL encoding, wrapping quotes or surrounding spaces. |
| DB-TLS-HOST | Check that the hostname matches the Session pooler shown in Supabase → Connect. |
| DB-TLS-CA, DB-TLS-FILE | Check that Render deployed the version with the [Supabase roots](certs/README.md). Leave PGSSLROOTCERT unset for the standard setup. An explicit value replaces the bundle and must point to a readable, trusted CA file. |
| DB-TLS, DB-DISCONNECT | Check the project's health and Supabase pooler logs at the time of the failed connection. Keep certificate and hostname verification enabled. |
| DB-LIMIT | Check active pooler connections before starting another deployment. |
| DB-NETWORK, DB-TIMEOUT, DB-CONNECT | Check Supabase project health, pooler availability, network restrictions and database logs for the same timestamp. |
