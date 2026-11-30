// One rule for the Stripe publishable key, matching the server's STRIPE_MODE:
// REACT_APP_STRIPE_MODE=dev -> test key, anything else -> live key.
const { REACT_APP_STRIPE_MODE, REACT_APP_STRIPE_LIVE_KEY, REACT_APP_STRIPE_TEST_KEY } = process.env;

export const stripePublishableKey =
  REACT_APP_STRIPE_MODE === "dev" ? REACT_APP_STRIPE_TEST_KEY : REACT_APP_STRIPE_LIVE_KEY;
