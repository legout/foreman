# Codemode

- Batch independent tool calls in one `codemode` script (`Promise.allSettled`) from three calls, or whenever their order does not matter.
- Filter, join or aggregate large outputs inside the script; return only what the task needs, not raw dumps.
- Chain calls whose arguments depend on an earlier result inside one script.
- Direct calls stay for a single read or edit, for `ask_user_question`, and where the user should see each step.
