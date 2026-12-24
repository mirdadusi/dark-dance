# Velthrain workspace care

## Zero additional cost

- The project has a zero additional cost policy. Use existing local tools and hardware. Do not incur charges, enable paid features, start trials that can bill later, or raise quotas or budgets. If cost is uncertain, use the local path and record the coverage gap.
- Keep GitHub Actions on standard `ubuntu-latest` runners in a verified public repository only. Preserve the job guards and manual endurance trigger. Never upload build artifacts or enable persistent CI caches. Check that the job actually ran before claiming coverage.
- For existing hosted services, verify that the planned work fits the included compute, traffic and storage with no incremental charge. Never buy additional capacity. See the [development policy](vault/workflow.md#zero-additional-cost).

## Disk space

- Check free space before builds. Use the existing installation and cached browser binaries when possible. Keep only the current generated web bundle, package ZIP and mobile test builds locally.
- Use `npm run clean:preview` to inspect the capture policy. Run builds through npm so the prebuild storage check runs. Generated captures belong in `test-results/`. Keep deliberate showcase images in `previews/`.
- Use temporary directories for isolated test worlds, SDK scratch files, extraction, keys and release staging. Remove only the temporary files created by your task on completion or failure.
- Keep generated outputs out of Git. Do not prune saved worlds, player accounts, browser profiles, keys, Git history, published releases or other projects during build cleanup.

## Keep Vaultbench current

- For every player-visible change, update the relevant Velthrain Vaultbench requirement and its linked design section in the same change. This includes balance, progression, saves, world rules, presentation, camera, controls, sound and performance. A release note or tester log alone is insufficient.
- Follow [the development workflow](vault/workflow.md). Specify the outcome and exception, run the failing example, implement it and record the evidence and limitations. Update affected guides, project links and player instructions. Keep private reports out of Git.
- Before completing the change, review the source map after `npm run guide:write`, then run `npm run guide:check`, `npm run check:vault`, `npm run test:bdd` and the relevant runtime checks.
