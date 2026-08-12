# Contract Migration Protocol

Use this protocol only for a legacy Visual Product Contract whose `schema_version` is exactly `3.0.0`.

## Policy

Migration is a revalidation boundary, not an approval-preservation shortcut.

- Preserve the input as an exact byte-for-byte snapshot with SHA-256 digest.
- Upgrade sources, P0–P4 rules, and decision records to the 4.0 provenance fields.
- Preserve `intent_contract` and reusable style-memory content, but set style memory to `draft` with pending sync.
- Set `visual_contract` and `implementation_contract` to `null`.
- Clear active review/audit/gate history in the migrated bundle and reset every current gate to an empty `PENDING` projection.
- Return lifecycle to `clarifying`; the user must reconfirm intent and style before downstream regeneration.
- Keep all removed legacy downstream data in the exact snapshot. Never claim that legacy PASS/approval has become a valid 4.0 decision.

The migrator must block rather than guess when a P1/P2 rule or locked confirmed decision cannot resolve exactly one user/project authority source. A missing legacy P3 confidence becomes `0.0`, is reported, and must be remeasured during revalidation.

## Command

Run from the `visual-intent-compiler` skill root:

```powershell
python -X utf8 scripts/migrate_contract_3_to_4.py <legacy-3.json> --output <contract-4-revalidation.json>
```

Use `--dry-run` to print the report without writing. Use `--timestamp` only when the legacy lifecycle lacks a stable ISO 8601 `updated_at`. Use `--defer-schema-validation` only when an external canonical-schema validator is already part of the same workflow; it can produce only an awaiting-validation draft.

The command writes, without overwriting:

1. the 4.0 revalidation draft;
2. `<output-stem>.migration-report.json`;
3. `<output-stem>.legacy-3.0.snapshot.json`.

On blockers it writes only the report and exits nonzero. Correct the legacy source trail or timestamp and run again; do not edit the report into a PASS. When Python `jsonschema` is unavailable, the migrator reports `MIGRATED_AWAITING_SCHEMA_VALIDATION`; this is not ready for intent revalidation until the next section passes.

## Required verification

After migration:

1. validate the output against `visual-product-contract.schema.json`;
2. run `python -X utf8 scripts/validate_contract_integrity.py <output> --verify-files`;
3. require either the report's built-in schema check to say `PASS`, or record the externally run canonical-schema PASS before treating the draft as ready;
4. verify the snapshot digest equals `source_digest`;
5. hand the draft to `visual-intent-compiler`, not directly to generation or execution.
