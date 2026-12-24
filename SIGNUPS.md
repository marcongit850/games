# Game update signups

The home and pause forms send only an opt-in email address and screen name to
`POST /api/signup`. The Worker emails the site owner through Resend. No email
is sent to the player, no subscriber list is public, and the private
notification destination and API key are never included in browser assets.

## One-time Cloudflare settings

Open the **waltongonewild** Worker in Cloudflare Workers & Pages. Under
**Settings > Variables and Secrets**, add these as **Secret** (encrypted):

- `RESEND_API_KEY`: a sending-only API key from the owner's Resend account.
- `SIGNUP_NOTIFY_TO`: the owner's private notification email address.
- `SIGNUP_FROM` (optional): a sender on an existing verified Resend domain,
  for example `Walton Beaches Gone Wild <updates@your-verified-domain.example>`.
  Without this setting the sender is `onboarding@resend.dev`, which Resend
  restricts to delivery to the account owner's email address.

Never put private values in the GitHub repository, HTML, JavaScript, or
Wrangler configuration. Deploy the Worker. The forms remain disabled until the
two required secrets and rate limiter are available. Once configured, test
with an address you control and verify that the inbox receives the notification.
Resend's logs and the owner's inbox will contain the submitted addresses; no
notification recipient address is returned to visitors.

For later update emails, use only opted-in addresses and provide an unsubscribe option.
