export const NEUROQUANT_100_UNIVERSE = [
  "AAPL", "ABBV", "ABT", "ACN", "ADBE", "AMAT", "AMD", "AMGN", "AMT", "AMZN",
  "ANET", "AVGO", "AXP", "BA", "BAC", "BKNG", "BLK", "BMY", "BNY", "BRK.B",
  "C", "CAT", "CMCSA", "COF", "COP", "COST", "CRM", "CSCO", "CVS", "CVX",
  "DE", "DELL", "DHR", "DIS", "DUK", "EMR", "FDX", "GD", "GE", "GEV",
  "GILD", "GM", "GOOG", "GOOGL", "GS", "HD", "IBM", "INTC", "INTU", "ISRG",
  "JNJ", "JPM", "KO", "LIN", "LLY", "LMT", "LOW", "LRCX", "MA", "MCD",
  "MDLZ", "MDT", "META", "MMM", "MO", "MRK", "MS", "MSFT", "MU", "NEE",
  "NFLX", "NOW", "NVDA", "ORCL", "PANW", "PEP", "PFE", "PG", "PLTR", "PM",
  "QCOM", "RTX", "SBUX", "SCHW", "SO", "T", "TMO", "TMUS", "TSLA", "TXN",
  "UBER", "UNH", "UNP", "UPS", "USB", "V", "VZ", "WFC", "WMT", "XOM",
] as const;

export type UniverseTicker = (typeof NEUROQUANT_100_UNIVERSE)[number];

export const TICKER_NAMES: Record<UniverseTicker, string> = {
  AAPL: "Apple", ABBV: "AbbVie", ABT: "Abbott", ACN: "Accenture", ADBE: "Adobe",
  AMAT: "Applied Materials", AMD: "AMD", AMGN: "Amgen", AMT: "American Tower", AMZN: "Amazon",
  ANET: "Arista Networks", AVGO: "Broadcom", AXP: "American Express", BA: "Boeing", BAC: "Bank of America",
  BKNG: "Booking", BLK: "BlackRock", BMY: "Bristol Myers", BNY: "BNY Mellon", "BRK.B": "Berkshire Hathaway",
  C: "Citigroup", CAT: "Caterpillar", CMCSA: "Comcast", COF: "Capital One", COP: "ConocoPhillips",
  COST: "Costco", CRM: "Salesforce", CSCO: "Cisco", CVS: "CVS Health", CVX: "Chevron",
  DE: "Deere", DELL: "Dell", DHR: "Danaher", DIS: "Disney", DUK: "Duke Energy",
  EMR: "Emerson", FDX: "FedEx", GD: "General Dynamics", GE: "GE Aerospace", GEV: "GE Vernova",
  GILD: "Gilead", GM: "General Motors", GOOG: "Alphabet", GOOGL: "Google", GS: "Goldman Sachs",
  HD: "Home Depot", IBM: "IBM", INTC: "Intel", INTU: "Intuit", ISRG: "Intuitive Surgical",
  JNJ: "Johnson & Johnson", JPM: "JPMorgan", KO: "Coca-Cola", LIN: "Linde", LLY: "Eli Lilly",
  LMT: "Lockheed Martin", LOW: "Lowe's", LRCX: "Lam Research", MA: "Mastercard", MCD: "McDonald's",
  MDLZ: "Mondelez", MDT: "Medtronic", META: "Meta", MMM: "3M", MO: "Altria",
  MRK: "Merck", MS: "Morgan Stanley", MSFT: "Microsoft", MU: "Micron", NEE: "NextEra Energy",
  NFLX: "Netflix", NOW: "ServiceNow", NVDA: "NVIDIA", ORCL: "Oracle", PANW: "Palo Alto Networks",
  PEP: "PepsiCo", PFE: "Pfizer", PG: "Procter & Gamble", PLTR: "Palantir", PM: "Philip Morris",
  QCOM: "Qualcomm", RTX: "RTX Corp", SBUX: "Starbucks", SCHW: "Charles Schwab", SO: "Southern Co",
  T: "AT&T", TMO: "Thermo Fisher", TMUS: "T-Mobile", TSLA: "Tesla", TXN: "Texas Instruments",
  UBER: "Uber", UNH: "UnitedHealth", UNP: "Union Pacific", UPS: "UPS", USB: "US Bancorp",
  V: "Visa", VZ: "Verizon", WFC: "Wells Fargo", WMT: "Walmart", XOM: "ExxonMobil",
};

export const TICKER_ALIASES: Partial<Record<UniverseTicker, string[]>> = {
  AAPL: ["APPLE"], ABBV: ["ABBVIE"], ABT: ["ABBOTT"], ACN: ["ACCENTURE"], ADBE: ["ADOBE"],
  AMAT: ["APPLIED MATERIALS"], AMD: ["ADVANCED MICRO DEVICES"], AMGN: ["AMGEN"], AMZN: ["AMAZON"],
  ANET: ["ARISTA"], AVGO: ["BROADCOM"], AXP: ["AMERICAN EXPRESS", "AMEX"], BA: ["BOEING"],
  BAC: ["BANK OF AMERICA"], BKNG: ["BOOKING HOLDINGS"], BLK: ["BLACKROCK"], BMY: ["BRISTOL MYERS"],
  "BRK.B": ["BERKSHIRE", "BRK-B"], C: ["CITIGROUP", "CITIBANK"], CAT: ["CATERPILLAR"],
  CMCSA: ["COMCAST"], COF: ["CAPITAL ONE"], COP: ["CONOCOPHILLIPS"], COST: ["COSTCO"],
  CRM: ["SALESFORCE"], CSCO: ["CISCO"], CVX: ["CHEVRON"], DE: ["JOHN DEERE", "DEERE"],
  DELL: ["DELL TECHNOLOGIES"], DIS: ["DISNEY"], FDX: ["FEDEX"], GE: ["GE AEROSPACE"],
  GEV: ["GE VERNOVA"], GILD: ["GILEAD"], GM: ["GENERAL MOTORS"], GOOG: ["ALPHABET"],
  GOOGL: ["GOOGLE", "ALPHABET"], GS: ["GOLDMAN SACHS"], HD: ["HOME DEPOT"], INTC: ["INTEL"],
  INTU: ["INTUIT"], ISRG: ["INTUITIVE SURGICAL"], JNJ: ["JOHNSON & JOHNSON"], JPM: ["JPMORGAN", "JP MORGAN"],
  KO: ["COCA-COLA", "COCA COLA"], LLY: ["ELI LILLY"], LMT: ["LOCKHEED"], LOW: ["LOWES", "LOWE'S"],
  LRCX: ["LAM RESEARCH"], MA: ["MASTERCARD"], MCD: ["MCDONALD'S", "MCDONALDS"], META: ["FACEBOOK"],
  MRK: ["MERCK"], MS: ["MORGAN STANLEY"], MSFT: ["MICROSOFT"], MU: ["MICRON"],
  NFLX: ["NETFLIX"], NOW: ["SERVICENOW"], NVDA: ["NVIDIA"], ORCL: ["ORACLE"],
  PANW: ["PALO ALTO NETWORKS"], PEP: ["PEPSICO", "PEPSI"], PFE: ["PFIZER"], PG: ["PROCTER & GAMBLE"],
  PLTR: ["PALANTIR"], QCOM: ["QUALCOMM"], RTX: ["RAYTHEON"], SBUX: ["STARBUCKS"],
  SCHW: ["CHARLES SCHWAB", "SCHWAB"], T: ["AT&T"], TMO: ["THERMO FISHER"], TMUS: ["T-MOBILE"],
  TSLA: ["TESLA"], TXN: ["TEXAS INSTRUMENTS"], UBER: ["UBER"], UNH: ["UNITEDHEALTH"],
  UNP: ["UNION PACIFIC"], V: ["VISA"], VZ: ["VERIZON"], WFC: ["WELLS FARGO"],
  WMT: ["WALMART"], XOM: ["EXXON", "EXXONMOBIL"],
};

export function yahooSymbol(ticker: string) {
  return ticker === "BRK.B" ? "BRK-B" : ticker;
}

export function fromYahooSymbol(symbol: string) {
  return symbol === "BRK-B" ? "BRK.B" : symbol;
}