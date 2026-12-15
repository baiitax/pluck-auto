#!/usr/bin/env bash
# Phase 02A hosted acceptance — G09 distinct-identity REST-with-JWT matrix.
# Identities: anon (public key), non-staff authenticated, AUDITOR staff,
# SUPER_ADMIN staff — all real GoTrue sessions (password grant).
# Evidence: PASS/FAIL lines (tee to docs/phase-02/evidence/hosted-rest-matrix.log).
set -u
REST="https://ofawvngsneatjwjmiust.supabase.co/rest/v1"
AUTH="https://ofawvngsneatjwjmiust.supabase.co/auth/v1"

# shellcheck disable=SC1091
. .secrets/acceptance.env
ANON=$(grep '^NEXT_PUBLIC_SUPABASE_ANON_KEY=' .env.local | cut -d= -f2-)

PASS=0; FAIL=0
check() { # name expected actual
  if [ "$2" = "$3" ]; then echo "PASS  $1 — $3"; PASS=$((PASS+1));
  else echo "FAIL  $1 — expected=$2 actual=$3"; FAIL=$((FAIL+1)); fi
}
token() { # email -> access_token
  curl -sS -X POST "$AUTH/token?grant_type=password" -H "apikey: $ANON" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$SYNTHETIC_SUPERADMIN_PASSWORD\"}" \
    | python3 -c "import sys,json;print(json.load(sys.stdin).get('access_token',''))"
}
count() { # path token(optional) -> length of JSON array
  local path="$1" tok="${2:-$ANON}"
  curl -sS "$REST/$path" -H "apikey: $ANON" -H "Authorization: Bearer $tok" \
  | python3 -c "import sys,json
try:
  d=json.load(sys.stdin); print(len(d) if isinstance(d,list) else 'ERR:'+str(d)[:60])
except Exception: print('PARSE_ERR')"
}
rpcout() { # fn query token -> 'body|http'
  local fn="$1" q="$2" tok="$3" out code body
  out=$(curl -sS "$REST/rpc/$fn$q" -H "apikey: $ANON" -H "Authorization: Bearer $tok" -w $'\n%{http_code}')
  code=$(echo "$out" | tail -1); body=$(echo "$out" | sed '$d')
  echo "$body|$code"
}
postout() { # path json token -> http code
  local path="$1" body="$2" tok="$3"
  curl -sS -X POST "$REST/$path" -H "apikey: $ANON" -H "Authorization: Bearer $tok" \
    -H "Content-Type: application/json" -H "Prefer: return=minimal" \
    -d "$body" -o /dev/null -w '%{http_code}'
}
# This PostgREST maps SQLSTATE 42501 (permission/RLS denial) to HTTP 401;
# table-level missing grants surface as 403. Both are correct denials.
check_denied() { # name http_code
  case "$2" in
    401|403) echo "PASS  $1 — denied (http=$2, SQLSTATE 42501/ grant denial)"; PASS=$((PASS+1));;
    *) echo "FAIL  $1 — expected denial, got http=$2"; FAIL=$((FAIL+1));;
  esac
}

T_NONSTAFF=$(token "$SYNTHETIC_NONSTAFF_EMAIL")
T_AUDITOR=$(token "auditor@pluck-auto.test")
T_ADMIN=$(token "$SYNTHETIC_SUPERADMIN_EMAIL")
echo "tokens: nonstaff=${#T_NONSTAFF} auditor=${#T_AUDITOR} admin=${#T_ADMIN} (len)"

echo "== A. catalogue reads (public by design) =="
check "anon products=9" 9 "$(count 'products?select=id')"
check "nonstaff products=9" 9 "$(count 'products?select=id' "$T_NONSTAFF")"
check "auditor products=9" 9 "$(count 'products?select=id' "$T_AUDITOR")"
check "admin products=9" 9 "$(count 'products?select=id' "$T_ADMIN")"

echo "== B. staff_profiles RLS (self or staff.read) =="
check "anon staff_profiles=0" 0 "$(count 'staff_profiles?select=id')"
check "nonstaff staff_profiles=0" 0 "$(count 'staff_profiles?select=id' "$T_NONSTAFF")"
check "auditor staff_profiles=2" 2 "$(count 'staff_profiles?select=id' "$T_AUDITOR")"
check "admin staff_profiles=2" 2 "$(count 'staff_profiles?select=id' "$T_ADMIN")"

echo "== C. role_permissions RLS (active staff) =="
check "anon role_permissions=0" 0 "$(count 'role_permissions?select=id')"
check "nonstaff role_permissions=0" 0 "$(count 'role_permissions?select=id' "$T_NONSTAFF")"
check "auditor role_permissions=69" 69 "$(count 'role_permissions?select=id' "$T_AUDITOR")"
check "admin role_permissions=69" 69 "$(count 'role_permissions?select=id' "$T_ADMIN")"

echo "== D. audit_logs RLS (audit.read only) =="
check "anon audit_logs=0" 0 "$(count 'audit_logs?select=id')"
check "nonstaff audit_logs=0" 0 "$(count 'audit_logs?select=id' "$T_NONSTAFF")"
check "auditor audit_logs=1" 1 "$(count 'audit_logs?select=id' "$T_AUDITOR")"
check "admin audit_logs=1" 1 "$(count 'audit_logs?select=id' "$T_ADMIN")"

echo "== E. inventory_balances RLS (inventory.read) =="
check "anon inventory=0" 0 "$(count 'inventory_balances?select=id')"
check "nonstaff inventory=0" 0 "$(count 'inventory_balances?select=id' "$T_NONSTAFF")"
check "auditor inventory=1" 1 "$(count 'inventory_balances?select=id' "$T_AUDITOR")"
check "admin inventory=1" 1 "$(count 'inventory_balances?select=id' "$T_ADMIN")"

echo "== F. permission helper RPCs (distinct identities) =="
check "anon rpc has_staff_permission(products.read)=false" "false|200" "$(rpcout has_staff_permission '?p_permission=products.read' "$ANON")"
check "nonstaff rpc has_staff_permission(staff.manage)=false" "false|200" "$(rpcout has_staff_permission '?p_permission=staff.manage' "$T_NONSTAFF")"
check "auditor rpc has_staff_permission(audit.read)=true" "true|200" "$(rpcout has_staff_permission '?p_permission=audit.read' "$T_AUDITOR")"
check "auditor rpc has_staff_permission(staff.manage)=false" "false|200" "$(rpcout has_staff_permission '?p_permission=staff.manage' "$T_AUDITOR")"
check "admin rpc has_staff_permission(staff.manage)=true" "true|200" "$(rpcout has_staff_permission '?p_permission=staff.manage' "$T_ADMIN")"
R=$(rpcout staff_permission_keys '' "$ANON")
if echo "$R" | grep -q '42501' && echo "$R" | grep -qE '\|(401|403)$'; then
  echo "PASS  anon rpc staff_permission_keys denied — ${R##*|} (42501 permission denied)"; PASS=$((PASS+1))
else
  echo "FAIL  anon rpc staff_permission_keys denied — $R"; FAIL=$((FAIL+1))
fi
check "nonstaff rpc staff_permission_keys=0" "[]" "$(rpcout staff_permission_keys '' "$T_NONSTAFF" | cut -d'|' -f1)"
check "auditor rpc staff_permission_keys=9" "9" "$(rpcout staff_permission_keys '' "$T_AUDITOR" | cut -d'|' -f1 | python3 -c 'import sys,json;print(len(json.load(sys.stdin)))' 2>/dev/null || echo ERR)"
check "admin rpc staff_permission_keys=17" "17" "$(rpcout staff_permission_keys '' "$T_ADMIN" | cut -d'|' -f1 | python3 -c 'import sys,json;print(len(json.load(sys.stdin)))' 2>/dev/null || echo ERR)"

echo "== G. client write denials on admin tables =="
check "nonstaff POST staff_role_assignments denied" 403 "$(postout 'staff_role_assignments' '{"role_id":"00000000-0000-0000-0000-000000000000"}' "$T_NONSTAFF")"
check "admin POST staff_profiles denied" 403 "$(postout 'staff_profiles' '{"full_name":"X","email":"x@x.test"}' "$T_ADMIN")"
check "admin POST audit_logs denied" 403 "$(postout 'audit_logs' '{"action":"x","entity_type":"x"}' "$T_ADMIN")"

echo "== H. order lifecycle + injection guard =="
CODE=$(postout 'orders' '{"order_number":"ACC-G09-1","full_name":"G09 Guest","phone":"08000000001","email":"g09-guest@pluck-auto.test","delivery_option":"pickup","payment_method":"confirm_first","status":"pending_confirmation"}' "$ANON")
check "anon creates pending order" 201 "$CODE"
ID1=$(curl -sS "$REST/orders?select=id&order_number=eq.ACC-G09-1" -H "apikey: $ANON" -H "Authorization: Bearer $T_AUDITOR" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d[0]['id'] if d else 'NONE')")
ID2=$(curl -sS "$REST/orders?select=id&order_number=eq.ACC-G09-2" -H "apikey: $ANON" -H "Authorization: Bearer $T_AUDITOR" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d[0]['id'] if d else 'NONE')")
check "auditor resolves fixture order ids" "ok" "$([ "$ID1" != NONE ] && [ "$ID2" != NONE ] && echo ok || echo "$ID1/$ID2")"
CODE=$(postout 'order_items' "{\"order_id\":\"$ID1\",\"product_name\":\"G09 test part\",\"quantity\":1,\"price_status\":\"unavailable\"}" "$ANON")
check "anon adds item to OPEN order (checkout)" 201 "$CODE"
CODE=$(postout 'order_items' "{\"order_id\":\"$ID2\",\"product_name\":\"injection\",\"quantity\":1,\"price_status\":\"unavailable\"}" "$ANON")
check_denied "anon injection into CONFIRMED order denied" "$CODE"
CODE=$(postout 'orders' '{"order_number":"ACC-G09-3","full_name":"X","phone":"08000000002","email":"x@x.test","delivery_option":"pickup","payment_method":"confirm_first","status":"confirmed"}' "$ANON")
check_denied "anon creating CONFIRMED order denied" "$CODE"
check "anon reads own guest orders=0 (by design)" 0 "$(count 'orders?select=id')"
check "auditor reads both orders=2" 2 "$(count 'orders?select=id' "$T_AUDITOR")"

echo
echo "SUMMARY  pass=$PASS fail=$FAIL"
[ "$FAIL" -eq 0 ]
