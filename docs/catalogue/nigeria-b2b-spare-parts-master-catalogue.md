# B2B SPARE-PARTS PROCUREMENT & E-COMMERCE MASTER CATALOGUE — NIGERIA
## Six Chinese Vehicle Groups | Stock-in-Lagos vs Air-Order-by-VIN Playbook

**Version:** 1.0 | **Prepared for:** Procurement team, warehouse (Lagos), and B2B platform catalogue desk
**Covers:** GAC · Changan · JAC · Geely · GWM/Haval/Tank · Chery & Jetour
**Purpose:** Decide, line by line, what sits in the Lagos container (cash turns in 60–90 days) versus what is air-freighted against a 17-digit VIN (never dead stock).

---

## 0. How to use this document

1. **Sections 1–6 (per brand):** (a) how the models actually fail on Nigerian roads; (b) six master catalogue tables (Categories A–F) with target models, demand velocity, quality spec, and stocking rule.
2. **Section 7:** the executive procurement playbook — First-Container Golden 150, OEM-vs-aftermarket matrix, cross-compatibility secrets, VIN-gating rules for the e-commerce platform.
3. **Velocity tiers (apply exactly as written):**
   - **T1 — Stock in Lagos (fast mover):** reorder weekly; core cash-turn item. Never out of stock.
   - **T2 — Moderate:** reorder bi-weekly/monthly; keep min–max on shelf.
   - **T3 — Air-order by VIN only:** zero inventory; list on the platform, procure against the customer's VIN + part number + photo of the old part.
4. **Quality spec codes:** **OEM** = genuine factory part only · **OE-T1** = Chinese Tier-1 factory-direct (the same plants that supply the assembly lines — sell as "OE supplier quality") · **T1-INT** = international Tier-1 aftermarket brand (Bosch, NGK, Denso, KYB, Gabriel, Febi, LuK, Sachs, Gates, Conti, Mann, WIX, Nissens, ATE, TRW, Ferodo).

## 1. Market & import reality (why this catalogue looks the way it does)

- **Where the money is:** franchise-dealer parts (CIG, Mikano, Elizade, Carloha, Coscharis) carry 40–100% premium over independent workshops and fleet managers. Our customer is the **independent B2B workshop, fleet manager, ride-hailing maintenance pool, and roadside mechanic buying in multiples** — Ladipo/Mushin and Trade Fair-Aspamda (Lagos), Nkpor/Nnewi (Anambra), Apo Mechanic Village (Abuja), Kano.
- **Road reality:** Lagos–Ibadan expressway potholes, unpaved access roads, flood season (ABS sensors, hub bearings, underbody rot), danfo/okada scrapes (front-end collision parts), harmattan dust (cabin/air filters), stop-and-go heat (cooling + DCT thermal load).
- **Fuel & heat reality:** variable-quality PMS and diesel → injector, pump, sensor, and carbon-fouling failures; tropical heat → radiator, condenser, thermostat, fan-module, and oil-cooler stress; commercial fleets tear at 60,000–100,000 km/year.
- **Sourcing geography:** **Guangzhou** (GAC ecosystem + general parts), **Yiwu** (consolidation, filters, accessories, consumables), **Chongqing** (Changan home turf — best landed cost on Changan/JAC-adjacent lines), **Hefei** (JAC), **Zhejiang/Ningbo cluster** (brake & suspension OE-suppliers).
- **Sea vs air:** FCL 20ft (~28–30 m³) Yiwu/Guangzhou → Lagos (Tin Can/Apapa) ≈ 21–35 days; LCL for the first order. Air cargo ≈ 3–5 days, roughly USD 4–7/kg volumetric — **use only for T3 VIN orders and fleet emergency downtime.**
- **Compliance:** SONCAP Product Certificate (PC) before shipment + SONCAP Certificate (SC) on arrival; parts classify under HS heading 8708 — build landed cost as FOB + ocean freight share + duty + VAT + SONCAP/terminal/clearing before you price anything. Price to **landed × margin band**, never to Guangzhou ex-works.

---

# SECTION 1 — GAC MOTOR (parc 10,000–15,000+)

**Models:** GS4 Gen 1 (2016–2019), GS4 Gen 2 "Next" (2020–2023+ facelifts), GS3, GS8, GA4
**Why we care:** biggest Chinese passenger parc in Nigeria; heavy ride-hailing (Lagride) and government-fleet deployment → highest daily wear-rate of any Chinese brand on our list.

### 1.0 Model photo plates — identification verified

(PLUCK showroom photo set; models read from badges, plate text, and facelift faces — use as visual anchors for listings and generation-trap banners.)

| | Model as pictured | Catalogue note |
|---|---|---|
| ![](images/gac-gs4.jpeg) | **GAC GS4** (white, Gen1 front face) | Gen1 front-end suite; GS4-II "Next" does not cross — §1.1 trap |
| ![](images/gac-gs3-emzoom.jpeg) | **GAC GS3 "EMZOOM"** (silver, plate visible) | **2023+ new-gen face** — older GS3 front/lamps differ; VIN-gate all Category F |
| ![](images/gac-ga4-front.jpeg) | **GAC GA4** (white, front 3/4) | Fleet sedan — Category A/B/C fast movers |
| ![](images/gac-ga4-alt.jpeg) | **GAC GA4** (white, alt angle/trim) | Second GA4 plate; if a unit turns out GA6-class it is out of parc scope — confirm badge |
| — | **GAC GS8 — not pictured** | Source Gen1 (horizontal grille) + Gen2 (crystal vertical) plates — both bands run in Nigeria |

## 1.1 Model-specific Nigerian failure points & workshop reality

**GS4 Gen 1 vs Gen 2 — the trap that costs workshops money.** The Gen 1 car and the "Next" Gen 2 are **not a facelift — they are effectively two different cars** sharing a badge. Front bumper, grille, headlamps, taillamps, fenders, mirrors (Gen 2 top trim carries **360-camera mirrors**), and even DCT solenoid/TCU hardware differ. **Any body, lighting, mirror, or DCT item must be VIN-verified**; a Gen 1 headlamp on a Gen 2 GS4 is a guaranteed return.

**DCT heat stress (the defining GS4 failure in Lagos).** GS4's1.5T mated to GAC's **7-speed wet dual-clutch** lives its life in stop-and-go traffic at 30–40°C. Symptoms every Ladipo counter knows: low-speed shudder/judder from ~30,000 km, TCU adaptation hunting between gears, delayed engagement when hot, and eventually mechatronic/solenoid failure. **Wet-clutch service (DCT fluid + filter + adaptation reset) is a scheduled upsell at 40,000 km on ride-hailing units — stock the service kit like an oil filter.** Full clutch pack and mechatronic unit = T3 (air, against VIN), high margin, never stock.

**EPS steering rack.** Pothole strikes eat the electric steering rack: bush play, motor fault codes, limp steering assist. Rack exchange is the only realistic workshop fix (no reman ecosystem in Nigeria yet) → T3 by VIN; stock only **rack ends / tie-rod ends / lower ball joints** (fast).

**Cooling & filtration under Lagos duty.** Plastic end-tank radiators crack on hard water + heat cycles; condenser fins clog with harmattan dust and road debris; fan control modules/resistors cook in traffic idle. GDI carbon from variable-quality PMS degrades injector spray pattern and heat-soaked ignition coils. Workshop playbook: radiator flush + thermostat + coolant every 20,000 km on fleet cars.

**GS8 (2.0T + Aisin 8AT):** the drivetrain is the most robust in the GAC range — failures concentrate in **cooling (fan module, water pump), AC condenser stone damage, brake wear (2-ton SUV eats front pads in 25,000–30,000 km), electronic parking-brake actuators, and third-row AC components.** Parts are big, slow, and expensive → T2 for service items, T3 for body/electronics.

**GS3 (1.5 NA variants, confirm AT/CVT by VIN):** small-displacement cooling system runs hot in traffic; mounts and AC compressor work hard. **GA4:** fleet/taxi sedan — clutch (MT variants), mounts, radiator, and front-end collision parts are the bread-and-butter.

**Front-end collision pattern:** Lagos urban scrapes destroy bumper covers, bracket sets, grille inserts, mirror housings, and headlamp assemblies far more often than mechanical parts — Category F is genuinely a stock category for GAC, not a back-order category.

### Master catalogue — GAC

**Abbreviations:** GS4-I, GS4-II, GS3, GS8, GA4 · **Velocity:** T1 = Lagos stock · T2 = moderate · T3 = air by VIN

#### Category A — Routine Service & Filtration (Ultra-Fast Movers)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| A — Service | Oil filter + drain-plug gasket (spin-on & cartridge variants) | GS4-I, GS4-II, GS3, GS8, GA4 | T1 | OE-T1 (Mann/WIX-class) | Anchor SKU: baseline unit; every other A-ratio below is indexed to it |
| A — Service | Engine air filter | GS4-I, GS4-II, GS3, GS8, GA4 | T1 | OE-T1 / T1-INT | 1 air : 2 oil on fleet accounts (dust duty); 2 : 1 on private retail |
| A — Service | Cabin/pollen dust filter | All GAC | T1 | OE-T1 (activated-carbon for retail) | Harmattan surge: hold 2 cabin : 1 air Nov–Feb |
| A — Service | Fuel filter (inline/petrol) | GS4-I, GS4-II, GS3, GA4 | T1/T2 | OE-T1 | 1 filter : 8 oil services; GS8 direct-injection line T2 |
| A — Service | Spark plugs (iridium, GDI gap spec) | GS4-I (1.5T), GS4-II (1.5T), GS3, GA4, GS8 (2.0T) | T1 | OEM or NGK/Bosch/Denso T1-INT | 1 plug set : 4 oil services; stock 6-set packs for Lagride pools |
| A — Service | Ignition coils (heat-soak failures) | GS4-I, GS4-II, GS3, GA4 | T1 | OEM or T1-INT (NGK/Denso) | 2 coils : 1 plug set sold (coils fail one-by-one) |
| A — Service | Serpentine/accessory belt + tensioner | All GAC | T2 | T1-INT (Gates/Conti) | 1 belt : 2 tensioners; replace as pair on GS4 |
| A — Service | DCT/ATF transmission service kit (fluid + filter + gasket) | GS4-I, GS4-II (7DCT); GS8 (8AT Aisin) | T1 (GS4) / T2 (GS8) | OEM fluid only for 7DCT; Aisin-spec ATF for GS8 | 7DCT kit : 6 oil services on ride-hailing VINs; never substitute fluid spec |

#### Category B — Suspension, Steering & Undercarriage (Nigerian Road Casualties)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| B — Suspension | Front shock/strut assemblies (quick-strut preferred by workshops) | GS4-I, GS4-II, GS3, GS8, GA4 | T1 | OE-T1 / T1-INT (KYB, Gabriel) | Anchor: 1 strut : 4 stabilizer links : 4 tie-rod ends |
| B — Suspension | Rear shock absorbers | GS4-I, GS4-II, GS3, GS8 | T1 | OE-T1 / T1-INT | 2 rear : 1 front set on fleet VINs |
| B — Suspension | Front lower control arms (with bushings pressed) | GS4-I, GS4-II, GS3, GA4 | T1 | OE-T1 (Ningbo/Zhengzhou factory) | 1 arm : 2 ball-joint sets; sell L+R as pair rule (see §7.4) |
| B — Suspension | Stabilizer/sway bar links | All GAC | T1 | OE-T1 / Febi-class | Highest-velocity suspension line — min 12 units per size |
| B — Suspension | Ball joints (lower/upper) | GS4-I, GS4-II, GS3, GA4, GS8 | T1 | OE-T1 | 2 joints : 1 control arm |
| B — Steering | Tie-rod ends (inner + outer) | All GAC | T1 | OE-T1 | 4 ends : 1 steering rack; pair inner+outer in one SKU bundle |
| B — Steering | Rack ends / EPS rack (exchange unit) | GS4-I, GS4-II (EPS rack T3) | T1 (rack ends) / T3 (EPS rack) | OE-T1 for ends; OEM exchange for EPS rack | No EPS rack stock — quote against VIN only |
| B — Undercarriage | Wheel hub / bearing assemblies | All GAC | T1 | OE-T1 / T1-INT (FAG/INA-class) | Flood-season surge: 1 hub : 4 pad sets |
| B — Undercarriage | Engine & gearbox mounts (incl. torque strut) | GS4-I, GS4-II, GS3, GA4, GS8 | T2 | OE-T1 (hydraulic mounts OEM-only on GS4 1.5T) | 1 mount set : 3 clutch kits (manual GA4); sell as set of 2–3 |

#### Category C — Braking System

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| C — Brakes | Front brake pads (low-dust compound for city) | All GAC | T1 | OE-T1 / T1-INT (ATE, TRW, Ferodo) | Anchor: 4 pad sets : 1 disc set |
| C — Brakes | Rear brake pads | GS4-I, GS4-II, GS3, GS8 (disc rear); GA4 (check drum/disc by trim) | T1/T2 | OE-T1 / T1-INT | 1 rear pad set : 2 front sets |
| C — Brakes | Brake discs/rotors (front, vented) | All GAC | T2 | OE-T1 (coated) | 1 rotor set : 4 front pad sets |
| C — Brakes | Brake discs (rear) | GS4-II, GS8 | T2 | OE-T1 | Stock only for GS4-II/GS8 — highest rear-disc users |
| C — Brakes | ABS wheel-speed sensors (mud/flood kill) | All GAC | T1 | OEM-first; OE-T1 fallback | Flood season: min 6 per popular size; verify connector shape by VIN |
| C — Brakes | Brake master cylinder + vacuum booster | GS4-I, GS4-II, GS3, GA4 | T2/T3 | OEM | 1 master : 8 sensor sets; booster T3 by VIN |
| C — Brakes | Caliper slide pins/boot kits + handbrake cables | All GAC | T2 | OE-T1 | 1 kit : 3 disc sets; EPB cables on GS4-II/GS8 = T3 |

#### Category D — Cooling, Fuel & Engine Management

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| D — Cooling | Radiator assembly (plastic-alu end tanks) | GS4-I, GS4-II, GS3, GA4, GS8 | T2 | OE-T1 (Nissens-class) | 1 radiator : 4 thermostat/flush kits; inspect end tanks on arrival |
| D — Cooling | AC condenser (stone/dust damage) | GS4-II, GS3, GS8 | T2/T3 | OE-T1 | T2 for GS4-II/GS3; GS8 T3 (high value, slow) |
| D — Cooling | Cooling fan assembly / fan control module | GS4-I, GS4-II, GS8 | T2 | OEM for module; OE-T1 for fan motor | Module fails in traffic idle — 1 module : 2 fan motors |
| D — Cooling | Water pump + gasket | All GAC | T2 | OE-T1 / OEM (impeller material matters) | 1 pump : 3 radiators; pair with thermostat (rule: never sell pump alone) |
| D — Cooling | Thermostat + housing seals | All GAC | T1/T2 | OE-T1 | 3 thermostats : 1 water pump |
| D — Cooling | DCT/transmission oil cooler + oil cooler lines | GS4-I, GS4-II | T2/T3 | OEM only | Thermal lifeline of the 7DCT — quote with every DCT service |
| D — Fuel | High-pressure fuel pump (GDI) | GS4-I, GS4-II, GS8 | T3 | OEM only | No stock; air by VIN after photo of old unit |
| D — Fuel | Fuel injectors (GDI, carbon-fouling) | GS4-I, GS4-II, GS8 | T3 | OEM only (fleet managers refuse aftermarket) | List per engine code; offer recondition service as alternative |
| D — Fuel | In-tank fuel pump module | GS4-I, GS4-II, GS3, GA4 | T2 | OEM / OE-T1 | 1 module : 4 injector quotes |
| D — Engine mgmt | Oxygen sensors (upstream/downstream) | All GAC | T2 | OEM or Bosch/Denso T1-INT | 2 O2 : 1 fuel-pump module; verify plug shape by VIN |
| D — Engine mgmt | Knock / cam-crank / MAP sensors | All GAC | T2/T3 | OEM preferred; OE-T1 only with30-day fitment guarantee | Sensors never return-stocked — list T3 unless proven mover |
| D — Engine mgmt | PCV/breather + valve-cover gasket (carbon & heat) | GS4-I, GS4-II, GS3 | T2 | OE-T1 | 1 gasket set : 2 plug sets (oil-leak upsell) |

#### Category E — Drivetrain & Clutch (Ride-Hailing & Fleet Load)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| E — Transmission | DCT dual-clutch pack (wet) | GS4-I, GS4-II | T3 | OEM only | Air by VIN; margin is strong; never stock — each unit is VIN-specific |
| E — Transmission | DCT mechatronic/solenoid valve body | GS4-I, GS4-II | T3 | OEM only | Quote with TCU software-update history; require VIN + TCU part no. |
| E — Transmission | 7DCT TCU (software-paired) | GS4-I, GS4-II | T3 | OEM (coding required) | Never sell unpaired — platform must flag "coding at install" |
| E — Transmission | 8AT (Aisin) filter, pan gasket, solenoid kit | GS8 | T2 (service) / T3 (solenoids) | OEM/Aisin-spec ATF | GS8 service kit is a stocker; solenoids by VIN |
| E — Driveline | CV axle / driveshaft assemblies (FWD) | GS4-I, GS4-II, GS3, GA4 | T2 | OE-T1 | 1 axle : 2 hub bearings; sell complete axle (boots pre-fitted) |
| E — Driveline | Inner/outer CV boots + joint kits | All FWD GAC | T2 | OE-T1 | 2 boot kits : 1 axle (boots tear on bad roads) |
| E — Clutch | Clutch kit (flywheel + disc + pressure plate + bearing) | GA4 (MT), GS3 (MT) | T2 | LuK/Sachs-class T1-INT or OEM | 1 kit : 2 release bearings : 1 slave cylinder |
| E — Driveline | Propshaft center bearing / U-joints | GS8 (AWD variants only) | T3 | OE-T1 | AWD GS8 only — confirm by VIN before listing |

#### Category F — High-Frequency Urban Collision & Lighting

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| F — Body | Front bumper cover + bracket set | GS4-I, GS4-II, GS3, GS8, GA4 | T2 | OE-T1 / quality aftermarket | 1 cover : 1 bracket set : 2 fog lamps; GEN-SPLIT (GS4-I ≠ GS4-II) |
| F — Body | Rear bumper cover + reflectors | All GAC | T2 | OE-T1 | Same-gen matching mandatory; store by generation label |
| F — Lighting | LED headlamp assembly (LH/RH) | GS4-I, GS4-II, GS8, GS3 (facelift bands) | T2/T3 | OEM only (LED drivers fail on aftermarket) | Stock **pairs (LH:RH = 1:1)** for top-3 trims only; others T3 |
| F — Lighting | Taillamp assembly (LH/RH) | All GAC | T2 | OEM/quality aftermarket | Pairs rule; GS4-II light-bar style ≠ GS4-I |
| F — Lighting | Fog lamps + DRL modules | GS4-II, GS3, GS8 | T2 | OE-T1 | 1 pair : 1 bumper cover |
| F — Body | Side mirrors — plain vs **360-camera** variants | GS4-II top trim, GS8 top trim | T2 (plain) / T3 (camera) | OEM for camera type | **Always ask "camera or not?"** — camera mirror is 3–4× price |
| F — Body | Front fenders, bonnet | All GAC (panel gaps differ by gen) | T2/T3 | OE-T1 | Bonnet T3; fenders stock only for GS4-II + GA4 (highest hits) |
| F — Body | Grille assembly + emblem | GS4-I, GS4-II, GS8 | T2 | OE-T1 / aftermarket | Cosmetic fast-mover; gen-split confirmed by photo before dispatch |

---

# SECTION 2 — CHANGAN (parc 7,000–10,000+)

**Models:** Alsvin (sedan), CS35 Plus, CS55 Plus, Hunter Pickup
**Why we care:** strong corporate fleet + private retail; Alsvin is a taxi/ride-hailing staple; Hunter is a working pickup.

### 2.0 Model photo plates — identification verified

| | Model as pictured | Catalogue note |
|---|---|---|
| ![](images/changan-alsvin.jpeg) | **Changan Alsvin** (white sedan) | Fleet/taxi workhorse — pre/post-facelift front suite does not cross |
| ![](images/changan-cs35-plus.jpeg) | **Changan CS35 Plus** (red, facelift face) | Facelift band pictured — pre-facelift lamps/grille differ (§2.1) |
| ![](images/changan-cs55-plus.jpeg) | **Changan CS55 Plus** (grey) | DCT platform — DCT service kit = T1 stocker |
| ![](images/changan-hunter.jpeg) | **Changan Hunter** (blue, double cab) | Commercial pickup — Category B/E anchor; bed/tailgate T3 by VIN |

## 2.1 Model-specific Nigerian failure points & workshop reality

**CS55 Plus — the DCT heat case (mirror of GS4, different hardware).** The1.5T Blue Whale engine with **7-speed wet DCT** shows the same Lagos signature: low-speed judder, TCU re-learning, hot-shift complaints, and DCT fluid degradation at 40,000–50,000 km on fleet duty. **DCT service kit is a T1 stocker on this platform; clutch packs and mechatronic are T3 by VIN.** The1.5T itself is heat-sensitive: coolant/thermostat discipline separates reliable fleet cars from breakdowns — water pump, thermostat, and radiator are core stock.

**Alsvin — the commercial sedan.** Ride-hailing and taxi pools run Alsvin hard. Failure profile: **suspension bushings and links (potholes), AC compressor and condenser (idle + heat), rear drum/disc brake wear (confirm by trim/VIN), mounts (harsh idle), battery/alternator under AC-max load, and transmission service (auto/CVT variants — fluid spec by VIN, do not guess).** Body parts for pre-facelift vs facelift Alsvin are **generation-split: bumper, headlamps, grille, and mirrors do not cross.**

**CS35 Plus — facelift trap.** The pre- and post-facelift CS35 Plus share a name but swap front fascia, headlamps, grille, and often mirror caps. Engine/trim variants (1.6 NA-class and1.4T-class where fitted) differ on plugs, radiators, and intercooler piping. **Rule: no CS35 lighting or body listing without VIN photo.** Mechanical wear matches its class: links, bushings, pads, hub bearings, ABS sensors in floods.

**Hunter Pickup — commercial abuse.** Loaded security/telecom/utility duty → **leaf spring sag/cracks, U-bolt stretch, bushing collapse, clutch kit wear (manual gearbox + load), release bearing, rear main seal, propshaft U-joints, differential seals, radiator/mud clogging, and hydraulic steering rack leaks.** Underbody rust from flood exposure kills brackets and body mounts faster than on passenger cars. **Body and bed parts = T3 (Chongqing air order); service and undercarriage items = T1/T2.**

**Facelift/generation split traps (Changan):** Alsvin pre/post facelift (front-end suite) · CS35 Plus pre/post facelift (front-end suite) · CS55 vs CS55 Plus are **different cars** (never cross-list) · Hunter single/double cab bed and rear-lamp differences by year. **Everything lighting, mirror, bumper, grille: VIN-gated.**

### Master catalogue — Changan

**Abbreviations:** AL (Alsvin), CS35, CS55 (CS55 Plus), HN (Hunter)

#### Category A — Routine Service & Filtration (Ultra-Fast Movers)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| A — Service | Oil filter + drain gasket (cartridge variants on Blue Whale) | AL, CS35, CS55, HN | T1 | OE-T1 (Mann/WIX-class) | Anchor SKU; cartridge type differs AL vs CS55 — verify engine code |
| A — Service | Engine air filter | AL, CS35, CS55, HN | T1 | OE-T1 | 1 : 2 oil on fleet; HN gets double dust duty (2 : 1) |
| A — Service | Cabin/dust filter | AL, CS35, CS55 | T1 | OE-T1 / carbon for retail | Harmattan stock rule: 2 cabin : 1 air Nov–Feb |
| A — Service | Fuel filter (petrol) + **diesel fuel-filter/water-separator (HN diesel variants)** | AL, CS35, CS55; HN by engine | T1 (petrol) / T1 (HN separator) | OE-T1 | Water-separator is a fleet consumable — min 6 per SKU; Nigerian diesel water is relentless |
| A — Service | Spark plugs (iridium) | AL, CS35, CS55 (1.5T), HN petrol | T1 | OEM / NGK-Bosch T1-INT | 1 set : 4 oil services |
| A — Service | Ignition coils | AL, CS35, CS55 | T1 | OEM / T1-INT | 2 coils : 1 plug set |
| A — Service | Serpentine belt + tensioner/idler | AL, CS35, CS55, HN | T2 | T1-INT (Gates/Conti) | 1 belt : 2 tensioners |
| A — Service | DCT/ATF/CVT transmission service kit | CS55 (7DCT) — T1; AL auto/CVT variants — T2 | T1/T2 | OEM fluid spec by VIN; Aisin-class ATF | CS55 DCT kit : 6 oil services on ride-hailing VINs; never cross-substitute fluid |

#### Category B — Suspension, Steering & Undercarriage (Nigerian Road Casualties)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| B — Suspension | Front strut/shock assemblies (quick-strut) | AL, CS35, CS55, HN | T1 | OE-T1 / KYB-Gabriel T1-INT | 1 strut : 4 stabilizer links : 4 tie-rod ends |
| B — Suspension | Rear shocks | AL, CS35, CS55, HN | T1 | OE-T1 / T1-INT | 2 rear : 1 front set on fleet |
| B — Suspension | Leaf spring assemblies + **bushings + shackles + U-bolts (HN)** | HN | T1 (bushings/U-bolts) / T2 (springs) | OE-T1 heavy-duty; springs OEM-fit | Overload killers: 1 spring set : 8 bushing kits : 8 U-bolt sets — Nkpor/telecom fleet core |
| B — Suspension | Front lower control arms (bushings pressed) | AL, CS35, CS55 | T1 | OE-T1 | 1 arm : 2 ball-joint sets; L+R pair rule |
| B — Suspension | Stabilizer links | AL, CS35, CS55, HN | T1 | OE-T1 / Febi-class | Fastest suspension mover — min 12 per size |
| B — Suspension | Ball joints + tie-rod ends | AL, CS35, CS55, HN | T1 | OE-T1 | 2 joints : 1 arm; 4 ends : 1 rack |
| B — Undercarriage | Wheel hub/bearing assemblies | AL, CS35, CS55, HN | T1 | OE-T1 / FAG-class | 1 hub : 4 pad sets; flood-season lift |
| B — Steering | Hydraulic steering rack (HN) / rack ends (passenger range) | HN (rack T2/T3); AL, CS35, CS55 (ends T1) | T1–T3 | OE-T1 ends; rack exchange by VIN | HN rack rebuild kits stock; whole rack by VIN |
| B — Undercarriage | Engine/gearbox mounts + transmission mounts | AL, CS35, CS55, HN | T2 | OE-T1 (hydraulic mounts OEM on CS55) | 1 mount set : 3 clutch kits (HN/MT) |

#### Category C — Braking System

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| C — Brakes | Front brake pads | AL, CS35, CS55, HN | T1 | OE-T1 / ATE-TRW-Ferodo T1-INT | Anchor: 4 pad sets : 1 disc set |
| C — Brakes | Rear brake pads (disc) or rear shoe set (drum trims — confirm by VIN) | AL (trim-dependent), CS35, CS55, HN | T1/T2 | OE-T1 | Ask "drum or disc rear?" on every Alsvin order |
| C — Brakes | Brake discs/rotors (front; rear where fitted) | AL, CS35, CS55, HN | T2 | OE-T1 coated | 1 rotor : 4 pad sets |
| C — Brakes | ABS wheel-speed sensors | All Changan | T1 | OEM-first | Mud/flood staple: min 6 per size; connector by VIN |
| C — Brakes | Master cylinder + vacuum booster | AL, CS35, CS55, HN | T2/T3 | OEM | 1 master : 8 sensor sets |
| C — Brakes | Brake drum sets + wheel cylinders (HN/Alsvin drum trims) | HN, AL (drum trims) | T2 | OE-T1 | Drums turn on fleet axles — stock common sizes for HN |
| C — Brakes | Handbrake cables + caliper repair kits | All Changan | T2 | OE-T1 | 1 cable : 2 disc sets |

#### Category D — Cooling, Fuel & Engine Management

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| D — Cooling | Radiator assembly | AL, CS35, CS55, HN | T2 | OE-T1 (Nissens-class) | 1 radiator : 4 flush/thermostat kits; HN radiators prone to mud clog — stock shroud too |
| D — Cooling | AC condenser + receiver-drier | AL, CS35, CS55 | T2 | OE-T1 | 1 condenser : 3 fan motors; AL/CS55 run AC hard in traffic |
| D — Cooling | Cooling fan assembly/module | AL, CS35, CS55, HN | T2 | OEM module / OE-T1 motor | 1 module : 2 motors |
| D — Cooling | Water pump + thermostat + housing | CS55, AL, CS35, HN | T1/T2 | OE-T1 | Never sell pump without thermostat — bundle rule |
| D — Cooling | Intercooler + piping (1.5T/1.4T forced-induction units) | CS55, CS35 (T variants) | T2/T3 | OE-T1 | Boost leaks are a Lagos highway complaint — hoses T2, core T3 |
| D — Fuel | HP fuel pump + injectors (Blue Whale GDI) | CS55 | T3 | OEM only | VIN/engine-code gated; offer cleaning service first |
| D — Fuel | In-tank fuel pump module | AL, CS35, CS55 | T2 | OEM / OE-T1 | 1 module : 4 injector quotes |
| D — Engine mgmt | O2 sensors, MAF/MAP, crank/cam sensors | All Changan | T2/T3 | OEM / Bosch-Denso T1-INT | Sensors T3 unless platform data proves a mover |
| D — Engine mgmt | Valve-cover gasket + PCV + ignition-tunnel seals | AL, CS35, CS55 | T2 | OE-T1 | 1 gasket set : 2 plug sets |
| D — Engine mgmt | EGR valve + throttle body (carbon/heat) | CS55, HN diesel | T2/T3 | OEM-first | Diesel EGR carbon is chronic — list with cleaning kit |

#### Category E — Drivetrain & Clutch (Fleet & Pickup Load)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| E — Transmission | DCT clutch pack + mechatronic unit | CS55 | T3 | OEM only | Air by VIN; bundle with TCU history |
| E — Transmission | DCT service kit (fluid + filter) | CS55 | T1 | OEM fluid | Stock like an oil filter (see A) |
| E — Transmission | CVT/AT service kit (fluid + pan gasket + filter where fitted) | AL (auto/CVT trims) | T2 | OEM-spec by VIN | VIN-gate fluid spec — wrong ATF kills warranty-trust |
| E — Clutch | Clutch kit (disc + pressure plate + release bearing + flywheel where DMF) | HN (manual), AL (MT), CS35 (MT) | T2 | LuK/Sachs T1-INT or OEM | 1 kit : 2 release bearings : 1 slave cylinder; HN doubles as fleet staple |
| E — Clutch | Master/slave cylinders (hydraulic) | HN, AL, CS35 (MT) | T2 | OE-T1 | 1 set : 2 clutch kits |
| E — Driveline | CV axle assemblies + boot kits | AL, CS35, CS55 | T2 | OE-T1 | 1 axle : 2 hubs; sell with pre-fitted boots |
| E — Driveline | Propshaft center/U-joints + differential pinion seals | HN | T1/T2 | OE-T1 | U-joints are Nkpor fast movers — min 4 per size |
| E — Driveline | Transfer-case actuator (4x4 HN variants) | HN (4x4 only) | T3 | OEM | VIN-confirm 4x4 before listing; single most-asked Hunter hard part |
#### Category F — High-Frequency Urban Collision & Lighting

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| F — Body | Front bumper cover + bracket set (facelift-split) | AL, CS35, CS55, HN | T2 | OE-T1 / quality aftermarket | **Alsvin pre/post-facelift and CS35 pre/post-facelift do not cross** — store under generation labels; brackets bundle |
| F — Body | Rear bumper cover + garnish | AL, CS35, CS55 | T2 | OE-T1 | Same-gen matching mandatory; Hunter rear step/ bumper T2 |
| F — Lighting | Headlamp assembly (LH/RH, halogen/LED by trim) | AL, CS35, CS55, HN (gen-split) | T2 | Quality aftermarket halogen; OEM for LED trims | Pairs LH:RH1:1; **facelift band photo mandatory** (Alsvin/CS35 split) |
| F — Lighting | Taillamp assembly (LH/RH) | AL, CS35, CS55, HN | T2 | OE-T1 / OEM LED | Pairs rule; Hunter taillamp differs by cab/bed year |
| F — Lighting | Fog lamps + DRL modules | CS35, CS55, AL (where fitted) | T2 | OE-T1 | 1 pair : 1 bumper cover |
| F — Body | Side mirrors — plain vs **360-camera** variants | CS55 top trims, CS35 top trims | T2 (plain) / T3 (camera) | OEM for camera type | "Camera or not?" every time — price gap3–4×; plain mirror is the fleet stocker |
| F — Body | Front fenders, bonnet, grille | AL, CS35, CS55, HN | T2/T3 | OE-T1 | Fenders Alsvin/CS35 T2 (urban hits); bonnet T3; Hunter grille T2 (fleet front hits) |
| F — Body | Hunter tailgate + handle/latch + bed hardware | HN | T2 | OE-T1 | Fleet abuse: handles/latches sell with every tailgate; bed parts T3 by VIN |
| F — Body | Door handles, glass regulators, wiper arms | AL, CS35, CS55, HN | T2 | OE-T1 | Set-hardware fast movers — keep full set per model |

---

# SECTION 3 — JAC MOTORS (parc 6,000–9,000+)

**Models:** JAC T6 Pickup, JAC T8 Pickup, JS4 SUV
**Why we care:** commercial logistics, security/policing, telecom contractors, utility fleets — the highest load-factor, lowest sympathy maintenance profile on this list. These vehicles are **worked, overloaded, and washed with pressure water** — and then worked again.

### 3.0 Model photo plates — identification verified

| | Model as pictured | Catalogue note |
|---|---|---|
| ![](images/jac-t6.jpeg) | **JAC T6** (white, classic face) | T6 ≠ T8 front end — separate bins |
| ![](images/jac-t8-pro.jpeg) | **JAC T8 Pro** (grey, "T8 PR" bed bar) | T8/T8 Pro band — front & bed parts VIN-checked |
| — | **JAC JS4 — not pictured** | Request JS4 plate (urban SUV line) |

## 3.1 Model-specific Nigerian failure points & workshop reality

**Overload is the failure mode.** T6/T8 run above design load on security convoys and telecom genset runs: **leaf springs sag or crack, U-bolts stretch, bushings collapse, shackles wear oval, and body mounts tear.** Suspension undercarriage lines are not "fast movers" here — they are *the* business. Stock deep on bushings, U-bolt sets, shackles, and spring plates; springs themselves are T2 (heavy freight economics) but never zero.

**Manual drivetrain under load.** Clutch kits wear at 40,000–60,000 km in city-plus-load duty: **disc, pressure plate, release bearing, and slave cylinder sell as a set culture in Nkpor.** Rear differential pinion seals and wheel-cylinder/brake-drum wear follow. Propshaft U-joints vibrate out after flood-battered carrier bearings.

**Cooling & engine family.** The T-series runs big-displacement petrol and turbodiesel variants — **confirm engine code by VIN (earlier units carry Mitsubishi4G6-lineage petrol hardware, later turbodiesel units differ entirely).** Common failures: mud-clogged radiators and condensers, water-pump seal weep, thermostat stuck-open (highway overheating with load), cooling-fan switch/module, and diesel fuel-filter water contamination (Nigerian diesel water is a weekly fleet reality — the water-separator element is a consumable, stock it deep).

**Turbodiesel fuel system (T8 diesel-class):** injector nozzle wear from fuel quality, feed pump, glow plugs, and high-pressure line seals — **injectors OEM-only, never aftermarket**, per fleet-manager rule.

**Steering, brakes, electrics:** hydraulic rack leaks from pothole knocks (rack reseal kits / exchange units); **ABS wheel-speed sensors die in mud and flood water (connector sealing is the fix — stock sensor + loom pigtail)**; rear drums on many units (confirm by VIN) with wheel cylinders; body-control/ground-strap corrosion after wet-season storage.

**4x4 T8:** transfer-case actuator sticks from rust/silt — T3 by VIN, but the **actuator seal/gasket kit and front hub vacuum/actuator parts are worth listing.**

**JS4 SUV:** the urban member of the family — city-car failure profile: stabilizer links, strut mounts, AC condenser, hub bearings, and (on turbo/CVT-class trims) transmission service items. Lighter duty than the pickups, faster turning smaller parts.

**Generation traps:** **T6 ≠ T8 front ends** (bumper, grille, headlamps, fenders are not interchangeable); T8 vs T8 Pro/refresh differ in lamps and mirrors; **JS4 pre/post facelift swaps the whole front lighting suite.** Bed/taillamp differences by cab length on pickups. Everything in Category F and all mirrors: VIN-gated.

### Master catalogue — JAC

**Abbreviations:** T6, T8, JS4

#### Category A — Routine Service & Filtration (Ultra-Fast Movers)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| A — Service | Oil filter (spin-on/cartridge by engine code) | T6, T8, JS4 | T1 | OE-T1 | Anchor SKU — engine code decides can vs cartridge; label bins accordingly |
| A — Service | Engine air filter (heavy-dust duty) | T6, T8, JS4 | T1 | OE-T1 | Fleet rule: 1 air : 1 oil (these trucks live on dust roads) |
| A — Service | Fuel filter + **diesel water-separator element** | T6/T8 diesel variants; JS4 (by engine) | T1 | OE-T1 (Fleet-guard-class) | Deep stock: 2 separators : 1 oil filter on diesel fleet accounts |
| A — Service | Cabin/dust filter | JS4; T6/T8 (where fitted) | T1/T2 | OE-T1 | JS4 urban retail:2 : 1 with air filter |
| A — Service | Spark plugs + ignition coils (petrol units) | T6/T8 petrol, JS4 | T1 | NGK/Bosch T1-INT or OEM | 1 set : 4 oil services; petrol T-series run heat-soaked coils |
| A — Service | Glow plugs + fuel pre-filter (diesel) | T6/T8 diesel | T1/T2 | OEM | Glow plugs sell in sets of 4 — never singles |
| A — Service | Serpentine belt + tensioner + idler | T6, T8, JS4 | T2 | T1-INT (Gates/Conti) | 1 belt : 2 tensioners : 1 idler |
| A — Service | Auto/DCT/ATF service kit (JS4 transmission trims) | JS4 (auto/CVT-class trims) | T2 | OEM-spec by VIN | Confirm transmission type by VIN — JAC shipped multiple specs |

#### Category B — Suspension, Steering & Undercarriage (Nigerian Road Casualties)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| B — Suspension | **Leaf spring bushing kits (shackle + eye + rebound)** | T6, T8 | T1 | OE-T1 (polyurethane option for fleets) | Anchor of the JAC range: min 20 sets per kit size — telecom/security fleet staple |
| B — Suspension | U-bolt sets + spring plates + center bolts | T6, T8 | T1 | OE-T1 (high-tensile) | 1 spring set : 8 U-bolt sets : 8 bushing kits (overload replacement cascade) |
| B — Suspension | Shackle & hanger bracket assemblies | T6, T8 | T1/T2 | OE-T1 | 1 bracket set : 4 bushing kits; flood-rust staple |
| B — Suspension | Leaf spring assemblies (front/rear main + helper) | T6, T8 | T2 | OE-T1 heavy-duty | Never zero-stock; freight-heavy — order by seasonal forecast |
| B — Suspension | Front shock absorbers / strut mounts | T6, T8, JS4 | T1 | KYB/Gabriel T1-INT or OE-T1 | 1 strut : 4 links : 4 tie-rod ends |
| B — Suspension | Stabilizer links + control-arm bushings | T6, T8, JS4 | T1 | OE-T1 / Febi-class | min 12 links per size; JS4 links are the SUV's #1 line |
| B — Steering | Hydraulic steering rack (reseal kit / exchange) + rack ends | T6, T8, JS4 | T1 (ends) / T2–T3 (rack) | OE-T1 ends; rack rebuilt by VIN | Rack reseal kit is a workshop demand — stock seal kits |
| B — Steering | Tie-rod ends + ball joints | T6, T8, JS4 | T1 | OE-T1 | 4 ends : 1 rack; 2 joints : 1 arm |
| B — Undercarriage | Wheel hub seals + bearings (sealed axle variants) | T6, T8 | T1 | OE-T1 / INA-FAG class | 1 bearing set : 4 seal kits; grease-type bearings sell with seal |
| B — Undercarriage | Engine/gearbox/cab mounts | T6, T8, JS4 | T2 | OE-T1 | 1 mount set : 2 clutch kits (MT fleet units) |
| B — Undercarriage | **Underbody/bracket repair (floor-pan patches, body-mount brackets)** | T6, T8 (flood-rot units) | T2/T3 | Fabrication-grade OE-T1 | List as repair panels; rust is a wet-season revenue line |

#### Category C — Braking System

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| C — Brakes | Front brake pads (heavy-duty compound) | T6, T8, JS4 | T1 | OE-T1 / T1-INT fleet compound | Anchor: 4 pad sets : 1 disc set |
| C — Brakes | Rear brake shoes + wheel cylinders (drum units — confirm by VIN) | T6, T8 | T1 | OE-T1 | Loaded trucks eat rear shoes: 1 shoe set : 2 front pad sets |
| C — Brakes | Brake discs/rotors | T6, T8, JS4 | T2 | OE-T1 coated | 1 rotor : 4 pad sets; stock front only unless data says rear |
| C — Brakes | ABS wheel-speed sensors (+ loom pigtails) | T6, T8, JS4 | T1 | OEM-first, OE-T1 with sealed connector | Mud/flood number-one electrical mover — min 8 per size |
| C — Brakes | Brake master cylinder + vacuum/booster | T6, T8 | T2/T3 | OEM | 1 master : 8 sensors; loaded-truck masters fail on grit |
| C — Brakes | Handbrake cable (drum-in-hat / drum rear) | T6, T8 | T2 | OE-T1 | 1 cable : 3 shoe sets |

#### Category D — Cooling, Fuel & Engine Management

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| D — Cooling | Radiator assembly + shroud + cap | T6, T8, JS4 | T1/T2 | OE-T1 (heavy-duty core for pickups) | 1 radiator : 4 flush kits; shroud cracks on T-series — bundle |
| D — Cooling | Condenser + intercooler (diesel/turbo units) | T6, T8 (turbo), JS4 | T2 | OE-T1 | 1 condenser : 2 fan assemblies; intercooler T2 on diesel fleets |
| D — Cooling | Water pump + thermostat + housing | T6, T8, JS4 | T1/T2 | OE-T1 | Pump+thermostat forced bundle; overheating-with-load is the #1 workshop story |
| D — Cooling | Fan assembly, fan switch/module, viscous coupling (by year) | T6, T8 | T2 | OEM for module/coupling | Confirm electrical vs viscous fan by VIN before listing |
| D — Fuel | Diesel injectors + HP lines + feed pump | T6/T8 diesel | T3 (injectors) / T2 (lines, feed pump) | OEM only | Fleet managers accept no aftermarket nozzle — VIN + engine code required |
| D — Fuel | Fuel-filter head/priming pump + separator housing | T6, T8 diesel | T2 | OE-T1 | 1 head : 6 separator elements |
| D — Fuel | Petrol fuel pump module (petrol units) | T6/T8 petrol, JS4 | T2 | OEM / OE-T1 | 1 module : 4 pump-module quotes? — hold min 2 per SKU |
| D — Engine mgmt | Crank/cam sensors, MAP/MAF, EGR valve | T6, T8, JS4 | T2/T3 | OEM preferred | Diesel EGR carbon: list valve + gasket + cleaning kit as bundle |
| D — Engine mgmt | Valve-cover gasket + glow-plug relay + alternator (heat/flood) | T6, T8, JS4 | T2 | OEM for electronics; OE-T1 gaskets | 1 alternator : 3 belt-kits; ground-strap kit worth listing |

#### Category E — Drivetrain & Clutch (Commercial Load)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| E — Clutch | **Clutch kit (disc + pressure plate + release bearing)** | T6, T8 (MT), JS4 (MT trims) | T1 | LuK/Sachs T1-INT or OEM | Anchor E-SKU: 1 kit : 2 release bearings : 1 slave cylinder — Nkpor counter bestseller |
| E — Clutch | Flywheel (solid/DMF by spec) + clutch master/slave cylinders | T6, T8, JS4 | T2 | OEM/DMF-spec by VIN | DMF vs solid must be VIN-confirmed — wrong flywheel = lost week |
| E — Driveline | Propshaft center bearing + U-joints | T6, T8 | T1 | OE-T1 | 1 U-joint set : 2 carrier bearings; vibration complaints sell these |
| E — Driveline | Rear differential oil seals + pinion bearing kits | T6, T8 | T2 | OE-T1 | 1 seal kit : 2 U-joint sets; gear-oil change bundles |
| E — Driveline | Front axle/hub seals + 4WD actuator parts (4x4 units) | T8 (4x4 only) | T2/T3 | OEM | VIN-confirm 4x4; actuator T3, seal kits T2 |
| E — Transmission | Manual gearbox bearing/seal rebuild kits + shifter bushings | T6, T8 | T2 | OE-T1 | 1 rebuild kit : 2 clutch kits; shifter bushing kits cheap fast-movers |
| E — Transmission | Transfer-case actuator + gasket (4x4) | T8 (4x4) | T3 | OEM | Air by VIN only; silt-sticking is the failure |

#### Category F — High-Frequency Urban Collision & Lighting

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| F — Body | Front bumper (steel/ chrome variants) + brackets | T6, T8 | T2 | OE-T1 / aftermarket | **T6 ≠ T8** — store under separate labels; brackets sell with every bumper |
| F — Body | Rear bumper/step + tailgate handle | T6, T8 | T2 | OE-T1 | Bed-liner wear parts (handles, latches) turn with fleet abuse |
| F — Lighting | Headlamp assembly (LH/RH, halogen) | T6, T8, JS4 (gen-split) | T2 | Quality aftermarket acceptable (halogen); OEM for LED trims | Pairs rule LH:RH1:1; **confirm T6 vs T8 vs facelift by photo** |
| F — Lighting | Taillamp assembly (LH/RH) — cab/bed dependent | T6, T8 | T2 | OE-T1 | Single-cab vs double-cab taillamps differ — VIN/cab photo mandatory |
| F — Body | Front fenders + grille + bonnet | T6, T8, JS4 | T2/T3 | OE-T1 | JS4 fenders T2 (urban hits); pickups T3 (rare collision, heavy freight) |
| F — Body | Side mirrors — plain/heated/camera variants | T6, T8, JS4 | T2 (plain) / T3 (camera) | OE-T1 plain; OEM camera | Fleet spec often plain mirror — cheap stocker; ask camera before quoting |
| F — Body | Door handles, glass regulators, wiper arms | T6, T8, JS4 | T2 | OE-T1 | Small-body hardware: high return-free turnover, stock the set |

---

# SECTION 4 — GEELY (parc 5,000–8,000+)

**Models:** Coolray, Emgrand (Sedan & X7 SUV), Azkarra
**Why we care:** high urban passenger volume; post-warranty independent-workshop demand is growing fast as franchise parts pricing pushes owners out.

### 4.0 Model photo plates — identification verified

| | Model as pictured | Catalogue note |
|---|---|---|
| ![](images/geely-azkarra.jpeg) | **Geely Azkarra** (grey — Boyue Pro family) | Mikano-distributed in Nigeria (2022); shares Coolray powertrain — §4.1, §7.3 |
| ![](images/geely-coolray.jpeg) | **Geely Coolray** (red, new logo) | Pictured face is the facelift band — pre-facelift front suite differs |
| ![](images/geely-emgrand-sedan.jpeg) | **Geely Emgrand Sedan** (white, new-gen vertical-slat grille) | New-gen face — old-gen front suite does not cross |
| ![](images/geely-emgrand-x7.jpeg) | **Geely Emgrand X7** (silver, old Geely shield) | Old-gen compact SUV — X7 facelift bands split by VIN |

## 4.1 Model-specific Nigerian failure points & workshop reality

**Coolray (Binyue platform) — the DCT + 3-cylinder story.** The **1.5T three-cylinder** engine with **7-speed wet DCT** defines the failure profile:
- **DCT low-speed shudder/TCU hunting in Lagos stop-go** — same disease as GS4/CS55, different hardware. DCT service kit = scheduled stock; clutch pack/mechatronic = T3 by VIN.
- **Three-cylinder vibration eats engine mounts** (torque strut + side mounts are a repeat line) and pushes ignition demand: **3 plugs + 3 coils per service — price and stock accordingly.**
- Heat-soaked coils, AC condenser/condenser-fan faults, EPS rack wear from potholes, wheel-hub bearings, and fuel-pump module failures round out the top ten.

**Emgrand Sedan — fleet CVT/AT heat.** The taxi/ride-hailing sedan: **transmission-fluid service in traffic heat, CVT belt-variator wear (where CVT-spec), engine/Transmission mounts, AC compressor clutch, rear drum/disc trim differences (confirm by VIN), and front-end collision parts** (bumper, headlamp, grille are the Lagos bread-and-butter). Pre-facelift vs new-generation Emgrand are **visually and physically different cars** — the front-end suite and lamps do not cross.

**Emgrand X7 (SUV)** — urban SUV duty: strut mounts, links, hub bearings, and turbo-variant (where fitted) charge-pipe/intercooler hoses; **X7 vs X7-facelift front ends split by VIN.**

**Azkarra (Geely Boyue Pro / NL-3B — the grey car in the photo plates; launched in Nigeria by Mikano Motors in 2022 as Pro Platinum / Titanium trims)** — a **5-seat compact SUV** (correcting an earlier draft note that called it a 7-seat MPV), sharing the **Coolray powertrain family: 1.5T three-cylinder + 7-speed wet DCT, with 48V mild-hybrid + AWD on the Luxury trim.** Failure profile therefore mirrors Coolray: DCT shudder/service, three-cylinder engine mounts, ×3 plug/coil burn rate — plus its own multi-link rear bushing wear under family/taxi load, **EPB with front-ventilated / rear-solid discs (pad listings must be axle-specific)**, and 360-camera mirrors (T3). Powertrain consumables cross-list with Coolray (§7.3 item 8); 48V hybrid hardware is T3 VIN-only.

**Generation traps:** Coolray pre/post-2021 facelift (front fascia, headlamps, taillamps, mirror caps) · Emgrand old-gen vs new-gen (entire front-end suite) · Emgrand X7 facelift bands · Azkarra trim levels with camera mirrors. **Lighting/mirrors/body: always VIN.**

### Master catalogue — Geely

**Abbreviations:** CR (Coolray), EG (Emgrand sedan), EX (Emgrand X7), AZ (Azkarra)

#### Category A — Routine Service & Filtration (Ultra-Fast Movers)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| A — Service | Oil filter + drain gasket (cartridge on1.5T) | CR, EG, EX, AZ | T1 | OE-T1 (Mann/WIX-class) | Anchor SKU; 1.5T cartridge vs EG NA can — verify engine code |
| A — Service | Engine air filter | CR, EG, EX, AZ | T1 | OE-T1 | 1 : 2 oil on fleet; CR turbo runs tighter filter duty |
| A — Service | Cabin/pollen filter | CR, EG, EX, AZ | T1 | OE-T1 / carbon retail | Harmattan: 2 cabin : 1 air Nov–Feb |
| A — Service | Fuel filter (petrol inline) | CR, EG, EX | T1/T2 | OE-T1 | 1 : 8 oil services; EG fleet deepens to 1 : 5 |
| A — Service | Spark plugs (iridium — **3-cyl CR set of 3, 4-cyl others**) | CR (3), EG, EX, AZ (4) | T1 | NGK/Bosch/Denso T1-INT | CR plug packs sized x3 — do not quote a "4-pack" to a Coolray |
| A — Service | Ignition coils (CR: 3-cyl demand doubles line turns) | CR, EG, EX, AZ | T1 | OEM / T1-INT | 2 coils : 1 plug set; CR coil min-stock 6 units (3-cyl burn rate) |
| A — Service | Serpentine belt + tensioner + mount kit (vibration) | CR (mount kits T1), EG, EX, AZ | T1/T2 | T1-INT belts; OE-T1 mounts | CR: sell belt + tensioner + torque strut as "60k service trio" |
| A — Service | CVT/AT/DCT transmission service kit | CR (7DCT) T1; EG (CVT/AT trims) T2; AZ T2 | T1/T2 | OEM fluid by VIN | Never cross-substitute CVT vs DCT fluid — platform must block it |

#### Category B — Suspension, Steering & Undercarriage (Nigerian Road Casualties)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| B — Suspension | Front strut/shock assemblies (quick-strut) | CR, EG, EX, AZ | T1 | OE-T1 / KYB-Gabriel T1-INT | 1 strut : 4 links : 4 tie-rod ends |
| B — Suspension | Rear shocks + rear coil-spring isolators (AZ load duty) | CR, EG, EX, AZ | T1/T2 | OE-T1 | AZ (7-seat load) rear line deeper: 2 rear : 1 front set |
| B — Suspension | Front lower control arms (bushings pressed) | CR, EG, EX | T1 | OE-T1 | 1 arm : 2 ball joints; L+R pair rule |
| B — Suspension | Stabilizer links (front/rear) | CR, EG, EX, AZ | T1 | OE-T1 / Febi-class | CR links are the #1 line — min 12 per size |
| B — Suspension | Ball joints + tie-rod ends + rack ends | CR, EG, EX, AZ | T1 | OE-T1 | 2 joints : 1 arm; 4 ends : 1 rack |
| B — Steering | EPS rack exchange + column couplings | CR, EG, EX | T3 (rack) / T2 (couplings) | OEM rack; OE-T1 couplings | Pothole EPS failure pattern (as GAC) — quote by VIN only |
| B — Undercarriage | Wheel hub/bearing assemblies | CR, EG, EX, AZ | T1 | OE-T1 / FAG-class | 1 hub : 4 pad sets |
| B — Undercarriage | Engine/gearbox/torque-strut mounts (**CR vibration mounts** ) | CR (T1), EG, EX, AZ | T1/T2 | OE-T1 hydraulic (OEM on CR strut mount) | CR mount kits: min 8 sets —3-cyl repeat buyer line |
| B — Undercarriage | Subframe/anti-roll bar bushings | CR, EX, AZ | T2 | OE-T1 | 1 bushing kit : 4 link sets |

#### Category C — Braking System

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| C — Brakes | Front brake pads | CR, EG, EX, AZ | T1 | OE-T1 / ATE-TRW-Ferodo T1-INT | Anchor: 4 pad sets : 1 disc set |
| C — Brakes | Rear brake pads (disc trims) / rear shoes (drum trims — EG confirm) | CR, EX, AZ; EG by trim | T1/T2 | OE-T1 | "Drum or disc rear?" — mandatory question for EG orders |
| C — Brakes | Brake discs/rotors (front; rear where fitted) | CR, EG, EX, AZ | T2 | OE-T1 coated | 1 rotor : 4 pad sets |
| C — Brakes | ABS wheel-speed sensors | CR, EG, EX, AZ | T1 | OEM-first | Flood staple: min 6 per size; connector by VIN |
| C — Brakes | Master cylinder + vacuum booster | CR, EG, EX, AZ | T2/T3 | OEM | 1 master : 8 sensor sets |
| C — Brakes | Caliper repair kits + handbrake cables | CR, EG, EX | T2 | OE-T1 | 1 kit : 3 disc sets |

#### Category D — Cooling, Fuel & Engine Management

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| D — Cooling | Radiator assembly + cap | CR, EG, EX, AZ | T2 | OE-T1 (Nissens-class) | 1 radiator : 4 thermostat/flush kits |
| D — Cooling | AC condenser + condenser fan/motor (CR known line) | CR, EG, EX, AZ | T1/T2 | OE-T1 | CR condenser: hold min 3 units — Lagos heat + traffic cooking |
| D — Cooling | Water pump + thermostat + housing | CR, EG, EX, AZ | T1/T2 | OE-T1 | Forced bundle (pump + thermostat) |
| D — Cooling | Charge pipe / intercooler hoses (turbo units) | CR, EX (turbo trims) | T2 | OE-T1 silicone upgrade offered | Boost-leak upsell — hoses T2, intercooler core T3 |
| D — Fuel | In-tank fuel pump module | CR, EG, EX | T2 | OEM / OE-T1 | 1 module : 4 injector quotes |
| D — Fuel | HP pump + injectors (GDI turbo units) | CR, EX (turbo) | T3 | OEM only | VIN/engine-code gated; offer ultrasonic clean first |
| D — Engine mgmt | O2 sensors + knock/cam sensors | CR, EG, EX, AZ | T2/T3 | OEM / Bosch-Denso T1-INT | Sensors T3 unless platform velocity proves otherwise |
| D — Engine mgmt | Valve-cover gasket + PCV + carbon service kit (GDI) | CR, EX | T2 | OE-T1 | 1 gasket : 2 plug sets; walnut/clean service bundle |
| D — Engine mgmt | AC compressor + clutch/drier (EG/CR fleet heat) | CR, EG, EX, AZ | T2 | OE-T1 / OEM compressor | 1 compressor : 2 condensers; drier always with condenser |

#### Category E — Drivetrain & Clutch (DCT & Fleet)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| E — Transmission | DCT clutch pack + mechatronic/TCU | CR (7DCT); AZ (DCT trims) | T3 | OEM only | Air by VIN; TCU coding flagged on listing |
| E — Transmission | DCT/CVT service kits (fluid + filter) | CR T1; EG (CVT) T2; AZ T2 | T1/T2 | OEM fluid by VIN | CR DCT kit : 6 oil services on ride-hailing VINs |
| E — Driveline | CV axle assemblies + boot kits | CR, EG, EX, AZ | T2 | OE-T1 | 1 axle : 2 hubs; boots pre-fitted |
| E — Driveline | Torque-converter / flexplate items (AT trims) | EG, AZ (AT trims) | T3 | OEM | VIN-confirm transmission type first |
| E — Clutch | Clutch kit + master/slave (MT trims: EG, EX, CR-MT where fitted) | EG, EX, CR (MT) | T2 | LuK/Sachs T1-INT or OEM | 1 kit : 2 release bearings : 1 slave |
| E — Driveline | Rear axle seals / propshaft bearing (AZ AWD-class trims) | AZ (AWD trims only) | T3 | OE-T1 | VIN-confirm AWD before listing |

#### Category F — High-Frequency Urban Collision & Lighting

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| F — Body | Front bumper cover + bracket set | CR, EG, EX, AZ | T2 | OE-T1 / quality aftermarket | **Facelift-split stored under generation labels** (CR pre/post-2021, EG old/new-gen) |
| F — Body | Rear bumper cover + garnish | CR, EG, EX, AZ | T2 | OE-T1 | Same-gen matching mandatory |
| F — Lighting | LED headlamp assembly (LH/RH) | CR, EG (new-gen), EX, AZ | T2/T3 | OEM only (LED driver) | Pairs LH:RH1:1 for top trims; else T3 — facelift band check first |
| F — Lighting | Taillamp assembly (LH/RH) | CR, EG, EX, AZ | T2 | OEM/quality aftermarket | CR light-bar style differs by facelift — photo confirm |
| F — Body | Side mirrors — plain vs camera variants | CR top trims, EG new-gen, AZ | T2 (plain) / T3 (camera) | OEM camera type | Ask "camera or not?" every time — price gap3–4× |
| F — Body | Fenders, bonnet, grille | CR, EG, EX, AZ | T2/T3 | OE-T1 | Fenders CR/EG T2 (urban hits); AZ T3 |
| F — Body | Tailgate struts/actuators (AZ/EX liftgate) | AZ, EX | T2 | OE-T1 struts; OEM actuators | 1 strut pair : 1 liftgate actuator quote |
| F — Body | Door handles, glass regulators, wiper arms | CR, EG, EX, AZ | T2 | OE-T1 | Set-hardware fast movers — keep full set per model |
---

# SECTION 5 — GWM / HAVAL / TANK (parc 4,000–6,000+)

**Models:** Wingle 5 & Wingle 7, Poer (P-Series), Haval H6, Haval Jolion, Tank 300, Tank 500
**Why we care:** two businesses in one brand group — **working pickups** (logistics, construction, agencies) and **rapidly growing executive SUVs** (Haval/Tank) where owners compare parts cost against the franchise premium.

### 5.0 Model photo plates — identification verified

| | Model as pictured | Catalogue note |
|---|---|---|
| ![](images/gwm-wingle.jpeg) | **GWM Wingle** (white double cab) | Wingle5 vs Wingle7 front ends differ — photo does not settle it: VIN before Category F |
| ![](images/gwm-poer.jpeg) | **GWM Poer / P-Series** (dark blue) | ZF8AT + diesel — service kit T1; electronics/injectors T3 |
| ![](images/haval-jolion.jpeg) | **Haval Jolion** (grey, compact) | Confirm vs H6-Gen2 by VIN; no parts cross H6↔Jolion (§7.3) |
| ![](images/haval-h6.jpeg) | **Haval H6** (white, new-gen face) | Gen2 vs Gen3 fully split — pictured = new-gen band |
| ![](images/tank-300.jpeg) | **Tank 300** (matte grey, round lamps) | Luxury electronics T3 — zero-stock rule |
| ![](images/tank-500.jpeg) | **Tank 500** (champagne, V6 badge) | Nothing crosses with Tank300 — isolated catalogue |

## 5.1 Model-specific Nigerian failure points & workshop reality

**Wingle 5/7 — old-tech simplicity, new-age abuse.** The Wingle range carries **Mitsubishi4G6-lineage petrol hardware (2.4-class on earlier Wingle 5 units) plus diesel variants — engine code by VIN, always.** Workshop reality: **timing belt/kit service on belt-driven petrol units (a missed interval = valve damage — sell the kit, not the belt), ignition modules, alternators, water pumps, and the endless leaf-spring/suspension overhaul cycle.** Front ends of Wingle 5 vs Wingle 7 do **not** cross (bumper, grille, headlamps). Rust on older units kills floor/body-mount points — repair panels worth listing.

**Poer (P-Series) — the diesel-electronic exposure.** The2.0T turbodiesel (GW4D20-class) with **ZF 8-speed auto** on 4x4 trims is a capable truck with expensive sensitivities in Nigeria:
- **Fuel quality → injector/rail-pressure wear, feed pump, and glow systems.** Injectors OEM-only, fleet rule.
- **Turbo VGT actuator/solenoid sticking** from heat + carbon + dirty air — a real T3 line with strong margin.
- **EGR valve/carbon and (Euro-spec units) DPF soot loading** — service kits and cleaning are workshop demand; list with the caveat "spec by VIN".
- **ZF8AT service: pan, filter, mechatronic service kit, and ZF-Lifetime-fluid reality check** — Nigerian traffic is NOT lifetime: stock the service kit as a T1/T2 line for fleets.
- Overload: leaf springs, rear axle seals, propshaft joints (as JAC, heavier).

**Haval H6 (Gen 2 vs Gen 3) — the DCT/heat SUV.**1.5T/2.0T with **7-speed wet DCT**: low-speed judder, TCU adaptation, DCT fluid degradation (service kit = stocker); cooling-side failures (water pump, thermostat, radiator end tanks, fan module); cam-cover gasket seep; AC condenser damage; EPS rack wear; **Gen 2 and Gen 3 front ends, lamps, and mirrors are fully generation-split — VIN mandatory.**

**Jolion (newer1.5T + 7DCT):** same DCT discipline, newer electronics — **sensors, camera modules, and ADAS parts are Tier-3 air-by-VIN;** service items (filters, pads, links, fluids) are Tier-1 stockers.

**Tank 300 / Tank 500 — luxury exposure.** ZF8AT +2.0T (GW4C20-class) drivetrains are robust; the money-risk is **electronics:360-camera mirrors and cameras, parking sensors, diff-lock actuators, tailgate actuators, and big-brake pad sets.** Service items (oil/air/cabin filters, plugs, pads) are normal stockers. **Never stock Tank electronics — VIN + trim + camera count on every quote.** Tank 500 units are few: everything non-service is T3.

**Generation traps:** Wingle5 ≠ Wingle7 front suite · Wingle7 ≠ Poer bed/taillamps · H6 Gen2 ≠ Gen3 (whole front + lamps + mirrors) · Jolion separate platform (no H6 cross-listing) · Tank300 ≠ Tank500 (nothing crosses). **Pickup single/double cab and4x2/4x4 trim splits must be captured at listing time.**

### Master catalogue — GWM/Haval/Tank

**Abbreviations:** W5, W7 (Wingle), PO (Poer), H6 (Haval H6, gen-tagged), JO (Jolion), T300, T500

#### Category A — Routine Service & Filtration (Ultra-Fast Movers)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| A — Service | Oil filter (can/cartridge by engine code) | W5, W7, PO, H6, JO, T300, T500 | T1 | OE-T1 (Mann/WIX-class) | Anchor SKU — diesel vs petrol bins separated; label by engine code |
| A — Service | Engine air filter (duty-graded) | W5, W7, PO; H6, JO, T300, T500 | T1 | OE-T1 | Pickups 1 : 1 with oil (dust); SUVs 1 : 2 |
| A — Service | **Diesel fuel filter + water-separator element** | PO, W-diesel variants | T1 | OE-T1 (Fleet-guard-class) | Deep stock: 2 separators : 1 oil on diesel fleet accounts — Nigerian diesel water is relentless |
| A — Service | Cabin/dust filter | H6, JO, T300, T500; W/PO where fitted | T1 | OE-T1 / carbon retail | Harmattan: 2 cabin : 1 air Nov–Feb |
| A — Service | Spark plugs (petrol units) | W5/W7 petrol, H6 petrol trims, JO, T300, T500 | T1 | NGK/Bosch T1-INT or OEM | 1 set : 4 oil services |
| A — Service | Glow plugs + pre-filters (diesel) | PO, W-diesel | T1/T2 | OEM | Sets of 4 only |
| A — Service | Timing belt/kit + water-pump-as-service (belt-driven petrol4G6-lineage) | W5 (petrol), W7 (petrol, by engine) | T1 (kit) | T1-INT (Gates/Conti) kit — pump in kit | **Never sell belt without idler/tensioner + pump option** — interval-miss catastrophic risk |
| A — Service | ZF8AT /7DCT / ATF service kits (pan+filter+fluid) | PO (ZF8AT), H6/JO (7DCT), T300/T500 (ZF8AT) | T1 (ZF8AT fleet) / T1 (7DCT) | OEM/ZF-spec fluid only | ZF service kit : 6 oil services on PO fleets; DCT kit same rule as GAC |

#### Category B — Suspension, Steering & Undercarriage (Nigerian Road Casualties)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| B — Suspension | Leaf spring bushings + shackle kits + U-bolt sets | W5, W7, PO | T1 | OE-T1 (poly option for fleets) | min 20 bushing kits /8 U-bolt sets per size — pickup fleet anchor |
| B — Suspension | Leaf spring assemblies (main + helper) | W5, W7, PO | T2 | OE-T1 heavy-duty | Never zero; seasonal forecast (construction/Q4) |
| B — Suspension | Front shock/strut assemblies | W5, W7, PO, H6, JO, T300, T500 | T1 | KYB/Gabriel T1-INT or OE-T1 | 1 strut : 4 links : 4 tie-rod ends |
| B — Suspension | Rear shocks (SUV range) | H6, JO, T300, T500 | T1 | OE-T1 / T1-INT | 2 rear : 1 front set |
| B — Suspension | Stabilizer links (front/rear) | H6, JO, T300, T500; pickups front | T1 | OE-T1 / Febi-class | Fastest line across the whole GWM range — min 12/size |
| B — Suspension | Lower control arms + ball joints | H6, JO, T300, T500, pickups | T1 | OE-T1 | 1 arm : 2 joints; L+R pair rule |
| B — Steering | Hydraulic rack ends + tie-rod ends (pickups); EPS rack (SUVs, T3) | W5, W7, PO (ends T1); H6, JO, T300 (EPS T3) | T1/T3 | OE-T1 ends; OEM EPS rack | SUV EPS racks: quote by VIN only (as GAC/Geely pattern) |
| B — Undercarriage | Wheel hub/bearing + seals | All GWM | T1 | OE-T1 / FAG-class | 1 bearing set : 4 seal kits (pickup grease-type deep) |
| B — Undercarriage | Engine/gearbox/cab mounts (pickups) + strut mounts (SUVs) | W5, W7, PO; H6, JO | T2 | OE-T1 | 1 mount set : 2 clutch kits (MT pickups) |
| B — Undercarriage | Rear differential cover/gasket + propshaft carrier (PO/pickups) | W5, W7, PO | T2 | OE-T1 | Overload seal line — bundle with gear oil |

#### Category C — Braking System

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| C — Brakes | Front brake pads (heavy-duty for pickups; low-dust for SUVs) | All GWM | T1 | OE-T1 / ATE-TRW-Ferodo T1-INT | Anchor: 4 pad sets : 1 disc set; **separate pickup vs SUV compound bins** |
| C — Brakes | Rear pads (SUV disc) / rear shoes (pickups — drum by VIN) | H6, JO, T300, T500; W5, W7, PO | T1/T2 | OE-T1 | "Drum or disc rear?" mandatory on every pickup quote |
| C — Brakes | Brake discs/rotors (front; rear SUV) | All GWM | T2 | OE-T1 coated | 1 rotor : 4 pad sets |
| C — Brakes | ABS wheel-speed sensors | All GWM | T1 | OEM-first, sealed connector | Mud/flood staple — min 6 per size; PO units worst-hit |
| C — Brakes | Master cylinder + booster | W5, W7, PO; H6, JO | T2/T3 | OEM | 1 master : 8 sensors |
| C — Brakes | Big-brake pad sets + caliper service (T300/T500 performance fit) | T300, T500 | T2/T3 | OEM only | Luxury trim: no aftermarket — VIN + trim code |

#### Category D — Cooling, Fuel & Engine Management

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| D — Cooling | Radiator + shroud + pressure cap | W5, W7, PO, H6, JO | T1/T2 | OE-T1 heavy-duty core (pickups) | 1 radiator : 4 flush kits; shrouds crack on pickups — bundle |
| D — Cooling | AC condenser + drier (SUV urban heat) | H6, JO, T300, T500 | T2 | OE-T1 | 1 condenser : 2 fan motors; drier with every condenser |
| D — Cooling | Water pump + thermostat + housing | All GWM | T1/T2 | OE-T1 | Forced bundle; diesel pump impeller erosion common |
| D — Cooling | Fan assembly/module + fan switch | W5, W7, PO, H6 | T2 | OEM module | Electrical vs viscous fan: VIN check before listing |
| D — Fuel | **Diesel injectors + HP lines + feed pump** | PO, W-diesel | T3 (injectors) / T2 (lines, feed) | OEM only | Fleet rule: no aftermarket nozzle; VIN + engine code |
| D — Fuel | **Turbo VGT actuator/solenoid + turbo oil feed lines** | PO (GW4D20-class) | T2/T3 | OEM/strong OE-T1 | Margin line: VGT sticking is the Poer highway complaint |
| D — Fuel | Fuel-pump module (petrol units) | H6, JO, T300, T500, W-petrol | T2 | OEM / OE-T1 | 1 module : 4 injector quotes |
| D — Engine mgmt | EGR valve + gasket + **DPF service (Euro-spec PO)** | PO, H6 (diesel-class) | T2/T3 | OEM-first | List EGR+gasket+cleaner bundle; DPF by VIN spec |
| D — Engine mgmt | O2 sensors + crank/cam sensors + MAP | All GWM | T2/T3 | OEM / Bosch-Denso T1-INT | Sensors T3 unless platform data proves mover |
| D — Engine mgmt | Valve-cover gasket + PCV + turbo oil/coolant lines | PO, H6, JO | T2 | OE-T1 lines; OEM turbo parts | 1 gasket : 2 plug sets; turbo line kit for PO fleets |

#### Category E — Drivetrain & Clutch (Pickups & ZF/DCT)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| E — Clutch | Clutch kit (disc + pressure plate + bearing) | W5, W7 (MT); PO (MT trims) | T1/T2 | LuK/Sachs T1-INT or OEM | Pickup anchor: 1 kit : 2 release bearings : 1 slave cylinder |
| E — Clutch | Flywheel + master/slave cylinders | W5, W7, PO (MT) | T2 | OEM/DMF by VIN | DMF vs solid VIN-gated |
| E — Transmission | **ZF8AT service kit (pan, filter, mechatronic service)** | PO, T300, T500 | T1 (PO fleet) / T2 (SUV) | ZF-spec fluid + filter OEM | Never "lifetime fill" advice — sell as preventive fleet package |
| E — Transmission | ZF8AT mechatronic/solenoid bodies | PO, T300, T500 | T3 | OEM only | Air by VIN; require valve-body number photo |
| E — Transmission | 7DCT clutch pack + mechatronic/TCU | H6, JO | T3 | OEM only | VIN + TCU history; coding flagged on listing |
| E — Driveline | CV axles + boot kits (SUV FWD/AWD) | H6, JO, T300, T500 | T2 | OE-T1 | 1 axle : 2 hubs |
| E — Driveline | Propshaft U-joints + carrier bearings (pickups/4x4) | W5, W7, PO, T300 | T1/T2 | OE-T1 | 1 U-joint set : 2 carrier bearings |
| E — Driveline | 4WD transfer-case actuator + front-hub actuator parts (4x4) | PO 4x4, T300 | T2/T3 | OEM | VIN-confirm 4x4; seal/actuator gasket kits T2, actuators T3 |

#### Category F — High-Frequency Urban Collision & Lighting

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| F — Body | Front bumper + brackets (steel/chrome, gen-split) | W5, W7, PO | T2 | OE-T1 / aftermarket | **W5 ≠ W7 ≠ PO** — three separate bins; brackets bundle |
| F — Body | Rear bumper/step + tailgate handle/latch | W5, W7, PO | T2 | OE-T1 | Fleet-abuse hardware — handles sell with every tailgate |
| F — Lighting | Headlamp (LH/RH, halogen) | W5, W7, PO, H6, JO | T2 | Quality aftermarket halogen; OEM LED | Pairs LH:RH1:1; gen/cab photo mandatory |
| F — Lighting | LED headlamp (H6/JO/T300/T500) | H6, JO, T300, T500 | T3 (most) / T2 (H6 top movers) | OEM only | No aftermarket LED stock — driver modules fail |
| F — Lighting | Taillamp (LH/RH) — cab/bed dependent | W5, W7, PO; SUV range | T2 | OE-T1 / OEM LED SUVs | Single vs double cab split captured at listing |
| F — Body | Fenders, bonnet, grille (H6 Gen2/Gen3 split) | H6, JO; pickups | T2/T3 | OE-T1 | **H6 Gen2 ≠ Gen3 — red flag on listing**; pickups T3 |
| F — Body | Side mirrors — plain vs **360-camera** (luxury gap) | T300, T500, H6 top trims, JO | T2 (plain) / T3 (camera) | OEM camera type | Price gap3–5×; "camera count" (2/4) required in quote |
| F — Body | Parking sensors, camera modules, diff-lock switches | T300, T500, JO | T3 | OEM only | Zero stock — VIN + trim + config photo |
| F — Body | Door handles, glass regulators, wiper arms, tailgate struts | All GWM | T2 | OE-T1 | Set-hardware fast movers |

---

# SECTION 6 — CHERY & JETOUR (parc 4,000–6,000+ combined)

**Models:** Chery Tiggo 8 Pro, Tiggo 7 Pro, Tiggo 4 Pro; Jetour X70, X70 Plus, Dashing
**Why we care:** fastest-growing retail/executive SUV segment; **Chery and Jetour are the same corporate family — this is where one smart SKU can sell across two badges (see §7.3).**

> **Photo plates:** none supplied for Chery/Jetour yet — request the set (Tiggo 7 Pro, Tiggo 8 Pro, Tiggo 4 Pro, Jetour X70 / X70 Plus, Dashing) before publishing listing hero images.

## 6.1 Model-specific Nigerian failure points & workshop reality

**The ACTECO/powertrain-sharing trap (opportunity + risk).** Chery and Jetour share **ACTECO engine families (1.5T-class and the F4J16 1.6T-class) and much of the T1X-derived suspension architecture**, so filters, plugs, water pumps, belts, pads, and many links cross more often than not — **but body, lamps, mirrors, and trim almost never cross, and even some suspension arms differ in bushing offset between badges/generations.** The platform rule: **powertrain-consumable SKUs may be cross-listed with an explicit "shared platform" tag; anything structural or cosmetic requires VIN.**

**DCT heat disease (again).** The1.6T + **7-speed wet DCT** (Getrag-derived family) on **Tiggo 8 Pro, X70 Plus-class, and Dashing trims** shows the familiar Lagos signature: low-speed judder, TCU hunting, hot engagement complaints. **DCT service kit = T1 stocker; clutch pack/mechatronic/TCU = T3 by VIN.** The1.5T + **CVT belt-type** combinations (Tiggo 7 Pro-class, X70, Tiggo 4 Pro automatic trims) fail differently: **CVT shudder/belt wear from traffic heat — CVT fluid service kit is the preventive stocker; never let a workshop fill CVT with ATF.**

**Cooling & fuel-quality sensitivity.** Chergy/ACTECO cooling components run thermal-sensor/thermostat failures, water-pump weep, and radiator end-tank cracks in our heat; **GDI injectors and HP pumps on1.5T/1.6T are fuel-quality sensitive — OEM-only rule;** carbon-fouling service (injector clean, walnut intake) is a growing workshop upsell. AC condenser + condenser-fan faults are steady T2 lines.

**Model-by-model:**
- **Tiggo 8 Pro (1.6T/2.0T + 7DCT):** the executive7-seater — DCT service, third-row AC blower/evaporator, big-front brake pads, tailgate struts/actuator, camera mirrors/lamps (T3), links/bushings under family load.
- **Tiggo 7 Pro:** the volume SUV — CVT/DCT by spec (**engine+transmission code by VIN**), strut mounts, links, hub bearings, ABS sensors, condenser.
- **Tiggo 4 Pro:** entry retail/fleet — NA1.5-class powertrain: simple, fast-moving service items, MT clutch kits on manual trims, drum-or-disc rear by trim.
- **Jetour X70 / X70 Plus:** the taxi/exec crossover — X70 vs X70 Plus front ends, lamps, and mirrors split; shared1.5T/1.6T consumables with Tiggo where engine codes match; rear suspension bushings under passenger load.
- **Dashing:** the newest, most electronic — big screens, ADAS/camera arrays, matrix lamps: **almost all Category F/E electronics are T3 air-by-VIN;** service items T1. Parts scarcity is real — quote lead times honestly (air3–5 days + local sourcing).

**Generation/facelift traps:** Tiggo 7 Pro vs 7 Pro Max/facelift (front suite + lamps) · Tiggo 8 Pro pre/post facelift (grille/headlamp band) · X70 vs X70 Plus (front fascia/lamps/mirrors) · Dashing trim/DM-i hybrid variants (different cooling layout!) · Tiggo 4 Pro facelift bands. **Hybrid (DHT) variants of any Chery/Jetour are automatic T3 — different cooling, battery, and inverter parts.**

### Master catalogue — Chery & Jetour

**Abbreviations:** T7 (Tiggo 7 Pro), T8P (Tiggo 8 Pro), T4 (Tiggo 4 Pro), X70 (Jetour X70), X70P (X70 Plus), DS (Dashing) · **Shared = Chery↔Jetour cross-list candidate (VIN-confirm engine code)**

#### Category A — Routine Service & Filtration (Ultra-Fast Movers)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| A — Service | Oil filter + drain gasket (ACTECO cartridge family) | T7, T8P, T4, X70, X70P, DS | T1 | OE-T1 (Mann/WIX-class) | **Cross-badge anchor: one filter SKU covers most1.5T/1.6T ACTECO units — verify engine code, then list as Shared** |
| A — Service | Engine air filter | All six models | T1 | OE-T1 | 1 : 2 oil on retail; taxi/X70 fleet2 : 1 air duty |
| A — Service | Cabin/pollen filter (standard sizes — shared across family) | All six models | T1 | OE-T1 / carbon retail | Harmattan rule: 2 cabin : 1 air Nov–Feb; standard sizes = one listing, model-fit tags |
| A — Service | Fuel filter (petrol) | T7, T8P, T4, X70, X70P, DS | T1/T2 | OE-T1 | 1 : 8 oil services; Shared where engine code matches |
| A — Service | Spark plugs (iridium —1.5T/1.6T spec gap!) | All six | T1 | NGK/Bosch T1-INT or OEM | **Two plug specs live here (1.5T vs1.6T F4J16) — engine-code gated, never one SKU for both** |
| A — Service | Ignition coils | T7, T8P, X70, X70P, DS | T1 | OEM / T1-INT | 2 coils : 1 plug set |
| A — Service | Serpentine belt + tensioner + water-pump-as-60k-service | All six | T1/T2 | T1-INT (Gates/Conti) kit | Belt+tensioner+thermostat = "cooling service trio" bundle |
| A — Service | DCT service kit (7DCT fluid+filter) / **CVT service kit (belt-CVT fluid)** | DCT: T8P, X70P, DS (DCT trims), T7 (DCT trims); CVT: T7, T4, X70 (CVT trims) | T1 | OEM fluid by transmission code | **Platform must block CVT-fluid-for-DCT substitution; transmission code required on order** |

#### Category B — Suspension, Steering & Undercarriage (Nigerian Road Casualties)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| B — Suspension | Front strut/shock assemblies (quick-strut) | All six models | T1 | OE-T1 / KYB-Gabriel T1-INT | 1 strut : 4 links : 4 tie-rod ends |
| B — Suspension | Rear shocks + rear lateral arms (multi-link SUVs) | T7, T8P, X70, X70P, DS | T1/T2 | OE-T1 | Rear-arm bushings wear under taxi load (X70 fleet) — stock arms + bushings |
| B — Suspension | Front lower control arms (bushings pressed — T1X-family cross candidate) | T7, T4, X70 | T1 (Shared-verify) | OE-T1 | **Chery↔Jetour cross-list only after bushing-offset photo check** |
| B — Suspension | Stabilizer links (front/rear) | All six | T1 | OE-T1 / Febi-class | Fastest mover in the group — min 12/size; Shared where same length |
| B — Suspension | Ball joints + tie-rod ends | All six | T1 | OE-T1 | 2 joints : 1 arm; 4 ends : 1 rack |
| B — Steering | EPS rack (T3) + column couplings (T2) | T7, T8P, X70P, DS | T2/T3 | OEM rack; OE-T1 couplings | Quote racks by VIN only |
| B — Undercarriage | Wheel hub/bearing assemblies | All six | T1 | OE-T1 / FAG-class | 1 hub : 4 pad sets |
| B — Undercarriage | Engine/gearbox/torque-strut mounts | All six | T2 | OE-T1 (hydraulic OEM on DCT trims) | 1 mount set : 3 service-kits |
| B — Undercarriage | Subframe bushings + anti-roll bar bushings | T8P, X70, X70P, DS | T2 | OE-T1 | 1 kit : 4 link sets |

#### Category C — Braking System

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| C — Brakes | Front brake pads (SUV-duty compound) | All six | T1 | OE-T1 / ATE-TRW-Ferodo T1-INT | Anchor: 4 pad sets : 1 disc set; T8P front pads sell in pairs — big rotor |
| C — Brakes | Rear brake pads (disc) / rear shoes (drum trims — T4, X70 by trim) | T4, X70; disc-rear on T7/T8P/DS | T1/T2 | OE-T1 | "Drum or disc rear?" mandatory for T4/X70 |
| C — Brakes | Brake discs/rotors (front; rear where fitted) | All six | T2 | OE-T1 coated | 1 rotor : 4 pad sets; T8P rotors T2 (bigger value) |
| C — Brakes | ABS wheel-speed sensors (mud/flood) | All six | T1 | OEM-first | min 6 per size; connector shape by VIN |
| C — Brakes | Master cylinder + vacuum booster | All six | T2/T3 | OEM | 1 master : 8 sensors |
| C — Brakes | Caliper repair kits + handbrake cables | T7, T8P, X70P, DS | T2 | OE-T1 | 1 kit : 3 disc sets |

#### Category D — Cooling, Fuel & Engine Management

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| D — Cooling | Radiator assembly + cap (end-tank cracks in heat) | All six | T2 | OE-T1 (Nissens-class) | 1 radiator : 4 flush/thermostat kits |
| D — Cooling | AC condenser + receiver-drier + condenser fan | All six (T8P third-row load = worst) | T1/T2 | OE-T1 | 1 condenser : 2 fan motors : 1 drier (bundle all three) |
| D — Cooling | Water pump + thermostat + housing (ACTECO family — Shared candidate) | All six | T1/T2 | OE-T1 | **One pump SKU often covers1.5T/1.6T family — engine-code verify, then Shared listing** |
| D — Cooling | Turbo oil/coolant lines + intercooler hoses (1.5T/1.6T) | T7, T8P, X70P, DS | T2 | OE-T1 | Boost-leak line: hoses T2, cores T3 |
| D — Fuel | HP fuel pump + **injectors (GDI — OEM only)** | T7, T8P, X70P, DS | T3 | OEM only | Fleet rule; VIN + engine code + photo of old part |
| D — Fuel | In-tank fuel pump module | All six | T2 | OEM / OE-T1 | 1 module : 4 injector quotes |
| D — Engine mgmt | O2 sensors + MAF/MAP + crank/cam sensors | All six | T2/T3 | OEM / Bosch-Denso T1-INT | Sensors T3 unless platform velocity proves mover |
| D — Engine mgmt | Valve-cover gasket + PCV + intake carbon service kit | All six | T2 | OE-T1 | 1 gasket : 2 plug sets; carbon-clean bundle = workshop upsell |
| D — Engine mgmt | EGR valve + throttle body (where fitted) | X70, X70P, T8P | T2/T3 | OEM-first | Bundle valve + gasket + cleaner |
| D — Hybrid (DHT) | Inverter/converter coolant pump + hybrid battery cooling parts | Dashing (DHT), any hybrid trim | T3 | OEM only | **Zero stock; red-flag listing "hybrid = VIN-only"** |

#### Category E — Drivetrain & Clutch (DCT, CVT & MT)

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| E — Transmission | **7DCT clutch pack + mechatronic + TCU (coding)** | T8P, X70P, DS, T7 (DCT trims) | T3 | OEM only | Air by VIN + transmission code; TCU coding flagged |
| E — Transmission | CVT belt/variator service kit + fluid (belt-CVT models) | T7 (CVT), T4 (CVT), X70 (CVT) | T1 (fluid) / T3 (belt) | OEM fluid; belt OEM | CVT fluid T1 stocker; belt replacement T3 (quote labor-heavy job honestly) |
| E — Transmission | DCT/CVT/AT pan gaskets + filters (service side) | All auto trims | T1/T2 | OEM | Service kits always in stock — this is the recurring revenue |
| E — Clutch | Clutch kit + master/slave (MT trims: T4, T7-MT, X70-MT) | T4, T7, X70 | T2 | LuK/Sachs T1-INT or OEM | 1 kit : 2 release bearings : 1 slave |
| E — Driveline | CV axle assemblies + boot kits | All six | T2 | OE-T1 | 1 axle : 2 hubs; boots pre-fitted |
| E — Driveline | Rear differential/propshaft parts (AWD trims — rare) | T8P (AWD trims), DS (where fitted) | T3 | OE-T1 | VIN-confirm AWD before listing |
| E — Driveline | Dual-mass flywheel items (DCT/MT as fitted) | T8P, T7 | T3 | OEM/DMF by VIN | VIN-gate DMF vs solid |

#### Category F — High-Frequency Urban Collision & Lighting

| Subsystem Category | Specific Part Name | Target Models | Demand Velocity | Recommended Quality Spec | Stocking Ratio / Ordering Rule |
|---|---|---|---|---|---|
| F — Body | Front bumper cover + bracket set (badge/gen split) | T7, T8P, T4, X70, X70P, DS | T2 | OE-T1 / quality aftermarket | **Chery≠Jetour; X70≠X70P; T7≠T7-facelift** — six bins, photo-confirm every order |
| F — Body | Rear bumper cover + garnish/diffuser | All six | T2 | OE-T1 | Same-gen matching; DS diffuser is a design-specific piece |
| F — Lighting | LED headlamp (LH/RH) — matrix/LED by trim | All six | T2/T3 | OEM only (LED drivers) | Pairs LH:RH1:1 for top movers; facelift band red-flagged; aftermarket LED = returns magnet |
| F — Lighting | Taillamp (LH/RH) — full-width light-bar styles differ by gen | All six | T2 | OEM/quality aftermarket | Light-bar style = generation identity — photo mandatory |
| F — Body | Side mirrors — plain vs **360-camera + signal** variants | T8P, X70P, DS, T7 top trims | T2 (plain) / T3 (camera) | OEM camera type | "Camera count" (2/4) in every quote — price gap3–4× |
| F — Body | Fenders, bonnet, grille (Tiggo large-grille facelift bands) | All six | T2/T3 | OE-T1 | T8P/T7 fenders T2 (urban hits); T3 elsewhere |
| F — Body | Tailgate struts + power-liftgate actuators | T8P, X70P, DS | T2 (struts) / T3 (actuator) | OE-T1 struts; OEM actuator | 1 strut pair : 1 actuator quote |
| F — Body | Parking sensors, camera modules, ADAS/radar, screens | DS, T8P, X70P | T3 | OEM only | Zero stock — VIN + trim + part-number photo; honest lead time |
| F — Body | Door handles, glass regulators, wiper arms | All six | T2 | OE-T1 | Set-hardware fast movers |
---

# SECTION 7 — EXECUTIVE PROCUREMENT & STOCKING PLAYBOOK (Lagos Warehouse)

## 7.1 The "First Container" Golden 150 SKUs

**Objective:** a single FCL (or FCL + LCL top-up) initial stock where **cash turns in 60–90 days**, zero dead stock, and every brand's most-failing part is on the shelf. Two lenses: **capital allocation (%)** and **SKU count allocation (150 lines).**

### Capital allocation across brands (share of container value)

| Brand group | Capital % | Rationale |
|---|---|---|
| **GAC** | **30%** | Largest parc + highest ride-hailing tear-rate; GS4 DCT/suspension/lighting depth |
| **JAC** | **16%** | Commercial fleet anchors (clutch, leaf-spring bushings, separators) turn fastest in Nkpor trade |
| **GWM/Haval/Tank** | **15%** | Pickups (leaf/kit/ZF service) + H6 DCT service; SUV service items |
| **Changan** | **14%** | Alsvin fleet volume + CS55 DCT service + Hunter pickup lines |
| **Chery/Jetour** | **14%** | Fastest-growing retail; Shared-platform consumables stretch the buy |
| **Geely** | **11%** | Coolray DCT/3-cyl mounts + Emgrand fleet filters/brakes |
| **Cross-brand consumables buffer** | **— (inside above)** | Cabin filters standard sizes, brake fluid, ATF/CVT/DCT fluids, wipers, bulbs, batteries — bought as shared lines and counted under each brand's usage |

### Capital split across subsystems (share of container value)

| Category | Capital % | Notes |
|---|---|---|
| A — Service & filtration | **25%** | The velocity engine — never stock out |
| B — Suspension/steering/undercarriage | **22%** | Nigerian road casualties; bushings/links/hubs deep |
| C — Braking | **18%** | Pads deep, discs moderate, sensors deep |
| D — Cooling/fuel/engine mgmt | **13%** | Radiators/pumps/thermostats moderate; injectors/pumps zero-stock (T3) |
| E — Drivetrain & clutch | **12%** | Pickup clutch kits deep; DCT packs zero-stock (T3) |
| F — Collision & lighting | **10%** | Pairs-rule on lamps; bumpers for GAC/Changan/Geely only |

### Golden 150 — SKU count by category (concrete shopping list logic)

| Category | SKUs of150 | Composition rule |
|---|---|---|
| A | **40** | Every brand's oil/air/cabin/fuel filter + plugs + coils + belts + DCT/CVT/ZF service kits (service kits count here even though they are "transmission") |
| B | **38** | Struts, shocks, links (front+rear), LCA, ball joints, tie-rod/rack ends, hubs, mounts; **pickup leaf kits: bushings, U-bolts, shackles first, springs by forecast** |
| C | **26** | Front pads × all brands (pairs/sets), rear pads/shoes for fleet models, front discs, ABS sensors (deep per size), master cylinders (slow) |
| D | **20** | Radiators, water pumps, thermostats, condensers (top movers only), fan modules, fuel-pump modules, O2 sensors — **no injectors, no HP pumps** |
| E | **14** | Pickup clutch kits + bearings + slaves (JAC/Changan/GWM), ZF8AT service kits, DCT service side (fluids/filters), CV axles/boot kits |
| F | **12** | Lamp pairs for top-3 trims per high-volume model, mirror plains, fog lamps, bumper covers for GS4/Alsvin/Coolray class, tailgate struts |

### Stocking discipline (the60–90 day rule)

1. **Min–max per SKU:** min = 2 weeks of velocity (fast: min 6–12 units), max = 6 weeks. Weekly reorder review every Monday against platform sales + counter sales.
2. **Golden ratios are reordering triggers, not just advice:** when you sell 1 disc set, auto-suggest 4 pad sets into the same cart (platform rule, §7.4); when a strut sells, links/tie-rods trigger reorder at the same multiple.
3. **Dead-stock law:** any SKU with **zero turns in 60 days** gets flagged (platform report), discounted to workshops in week 9, or returned to supplier credit by week 12. No exceptions — this is how first containers die.
4. **T3 is inventory-free margin:** body, LED lamps, camera mirrors, DCT packs, injectors, ECUs/TCUs, Tank/Jolion/Dashing electronics are **listed, quoted, and bought against the customer's VIN +50% deposit.** Target ≥20% of monthly revenue from T3 quotes by month 3 — pure service margin, zero carrying cost.
5. **Replenishment cadence:** sea replenishment monthly (Yiwu/Guangzhou consolidation, order by week 4 of each cycle); air replenishment weekly for T3-confirmed urgent fleet lines only.
6. **Ladipo/Aspamda wholesale bridge:** for the first 60 days, cover stock-outs from local wholesale at thin margin rather than losing the fleet account — local bridge buys are logged and replaced by direct import next cycle.

---

## 7.2 OEM vs Aftermarket Brand Strategy (what the Nigerian buyer actually demands)

### Genuinely-OEM-only list (do not fight the market — quality risk is yours)

| Part family | Why OEM-only (what fleet managers say) |
|---|---|
| **DCT clutch packs, mechatronic units, TCU (GS4, CS55, Coolray, H6/Jolion, Tiggo/Jetour DCT)** | "One wrong solenoid and the box is gone." Coding/pairing risk; no credible aftermarket tolerance |
| **GDI injectors + high-pressure fuel pumps (all brands)** | Fuel-quality + pressure tolerance; fleet managers accept only factory nozzles — offer recondition as alternative |
| **Sensors with fitment-critical calibration (crank/cam, MAF/MAP-class, some O2)** | Aftermarket failure rates destroy trust; specify Bosch/Denso OE-equivalent at minimum, OEM preferred |
| **Timing chains, tensioners, guides (where fitted)** | Interval-miss catastrophic; workshops demand factory geometry |
| **ZF8AT mechatronic/solenoid bodies; ZF-spec fluid** | ZF ecosystem: wrong fluid/mechatronic = brick |
| **EPS racks and steering ECUs** | Calibration + safety; exchange units must be OEM-core |
| **LED headlamps & matrix/ADAS units (Haval, Tank, Tiggo, Dashing, top-trim GAC/Geely)** | Aftermarket LED drivers yellow/fog/fail — returns magnet; OEM only |
| **Turbo VGT actuators (Poer diesel), diff-lock actuators (Tank), power-liftgate actuators** | Actuator calibration; OEM only |
| **Airbag-adjacent/occupant sensors (out of core scope but: never aftermarket)** | Liability |

### Where Tier-1 aftermarket / Chinese OE-supplier quality wins (price + margin)

| Part family | Winning spec | Why it wins in Nigeria |
|---|---|---|
| **Brake pads & discs** | ATE/TRW/Ferodo-class international, or Chinese OE-supplier (Ningbo/Zhengzhou plants) | Wear items; workshops judge by bite + dust + life — comparable at40–60% below OEM |
| **Filters (oil/air/cabin/fuel)** | Mann/WIX-class or direct OE-supplier | Consumables; margin lives here; harmattan cabin-filter volume is enormous |
| **Shock absorbers / struts** | KYB, Gabriel (Nigerian legend), Monroe-class | "Gabriel no dey fail" is a sales line that works; quick-strut assemblies preferred |
| **Stabilizer links, ball joints, tie-rod ends, control arms** | Febi-class or OE-supplier | Geometry parts with generous tolerance; price drives the fleet decision |
| **Belts, tensioners, idlers** | Gates/Conti-class | International standard; OEM belt = same factory at premium |
| **Spark plugs & coils** | NGK/Bosch/Denso iridium | OE for most Chinese brands anyway — buy international |
| **Clutch kits (MT pickups: JAC, Changan Hunter, GWM Wingle/Poer-MT)** | LuK/Sachs-class | LuK/Sachs are OEM for these platforms — international aftermarket IS the OEM |
| **Radiators, condensers, water pumps, thermostats** | Nissens-class / OE-supplier | Casting quality parity at better price; inspect end tanks on receipt |
| **CV axles, boot kits, U-joints, wheel hubs/bearings** | OE-supplier / FAG-INA-class | Sealed-unit quality is verifiable; big margin vs OEM |
| **Bulbs, wipers, batteries, fluids (brake/ATF/CVT/DCT spec'd), cabin filters standard sizes** | International consumables | Cross-brand lines — highest turns in the shop |

**The rule of thumb to give the procurement desk:** *Wear parts buy on price from Tier-1 (pads, filters, links, belts, bearings). Safety-critical and electronic/fuel parts buy on trust (OEM/Bosch/Denso/NGK/ZF). Anything that has to talk to a computer — buy OEM or don't sell it.*

---

## 7.3 Cross-Compatibility & Shared-Platform Secrets (one SKU, several models)

**The highest-leverage knowledge in Chinese parts — verify by engine code, then stock once.**

1. **Chery ↔ Jetour (the big one):** same corporate family — **ACTECO1.5T and F4J16 1.6T engine families** share: oil filters, fuel filters, air filters (where same element), spark plugs (per engine code), ignition coils, water pumps, thermostats, belts/tensioners, valve-cover gaskets. **T1X-derived suspension** shares links/ball joints/many arms between Tiggo 7 / Tiggo 4-adjacent and X70-class — **cross-list with a "shared platform" tag after bushing-offset/photo verification.** Body, lamps, mirrors, trim: never shared.
2. **GAC GS4 ↔ GS3 (partial):** electrical consumables (batteries, wipers, bulbs, cabin filter standard sizes), brake pad commonality on some generations, plugs/coils where engine family matches — but **GS4's7DCT hardware is exclusive to GS4.** Always split lighting/body by model.
3. **JAC T-series ↔ Mitsubishi-derived ecosystem:** earlier petrol units on4G6-lineage hardware → **alternators, starters, water pumps, timing belts, and plugs cross-reference to the same Mitsubishi part numbers used on Pajero/L200-era units** — a smart buyer stocks the Mitsubishi-numbered part and lists it for the JAC with the cross-ref. Diesel units are JAC-specific — do not cross.
4. **GWM Wingle5 petrol4G69 (2.4-class) ↔ same Mitsubishi ecosystem:** belts, plugs, ignition modules, alternators, water pumps — **the L200/Pajero aftermarket shelf doubles as your Wingle shelf.** Wingle7/Poer diesel lines are GWM-specific (GW4D20 world) — separate.
5. **Changan Blue Whale1.5T family:** CS55 Plus and selected Changan auto trims share the engine's service consumables (filters, plugs, belts, water pump) — **confirm engine code;** Hunter pickup shares almost nothing with the passenger range (different world: leaf/clutch/manual).
6. **Haval H6 ↔ Jolion: do NOT assume sharing** — newer Jolion platform differs; only generic consumables (cabin filters standard sizes, wipers, bulbs, brake fluid) overlap.
7. **Tank300 ↔ Tank500: nothing meaningful crosses** — treat as two isolated catalogues.
8. **Geely Azkarra ↔ Coolray (verified this round):** same 1.5T three-cylinder family + 7DCT — **oil/air/cabin filters, iridium plugs (set of 3), coils, DCT service kit, torque-strut/side mounts** cross between Azkarra and Coolray after engine-code check; Azkarra Luxury's 48V mild-hybrid hardware stays T3 VIN-only.
9. **Cross-brand universal shelf (stock once, sell everywhere):** cabin filters in standard sizes (multiple fitments per SKU), wiper blade sets (bayonet/pin/multi-fit), H4/H7/H11 bulbs + canbus resistors, L2/60Ah &60Ah-class batteries, DOT4 brake fluid, universal OAT coolant, CVT fluid (spec classes), DCT fluid (spec classes), ATF classes, grease, brake cleaner, zip-ties/clamps. **This shelf is ~10% of SKUs, ~15% of transaction count.**

**Implementation note:** every cross-listed SKU carries two fields on the platform: `shared_from` (source part number + brand) and `fits_models[]` (explicit list). No model = no listing.

---

## 7.4 VIN-Gating & E-Commerce Cataloguing Rules (kill wrong-part returns)

**Design principle:** *the platform refuses to sell a VIN-specific part without a VIN — mechanically, not politely.* (These rules map directly onto Pluck's product/order flow: eligibility gates are already how we ship.)

### Rule set

1. **Three listing classes, enforced at SKU level:**
   - **UNIVERSAL** (consumables: wipers, bulbs, fluids, standard-size filters): no VIN needed; variant dropdown (size/spec) only.
   - **MODEL-GENERATION** (pads, links, filters, belts, plugs): requires **model + generation/facelift band + engine/transmission code** selection before add-to-cart; engine code accepted as photo-upload + operator confirm if the buyer doesn't know it.
   - **VIN-ONLY** (body, lighting, mirrors, DCT packs, injectors, sensors, ECUs/TCUs, electronics, all T3): **checkout blocked without a17-digit VIN match** against our fitment table; quote-with-VIN flow with deposit.
2. **Generation/facelift split traps get a red banner** on every affected listing: "GS4 Gen1 ≠ Gen2 — front end does not cross", "H6 Gen2 ≠ Gen3", "X70 ≠ X70Plus", "T6 ≠ T8", "Emgrand old ≠ new-gen". The banner text comes from the catalogue desk's trap list (this document is the source).
3. **Photo-proof protocol (prevents both wrong orders and wrong supplier goods):**
   - Buyer uploads: **VIN plate photo + old-part casting number photo** (mandatory for VIN-ONLY; incentivized for MODEL-GENERATION).
   - Supplier side: Guangzhou/Ningbo QC photos **of the part + the buyer's VIN plate** before consolidation — mismatch is caught before freight, not after.
4. **OEM part-number cross-reference field is mandatory** on every listing (`oem_part_no`, `cross_refs[]`). Search by OEM number is the #1 mechanic behaviour — support it or lose the search traffic.
5. **"Does-not-fit" lists** on every listing (explicit non-fits: "NOT for GS4 Gen1", "NOT for DHT hybrid") — negative fitment cuts returns more than positive fitment.
6. **Golden-ratio bundling in the cart:** disc → suggests4× pads; strut → suggests links+tie-rods; DCT service kit → suggests fluid top-up + filter; radiator → suggests thermostat+coolant. (Executes the §7.1 ratios automatically.)
7. **Returns policy that funds catalogue discipline:** wrong part from **our listing error** = we pay return shipping + credit; wrong part from **missing/wrong VIN submitted by buyer** = buyer pays return shipping. This asymmetry forces both sides to get the VIN right — and our listing team to maintain trap lists.
8. **Badges on every listing:** green **"In stock — Lagos"** (T1/T2) · amber **"7-day air by VIN"** (T3 procurement) · grey **"14-day sea special order"** (panel/body bulk). Price the badge: air-lead-time orders carry a documented air-freight margin line.
9. **No-price RFQ mode for risky SKUs:** hybrid (DHT) parts, ADAS/radar, screens, Tank electronics, Dashing electronics can be listed **without price** ("Request quote + VIN") — avoids mispriced/mislisted liability entirely.
10. **Data hygiene loop:** every return and every "part didn't fit" ticket updates the fitment table within24h; the platform reports weekly: top-returned SKUs, top-RFQ VINs, dead-stock flags (§7.1 rule3), and top cross-sell ratios (validates Golden ratios).
11. **Search must expose what the trade actually types:** OEM part number, "GS4 next headlamp", "T8 clutch", "Coolray DCT service", "X70 Plus mirror camera" — model+part+gen synonyms indexed; Nigerian workshop phrasing beats technical taxonomy.
12. **Never list without: brand, model, generation band, engine code (where applicable), trim (lamps/mirrors), OEM number, class (Universal/Model-Gen/VIN), velocity tier, quality spec, and photo set (min3: part, packaging/label, fitment point).** Incomplete = unpublished. This is the catalogue desk's definition of done.

---

## APPENDIX — Quick reference cards

### A. Velocity tier card (wallet card for the warehouse)

| Tier | Meaning | Action | Examples |
|---|---|---|---|
| **T1** | Lagos stock, fast | Never out; weekly reorder; deep bins | Filters, pads, links, plugs, struts, bushings/U-bolts (pickups), separators, DCT/CVT/ZF service kits |
| **T2** | Moderate | Min–max; bi-weekly review | Radiators, condensers, discs, clutch kits, axles, fuel-pump modules, fan modules, plain mirrors |
| **T3** | Air by VIN | Zero stock; quote + deposit; air 3–5 days | DCT packs/mechatronic/TCU, injectors/HP pumps, EPS racks, LED lamps, camera mirrors, body panels, ADAS/screens, Tank/Jolion/Dashing electronics, transfer actuators |

### B. Quality-spec card

| Buy OEM only | Buy Tier-1 aftermarket / OE-supplier |
|---|---|
| DCT packs, mechatronic, TCU, injectors, HP pumps, calibrated sensors, timing chains, ZF mechatronic + ZF fluid, EPS racks, LED/ADAS units, VGT/diff-lock/liftgate actuators | Pads, discs, filters, shocks/struts (KYB/Gabriel), links/bushings/arms, belts/tensioners, plugs/coils (NGK/Bosch/Denso), clutch kits (LuK/Sachs), radiators/pumps/thermostats (Nissens-class), hubs/axles/U-joints, consumables shelf |

### C. Import economics card (fill with current rates before quoting)

| Line | Input (update per shipment) |
|---|---|
| Sea FCL20' Yiwu/GZ → Lagos | transit21–35 days + terminal/clearing |
| LCL first order | consolidation min1–2 m³; unit economics on small SKU counts |
| Air cargo | 3–5 days; ~USD4–7/kg volumetric — T3 + urgent fleet only |
| Compliance | SONCAP PC (pre-shipment) + SC (arrival); HS8708 parts |
| Landed cost | FOB + freight share + duty + VAT + SONCAP/terminal/clearing → × margin band |

### D. The six questions every counter/sales rep asks before quoting

1. **Brand + model + year?** 2. **Generation/facelift — photo of the car's face if body/lighting?** 3. **Engine code / transmission type (auto, CVT, DCT, manual)?** 4. **Full VIN (17 digits) for VIN-ONLY items?** 5. **Old part's casting/part number photo?** 6. **Drum or disc rear? (Alsvin/T4/X70/pickups) · Camera mirror or plain? ·4x2 or4x4?**

---

### E. Photo coverage review (20 plates received, identification verified)

| Brand | Plates | Models covered | Gaps / flags |
|---|---|---|---|
| GAC | 4 (GS4, GS3-Emzoom, GA4 ×2) | GS4, GS3, GA4 | **GS8 not pictured**; GAC4 = GA4 alt angle (confirm not GA6-class) |
| Changan | 4 | Alsvin, CS35 Plus, CS55 Plus, Hunter | — |
| JAC | 2 | T6, T8 Pro | **JS4 not pictured**; T8 vs T8 Pro front differs |
| Geely | 4 | Azkarra, Coolray, Emgrand sedan, Emgrand X7 | — |
| GWM/Haval/Tank | 6 | Wingle, Poer, Jolion, H6, Tank 300, Tank 500 | Wingle5 vs Wingle7 indeterminate from photo — VIN before body parts |
| Chery & Jetour | 0 | — | **No plates supplied** — request full set before listing heroes |

**Generation observations locked from the photos:** GS3 plate is the **2023+ Emzoom face** (older GS3 does not cross) · CS35/CS55 plates are **facelift faces** · Emgrand sedan (new-gen) vs Emgrand X7 (old shield) form a **trap pair** · white H6 is the **new-gen band** · JAC plate is a **T8 Pro** · Azkarra photo confirms the **Boyue Pro body** (5-seat, not 7-seat) and the **Mikano/Geely Nigeria** channel.

---

*End of catalogue. Source of truth for: procurement container planning, supplier negotiation sheets, warehouse bin labelling, and the e-commerce fitment/ listing rules. Update generation-trap banners and velocity tiers quarterly against platform sales data.*
