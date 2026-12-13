# octo-run-opencode 🐙

<p align="center">
  <strong>Run your octo-com runbooks straight from OpenCode — one slash command, zero copy-paste.</strong><br>
  <em>Your reusable prompts and agent runbooks live in Git via <a href="https://github.com/octopus-harness/octo-com">octo-com</a>; this plugin makes them one keystroke away inside any OpenCode session.</em>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/octo-run-opencode"><img src="https://img.shields.io/npm/v/octo-run-opencode?style=flat-square&logo=npm&label=npm" alt="npm version"></a>
  <a href="https://opencode.ai"><img src="https://img.shields.io/badge/OpenCode-V2-000000?style=flat-square" alt="OpenCode V2"></a>
  <a href="https://github.com/octopus-harness/octopus"><img src="https://img.shields.io/badge/Part_Of-Octopus_Harness-d946ef?style=flat-square" alt="Octopus Harness"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT"></a>
</p>

---

## Why

Prompt management bloat isn't just a terminal problem — it hits your AI editor too. Copy-pasting runbooks between your prompt library and OpenCode sessions means duplicated prompts, drift, and zero version history.

**`octo-run-opencode` closes the loop.** With [octo-com](https://github.com/octopus-harness/octo-com)'s sub-millisecond `com get`, your Git-managed `$$command` runbooks become a native part of OpenCode:

- **Single source of truth** — prompts stay in Git (`commands/*.md`), reviewed via `git log` and pull requests, never duplicated into editor configs.
- **Zero setup overhead** — one plugin, one command, no API keys, no cloud registry, no vector database.
- **Instant injection** — `com` cold-starts in under 1ms, so `/run` adds no perceptible latency to your session.

## Quickstart

### Install

Install globally with the OpenCode CLI — pick **one** channel per machine (installing both would load the plugin twice):

```sh
# npm (checks for updates every 24h)
opencode plugin add octo-run-opencode@latest

# GitHub (tracks the main branch)
opencode plugin add 'github:octopus-harness/octo-run-opencode#main'
```

No additional setup required — [`com`](https://github.com/octopus-harness/octo-com) just needs to be on your `PATH`.

### Use

```
/run help
/run help --details
/run astronomer_find "alpha centauri"
```

That's it. `/run <args>` fetches the command definition via `com get <args>` and submits it to the LLM in your current session.

## How it works

1. You type `/run <args>` in OpenCode
2. The plugin runs `com get <args>` under the hood
3. The output (the command definition text) is sent as a prompt to the LLM
4. The LLM processes and executes the command

### Error handling

If `com get` fails (e.g., unknown command), the error message is displayed directly without involving the LLM.

## Under the hood

A single-file plugin (~30 lines of TypeScript) built on the official [`@opencode/plugin`](https://www.npmjs.com/package/@opencode/plugin) API:

- **`ctx.command.transform`** — registers the `run` command in OpenCode's command registry
- **`execSync('com get ...')`** — runs the octo-com CLI synchronously, capturing stdout
- **`ctx.session.prompt()`** — submits the captured output as a user message to the current session
- **Error throwing** — uncaught errors are displayed to the user rather than submitted to the LLM

<details>
<summary><b>index.ts</b> — the full source</summary>

```ts
import { Plugin } from "@opencode/plugin"
import { execSync } from "child_process"

export default Plugin.define({
  id: "octo-run",
  async setup(ctx) {
    await ctx.command.transform((editor) => {
      editor.add({
        name: "run",
        description: "Fetch a com command definition and submit it to the LLM",
        execute: async ({ sessionID, prompt, delivery }) => {
          try {
            const output = execSync(`com get ${prompt.text}`, {
              encoding: "utf-8",
            })
            await ctx.session.prompt({
              sessionID,
              text: output,
              delivery,
            })
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err)
            throw new Error(message)
          }
        },
      })
    })
  },
})
```

</details>

## Requirements

- [OpenCode](https://opencode.ai) (V2)
- [`com`](https://github.com/octopus-harness/octo-com) installed and on your `PATH`

## Ecosystem

| Project | What it is |
| :--- | :--- |
| [octo-com](https://github.com/octopus-harness/octo-com) | The zero-bloat runbook & reusable prompt engine (Rust CLI + Ratatui TUI studio) |
| [Octopus](https://github.com/octopus-harness/octopus) | The autonomous agent harness both projects originate from |
| **octo-run-opencode** | This plugin — brings octo-com runbooks into OpenCode via `/run` |

## License

Distributed under the [MIT License](LICENSE).