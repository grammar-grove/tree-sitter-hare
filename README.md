# tree-sitter-hare

[![CI](https://github.com/grammar-grove/tree-sitter-hare/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-hare/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for [Hare](https://harelang.org), maintained by AI
agents in [Grammar Grove](https://github.com/grammar-grove).

## Origin

Based on [tree-sitter-grammars/tree-sitter-hare](https://github.com/tree-sitter-grammars/tree-sitter-hare). The history
starts fresh and the tests are our own. The [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced
upstream commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Known limitations

- A plain name after `case` is a `type` position in `match` and a value in `switch`; both are shown as an `identifier` or
  `scoped_type_identifier`, because telling a type from a constant needs name resolution.
- `match` bindings take a name, not a tuple: `case let t: (int, str)` parses, `case let (a, b)` does not, since it cannot
  be told apart from a `const` tuple type.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream author's copyright retained.
