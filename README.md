# ONYX Athletic Club

[Explore the club](https://monit0123.github.io/ONYX-Athletic-Club-website/) · [Live demo](https://trainwithonyx.fwh.is/?v=10d902fdbc16)

A gym website and club management demo for Kharar, Punjab. Browse the training programmes, compare memberships and follow a booking from the member's request to the trainer's confirmation.

## Walkthrough

1. Open **Explore demo** and choose **Try registration**. Use the sample name and select a membership.
2. Select **Simulate payment** to see the activated membership in the member dashboard.
3. Request a training session. Use **Switch role** to open the trainer dashboard and confirm the booking.
4. Return to the member dashboard to see the confirmation. The owner dashboard includes the member directory, enquiries, inventory and reports.

Use the same browser tab throughout. Sample records live in session storage. **Reset demo** restores the sample club. Payments are simulated and the site sends no confirmation emails.

## Local preview

Run this command from the repository root and open [localhost:8000](http://localhost:8000/).

~~~sh
python3 -m http.server 8000 --directory site
~~~

## Project structure

- `site/` contains the static pages, shared styles, scripts and media. The dashboard modules are in `site/js/`.
- `backend/` preserves the earlier Supabase schema and functions for reference. The public demo runs independently of these files.
- The GitHub Pages workflow publishes only `site/` from the main branch. The custom 404 page uses the GitHub Pages project path.
