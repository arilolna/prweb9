#!/usr/bin/env bash
# Демонстрація роботи API через curl (аналог "Прикладу очікуваного виведення програми").
# Запуск: bash scripts/demo.sh   (застосунок має працювати на BASE, за замовчуванням http://localhost:3000)

BASE="${BASE:-http://localhost:3000}"
JAR="$(mktemp)"
OLD_JAR="$(mktemp)"
EMAIL="buyer$(date +%s)@example.com"
PASS="strongPassword123"

token_from() { grep -o '"accessToken":"[^"]*"' | head -1 | cut -d'"' -f4; }
section() { printf '\n=== %s ===\n\n' "$1"; }

section "1. РЕЄСТРАЦІЯ КОРИСТУВАЧА"
echo "> POST /auth/register"
curl -s -i -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}"

section "2. ЛОГІН ТА ОТРИМАННЯ HTTPONLY COOKIE"
echo "> POST /auth/login"
LOGIN="$(curl -s -i -c "$JAR" -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
echo "$LOGIN"
ACCESS="$(echo "$LOGIN" | token_from)"
cp "$JAR" "$OLD_JAR"   # зберігаємо cookie зі СТАРИМ refresh токеном

section "3. ПРОФІЛЬ ПОТОЧНОГО КОРИСТУВАЧА (GET /auth/me)"
curl -s -i "$BASE/auth/me" -H "Authorization: Bearer $ACCESS"

section "4. ПУБЛІЧНИЙ КАТАЛОГ БЕЗРЕЦЕПТУРНИХ ЛІКІВ (без токена)"
curl -s -i "$BASE/medicines"

section "5. RBAC: ПАЦІЄНТ НАМАГАЄТЬСЯ ДОДАТИ ПРЕПАРАТ (очікуємо 403)"
echo "> POST /medicines"
curl -s -i -X POST "$BASE/medicines" -H "Authorization: Bearer $ACCESS" \
  -H 'Content-Type: application/json' -d '{"name":"Новий препарат","price":100}'

section "6. ЛОГІН ФАРМАЦЕВТА ТА УСПІШНЕ ДОДАВАННЯ РЕЦЕПТУРНОГО ПРЕПАРАТУ (очікуємо 201)"
PH="$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"pharmacist@pharmacy.local","password":"Pharm123!"}' | token_from)"
curl -s -i -X POST "$BASE/medicines" -H "Authorization: Bearer $PH" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Цефтриаксон 1 г","price":210.5,"stock":25,"requiresPrescription":true}'

section "7. ОНОВЛЕННЯ СЕСІЇ ЧЕРЕЗ REFRESH TOKEN (COOKIE) - РОТАЦІЯ"
echo "> POST /auth/refresh"
curl -s -i -b "$JAR" -c "$JAR" -X POST "$BASE/auth/refresh"

section "8. ПОВТОРНЕ ВИКОРИСТАННЯ СТАРОГО REFRESH ТОКЕНА (очікуємо 401)"
curl -s -i -b "$OLD_JAR" -X POST "$BASE/auth/refresh"

section "9. ВИХІД ТА ПЕРЕВІРКА, ЩО REFRESH БІЛЬШЕ НЕ ПРАЦЮЄ"
# Після кроку 8 сесію вже відкликано, тому заходимо знову
LOGIN2="$(curl -s -i -c "$JAR" -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
ACCESS2="$(echo "$LOGIN2" | token_from)"
cp "$JAR" "$OLD_JAR"
echo "> POST /auth/logout"
curl -s -i -b "$JAR" -c "$JAR" -X POST "$BASE/auth/logout" -H "Authorization: Bearer $ACCESS2"
printf '\n\n> POST /auth/refresh (cookie, отримана до виходу)\n'
curl -s -i -b "$OLD_JAR" -X POST "$BASE/auth/refresh"
echo
rm -f "$JAR" "$OLD_JAR"
