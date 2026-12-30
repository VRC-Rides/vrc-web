/** Plain names for time zones. People read "Mountain time", never "America/Boise". */

const NAMES: Record<string, string> = {
  // Pacific
  "America/Los_Angeles": "Pacific time",
  "America/Vancouver": "Pacific time",
  "America/Tijuana": "Pacific time",
  // Mountain (Arizona and Boise are Mountain too)
  "America/Denver": "Mountain time",
  "America/Boise": "Mountain time",
  "America/Phoenix": "Mountain time",
  "America/Edmonton": "Mountain time",
  "America/Yellowknife": "Mountain time",
  "America/Cambridge_Bay": "Mountain time",
  "America/Inuvik": "Mountain time",
  "America/Creston": "Mountain time",
  "America/Dawson_Creek": "Mountain time",
  "America/Fort_Nelson": "Mountain time",
  "America/Whitehorse": "Mountain time",
  "America/Dawson": "Mountain time",
  // Central
  "America/Chicago": "Central time",
  "America/Winnipeg": "Central time",
  "America/Regina": "Central time",
  "America/Swift_Current": "Central time",
  "America/Menominee": "Central time",
  "America/Rainy_River": "Central time",
  "America/Rankin_Inlet": "Central time",
  "America/Resolute": "Central time",
  "America/Matamoros": "Central time",
  "America/Mexico_City": "Central time",
  "America/North_Dakota/Center": "Central time",
  "America/North_Dakota/New_Salem": "Central time",
  "America/North_Dakota/Beulah": "Central time",
  "America/Indiana/Knox": "Central time",
  "America/Indiana/Tell_City": "Central time",
  // Eastern
  "America/New_York": "Eastern time",
  "America/Toronto": "Eastern time",
  "America/Detroit": "Eastern time",
  "America/Nassau": "Eastern time",
  "America/Iqaluit": "Eastern time",
  "America/Nipigon": "Eastern time",
  "America/Thunder_Bay": "Eastern time",
  "America/Pangnirtung": "Eastern time",
  "America/Atikokan": "Eastern time",
  "America/Indiana/Indianapolis": "Eastern time",
  "America/Indiana/Marengo": "Eastern time",
  "America/Indiana/Petersburg": "Eastern time",
  "America/Indiana/Vevay": "Eastern time",
  "America/Indiana/Vincennes": "Eastern time",
  "America/Indiana/Winamac": "Eastern time",
  "America/Kentucky/Louisville": "Eastern time",
  "America/Kentucky/Monticello": "Eastern time",
  // Atlantic
  "America/Halifax": "Atlantic time",
  "America/Moncton": "Atlantic time",
  "America/Glace_Bay": "Atlantic time",
  "America/Goose_Bay": "Atlantic time",
  "America/Thule": "Atlantic time",
  "America/Puerto_Rico": "Atlantic time",
  "Atlantic/Bermuda": "Atlantic time",
  // Newfoundland
  "America/St_Johns": "Newfoundland time",
  // Alaska
  "America/Anchorage": "Alaska time",
  "America/Juneau": "Alaska time",
  "America/Sitka": "Alaska time",
  "America/Yakutat": "Alaska time",
  "America/Nome": "Alaska time",
  "America/Metlakatla": "Alaska time",
  // Hawaii
  "Pacific/Honolulu": "Hawaii time",
  "America/Adak": "Hawaii-Aleutian time",
};

/** "America/Boise" gives "Mountain time". An unknown zone gives "local time", never the raw name. */
export function zoneName(zone: string | null | undefined): string {
  if (!zone) return "local time";
  return NAMES[zone] ?? "local time";
}
