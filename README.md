# ngxhist

Bucket nginx status codes per minute from an access log.

```sh
node --experimental-strip-types src/cli.ts access.log
```

Flags: `--by minute|status`, `--top N`, `--json`. Reads stdin when the file is `-`.
