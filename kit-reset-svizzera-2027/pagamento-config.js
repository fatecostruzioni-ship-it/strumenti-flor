/* Kit Reset Svizzera 2027 — configurazione pagamento (CHF 39).
 * stripePaymentLink: Stripe Payment Link (https://buy.stripe.com/...), carta.
 * twintPaymentLink: facoltativo, solo se esiste un link TWINT separato; se vuoto, TWINT usa il link Stripe.
 * Dopo il pagamento, redirect impostato su Stripe verso: kit-reset-svizzera-2027/grazie.html
 */
window.KIT_RESET_PAGAMENTO = {
  stripePaymentLink: "https://buy.stripe.com/8x29AV8dAb2866L0j9bII00",
  twintPaymentLink: ""
};
