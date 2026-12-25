((comment) @injection.content
  (#set! injection.language "comment"))

((call_expression
  callee: (_) @_function
  .
  "("
  .
  (string
    (string_content) @injection.content)
  .
  ")")
  (#any-of? @_function "regex::compile")
  (#set! injection.language "regex"))
