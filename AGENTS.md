# Dark Dance workspace care

- Check free space before builds. Use the existing installation and cached browser binaries when possible. Keep only the current generated web bundle, package ZIP and mobile test builds locally.
- Use `npm run clean:preview` to inspect the capture policy. Run builds through npm so the prebuild storage check runs. Generated captures belong in `test-results/`. Keep deliberate showcase images in `previews/`.
- Use temporary directories for isolated test worlds, SDK scratch files, extraction, keys and release staging. Remove only the temporary files created by your task on completion or failure.
- Keep generated outputs out of Git. Do not prune saved worlds, player accounts, browser profiles, keys, Git history, published releases or other projects during build cleanup.
