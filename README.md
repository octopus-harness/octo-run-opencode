# octo-run-opencode

A local OpenCode plugin that adds a `/run` slash command.

## What it does

`/run` fetches a command definition from [octo-com](https://github.com/octopus-ai/octo-com) and submits it directly to the LLM in the current session.

```
/run help
/run help --details
/run astronomer_find "climate change"
```

## How it works

1. You type `/run <args>` in OpenCode
2. The plugin runs `com get <args>` under the hood
3. The output (the command definition text) is sent as a prompt to the LLM
4. The LLM processes and executes the command

### Error handling

If `com get` fails (e.g., unknown command), the error message is displayed directly without involving the LLM.

## Installation

The plugin loads automatically in this project via `opencode.jsonc`:

```jsonc
{
  "plugins": ["./.opencode/plugins/run-command"]
}
```

No additional setup required — `com` is expected to be on your `PATH`.

## Source structure

```
.opencode/plugins/run-command/
├── index.ts           # Plugin registration and command executor
└── package.json       # Plugin metadata (depends on @opencode/plugin)
```

### index.ts

```ts
import { Plugin } from "@opencode/plugin"
import { execSync } from "child_process"

export default Plugin.define({
  id: "run-command",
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

The key pieces:

- **`ctx.command.transform`** — registers the `run` command in OpenCode's command registry
- **`execSync('com get ...')`** — runs the octo-com CLI synchronously, capturing stdout
- **`ctx.session.prompt()`** — submits the captured output as a user message to the current session
- **Error throwing** — uncaught errors are displayed to the user rather than submitted to the LLM

## Requirements

- OpenCode (V2) running in this project directory
- `com` installed and on your `PATH`
