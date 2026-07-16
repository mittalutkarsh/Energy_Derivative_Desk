/* ============================================================
   Strategy data model — every trade, signal and formula below is
   drawn from "Derivatives Trading for the US Energy Sector."
   Section numbers in `links` point to the reference pages.
   ============================================================ */

const SECTION_FILE = n => {
  const map = { A: "appendix-a", B: "appendix-b" };
  const slug = map[n] || ("section-" + String(n).padStart(2, "0"));
  return "sections/" + slug + ".html";
};
const SECTION_LABEL = {
  3:"§3 Pricing / Carry", 4:"§4 Seasonality", 5:"§5 WTI", 6:"§6 Products",
  7:"§7 Natural Gas", 8:"§8 NGLs & Biofuels", 9:"§9 Power", 10:"§10 Spreads",
  11:"§11 Options", 12:"§12 Playbook", 13:"§13 Hedging", 14:"§14 Risk", 16:"§16 Case studies"
};

/* ---------- the six-point pre-trade checklist (Section 12) ---------- */
const CHECKLIST = [
  "Thesis → instrument match: is this direction, curve, location or vol? Pick the instrument that delivers that exposure.",
  "Carry awareness: am I being paid by time (backwardation on a long spread) or taxed by it (contango)?",
  "Known event path: what could gap me — weather, outages, OPEC, storage/EIA prints?",
  "Sizing to realized vol: size so a routine 3–4σ move does not knock me out.",
  "Exit plan: write a level stop, a time stop, or an event-pass rule at entry.",
  "Friction budget: bid-ask, market impact and roll costs — small per click, large over a quarter."
];

/* ---------- thesis definitions (Section 12 + 5.6 + 10) ---------- */
const THESES = {
  direction: {
    label: "Price direction", tk: "flat price",
    q: "Do I think price will go up or down over my holding window?",
    works: "Conviction on a macro or one-leg-only story — an OPEC shift, a big weather swing, a policy shock — that overwhelms curve and basis noise.",
    risk: "An outright future embeds everything at once: curve shape, basis and delivery frictions. Options cap losses but add theta (time decay) and vega (vol) risk.",
    tip: "If your thesis is really \u201Cthe front will tighten versus the next month,\u201D that is a spread story, not an outright."
  },
  curve: {
    label: "Curve shape", tk: "M1\u2013M2",
    q: "Will nearby months get tighter or looser relative to deferred months?",
    works: "Calendar spreads (M1\u2013M2, M2\u2013M3) express storage tightness/ease; butterflies and condors isolate shape and filter out parallel shifts.",
    risk: "A unique shock to one leg (a front-only outage, a coast-only export surge) breaks the clean relative-value picture. Delivery squeezes make the front jumpy.",
    tip: "Be explicit: long front / short back (front richens) or short front / long back (front cheapens). P&L = the shape move you forecast + the carry you live with while you wait."
  },
  location: {
    label: "Location basis", tk: "hub vs hub",
    q: "Will value shift between two places (one hub versus another)?",
    works: "Location spreads (WTI Houston vs Cushing; Waha vs Henry; Algonquin vs Henry) are driven by physical forces — pipelines, docks, storage and weather.",
    risk: "Basis has no clean daily-carry formula; marks converge toward the settlement window. Constraints can reappear fast — winter New England or SoCal can swing multiples of Waha.",
    tip: "Trade the listed basis/spread instrument rather than legging two outrights; off-hours implied depth can vanish."
  },
  benchmark: {
    label: "Benchmark spread", tk: "Brent\u2013WTI",
    q: "Will value shift between two benchmarks?",
    works: "When export economics or global balances dominate, express the view through Brent\u2013WTI (or WTI Houston\u2013Brent) rather than an outright leg.",
    risk: "Macro shocks, OPEC+ policy, refinery outages and heavy-light product margins all bleed into the cross-market.",
    tip: "A widening Brent\u2013WTI makes U.S. light-sweet cheap to the world and pulls exports; a narrowing spread eases the pull."
  },
  processing: {
    label: "Processing margin", tk: "crack / spark",
    q: "Will the output price move more than the input price?",
    works: "A crack (products vs crude), a spark (power vs gas in a heat-rate ratio) or a dark spread (power vs coal) tracks a business model's gross margin — often with seasonal tailwinds.",
    risk: "It stops being clean relative value when crude rallies far more than products (or gas outruns power): you have taken hidden outright risk.",
    tip: "List the main drivers of each leg. If they are nearly the same, you have a relative-value trade; if not, you are running a disguised outright."
  },
  volatility: {
    label: "Volatility", tk: "own / sell moves",
    q: "Do I want to own or sell movement itself, rather than direction?",
    works: "Straddles/strangles own or sell moves and vol; risk reversals express skewed tails cheaply; ratio spreads give cheap convexity up to a point; calendars/diagonals trade the term structure of vol.",
    risk: "Long options love gamma but hate theta; short options are the mirror image — they collect theta and fear jumps. In commodities the jumps are real (weather, outages).",
    tip: "Delta-hedge to isolate gamma and theta; price and risk-manage with Black-76."
  },
  carry: {
    label: "Carry / roll", tk: "get paid by time",
    q: "Is today's term structure likely to persist, so that time passing pays me?",
    works: "In contango a long rolled position bleeds roll yield while a short (or short M1\u2013M2) earns it; in backwardation the signs flip.",
    risk: "A fundamental flip turns the tailwind into a slow leak. Know which one you have before you click.",
    tip: "Quick estimate: daily carry \u2248 current spread \u00F7 days between expiries."
  },
  event: {
    label: "Event / seasonal", tk: "time-boxed",
    q: "Is there a time-boxed catalyst — a turnaround, blend switch, hurricane, OPEC meeting, EIA/DOE print, LNG maintenance or winter cold?",
    works: "Choose the instrument that targets the risk: options if it is jumpy, spreads if it is a curve or location story.",
    risk: "You can pay up for risk already in the price, or get run over selling premium into an approaching event.",
    tip: "Define the window (start/stop), pre-set exits, and decide whether to carry through the event (own premium) or fade it (sell rich skew/vol before it mean-reverts)."
  }
};

/* what protecting means for the hedger flow (Section 13) */
const PROTECT = {
  cost_up: { label: "Cap a rising input / fuel cost", tk: "consumer" },
  floor:   { label: "Protect a selling price / production floor", tk: "producer" },
  margin:  { label: "Lock a refining or generation margin", tk: "converter" }
};

/* ---------- markets ---------- */
const MARKETS = {
  wti: {
    label: "Crude \u2014 WTI", tk: "CL",
    spec: "1,000 bbl \u00B7 quoted $/bbl \u00B7 tick $0.01/bbl = $10 \u00B7 Cushing, OK delivery",
    watch: [
      "Cushing inventories and linefill \u2014 the best leading tell for front spreads.",
      "Gulf Coast signals: export loadings, Houston/Midland differentials, refinery utilization.",
      "Brent\u2013WTI behaviour around OPEC+ events and macro shocks.",
      "Term-structure carry on any spread you hold \u2014 know if it is a tailwind or a leak.",
      "The options surface: where skew is richest, which expiries carry the premium, and whether the risk is already priced."
    ]
  },
  rbob: {
    label: "Gasoline \u2014 RBOB", tk: "RB",
    spec: "42,000 gal \u00B7 quoted $/gal \u00B7 1\u00A2/gal = $420, tick $0.0001 = $4.20 \u00B7 NY Harbor delivery",
    watch: [
      "Colonial Pipeline status (allocations, maintenance) and the value of line space.",
      "East Coast (PADD 1) and Gulf (PADD 3) gasoline inventories versus normal.",
      "Atlantic Basin import economics: ARA vs New York Harbor differentials and freight.",
      "The RVP / summer-grade blend-spec transition dates and the refinery turnaround schedule.",
      "Current RBOB crack level and whether front-month RBOB calendar spreads (M1\u2013M2) are firming.",
      "Gulf Coast refinery runs and the hurricane-season outlook."
    ]
  },
  ulsd: {
    label: "Distillate \u2014 ULSD", tk: "HO",
    spec: "42,000 gal \u00B7 quoted $/gal \u00B7 1\u00A2/gal = $420, tick $0.0001 = $4.20 \u00B7 NY Harbor delivery",
    watch: [
      "PADD-1 (East Coast) and PADD-3 distillate inventories versus the five-year norm.",
      "Freight and industrial indicators; Northeast heating demand and cold-risk proxies (HDDs).",
      "Cut-point / yield flexibility, and winter cold-flow & kerosene-blending constraints.",
      "ULSD crack level and whether front spreads (M1\u2013M2, Oct\u2013Jan) are firming into Q4\u2013Q1.",
      "Import flows into New York Harbor and Colonial Pipeline status."
    ]
  },
  henryhub: {
    label: "Natural gas \u2014 Henry Hub", tk: "NG",
    spec: "10,000 MMBtu \u00B7 quoted $/MMBtu \u00B7 tick $0.001 = $10 \u00B7 Henry Hub, LA delivery",
    watch: [
      "Storage versus the five-year path (national and key regions); pace of injections/withdrawals (EIA, Thursdays 10:30 ET).",
      "ECMWF/GFS model runs for HDD/CDD shifts \u2014 the Jan strip and Jan\u2013Apr react within minutes.",
      "LNG feedgas and export maintenance \u2014 Gulf Coast pull can firm Henry Hub even when the rest of the country looks flush.",
      "Pipeline bulletins and maintenance; compressor outages and new capacity change regional basis.",
      "Implied versus realized vol \u2014 winter calls and CSOs often price fear; decide if you are paid enough to sell it or need to own it.",
      "Regional basis stress: Waha, Algonquin, SoCal Border, Dominion South, Houston Ship Channel."
    ]
  },
  ngl: {
    label: "NGLs & Ethanol", tk: "Belvieu / CBOT",
    spec: "NGLs 42,000 gal, OPIS-settled \u00B7 Chicago ethanol 29,000 gal, 1\u00A2/gal = $290 \u00B7 quoted $/gal",
    watch: [
      "NGLs: Gulf Coast exports and ship fixtures; fractionator and dock maintenance; Conway\u2013Belvieu basis.",
      "NGLs: petrochemical operating rates and outages; weekly propane/butane inventory prints.",
      "Ethanol: corn (ZC) and crush margins; WASDE / acreage / harvest headlines.",
      "Ethanol: terminal inventories; rail and barge logistics; blend economics versus RBOB.",
      "Ethanol: D6 RIN values and the RFS policy / rulemaking calendar."
    ]
  },
  power: {
    label: "Power (financially settled)", tk: "PJM/ERCOT\u2026",
    spec: "5 MW \u00B7 $/MWh \u00B7 notional = 5 MW \u00D7 hours in shape \u00D7 $/MWh \u00B7 settles to ISO LMP averages",
    watch: [
      "Load forecasts, generation-unit outages, transmission outages and ISO market notices.",
      "Regional gas basis, compressor outages and LNG headlines (the fuel side).",
      "Weather \u2014 heat domes and cold snaps \u2014 and congestion patterns across the grid.",
      "Settlement math: these are monthly averages of daily/hourly LMPs, not a single spike.",
      "Shape choice: 5\u00D716 (on-peak) for hot afternoons, 2\u00D716 (off-peak), 7\u00D724 (all hours)."
    ]
  }
};

/* ---------- setups: MARKETS[m].thesis  →  concrete doc trade ---------- */
const SETUPS = {
  wti: {
    direction:{ trade:"Long / short WTI outright (or a call/put spread)",
      legs:"Buy or sell CL for your month; use call spreads or put spreads when vol is elevated or jump risk is high.",
      works:"Local direction driven by a macro or one-leg story (OPEC+, geopolitics) that overwhelms curve and basis.",
      risk:"The outright embeds curve, basis and delivery frictions; near delivery the front behaves like a different product (see the April-2020 case).",
      instrument:"Prefer defined-risk call/put spreads into known event windows; size to the vol regime.", links:[5,11,16] },
    curve:{ trade:"WTI M1\u2013M2 calendar spread (or a butterfly)",
      legs:"Long front / short next to bet the front richens (backwardation); reverse for a loosening front. A butterfly (+1,\u22122,+1) isolates shape.",
      works:"The M1\u2013M2 spread is the real-time read on storage tightness at Cushing.",
      risk:"A surprise Cushing build or pipeline hiccup flips the spread; once you are in contango the carry becomes a leak.",
      instrument:"Trade the listed spread, not two outrights. A CSO on M1\u2013M2 caps downside to premium.", links:[5,10,3] },
    location:{ trade:"WTI Houston vs Cushing (or Midland vs Cushing) basis",
      legs:"Long Houston / short Cushing if coastal barrels should richen; reverse if Cushing tightens.",
      works:"Strong exports + tight Gulf docks richen Houston; draining Cushing or slow inbound pipes richen Cushing.",
      risk:"Basis has no clean daily carry; marks converge toward the settlement window; pipeline/export surprises move it fast.",
      instrument:"Use the listed basis future/spread; size to regional vol.", links:[5,10] },
    benchmark:{ trade:"Brent\u2013WTI inter-market spread",
      legs:"Express export economics via Brent\u2013WTI (or WTI Houston\u2013Brent).",
      works:"When export flows and global balances dominate WTI more than the domestic story.",
      risk:"OPEC+ policy, geopolitics and refinery outages bleed into the cross-market.",
      instrument:"Trade the inter-market spread rather than an outright leg.", links:[5] },
    processing:{ trade:"Refining crack anchored on WTI (gasoline crack, ULSD crack or 3:2:1)",
      legs:"3:2:1 = long 2 RBOB + 1 ULSD, short 3 WTI (same month) \u2014 scales products and crude to the same 3,000-bbl notional.",
      works:"Products outperform crude \u2014 a refinery-margin story, often carrying seasonal tailwinds.",
      risk:"If crude rallies far more than products the crack compresses and you have hidden outright risk.",
      instrument:"Execute as a multi-leg spread or block; optionize with options on the legs to cap tails.", links:[6,10,12] },
    volatility:{ trade:"WTI straddle / strangle (own or sell movement)",
      legs:"Long straddle = long gamma + long vega (wants big moves and rising vol); short = collect theta, fear jumps.",
      works:"You have a view on movement or vol, not direction \u2014 e.g. the front calms once a delivery squeeze passes.",
      risk:"If price does not move and vol bleeds, theta grinds you down; commodity gaps can dominate the tidy decomposition.",
      instrument:"Delta-hedge to isolate gamma/theta; price with Black-76 (C = DF\u00D7[F\u00B7N(d\u2081) \u2212 K\u00B7N(d\u2082)]).", links:[11,12] },
    carry:{ trade:"WTI calendar-spread carry (roll capture)",
      legs:"In backwardation a long M1\u2013M2 earns carry as contracts age; in contango a short spread earns it.",
      works:"Today's term structure is likely to persist while you wait.",
      risk:"A fundamental flip turns the tailwind into a leak.",
      instrument:"Daily carry \u2248 spread \u00F7 days between expiries; trade the listed spread.", links:[3,5,12] },
    event:{ trade:"WTI options / CSOs into a catalyst window",
      legs:"Calls or call spreads into supply-risk windows; puts into macro-downside windows; CSOs when the story is storage and deliverability.",
      works:"OPEC meetings, hurricane season, storage squeezes, EIA/DOE inflection.",
      risk:"Paying up for risk already priced; theta if the event is slow to arrive.",
      instrument:"Define the window; decide to carry through (own premium) or fade rich vol.", links:[5,11,12] }
  },

  rbob: {
    processing:{ trade:"Long RBOB gasoline crack (or 3:2:1) into the blend switch",
      legs:"Long RBOB, short WTI (same month); or 3:2:1 = long 2 RBOB + 1 ULSD, short 3 WTI.",
      works:"Late-winter \u2192 early-summer: the RVP switch forces butane out and cuts yield just as driving demand builds, with low PADD-1 stocks and turnarounds underway.",
      risk:"The crack compresses on risk-on crude rallies, import surges into New York Harbor, or a faster refinery restart cadence.",
      instrument:"Multi-leg spread or block. Optionized variant: buy RBOB/ULSD calls + a WTI put (or sell a WTI call) to cap downside.", links:[6,4,12] },
    curve:{ trade:"RBOB M1\u2013M2 calendar spread",
      legs:"Long front / short next when nearby gasoline should tighten (pre-summer build, turnarounds).",
      works:"Gasoline front spreads firm into the blend change and turnarounds, then ease after Labor Day.",
      risk:"The seasonal lift may already be priced; front spreads can soften earlier than usual.",
      instrument:"Listed spread; a CSO caps headline risk.", links:[6,4] },
    direction:{ trade:"Long / short RBOB outright (or a call spread)",
      legs:"Buy or sell RB for your month; call spreads into supply-risk windows.",
      works:"Local logistics can tighten New York Harbor even when crude is flat (Colonial full, import arb shut).",
      risk:"Products trade their own microeconomy; the outright still embeds curve and basis.",
      instrument:"Prefer defined-risk call spreads near hurricane and blend windows.", links:[6,11] },
    event:{ trade:"RBOB calls / call-spreads into the blend change & hurricane season",
      legs:"Buy RBOB calls or call spreads targeting the driving-season / Gulf-outage window.",
      works:"Refinery outages or import tightness richen call-side skew; front RBOB disconnects from crude.",
      risk:"A normal supply picture crushes premium; skew may already be rich.",
      instrument:"Call spreads cheapen premium; CSOs where the story is really the curve.", links:[6,4,11] },
    volatility:{ trade:"RBOB straddle / strangle around known risk windows",
      legs:"Own movement into the blend change and hurricane season; sell rich vol when you think it over-prices the event.",
      works:"RBOB options price firmer summer vol and more symmetric smiles near hurricane season.",
      risk:"Jump risk from outages; theta if the market stays quiet.",
      instrument:"Black-76 greeks; size to product vol.", links:[11,6] },
    carry:{ trade:"RBOB calendar carry",
      legs:"Product front spreads often firm faster than crude in the spring run-up, helping a long position.",
      works:"When the seasonal firming persists.",
      risk:"Post-Labor-Day easing turns the carry against you.",
      instrument:"Daily carry \u2248 spread \u00F7 days between expiries.", links:[6,4,3] }
  },

  ulsd: {
    processing:{ trade:"Long ULSD crack (or 3:2:1) into Q4\u2013Q1",
      legs:"Long ULSD (HO), short WTI (same month); or 3:2:1 = long 2 RBOB + 1 ULSD, short 3 WTI.",
      works:"Autumn \u2192 winter: freight, heating and industrial demand tighten distillate, with tight regional stocks.",
      risk:"The crack compresses if crude leads; ample stocks plus an open import arb weaken the seasonal.",
      instrument:"Multi-leg spread; winter CSOs. If stocks are heavy, run the short-side mirror.", links:[6,4,12] },
    curve:{ trade:"ULSD M1\u2013M2 or Oct\u2013Jan winter calendar spread",
      legs:"Long the winter month versus a shoulder month (e.g. Oct/Jan) as the market prices the winter pull.",
      works:"Distillate front spreads firm into winter on heating and freight, then ease into spring.",
      risk:"A warm winter or heavy stocks flatten the spread.",
      instrument:"Listed spread; HO winter CSOs.", links:[6,4,7] },
    event:{ trade:"ULSD call-spreads / winter CSOs",
      legs:"Buy HO call spreads or Oct\u2013Jan CSOs into cold-risk / freight-tight windows.",
      works:"Distillate tightness (as in 2022) sends cracks soaring, backwardates the curve, and turns the roll into a P&L engine.",
      risk:"A mild winter or restocking crushes it; skew may be rich.",
      instrument:"CSOs tie the payoff to winter-versus-shoulder rather than flat price.", links:[6,4,16] },
    direction:{ trade:"Long / short ULSD outright (or a call spread)",
      legs:"Buy or sell HO for your month; options when jump risk is high.",
      works:"A distillate-led supply shock (refining tightness, disrupted flows).",
      risk:"The outright embeds curve and basis; ULSD can behave \u201Cstickier\u201D than gasoline.",
      instrument:"Defined-risk spreads; watch the crack instead if the thesis is margins.", links:[6,11] },
    volatility:{ trade:"ULSD straddle / strangle into winter",
      legs:"Own movement into cold-risk windows; ULSD options price higher winter vol.",
      works:"Winter demand shocks and refinery/flow disruptions.",
      risk:"Theta in calm markets; jumps from a freeze or outage.",
      instrument:"Black-76; size to vol.", links:[11,6] },
    carry:{ trade:"ULSD curve carry (harvest steep backwardation)",
      legs:"In steep backwardation (2022-style) long product spreads earn carry \u2014 size to the tailwind.",
      works:"When product supply is the bottleneck and backwardation persists.",
      risk:"Shorting the front against the back because it looks expensive is dangerous when inventories are scarce.",
      instrument:"Daily carry \u2248 spread \u00F7 days between expiries.", links:[6,3,16] }
  },

  henryhub: {
    direction:{ trade:"Long / short Henry Hub outright (or calls/puts)",
      legs:"Trade the nearby NG future; use calls/puts when jump risk is high.",
      works:"A clear national-balance or weather-driven flat-price move.",
      risk:"Local basis can behave nothing like Henry Hub; winter jumps are violent.",
      instrument:"Options when jumpy; CSOs if the story is really the curve.", links:[7,11] },
    curve:{ trade:"Long Jan\u2013Apr winter-premium calendar spread",
      legs:"Long Jan / short Apr as winter tightens versus the shoulder; the Nov\u2013Mar strip works similarly.",
      works:"Storage trending below normal, injections undershooting, model runs adding HDDs.",
      risk:"Warm forecasts sink the spread; the carry can flip to a headwind.",
      instrument:"Listed spread (a tailwind in backwardation) or a Jan\u2013Apr CSO call for bounded downside.", links:[7,4,10] },
    event:{ trade:"Winter call-spread (bullish cold-risk)",
      legs:"Buy a Jan call, sell a higher Jan call so net premium is modest (e.g. a $3.60/$4.30 structure).",
      works:"Storage below the five-year average, early cold in the model runs, Jan vol firming.",
      risk:"A warm winter crushes the value quickly; theta.",
      instrument:"Replace the long call with a small strip of Jan\u2013Apr CSO calls to tie payoff to winter tightness.", links:[7,4,11] },
    location:{ trade:"Regional gas basis (Waha\u2013Henry, Algonquin\u2013Henry, SoCal)",
      legs:"Buy the basis (long region, short Henry) when a constraint should ease; sell it when it should worsen.",
      works:"A new pipe start-up / maintenance ending shrinks a discount (Waha); cold snaps blow out Algonquin.",
      risk:"No clean daily carry; constraints can reappear; winter New England or SoCal swing multiples of Waha.",
      instrument:"Use the listed basis spread; size to regional vol.", links:[7,4] },
    volatility:{ trade:"Own / sell winter NG vol (straddle, strangle, CSOs)",
      legs:"Winter calls and CSOs often price fear \u2014 decide whether you are paid enough to sell them or should own them.",
      works:"Cold shocks spike demand faster than supply can ramp, producing fat upside tails and call skew.",
      risk:"Short premium into an approaching cold window is asking to be run over.",
      instrument:"CSOs on winter pairs; Black-76.", links:[7,11,4] },
    carry:{ trade:"Shoulder-month contango harvest (short M1\u2013M2)",
      legs:"Sell M1, buy M2 in mild shoulder months when the curve sits in contango.",
      works:"April-style: comfortable storage, mild weather, front-month vol drops \u2014 let time do the work.",
      risk:"A surprise heat wave, an LNG-outage reversal or a pipeline issue flips the front; use a time stop and a level stop.",
      instrument:"Daily carry \u2248 spread \u00F7 days; trade the listed spread.", links:[12,3,7] },
    processing:{ trade:"Frac spread / spark spread (gas as the input)",
      legs:"Frac spread: propane or ethane vs gas by processing yields (see NGLs). Spark: power vs gas in a heat-rate ratio (see Power).",
      works:"When the trade is really about a processing margin off gas, not gas flat price.",
      risk:"Yield/heat-rate and location basis; correlation breaks.",
      instrument:"Route to the NGL frac spread or the power spark spread.", links:[8,9,10] }
  },

  ngl: {
    curve:{ trade:"Propane winter curve long (Jan\u2013Apr)",
      legs:"Buy Jan\u2013Apr propane via the listed calendar spread (1\u00A2/gal \u2248 $420 per spread).",
      works:"Stocks below the five-year average, the Asia arb open, and heavy export schedules into year-end.",
      risk:"A warm start or an export hiccup flattens it; carry can turn neutral.",
      instrument:"Use the spread order or a block, never leg it; depth is thin off-hours.", links:[8,4] },
    processing:{ trade:"Ethanol crush, or ethanol-vs-RBOB blend value",
      legs:"Crush via legs (ethanol vs corn, ~2.8 gal/bu); or long Chicago ethanol / short RBOB sized by blend share (~0.69 RBOB per ethanol for E10).",
      works:"Tight ethanol supply, a corn rally and firm driving demand richen ethanol versus gasoline.",
      risk:"RIN values and local rack diffs swing blender economics; RBOB can outrun ethanol on a gasoline outage.",
      instrument:"Size legs to the blend math; respect delivery quirks and thin liquidity.", links:[8] },
    location:{ trade:"Intra-hub NGL basis (Conway vs Belvieu propane)",
      legs:"Long the laggard hub when a new pipe or frac capacity should narrow the differential.",
      works:"Mid-Continent vs Gulf logistics; new capacity coming on.",
      risk:"Logistics reverse; thin liquidity.",
      instrument:"Trade via the legs; watch the Conway\u2013Belvieu basis.", links:[8] },
    direction:{ trade:"NGL relative value (LPG vs crude; ethane vs Henry Hub)",
      legs:"Long propane vs short WTI when petchem/export pull should beat crude macro; long ethane / short NG (heat-rate adjusted) on a rejection\u2192recovery move.",
      works:"Export or petrochemical demand, or an ethane-recovery decision, leads the move.",
      risk:"Thin depth; export or dock news gaps the front.",
      instrument:"Use listed spreads where they exist; size to the thinner liquidity.", links:[8] },
    event:{ trade:"NGL / ethanol option plays into seasonal or policy shocks",
      legs:"Propane/butane calls or call-spreads into hurricane and winter cold; ethanol call-spreads into harvest risk or mandate headlines.",
      works:"Heating and export pull (propane); crop or RFS policy shocks (ethanol).",
      risk:"Gap risk; premium can be rich; delivery mechanics dominate near expiry.",
      instrument:"Options cap gap risk; calendar-spread options where listed.", links:[8,4,11] },
    carry:{ trade:"Butane shoulder softness (short Mar/Apr vs Dec/Jan)",
      legs:"Short spring butane versus winter as the RVP shift forces butane out of the gasoline pool.",
      works:"The seasonal RVP transition.",
      risk:"Hurricane-related outages or a freight spike can richen butane against you.",
      instrument:"Use options on the legs to cap tails; thin liquidity.", links:[8,4] }
  },

  power: {
    processing:{ trade:"Long / short spark spread (heat rate) \u2014 e.g. PJM",
      legs:"Long power (e.g. July PJM West 5\u00D716, 25 MW) + short Henry Hub gas in a heat-rate ratio (e.g. 7.5 MMBtu/MWh \u2192 short 6 NG).",
      works:"A heat dome lifts on-peak power faster than fuel; you want the relative move, not a pure power or gas bet.",
      risk:"Gas rallies faster than power, or the heat fizzles and on-peak softens.",
      instrument:"Match the shape to the thesis (5\u00D716 for hot afternoons); use a regional gas index/basis to cut basis risk.", links:[9,10] },
    location:{ trade:"Hub-to-hub power location spread",
      legs:"PJM West vs AEP-Dayton, or ERCOT North vs Houston, when transmission constraints are the story.",
      works:"Congestion and transmission bottlenecks separate hubs.",
      risk:"The constraint resolves; off-hours implied depth vanishes.",
      instrument:"Trade during ISO core hours; use blocks for size.", links:[9] },
    curve:{ trade:"Power on-peak calendar spread",
      legs:"Long near-month on-peak vs short next month for a short heat wave rather than a season-long theme.",
      works:"A time-boxed weather event versus a seasonal view.",
      risk:"Event timing; thin books.",
      instrument:"Match the shape; execute in core hours.", links:[9] },
    direction:{ trade:"Power outright / optionized spark",
      legs:"Financially-settled hub future; replace some power with on-peak call options to bound downside.",
      works:"A clear load/weather view for a hub and shape.",
      risk:"Non-storable, so single-hour moves are sharp; settlement is a monthly average, not a spike.",
      instrument:"Know the settlement math; use on-peak calls or heat-rate options to bound risk.", links:[9,11] }
  }
};

/* ---------- hedger structures (Section 13) ---------- */
const HEDGE = {
  cost_up:{ trade:"Capped-cost call spread, layered 9\u20136\u20133\u20131",
    legs:"For each monthly tranche buy an at-the-money call (the cap) and sell a higher-strike call to cheapen it. An airline uses ULSD call spreads as the jet-fuel proxy, with a small summer RBOB overlay.",
    works:"You burn the fuel and want to cap the cost while keeping the benefit if prices fall.",
    risk:"Basis between the proxy and your real exposure \u2014 jet vs ULSD (B\u2081 = Jet\u2212ULSD) and location (B\u2082) \u2014 plus premium drag.",
    instrument:"Layer 25% at \u22129m, +25% at \u22126m, +25% at \u22123m, then top-up or trim to a 50\u201375% target at \u22121m. Add jet-basis swaps or ULSD CSOs to cut basis.", links:[13,4,14] },
  floor:{ trade:"Costless collar or three-way collar (protect a floor)",
    legs:"Costless collar: long a put at K_low, short a call at K_high so net premium \u2248 0. Three-way: add a short lower put at K_floor2 to raise the call strike \u2014 which re-opens the tail below K_floor2.",
    works:"You sell production and want downside protection with limited or zero premium.",
    risk:"The three-way pays you premium today in exchange for catastrophe exposure below the extra short put \u2014 be paid enough for that tail, or don't take it.",
    instrument:"Choose the plain collar if you fear tails; use a put spread instead of a naked short put. A collar assumes you hold the underlying.", links:[13,12,14] },
  margin:{ trade:"Lock the crack (refiner) or the spark (generator)",
    legs:"Refiner: sell the 3:2:1 crack you produce (short 2 RBOB + 1 ULSD, long 3 WTI) or single-leg cracks. Generator: sell the spark \u2014 short power vs long gas in a heat-rate ratio.",
    works:"You convert inputs into outputs and want to protect the processing margin.",
    risk:"Basis to your actual plant yields and location; correlations can lurch toward 1 in stress.",
    instrument:"Multi-leg spreads or blocks; an options overlay to shape tails; size to VaR and refuse sizes that fail the stress set.", links:[13,10,14] }
};

const HEDGE_GOV = [
  "Limits: maximum notional per month/strip and maximum tenor.",
  "VaR: how much the program can lose on a typical bad day at your confidence level.",
  "Stress: what happens under ugly-but-plausible scenarios (2008-style crack moves; the 2021 Texas freeze).",
  "Stop-outs / pauses: rules for standing down when markets gap and liquidity vanishes.",
  "Reporting: hedge ratio by month, average ceiling locked in, realized vs budget, and a basis-tracking-error chart."
];

/* ============================================================
   SIGNALS — the readings the desk asks the user to collect for
   each thesis (Stage 2), then enter (Stage 3). Every option maps
   to the manual's "what to watch" and each setup's works/risk.
   `mk` overrides the question label per market where it sharpens.
   `tone`: up / down / warn / neutral (drives the verdict).
   ============================================================ */
const SIGNALS = {
  direction: [
    { id:"cat", q:"Your directional catalyst", fh:"the one-leg story you are backing",
      opts:[
        {v:"bull", label:"Points higher \u2014 supply / macro / geopolitics", tone:"up"},
        {v:"bear", label:"Points lower", tone:"down"},
        {v:"none", label:"No clear single story yet", tone:"warn"} ]},
    { id:"jump", q:"Near-term jump / event risk", fh:"weather, OPEC, storage prints, outages",
      opts:[ {v:"high",label:"High \u2014 a catalyst is close",tone:"warn"},
             {v:"low",label:"Low \u2014 quiet tape",tone:"neutral"} ]}
  ],
  curve: [
    { id:"inv", q:"Inventory versus normal", fh:"the storage read that drives the front",
      mk:{ wti:"Cushing crude inventory vs normal", rbob:"PADD-1 gasoline stocks vs normal",
           ulsd:"PADD-1 distillate stocks vs the 5-yr norm", henryhub:"Gas storage vs the 5-year path",
           ngl:"Propane / NGL stocks vs the 5-yr average", power:"Near-term supply cushion vs normal" },
      opts:[ {v:"below",label:"Below normal (tight)",tone:"up"},
             {v:"inline",label:"About normal",tone:"neutral"},
             {v:"above",label:"Above normal (ample)",tone:"down"} ]},
    { id:"front", q:"Front calendar spread (M1\u2013M2) today", fh:"the sign of the nearby spread",
      opts:[ {v:"back",label:"Backwardation \u2014 front over next (positive)",tone:"up"},
             {v:"flat",label:"Roughly flat",tone:"neutral"},
             {v:"cont",label:"Contango \u2014 front under next (negative)",tone:"down"} ]},
    { id:"trend", q:"Near-term demand / weather trend", fh:"is the pull building or fading",
      mk:{ wti:"Near-term crude demand / macro trend", rbob:"Driving-season / blend-switch pull",
           ulsd:"Heating & freight pull into Q4\u2013Q1", henryhub:"HDD / CDD model-run trend",
           ngl:"Export & heating pull", power:"Heat / load trend" },
      opts:[ {v:"firm",label:"Firming",tone:"up"},
             {v:"neutral",label:"Steady",tone:"neutral"},
             {v:"ease",label:"Easing",tone:"down"} ]}
  ],
  location: [
    { id:"constraint", q:"At your target hub, the physical constraint is", fh:"pipelines, docks, transmission",
      opts:[ {v:"tight",label:"Tightening \u2014 value should richen here",tone:"up"},
             {v:"stable",label:"Stable",tone:"neutral"},
             {v:"ease",label:"Easing \u2014 discount should narrow",tone:"down"} ]},
    { id:"capacity", q:"New capacity (pipe / frac / dock / transmission)", fh:"relief coming or not",
      opts:[ {v:"coming",label:"Coming online soon",tone:"down"},
             {v:"none",label:"None near-term",tone:"neutral"} ]}
  ],
  benchmark: [
    { id:"exports", q:"U.S. export pull / global-vs-domestic balance", fh:"what drives Brent\u2013WTI",
      opts:[ {v:"strong",label:"Strengthening \u2014 Brent should widen over WTI",tone:"up"},
             {v:"stable",label:"Stable",tone:"neutral"},
             {v:"weak",label:"Weakening \u2014 the spread should narrow",tone:"down"} ]}
  ],
  processing: [
    { id:"outpace", q:"Will the output outpace the input?", fh:"products vs crude, or power vs gas",
      opts:[ {v:"yes",label:"Yes \u2014 the margin should widen",tone:"up"},
             {v:"unclear",label:"Unclear",tone:"neutral"},
             {v:"no",label:"No \u2014 the margin should compress",tone:"down"} ]},
    { id:"season", q:"Does the seasonal window support the margin?", fh:"blend switch, winter heating, heat dome",
      opts:[ {v:"yes",label:"Yes",tone:"up"}, {v:"no",label:"No",tone:"down"} ]},
    { id:"inrisk", q:"Risk the input outruns the output", fh:"crude rallies past products / gas past power",
      opts:[ {v:"low",label:"Low",tone:"neutral"},
             {v:"high",label:"High \u2014 watch for hidden outright risk",tone:"warn"} ]}
  ],
  volatility: [
    { id:"ivrv", q:"Implied versus realized volatility", fh:"is movement rich or cheap to own",
      opts:[ {v:"cheap",label:"Implied cheap vs realized",tone:"up"},
             {v:"inline",label:"In line",tone:"neutral"},
             {v:"rich",label:"Implied rich vs realized",tone:"down"} ]},
    { id:"evt", q:"Is a jumpy event approaching?", fh:"weather, outage, OPEC, print",
      opts:[ {v:"yes",label:"Yes",tone:"warn"}, {v:"no",label:"No",tone:"neutral"} ]}
  ],
  carry: [
    { id:"state", q:"Curve state on your spread", fh:"the sign you will live with",
      opts:[ {v:"back",label:"Backwardation",tone:"up"},
             {v:"flat",label:"Flat",tone:"neutral"},
             {v:"cont",label:"Contango",tone:"down"} ]},
    { id:"persist", q:"Is the structure likely to persist?", fh:"fundamentals stable while you wait",
      opts:[ {v:"yes",label:"Likely to persist",tone:"up"},
             {v:"unc",label:"Uncertain / flip risk",tone:"warn"} ]}
  ],
  event: [
    { id:"cat", q:"The catalyst you are trading", fh:"the time-boxed window",
      opts:[ {v:"weather",label:"Winter cold"}, {v:"hurricane",label:"Hurricane season"},
             {v:"opec",label:"OPEC / macro print"}, {v:"storage",label:"Storage / EIA inflection"},
             {v:"blend",label:"Blend switch / refinery turnaround"}, {v:"lng",label:"LNG feedgas maintenance"},
             {v:"policy",label:"Policy / RFS headline"} ]},
    { id:"priced", q:"Is it already priced in?", fh:"how much fear the options already carry",
      opts:[ {v:"no",label:"No / under-priced",tone:"up"},
             {v:"partly",label:"Partly",tone:"neutral"},
             {v:"rich",label:"Richly priced",tone:"down"} ]},
    { id:"stance", q:"Carry through the event, or fade it?", fh:"own premium vs sell rich vol",
      opts:[ {v:"own",label:"Carry through \u2014 own premium",tone:"neutral"},
             {v:"fade",label:"Fade the rich vol",tone:"neutral"} ]}
  ]
};

/* hedger data-to-gather (Section 13) + light structured inputs */
const HEDGE_GATHER = [
  "Exposure: volume and cadence (gallons / MMBtu / MWh per month), the physical location and quality, and how many quarters forward you are exposed.",
  "Proxy & basis: the instrument you will trade and its historical tracking error vs the real exposure \u2014 define the basis series (e.g. B\u2081 = Jet \u2212 ULSD; B\u2082 = your supply point \u2212 NY Harbor).",
  "Budget rate: the cost or margin you must protect, and treasury cash capacity for daily variation margin (keep free cash \u2265 2\u20133\u00D7 daily VaR).",
  "Market state: the curve shape (does backwardation or contango help or hurt the structure), and where option skew sits.",
  "Governance: the board limits, VaR / stress budget and stop-out rules the program must respect."
];
const HEDGE_SIGNALS = [
  { id:"cover", q:"Coverage you are targeting", fh:"how much of the exposure to hedge",
    opts:[ {v:"light",label:"Light \u2014 ~25\u201340%",tone:"neutral"},
           {v:"standard",label:"Standard \u2014 layer to 50\u201375% near delivery",tone:"up"},
           {v:"heavy",label:"Heavy \u2014 lock most of it",tone:"up"} ]},
  { id:"tail", q:"How much do you fear the tail?", fh:"catastrophe move against you",
    opts:[ {v:"high",label:"A lot \u2014 keep full protection",tone:"warn"},
           {v:"ok",label:"Some \u2014 willing to finance premium by selling a wing",tone:"neutral"} ]}
];
