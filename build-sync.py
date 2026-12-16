import json

seed = json.load(open("/tmp/cat.json"))
products = seed["seedProducts"]
suppliers = seed["suppliers"]

def q(s):
    if s is None: return "null"
    return "'" + str(s).replace("'", "''") + "'"

def arr(a):
    if not a: return "'{}'::text[]"
    return "array[" + ",".join(q(x) for x in a) + "]::text[]"

known9 = ["206000096aa","chery-a5-crankshaft-484j-1005011","chery-arrizo5-15t-e4t15b-engine-repair-kit",
"chery-arrizo5-cylinder-head-e4g16-1003010","hongqi-hs5","jac-s5-20t-piston-kit-1004011gd030",
"jac-s5-20t-timing-kit","jmc-jim-remax","jmc-vigus"]

prov = {"keyjoint": "Keyjoint public product register (Phase 01 seed)",
        "pluck-catalogue": "Pluck Catalogue house record (Phase 01 seed)"}

stmts = []

# 1. suppliers
sup_rows = ",\n  ".join(f"({q(s['slug'])}, {q(s['name'])}, {q(s['note'])})" for s in suppliers)
stmts.append(f"insert into suppliers (slug, name, note) values\n  {sup_rows}\non conflict (slug) do nothing;")

# 2. products INSERT (all 15; existing no-op via conflict)
def prod_values(p, cast_price=False):
    media = p.get("media") or []
    img_perm = media[0]["permission"] if media else "pending"
    price = q(p.get("priceNgn")) + ("::numeric" if cast_price else "")
    return (f"({q(p['slug'])}, {q(p['name'])}, {q(p['supplierName'])}, {q(p.get('partNumber'))}, "
            f"{q(p.get('brandSlug'))}, {q(p['categorySlug'])}, {q(p['description'])}, "
            f"{q(json.dumps(p.get('specs') or []))}::jsonb, {price}, {q(p['priceStatus'])}, "
            f"{q(p['availability'])}, {q(p['publication'])}, {q(p.get('verificationNote'))}, "
            f"{q(img_perm)}, {q(prov.get(p['supplierSlug'],''))}, {q(p['supplierSlug'])}, "
            f"{'true' if p.get('featured') else 'false'})")

vals = ",\n    ".join(prod_values(p) for p in products)
stmts.append(f"""with sup as (select slug, id from suppliers),
     cat as (select slug, id from product_categories),
     brd as (select slug, id from product_brands)
insert into products (
  slug, name, supplier_name, part_number, brand_id, category_id, description,
  specs, price_ngn, price_status, availability, publication_status,
  verification_note, image_permission_status, source_provenance, source_supplier_id, featured
)
select v.slug, v.name, v.supplier_name, v.part_number,
  b.id, c.id, v.description, v.specs, v.price_ngn::numeric, v.price_status, v.availability,
  v.publication_status, v.verification_note, v.image_permission_status, v.source_provenance,
  s.id, v.featured
from (values
    {vals}
) as v(slug, name, supplier_name, part_number, brand_slug, category_slug, description,
       specs, price_ngn, price_status, availability, publication_status, verification_note,
       image_permission_status, source_provenance, supplier_slug, featured)
left join brd b on b.slug = v.brand_slug
join cat c on c.slug = v.category_slug
join sup s on s.slug = v.supplier_slug
on conflict (slug) do nothing;""")

# 3. products UPDATE (all 15, only where stale)
upd = ",\n    ".join(prod_values(p, cast_price=True) for p in products)
stmts.append(f"""with v(slug, name, supplier_name, part_number, brand_slug, category_slug, description,
       specs, price_ngn, price_status, availability, publication_status, verification_note,
       image_permission_status, source_provenance, supplier_slug, featured) as (values
    {upd}
)
update products p set
  name = v.name, supplier_name = v.supplier_name, part_number = v.part_number,
  brand_id = (select b.id from product_brands b where b.slug = v.brand_slug),
  category_id = (select c.id from product_categories c where c.slug = v.category_slug),
  description = v.description, specs = v.specs, price_ngn = v.price_ngn,
  price_status = v.price_status, availability = v.availability,
  publication_status = v.publication_status, verification_note = v.verification_note,
  image_permission_status = v.image_permission_status, source_provenance = v.source_provenance,
  source_supplier_id = (select s.id from suppliers s where s.slug = v.supplier_slug),
  featured = v.featured, updated_at = now()
from v
where p.slug = v.slug
  and (p.name is distinct from v.name or p.supplier_name is distinct from v.supplier_name
    or p.part_number is distinct from v.part_number or p.description is distinct from v.description
    or p.specs is distinct from v.specs or p.price_ngn is distinct from v.price_ngn
    or p.price_status is distinct from v.price_status or p.availability is distinct from v.availability
    or p.publication_status is distinct from v.publication_status
    or p.verification_note is distinct from v.verification_note
    or p.image_permission_status is distinct from v.image_permission_status
    or p.source_provenance is distinct from v.source_provenance
    or p.featured is distinct from v.featured
    or p.brand_id is distinct from (select b.id from product_brands b where b.slug = v.brand_slug)
    or p.category_id is distinct from (select c.id from product_categories c where c.slug = v.category_slug)
    or p.source_supplier_id is distinct from (select s.id from suppliers s where s.slug = v.supplier_slug));""")

all_slugs = "(" + ",".join(q(p["slug"]) for p in products) + ")"
# 4. children: wipe + reinsert for all 15 (pure seed mirrors)
stmts.append(f"delete from product_identifiers where product_id in (select id from products where slug in {all_slugs});")
stmts.append(f"delete from product_media where product_id in (select id from products where slug in {all_slugs});")
stmts.append(f"delete from product_fitments where product_id in (select id from products where slug in {all_slugs});")

# identifiers
id_rows = []
for p in products:
    for ident in p.get("identifiers") or []:
        id_rows.append(f"({q(p['slug'])}, {q(ident['type'])}, {q(ident['value'])}, {'true' if ident.get('verified') else 'false'})")
stmts.append(f"""insert into product_identifiers (product_id, type, value, verified)
select p.id, v.id_type, v.id_value, v.id_verified from (values
  {', '.join(id_rows)}
) as v(id_slug, id_type, id_value, id_verified)
join products p on p.slug = v.id_slug;""")

# media
m_rows = []
for p in products:
    for i, m in enumerate(p.get("media") or []):
        m_rows.append(f"({q(p['slug'])}, {q(m.get('kind','product'))}, {q(m['src'])}, {q(m.get('alt'))}, "
                      f"{m.get('width') or 'null'}, {m.get('height') or 'null'}, {q(m.get('permission','pending'))}, "
                      f"{q(m.get('source'))}, {i})")
stmts.append(f"""insert into product_media (product_id, kind, src, alt, width, height, permission_status, source, sort_order)
select p.id, v.kind, v.src, v.alt, v.w, v.h, v.perm, v.src_note, v.ord from (values
  {', '.join(m_rows)}
) as v(slug, kind, src, alt, w, h, perm, src_note, ord)
join products p on p.slug = v.slug;""")

# fitments (model resolved by name within make)
f_rows = []
for p in products:
    for f in p.get("fitments") or []:
        f_rows.append(f"({q(p['slug'])}, {q(f.get('makeSlug'))}, {q(f.get('modelName'))}, "
                      f"{arr(f.get('years'))}, {arr(f.get('engines'))}, {q(f.get('verification','unverified'))})")
stmts.append(f"""insert into product_fitments (product_id, make_id, model_id, years, engines, verification)
select p.id, mk.id,
  (select m.id from vehicle_models m where m.make_id = mk.id and m.name = v.model_name),
  v.years, v.engines, v.verification
from (values
  {', '.join(f_rows)}
) as v(slug, make_slug, model_name, years, engines, verification)
join products p on p.slug = v.slug
join vehicle_makes mk on mk.slug = v.make_slug;""")

sql = "\n\n".join(stmts)
open("/tmp/sync.sql", "w").write(sql)
print(f"statements: {len(stmts)} | bytes: {len(sql)}")
print("products:", len(products), "| identifiers:", sum(len(p.get('identifiers') or []) for p in products),
      "| media:", sum(len(p.get('media') or []) for p in products),
      "| fitments:", sum(len(p.get('fitments') or []) for p in products))
