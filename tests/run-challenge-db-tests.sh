#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)

docker run --rm --pull=never --network none \
  -v "$root/supabase/20261214000000_challenge_engine_foundation.sql:/workspace/migration.sql:ro" \
  -v "$root/supabase/20261214010000_challenge_operations.sql:/workspace/operations.sql:ro" \
  -v "$root/tests/challenge-schema.test.sql:/workspace/schema-test.sql:ro" \
  -v "$root/tests/challenge-operations.test.sql:/workspace/operations-test.sql:ro" \
  -v "$root/tests/challenge-concurrency.test.sql:/workspace/concurrency-test.sql:ro" \
  postgres:latest bash -c '
    set -e
    install -d -o postgres -g postgres /tmp/challenge-db
    gosu postgres initdb -D /tmp/challenge-db --auth=trust >/dev/null
    gosu postgres pg_ctl -D /tmp/challenge-db -l /tmp/challenge-db.log -w start >/dev/null
    psql -U postgres -d postgres \
      -f /workspace/schema-test.sql \
      -f /workspace/operations-test.sql \
      -f /workspace/concurrency-test.sql
    gosu postgres pg_ctl -D /tmp/challenge-db -m fast -w stop >/dev/null
  '
