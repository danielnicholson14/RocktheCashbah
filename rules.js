// Generic starting point. Your own categories, targets and merchant rules live in the
// Google Sheet (config/cats and config/rules), never in this file, because the site is public.
// Category groups: fixed, everyday, optional, oneoff, and none (not spending).
const DEFAULT_CATS = [
  ['Housing', 'fixed'], ['Loans', 'fixed'], ['Utilities', 'fixed'], ['Childcare', 'fixed'], ['Insurance', 'fixed'], ['Phone and internet', 'fixed'], ['Instalments', 'fixed'],
  ['Groceries', 'everyday'], ['Gas and parking', 'everyday'], ['Health and pharmacy', 'everyday'], ['Pet', 'everyday'],
  ['Eating out', 'optional'], ['Amazon', 'optional'], ['Subscriptions', 'optional'], ['Clothes', 'optional'], ['Home and hardware', 'optional'], ['Entertainment', 'optional'],
  ['Everything else', 'optional'], ['E-transfers, net', 'optional'], ['Fees and interest', 'optional'],
  ['Travel', 'oneoff'], ['Income', 'none'], ['Investing', 'none'], ['Transfers and card payments', 'none']
].map(([n, g]) => ({ n, g, t: 0 }));

const DEFAULT_RULES = [
  ['^TRANSFER (IN|OUT)|PAYMENT (RECEIVED|THANK YOU)|^PAYMENT - THANK', 'Transfers and card payments'],
  ['INTERNET (BANKING )?TRANSFER|ONLINE TRANSFER|FUNDS TRANSFER|^TRANSFER (TO|FROM)\\b', 'Transfers and card payments'],
  ['WEALTHSIMPLE|QUESTRADE', 'Investing'], ['PAYROLL', 'Income'],
  ['INTEREST|\\bNSF\\b|OVERDRAFT|SERVICE CHARGE|\\bATM FEE', 'Fees and interest'],
  ['PETRO|SHELL |ESSO|COSTCO GAS|PARKING', 'Gas and parking'],
  ['COSTCO|LOBLAWS|FOOD BASICS|WAL-?MART|SOBEYS|FRESHCO|NO FRILLS|METRO |FROMAGE', 'Groceries'],
  ['UBER ?EATS|SKIP|DOORDASH|MCDONALD|TIM HORTONS|STARBUCKS|SUBWAY|PIZZA|COFFEE|CAFE|RESTAURANT|CHOCOLAT|COCA.?COLA', 'Eating out'],
  ['PHARMA|SHOPPERS|REXALL|DENTI|PHYSIO|MASSAGE', 'Health and pharmacy'],
  ['NETFLIX|SPOTIFY|DISNEY|CRAVE|APPLE\\.COM|PRIME MEMBER|AUDIBLE', 'Subscriptions'],
  ['AMAZON|AMZN', 'Amazon'], ['HOME DEPOT|CANADIAN ?TIRE|IKEA', 'Home and hardware'],
  ['AIRBNB|WESTJET|AIR CANADA|HOTEL', 'Travel'], ['CINEPLEX', 'Entertainment'], ['BELL CANADA|TELUS|ROGERS', 'Phone and internet']
].map(([re, c]) => ({ re, c }));
