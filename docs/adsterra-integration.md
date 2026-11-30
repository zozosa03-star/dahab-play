# Dahab Play — Adsterra integration

Status: placement scaffolding added; live ads are NOT connected yet.

## Selected candidate

Adsterra is the current candidate for website monetization. Its publisher pages advertise free signup, HTML website support, ad code after site approval, and publisher payout options. Adsterra requires the publisher to register, verify email, add the website, wait for approval, then copy the generated code from the publisher dashboard.

Official references:
- Publisher signup and website monetization: https://adsterra.com/publishers/
- Publisher onboarding and ad-code instructions: https://adsterra.com/blog/set-up-publishers-dashboard/
- Payout options depend on the publisher's country and account: https://adsterra.com/blog/payouts-in-local-currency/

## Current repository changes

The website now contains two clearly labelled ad-network placement areas:
- `#adsterra-top`
- `#adsterra-bottom`

They display a pending-activation notice only. No fake ad script, tracking pixel, or placeholder publisher ID has been added.

## Activation steps

1. The account owner must create a Publisher account at https://profit.adsterra.com/sign-up and use their true country of residence and accurate payment details.
2. Add the real Dahab Play website domain to the publisher dashboard and submit it for approval.
3. Confirm the dashboard offers a payout method that the account owner can lawfully receive. Available payout methods vary by country; do not assume Syrian bank, wallet, or cash-out support.
4. After the website is approved, copy the official ad code generated for the selected ad placement.
5. Add that exact code to the matching placement in the website, review the ad format, and test on the approved domain.

## Safety and policy

- Do not fabricate publisher IDs or ad scripts.
- Do not use another person's country, identity, or payment account to bypass eligibility restrictions.
- Never ask visitors to click ads or reward them for ad clicks/views.
- Avoid intrusive popups and deceptive download buttons.
- Keep ad scripts out of user-submitted content and never expose account passwords or payout details in GitHub.
- Adsterra's own materials say publisher payment options depend on country; the dashboard is the authoritative place to confirm available methods.
- No live revenue can be earned from the new placement areas until the publisher account and site are approved and the actual ad code is installed.

## Current state

Implementation is prepared in the feature branch only. The pull request remains open and has not been merged or deployed.
