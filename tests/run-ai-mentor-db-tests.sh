#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)

docker run --rm --pull=never --network none \
  -v "$root/supabase/20261215000000_ai_mentor_foundation.sql:/workspace/migration.sql:ro" \
  -v "$root/supabase/20261215010000_ai_mentor_generation.sql:/workspace/generation.sql:ro" \
  -v "$root/tests/ai-mentor-foundation.test.sql:/workspace/test.sql:ro" \
  -v "$root/tests/ai-mentor-generation.test.sql:/workspace/generation-test.sql:ro" \
  -v "$root/supabase/20261216000000_ai_mentor_memory.sql:/workspace/memory.sql:ro" \
  -v "$root/tests/ai-mentor-memory.test.sql:/workspace/memory-test.sql:ro" \
  postgres:latest bash -c '
    set -e
    install -d -o postgres -g postgres /tmp/mentor-db
    gosu postgres initdb -D /tmp/mentor-db --auth=trust >/dev/null
    gosu postgres pg_ctl -D /tmp/mentor-db -l /tmp/mentor-db.log -w start >/dev/null
    psql -U postgres -d postgres -f /workspace/test.sql -f /workspace/generation.sql -f /workspace/generation-test.sql -f /workspace/memory-test.sql
    gosu postgres pg_ctl -D /tmp/mentor-db -m fast -w stop >/dev/null
  '
