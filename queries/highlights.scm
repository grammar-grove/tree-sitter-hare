; Variables

(identifier) @variable

; Types

(type) @type

(scoped_type_identifier
  (identifier) . (identifier) @type)

(struct_literal
  . (identifier) @type)

(builtin_type) @type.builtin

; Constants

((identifier) @constant
  (#match? @constant "^[A-Z][A-Z0-9_]*$"))

; Includes

[
  "use"
] @include

(use_statement
  (scoped_type_identifier
    (identifier) @namespace))
(use_statement
  (identifier) @namespace
  .
  "::")
(use_statement
  . (identifier) @namespace .)

((scoped_type_identifier
  path: (_) @namespace)
  (#set! "priority" 105))

; Keywords

[
  "def"
  "enum"
  "export"
  "let"
  "struct"
  "type"
  "union"
] @keyword

"fn" @keyword.function

"vaarg" @function.builtin

[
  "size"
  "align"
] @function.builtin

[
  "defer"
  "yield"
  "return"
] @keyword.return

[
  "as"
  "is"
] @keyword.operator

; Typedefs

(type_declaration
  "type" (identifier) @type.definition . "=")

; Qualifiers

[
  "const"
  "static"
  "nullable"
] @type.qualifier

; Attributes

[
  "@fini"
  "@init"
  "@test"
  "@noreturn"
  "@packed"
  "@offset"
  "@symbol"
  "@threadlocal"
] @attribute

(annotation
  "#[" @attribute
  "]" @attribute)

(annotation
  (identifier) @attribute)

; Labels

((label) @label
  (#set! "priority" 105))

; Functions

(function_declaration
  name: (identifier) @function)

(function_declaration
  name: (scoped_type_identifier
    name: (identifier) @function))

(call_expression
  callee: (identifier) @function.call)

(call_expression
  callee: (scoped_type_identifier
    name: (identifier) @function.call))

((call_expression
  callee: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "abort" "alloc" "append" "assert" "delete" "free" "insert" "len" "offset" "vastart" "vaend"))

; Parameters

(parameter
  (identifier) @parameter
  .
  ":")

; Fields

((member_expression
  "." (_) @field)
  (#set! "priority" 105))

(field
  (identifier) @field
  .
  ":")

(field_assignment
  . (identifier) @field)

(enum_field
  . (identifier) @constant)

; Repeats

[
  "for"
  "continue"
] @repeat

; Conditionals

[
  "if"
  "else"
  "break"
  "switch"
  "match"
  "case"
] @conditional

; Operators

[
  "+"
  "-"
  "*"
  "/"
  "%"
  "||"
  "&&"
  "^^"
  "|"
  "&"
  "^"
  "=="
  "!="
  ">"
  ">="
  "<="
  "<"
  "<<"
  ">>"
  "~"
  "!"
  "+="
  "-="
  "*="
  "/="
  "%="
  "<<="
  ">>="
  "|="
  "&="
  "^="
  "||="
  "&&="
  "^^="
  "="
  "?"
  "&.."
] @operator

; Punctuation

[ "{" "}" ] @punctuation.bracket

[ "[" "]" ] @punctuation.bracket

[ "(" ")" ] @punctuation.bracket

[
  ".."
  "..."
  "_"
] @punctuation.special

(pointer_type "*" @punctuation.special)

(slice_type "*" @punctuation.special)

(error_type "!" @punctuation.special)

[
  ","
  "."
  ":"
  ";"
  "::"
  "=>"
] @punctuation.delimiter

; Literals

[
  (string)
  (raw_string)
] @string

(rune) @character

(escape_sequence) @string.escape

(number) @number

(float) @float

(boolean) @boolean

[
  (void)
  (done)
  (nomem)
  (null)
  (undefined)
] @constant.builtin

; Comments

(comment) @comment @spell

; Errors

(ERROR) @error
