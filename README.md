# Medz Website

The website for Medz, focused on booking blood tests at home in Nagpur.

**Live site:** https://medz.co.in/

Related apps: [medz-user-app](https://github.com/Shrey3satdeve/medz-user-app) · [medz-delivery-app](https://github.com/Shrey3satdeve/medz-delivery-app)

## Features

- Lab test catalogue with search
- Pincode check for home collection
- Cart and booking flow
- Sample report page
- Scroll-driven 3D booking journey built with Three.js

## Tech stack

HTML, CSS and JavaScript with no build step, Three.js, and Vercel for hosting.

## Run locally

```bash
git clone https://github.com/Shrey3satdeve/Medz.git
cd Medz
python3 -m http.server 8000
```

Open http://localhost:8000.

Service area, contact details and booking settings are in `assets/js/config.js`. Only public values belong there, because browsers can read the whole file.
