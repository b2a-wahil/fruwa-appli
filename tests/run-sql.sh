#!/bin/bash
# Recrée une base de test locale et y applique les fichiers Supabase dans l'ordre
set -e
D=$(cd "$(dirname "$0")/.." && pwd)
su postgres -c "dropdb --if-exists fruwa_test && createdb fruwa_test"
run(){ su postgres -c "psql -q -v ON_ERROR_STOP=1 -d fruwa_test -f '$1'" ; }
run "$D/tests/supabase-stub.sql"
for f in "$D"/supabase/[0-9]*.sql; do run "$f"; done
echo "Base de test prête"
