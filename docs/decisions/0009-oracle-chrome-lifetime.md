# 0009 The oracle's Chrome lives for one command

Date: 2026-12-10 · Status: accepted

```
signed-in cmux tab → oracle-headless → command with ORACLE_SURFACE=cdp:<port>
                                      command ends → Chrome and profile removed
```

This supersedes the launcher and profile lifetime in [0006](0006-oracle-in-headless-chrome.md).

```sh
CDP_PORT=9350 node scripts/oracle-headless.mjs --from surface:N -- "$SHELL"
```

Use your lane's port and the owner's signed-in tab for `surface:N`. The launcher copies the login into Chrome and gives the shell `ORACLE_SURFACE`. Put a single oracle command after `--` to run it outside an interactive shell. The old `eval "$(… oracle-headless.mjs)"` invocation now exits with a usage error.

The launcher stores Chrome's session in `/tmp/fluid-editor-chrome-owned-<port>`. It closes the Chrome it started and removes its profile when the command ends or the launcher receives SIGINT, SIGTERM or SIGHUP. Run `oracle-setup-check` inside that shell to check the profile. To open a fresh session, copy the login again.
