# Payment provider decision — Dahab Play

Last reviewed: 2026-11-30

## Decision

Do not enable live payment collection yet. Keep the payment provider layer disabled until Dahab Play has a merchant account, written eligibility approval, production credentials, and a verified settlement route.

## Provider review

### eCash

The public merchant pages currently advertise:
- No setup, onboarding, or platform fee on standard plans.
- 1% per successful transaction on Starter; 0.7% on Growth.
- REST API, webhooks, hosted checkout, payment links, QR, dashboard, and T+2 settlement.
- Settlement in Syrian pounds to the merchant's registered bank account.
- Merchant onboarding requires legal business registration and bank details, with compliance screening.

Assessment: the per-transaction model matches the desired pricing, but the bank-account settlement requirement conflicts with the project's currently known constraint (no bank account). Do not integrate or promise availability until eCash confirms eligibility and an acceptable settlement route in writing.

Sources:
- https://ecash-pay.com/payment-gateway-syria
- https://ecash-pay.com/pricing
- https://ecash-pay.com/terms

### Oaisis Pay

The public site advertises a free account, merchant API, payment gateway, and cash-in/cash-out points. However, the site labels itself as a platform in development and says displayed rates are for testing.

Assessment: do not process real customer funds or rely on it for production until the operator confirms legal status, merchant onboarding, live API availability, fees, safeguarding, dispute handling, and settlement terms in writing.

Sources:
- https://oaisispay.com/ar
- https://oaisispay.com/

### Sham Cash and Watad Cash

Keep both as candidate local payment methods. No production integration should be enabled until Dahab Play receives official merchant/API documentation, confirms that the project and its operators are eligible, and obtains credentials directly from the provider. Never store provider secrets in frontend code or commit them to Git.

## Safe implementation requirements

1. Every payment request must be created server-side with a unique reference and an idempotency strategy.
2. A user balance must only change after a provider-authenticated callback or a server-to-server status check confirms settlement.
3. Never credit a wallet from a screenshot, user-submitted reference alone, or a browser redirect.
4. Record every balance movement in an immutable, auditable ledger; use integer minor units and an explicit currency.
5. Keep provider fees, platform fees, refunds, reversals, and chargebacks separate in the ledger.
6. Do not allow user-to-user transfers, cash withdrawals, or a spendable USD wallet until licensing, provider contracts, and operational controls have been reviewed.
7. Do not display a wallet balance as real money while no live provider is connected. A test balance must be clearly labelled as test-only.

## Next activation gate

Before implementing a live adapter, obtain written answers from the selected provider confirming:
- Syria-based merchant eligibility and required legal documents.
- Exact transaction fees and any fixed, settlement, withdrawal, or FX fees.
- Supported collection currencies and settlement currency.
- Whether settlement can be made without a bank account (and the exact approved method).
- Production API documentation, sandbox, webhook signature verification, refund/reversal flow, and support contact.

Until all gates are met, keep payment methods in a disabled / pending-approval state.
