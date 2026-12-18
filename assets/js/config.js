/* ==========================================================================
   Medz site settings — fill these in before launch.
   Anything left empty is simply hidden on the site (nothing fake is shown).
   ========================================================================== */
window.MEDZ_CONFIG = {
  CITY: "Nagpur",                 // shown as "Now serving Nagpur"
  SERVICE_PINS: ["440", "441"],   // pincode prefixes where home collection is available
  SUPPORT_PHONE: "",              // e.g. "+91 98XXXXXXXX"  → call buttons
  WHATSAPP: "",                   // e.g. "919800000000" (country code, no +) → WhatsApp buttons
  SUPPORT_EMAIL: "",              // e.g. "care@medz.co.in" → email links (use a mailbox you own)
  ADDRESS: "",                    // registered address for footer + contact page

  // Licences: shown in the footer only when filled. Use the exact numbers on your certificates.
  DRUG_LICENCE: "",               // Form 20 / 21 retail drug licence numbers
  GSTIN: "",
  PHARMACIST: "",                 // "Name, Reg. No. ..." of the registered pharmacist
  LAB_PARTNERS: [],               // e.g. [{ name: "Partner Lab", nabl: "MC-XXXX" }]

  // Where bookings go. Without API_BASE, a booking is sent to WHATSAPP (customer taps
  // Send), else the customer is asked to call SUPPORT_PHONE. With none of these set,
  // the site says online booking opens soon and takes no order.
  API_BASE: "",                   // e.g. "https://api.medz.in/api"
  RAZORPAY_KEY: "",               // public key id (rzp_live_...) — online payment appears only when set

  // Booking
  SLOTS: ["6–8 am", "8–10 am", "10–12 pm", "4–6 pm", "6–8 pm"],
  FREE_DELIVERY_ABOVE: 299,       // medicines + pet orders below this pay DELIVERY_FEE
  DELIVERY_FEE: 29,
};
