# EthioFarm | Grade 11 Agriculture

## Proposal

A farmer may know the asking price for a crop but still lose money transporting it to a distant buyer. EthioFarm helps Ethiopian farmers compare prices, negotiate directly and estimate what they will keep after costs. Its goals are higher farm income, less waste and earlier attention to plant problems. Measuring those outcomes requires a field trial.

## Free shared pilot

With the [free setup](SETUP.md), PostgreSQL on Supabase stores records and compressed listing images in a private schema. Flask enforces user permissions. Direct browser access to the database is not used. Free registration uses a username and password. Users save a one-time recovery code, and each owner claims their account using a private activation code. These flows replace SMS in the free pilot. No sample accounts are available on a shared database.

Choose the mode you actually demonstrated. The classroom sandbox uses temporary SQLite and a role switcher. The paid SMS and OpenAI examples below describe the separate legacy backend. The shared school site runs two pretrained classifiers on its own server alongside the field guide and Academy. Do not claim a working live AI diagnosis, real SMS, or field-level results without evidence.

## Six-slide presentation and demonstration

1. **Reach farmers by browser.** Open the website at phone width, switch languages and explain why no download is required. The interface supports English and Amharic with selected Afaan Oromoo content. A service worker caches static resources. It cannot provide live accounts, weather or AI offline.
2. **Connect sellers and buyers.** Activate both owners privately in shared mode. Then register a farmer and buyer in separate browser profiles. Approve the farmer in the admin panel. Post a crop, filter by location and price, send a message and counter an offer. Acceptance closes the listing. Partners arrange payment and delivery directly.
3. **Compare real costs.** Enter a dated cooperative price with its source. Distinguish it from asking prices and clearly marked examples. Selling 50 kg at 80 ETB/kg brings 4,000 ETB revenue. After 500 ETB production, 125 ETB transport and 100 ETB other costs, expected profit is 3,275 ETB.
4. **Reduce waste.** Post teff straw under animal feed and use the feed filter. Check quantity, location and suitability with the seller. Avoid moldy or contaminated feed.
5. **Check crop health.** Select maize, potato, tomato or bell pepper. Photograph one affected leaf in daylight. The browser compresses it. The server checks the image and its reflection with [Husain MobileNetV2 for potato or CropGuard for the other crops](models/README.md). For some uncertain potato blight results it also checks a rotated view. Show the written guidance or tap **Try another photo**. Only matched advice appears in the member’s history. In the Holeta sample used to develop this check, it flagged 27 of 67 late-blight photos and raised 2 false alarms among 362 healthy photos. The remaining 400 photos were inconclusive. The sample contained no early blight. We cannot generalize these results across Ethiopia. Consult a local extension worker before treatment.
6. **Plan around weather.** Select a nearby town and explain how rain probability affects the decision to cover harvested grain. Forecasts are estimates for selected coordinates. Compare with local conditions before acting.

## Questions from judges

**How does the legacy local version store data?** The browser sends requests to a Python Flask server. SQLite stores users, listings, offers, messages, prices, advice and audit events on one persistent disk. A category distinguishes feed. Flask checks permissions. The current version does not use Supabase or PostgreSQL row-level security.

**How does the optional SMS version work?** The server normalizes Ethiopian mobile numbers to +251 format. A six-digit SMS code expires after five minutes. The server retains a keyed digest and limits attempts. Verification and PIN creation happen together. Argon2 hashes the PIN. An expiring JWT in an HttpOnly cookie identifies the member. The server checks the session version and current permissions on each request.

**What if a SIM is lost in the SMS version?** A working SIM allows SMS reset and revocation of earlier sessions. For a replacement SIM, an administrator verifies the member in person and sends a code to the unused replacement number. A private recovery word can initiate a 24-hour review and notification to the old number. It cannot reset the PIN by itself. Assisted resets exclude administrators.

**Who sees private information?** Browsing is public. Administrators see profiles and phone numbers. Messages and offers are available to the trading parties. Scan results belong to the requesting member. External AI processing and storage outside Ethiopia need review under Ethiopian data protection requirements, including Proclamation 1321/2024. No compliance certification is claimed.

**Where is the live website?** Only present a verified hosting URL. The included hosting configuration is a deployment plan. Label local simulations clearly. Never represent simulated SMS, example prices or mocked AI output as live results.

## Before presenting

- Verify the public HTTPS link on a separate phone over mobile data.
- Test account recovery, approval, selling, negotiation and price entry. The school version uses passwords and recovery codes.
- Check a live forecast and AI response, then test a slow connection and reconnect.
- Have local speakers review translations and an agricultural adviser check guidance.
- Report any unavailable services honestly and show the relevant fallback.
