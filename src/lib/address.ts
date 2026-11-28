export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export type CheckoutDetails = {
  name: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

export type FieldErrors = Partial<Record<keyof CheckoutDetails, string>>;

/** Indian mobile: 10 digits starting 6–9, with an optional +91 or 0 prefix. */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** Shared by the browser and, later, the server: the server must re-run it. */
export function validateCheckout(d: CheckoutDetails): FieldErrors {
  const e: FieldErrors = {};
  if (d.name.trim().length < 2) e.name = "Enter your full name.";
  if (!normalisePhone(d.phone)) e.phone = "Enter a 10-digit Indian mobile number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = "Enter a valid email address.";
  if (d.line1.trim().length < 5) e.line1 = "Enter house number and street.";
  if (d.city.trim().length < 2) e.city = "Enter your city.";
  if (!(INDIAN_STATES as readonly string[]).includes(d.state)) e.state = "Choose your state.";
  if (!/^[1-9]\d{5}$/.test(d.pincode.trim())) e.pincode = "Enter a 6-digit PIN code.";
  return e;
}
