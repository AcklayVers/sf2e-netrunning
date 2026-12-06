# Publishing instructions

This is the canonical source for `sf2e-netrunning`. The user authorized a public GitHub repository and the release workflow used by their other Foundry modules. Publish completed module updates to https://github.com/AcklayVers/sf2e-netrunning. Run Git commands in this directory.

1. Check the working tree and fetch `origin/main` before editing. Preserve unrelated edits and use ordinary pushes.
2. Preserve module IDs, compendium UUIDs, asset paths and gameplay data unless the request changes them. Keep numbered LevelDB logs. Exclude transient LOCK, LOG and LOG.old files, developer-local data and world data.
3. For an update to a published version, run `python tools/set-version.py NEXT_VERSION` and record the change in CHANGELOG.md.
4. Run `node --test tests/*.test.mjs` and `python -m unittest discover -s tools -p test_release.py`. Stage the intended files and validate the package with `python tools/release.py --repository AcklayVers/sf2e-netrunning --output dist`.
5. Commit and push `main`. Check GitHub Actions and verify the public manifest, ZIP and checksum. Publish each tag only once.

See [GITHUB_PUBLISHING.md](GITHUB_PUBLISHING.md). The GitHub CLI on the user's computer is at `C:/Users/AcklayVers/AppData/Local/CodexTools/github-cli/bin/gh.exe` and uses the OS keyring.
