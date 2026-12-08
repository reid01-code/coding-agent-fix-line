# coding-agent-fix-line

One system-prompt sentence that fixes AI coding agents, written by a tiny deterministic program that writes the sentence to /output/entry.txt and prints it.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22 or later, standard library only. It writes the same bytes on every run.
