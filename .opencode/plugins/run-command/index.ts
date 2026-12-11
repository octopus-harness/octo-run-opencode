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
