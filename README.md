# ONYX Athletic Club

[Explore the club](https://monit0123.github.io/ONYX-Athletic-Club-website/?v=31ec89afec52) · [Live demo](https://trainwithonyx.fwh.is/?v=31ec89afec52)

A gym website and club management demo for Kharar, Punjab. Browse the training programmes, compare memberships and follow a booking from the member's request to the trainer's confirmation.

## Walkthrough

1. Open **Explore demo** and select **Take the guided tour**. Keep this tab open as you switch roles.
2. Register a fictional member, select a plan and simulate payment.
3. Open the member dashboard and select **Demo check-in**.
4. Select **See trainer view**, then **Attendance** to see the same member.
5. Select **See owner view**. Review simulated collections in Reports, then try a wordmark and monthly price under Site.
6. Choose **Get a proposal** to copy an editable brief. The demo sends nothing. Use **Switch role → Reset demo** for the next presentation.

Each member can record one visit per calendar day in India. Pass codes and QR validation are simulated in the current browser tab.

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
