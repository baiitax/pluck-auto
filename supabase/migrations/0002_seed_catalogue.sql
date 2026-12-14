-- Pluck Automobile — migration 0002
-- Seeds the Phase 01 catalogue: reference data + nine Keyjoint register records.
-- Supplier product names and part numbers are preserved verbatim.
-- No prices, stock levels or warranties are invented.

-- ── Reference data ──────────────────────────────────────────────────────────

insert into product_categories (slug, name, description) values
  ('engine-components', 'Engine Components', 'Cylinders, crankshafts, pistons and core rotating-assembly components.'),
  ('suspension-steering', 'Suspension & Steering', 'Arms, links, bushings, racks and components that keep handling precise.'),
  ('brake-systems', 'Brake Systems', 'Pads, discs, calipers, lines and hydraulic components.'),
  ('electrical-components', 'Electrical Components', 'Sensors, alternators, starters, wiring and control modules.'),
  ('transmission', 'Transmission', 'Gearbox internals, mounts, clutch and drivetrain components.'),
  ('body-parts', 'Body Parts', 'Panels, lamps, mirrors, trim and exterior fittings.'),
  ('filters-maintenance', 'Filters & Maintenance', 'Oil, air, cabin and fuel filters plus service consumables.'),
  ('engine-repair-kits', 'Engine Repair Kits', 'Gasket, seal and overhaul kits for engine rebuilds.')
on conflict (slug) do nothing;

insert into product_brands (slug, name) values
  ('chery','CHERY'),('jac','JAC'),('jmc','JMC'),('hongqi','HONGQI'),
  ('geely','GEELY'),('mg','MG'),('changan','CHANGAN'),('byd','BYD'),
  ('baic','BAIC'),('gwm','GWM'),('saic','SAIC'),('foton','FOTON')
on conflict (slug) do nothing;

insert into suppliers (slug, name, note) values
  ('keyjoint', 'Keyjoint', 'Initial product-data reference and potential supplier. Not the owner or operator of this storefront.')
on conflict (slug) do nothing;

insert into vehicle_makes (slug, name, priority) values
  ('chery','CHERY',true),('jac','JAC',true),('jmc','JMC',true),('hongqi','HONGQI',true),
  ('geely','GEELY',false),('mg','MG',false),('changan','CHANGAN',false),('byd','BYD',false),
  ('baic','BAIC',false),('gwm','GWM',false),('saic','SAIC',false),('foton','FOTON',false)
on conflict (slug) do nothing;

insert into vehicle_models (slug, make_id, name)
select v.slug, m.id, v.name
from (values
  ('tiggo','chery','Tiggo'),
  ('arrizo5','chery','Arrizo 5'),
  ('a5','chery','A5'),
  ('s5','jac','S5'),
  ('vigus','jmc','Vigus'),
  ('jim-remax','jmc','JIM Remax'),
  ('hs5','hongqi','HS5')
) as v(slug, make_slug, name)
join vehicle_makes m on m.slug = v.make_slug
on conflict (make_id, slug) do nothing;

insert into vehicle_variants (slug, model_id, engine, engine_code)
select v.slug, m.id, v.engine, v.engine_code
from (values
  ('tiggo-default','tiggo','Engine specification pending confirmation', null),
  ('arrizo5-15t','arrizo5','1.5T','E4T15B'),
  ('arrizo5-e4g16', 'arrizo5', null, 'E4G16'),
  ('a5-484j','a5', null, '484J'),
  ('s5-20t','s5','2.0T', null),
  ('vigus-default','vigus', null, null),
  ('jim-remax-default','jim-remax', null, null),
  ('hs5-default','hs5', null, null)
) as v(slug, model_slug, engine, engine_code)
join vehicle_models m on m.slug = v.model_slug
on conflict (model_id, slug) do nothing;

-- ── Products (Keyjoint public register seed) ────────────────────────────────

with sup as (select id from suppliers where slug = 'keyjoint'),
     cat as (select slug, id from product_categories),
     brd as (select slug, id from product_brands)
insert into products (
  slug, name, supplier_name, part_number, brand_id, category_id, description,
  specs, price_ngn, price_status, availability, publication_status,
  verification_note, image_permission_status, source_provenance,
  source_supplier_id, featured
)
select
  p.slug, p.name, p.supplier_name, p.part_number,
  b.id, c.id, p.description,
  '[]'::jsonb, null, 'unavailable', 'unknown', p.publication,
  p.verification_note, 'placeholder', 'Keyjoint public product register (Phase 01 seed)',
  (select id from sup), p.featured
from (values
  ('seed-jac-s5-timing-kit','jac-s5-20t-timing-kit','JAC S5 2.0T Timing Kit','JAC S5 2.0T TIMING KIT',null,'jac','engine-components','Timing kit listed by the supplier for the JAC S5 2.0T. Component breakdown pending supplier confirmation.','awaiting_verification','Component list, part numbers and fitment details awaiting supplier confirmation.',true),
  ('seed-jac-s5-piston-kit','jac-s5-20t-piston-kit-1004011gd030','JAC S5 2.0T Piston Kit 1004011GD030','JAC S5 2.0T PISTON KIT 1004011GD030','1004011GD030','jac','engine-components','Piston kit for the JAC S5 2.0T carrying part number 1004011GD030.','awaiting_verification','Kit contents and exact engine compatibility awaiting supplier confirmation.',true),
  ('seed-chery-arrizo5-cylinder-head','chery-arrizo5-cylinder-head-e4g16-1003010','Chery Arrizo5 Cylinder Head E4G16-1003010','Chery Arrizo5 Cylinder Head E4G16-1003010','E4G16-1003010','chery','engine-components','Cylinder head listed for the Chery Arrizo5 with part number E4G16-1003010.','awaiting_verification','Machining specification and full fitment list awaiting supplier confirmation.',true),
  ('seed-chery-a5-crankshaft','chery-a5-crankshaft-484j-1005011','Chery A5 / MVM 530 Crankshaft 484J-1005011','Chery A5 / MVM 530 Crankshaft 484J-1005011','484J-1005011','chery','engine-components','Crankshaft listed for the Chery A5 and MVM 530 with part number 484J-1005011.','awaiting_verification','MVM 530 cross-reference and journal specification awaiting supplier confirmation.',true),
  ('seed-206000096aa','206000096aa','206000096AA','206000096AA','206000096AA',null,'filters-maintenance','Supplier record 206000096AA. Product identity unconfirmed.','awaiting_verification','Product identity unconfirmed. No image will be selected until identity is confirmed.',false),
  ('seed-chery-arrizo5-engine-repair-kit','chery-arrizo5-15t-e4t15b-engine-repair-kit','Chery Arrizo5 1.5T E4T15B Engine Repair Kit','Chery Arrizo5 1.5T E4T15B Engine Repair Kit',null,'chery','engine-repair-kits','Engine repair kit listed for the Chery Arrizo5 1.5T with engine code E4T15B.','awaiting_verification','Kit contents awaiting supplier confirmation.',true),
  ('seed-jmc-vigus','jmc-vigus','JMC Vigus','JMC VIGUS',null,'jmc','body-parts','Supplier register lists the JMC VIGUS model with product information pending.','awaiting_verification','Product information pending from supplier.',false),
  ('seed-jmc-jim-remax','jmc-jim-remax','JMC JIM Remax','JMC JIM REMAX',null,'jmc','body-parts','Supplier register lists the JMC JIM REMAX model with product information pending.','awaiting_verification','Product information pending from supplier.',false),
  ('seed-hongqi-hs5','hongqi-hs5','Hongqi HS5','HONGQI HS5',null,'hongqi','body-parts','Supplier register lists the HONGQI HS5 model with product information pending.','awaiting_verification','Product information pending from supplier.',false)
) as p(id, slug, name, supplier_name, part_number, brand_slug, category_slug, description, publication, verification_note, featured)
left join brd b on b.slug = p.brand_slug
join cat c on c.slug = p.category_slug
on conflict (slug) do nothing;

-- Fitments (approximate — never presented as confirmed compatibility)

-- NOTE (Phase 02A.1 validation): the engines/years literals in the VALUES
-- list resolve to type text; explicit ::text[] casts are required for
-- assignment into the array columns. This file had never been applied to any
-- database before the first local validation run — corrected pre-application
-- with no change to any seeded value. Recorded in
-- docs/phase-02/08-staging-migration-validation.md (finding SEC-02A-004).
insert into product_fitments (product_id, make_id, years, engines, verification)
select p.id, m.id, '{}'::text[], v.engines::text[], v.verification
from (values
  ('jac-s5-20t-timing-kit','jac','{2.0T}','approximate'),
  ('jac-s5-20t-piston-kit-1004011gd030','jac','{2.0T}','approximate'),
  ('chery-arrizo5-cylinder-head-e4g16-1003010','chery','{E4G16}','approximate'),
  ('chery-a5-crankshaft-484j-1005011','chery','{484J}','approximate'),
  ('chery-arrizo5-15t-e4t15b-engine-repair-kit','chery','{E4T15B,1.5T}','approximate'),
  ('jmc-vigus','jmc','{}','unverified'),
  ('jmc-jim-remax','jmc','{}','unverified'),
  ('hongqi-hs5','hongqi','{}','unverified')
) as v(slug, make_slug, engines, verification)
join products p on p.slug = v.slug
join vehicle_makes m on m.slug = v.make_slug
on conflict do nothing;

-- Identifiers

insert into product_identifiers (product_id, type, value, verified)
select p.id, v.type, v.value, v.verified
from (values
  ('jac-s5-20t-timing-kit','supplier_sku','JAC S5 2.0T TIMING KIT',false),
  ('jac-s5-20t-piston-kit-1004011gd030','part_number','1004011GD030',true),
  ('jac-s5-20t-piston-kit-1004011gd030','supplier_sku','JAC S5 2.0T PISTON KIT 1004011GD030',false),
  ('chery-arrizo5-cylinder-head-e4g16-1003010','part_number','E4G16-1003010',true),
  ('chery-arrizo5-cylinder-head-e4g16-1003010','supplier_sku','Chery Arrizo5 Cylinder Head E4G16-1003010',false),
  ('chery-a5-crankshaft-484j-1005011','part_number','484J-1005011',true),
  ('chery-a5-crankshaft-484j-1005011','supplier_sku','Chery A5 / MVM 530 Crankshaft 484J-1005011',false),
  ('206000096aa','part_number','206000096AA',false),
  ('chery-arrizo5-15t-e4t15b-engine-repair-kit','supplier_sku','Chery Arrizo5 1.5T E4T15B Engine Repair Kit',false),
  ('jmc-vigus','supplier_sku','JMC VIGUS',false),
  ('jmc-jim-remax','supplier_sku','JMC JIM REMAX',false),
  ('hongqi-hs5','supplier_sku','HONGQI HS5',false)
) as v(slug, type, value, verified)
join products p on p.slug = v.slug
on conflict do nothing;

-- Media rows: placeholders only (no unlicensed supplier photography)

insert into product_media (product_id, kind, src, alt, width, height, permission_status, source)
select p.id, v.kind, v.src, v.alt, v.width, v.height, 'placeholder', v.source
from (values
  ('jac-s5-20t-timing-kit','product','/products/placeholder-timing-kit.svg','Placeholder for JAC S5 2.0T Timing Kit — verified product photograph pending',800,800,'Awaiting supplier image'),
  ('jac-s5-20t-piston-kit-1004011gd030','product','/products/placeholder-piston-kit.svg','Placeholder for JAC S5 2.0T Piston Kit 1004011GD030 — verified product photograph pending',800,800,'Awaiting supplier image'),
  ('chery-arrizo5-cylinder-head-e4g16-1003010','product','/products/placeholder-cylinder-head.svg','Placeholder for Chery Arrizo5 Cylinder Head E4G16-1003010 — verified product photograph pending',800,800,'Awaiting supplier image'),
  ('chery-a5-crankshaft-484j-1005011','product','/products/placeholder-crankshaft.svg','Placeholder for Chery A5 / MVM 530 Crankshaft 484J-1005011 — verified product photograph pending',800,800,'Awaiting supplier image'),
  ('chery-arrizo5-15t-e4t15b-engine-repair-kit','product','/products/placeholder-engine-repair-kit.svg','Placeholder for Chery Arrizo5 1.5T E4T15B Engine Repair Kit — verified product photograph pending',800,800,'Awaiting supplier image'),
  ('jmc-vigus','vehicle','/vehicles/jmc-vigus.svg','Vehicle landing visual for JMC Vigus — not an illustration of a specific spare part',1200,750,'Neutral vehicle visual pending licensed imagery'),
  ('jmc-jim-remax','vehicle','/vehicles/jmc-jim-remax.svg','Vehicle landing visual for JMC JIM Remax — not an illustration of a specific spare part',1200,750,'Neutral vehicle visual pending licensed imagery'),
  ('hongqi-hs5','vehicle','/vehicles/hongqi-hs5.svg','Vehicle landing visual for Hongqi HS5 — not an illustration of a specific spare part',1200,750,'Neutral vehicle visual pending licensed imagery')
) as v(slug, kind, src, alt, width, height, source)
join products p on p.slug = v.slug
on conflict do nothing;

insert into supplier_products (supplier_id, supplier_sku, supplier_product_name, supplier_part_number, review_status)
select s.id, v.sku, v.name, v.part, 'pending'
from suppliers s
cross join (values
  ('JAC S5 2.0T TIMING KIT','JAC S5 2.0T TIMING KIT',null),
  ('JAC S5 2.0T PISTON KIT 1004011GD030','JAC S5 2.0T PISTON KIT 1004011GD030','1004011GD030'),
  ('Chery Arrizo5 Cylinder Head E4G16-1003010','Chery Arrizo5 Cylinder Head E4G16-1003010','E4G16-1003010'),
  ('Chery A5 / MVM 530 Crankshaft 484J-1005011','Chery A5 / MVM 530 Crankshaft 484J-1005011','484J-1005011'),
  ('206000096AA','206000096AA','206000096AA'),
  ('Chery Arrizo5 1.5T E4T15B Engine Repair Kit','Chery Arrizo5 1.5T E4T15B Engine Repair Kit',null),
  ('JMC VIGUS','JMC VIGUS',null),
  ('JMC JIM REMAX','JMC JIM REMAX',null),
  ('HONGQI HS5','HONGQI HS5',null)
) as v(sku, name, part)
where s.slug = 'keyjoint'
on conflict (supplier_id, supplier_sku) do nothing;
