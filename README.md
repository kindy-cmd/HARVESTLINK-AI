# EthioFarm

Grade 11 agriculture website for Ethiopian farmers and buyers. See [the project proposal and defense notes](DEFENSE.md).

## Shared market on the free plan

Follow the [step-by-step Supabase, Render and optional Gemini guide](SETUP.md). The same Render entry point runs a temporary demo until DATABASE_URL is configured. A configured database failure stops startup instead of silently dropping into sample mode. The free shared deployment uses passwords, recovery codes and private owner setup. No SMS or paid AI provider is used. With Gemini disabled, [Crop Doctor](models/README.md) runs Husain MobileNetV2 for potatoes and full-precision CropGuard for maize, tomato and bell pepper on the EthioFarm server. Both are experimental. An unclear result can still mean disease. Approved members can screen leaf photos without an API key. The Field guide and Academy are available when the site is cached.

## Run locally

Use Python 3.12 and a browser. No installation on the farmer's phone is required.

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m unittest -v
.venv/bin/gunicorn --no-control-socket --timeout 60 -b 127.0.0.1:3000 preview_site:app
```

Open port 3000 locally with no database variables for the sandbox. For local username testing with SQLite, run FREE_ACCOUNTS=1 .venv/bin/python app.py on loopback with private owner setup variables. For a private classroom rehearsal without provider accounts, run `.venv/bin/python demo.py` instead. Open port 8787 on the same computer. Use fictional phone numbers only. The terminal simulates incoming SMS, all records are temporary and AI is disabled. Never expose this simulator through hosting or tunnels. The tests use their own temporary database.

## Free test deployment

[Launch setup on Render](https://render.com/deploy?repo=https://github.com/kindy-cmd/HARVESTLINK-AI)

Use the default render.yaml blueprint and confirm the free plan. This is a setup link. Render assigns the live URL after account authorization and deployment. Free services may sleep and take time to restart.

With no DATABASE_URL configured, the test server uses preview_site:app with one worker. Select Buyer to offer on demo maize, then Farmer → Offers to reply. Select Admin to test approvals and prices. Each browser gets a separate temporary database. Use fictional information only. Cookies are required. The server clears demo records on restart and disables real SMS and billed AI calls. This test mode cannot support a real marketplace.

## Legacy paid option (skip this for the free project)

The included Render Blueprint uses a **paid** single-instance service and persistent disk. Review prices before provisioning. Import render-production.yaml from the repository in Render, configure the variables below securely and check the assigned HTTPS domain from a phone. No public deployment is implied by this file. Static-only hosting or a serverless ephemeral disk would lose data.

- Set HTTPS_ONLY=1 behind an HTTPS-only ingress that redirects HTTP. Only the two primary owner numbers in accounts.OWNERS receive admin access at verified signup. Registration order does not confer privileges. The secondary contact is for calls only. Keep non-HTTPS development servers private.
- AFROMESSAGE_TOKEN authorizes SMS. Depending on gateway configuration, set AFROMESSAGE_FROM and AFROMESSAGE_SENDER for the approved identifier and sender. Test delivery to both carriers before rollout.
- OPENAI_API_KEY enables billed analysis through api.openai.com. Photos are resized and sent to OpenAI. Advice is stored privately, scan images are not retained on the server. Marketplace photos are public. Use local professional advice for severe symptoms.
- Browser forecasts use [Open-Meteo](https://open-meteo.com/), CC BY 4.0, cached for two hours. Check service terms before commercial use.
- ETHIO_DATA points to private persistent storage (default instance/). Keep the SQLite database, session key and JPEGs outside the public static directory. Stop writes and back up that directory weekly to protected storage. Test restoration before launch. Preserve the key between restarts. Do not commit credentials or data.
- Before a public pilot, configure proxy-level rate limits, check provider delivery and costs, obtain local language and privacy review, and verify retention, deletion and cross-border hosting obligations. Existing username-only records, if any, require trusted migration to verified phones. No legacy password endpoint is enabled.
- Static assets are cached on HTTPS or localhost. When changing scripts or styles, update the version in static/index.html and the matching cache name and URLs in static/sw.js. With consent, an open signed-in page can queue listings and legacy scans in IndexedDB. Crop Doctor leaf checks are never queued. Keep the page open or revisit with the same account to retry. Avoid shared devices. Live browsing, account changes and analysis require connectivity.

## Marketplace assets

The header and marketplace use local assets. The highland scene and sample produce images are AI-generated. Seller photos take precedence. The words **Sample photo** identify a generic product illustration when the seller did not provide an image. Sample listings carry an **Example** label and never enter the shared market. The **Hide listing images** preference skips market photos and the banner image. The offline cache includes the interface and fonts without preloading photos.

[DM Sans](static/dm-sans-license.txt) and [Lora](static/lora-license.txt) are bundled from Fontsource under the SIL Open Font License. The icon set includes [Lucide](static/lucide-license.txt) and custom symbols. Older Noto Emoji assets via @svgmoji/noto remain available for cached clients under Apache 2.0. See the license files in `static/`.
