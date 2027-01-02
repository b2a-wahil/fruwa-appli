#!/bin/bash
# Lance tous les tests de sécurité de la base sur une base locale neuve
cd "$(dirname "$0")" && ./run-sql.sh >/dev/null 2>&1 && su postgres -c "psql -q -t -A -d fruwa_test -f '$(pwd)/securite-tests.sql' -f '$(pwd)/suppression-tests.sql' -f '$(pwd)/code-tests.sql' -f '$(pwd)/livraison-tests.sql' -f '$(pwd)/ouverture-tests.sql'" 2>&1 | grep -v '^$' | sed 's/^psql:[^:]*:[0-9]*: //; s/^WARNING:  //'
