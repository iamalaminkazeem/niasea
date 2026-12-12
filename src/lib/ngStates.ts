export const NG_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

/** Lets "Lagos", "Lagos State" and "lagos" all match, and "Abuja"/"FCT" match "FCT Abuja". */
export function stateKey(s: string): string {
  const k = s.toLowerCase().replace(/\bstate\b/g, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  return ["abuja", "fct", "federal capital territory", "fct abuja"].includes(k) ? "fct abuja" : k;
}