/**
 * @file Hare grammar for tree-sitter
 * @author Amaan Qureshi <amaanq12@gmail.com>
 * @license MIT
 * @see {@link https://harelang.org|official website}
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  ASSIGNMENT: 0,
  LOGICAL_OR: 1,
  LOGICAL_XOR: 2,
  LOGICAL_AND: 3,
  EQUALITY: 4,
  COMPARE: 5,
  BITWISE_OR: 6,
  BITWISE_XOR: 7,
  BITWISE_AND: 8,
  SHIFT: 9,
  ADD: 10,
  MULTIPLY: 11,
  CAST: 12,
  UNARY: 13,
  POSTFIX: 14,
};

const BUILTIN_TYPES = [
  "i8",
  "i16",
  "i32",
  "i64",
  "u8",
  "u16",
  "u32",
  "u64",
  "int",
  "uint",
  "size",
  "uintptr",
  "f32",
  "f64",
  "rune",
  "str",
  "bool",
  "void",
  "never",
  "opaque",
  "valist",
  "done",
  "nomem",
];

module.exports = grammar({
  name: "hare",

  extras: ($) => [$.comment, $.annotation, /\s/],

  supertypes: ($) => [$.declaration, $.expression, $.literal, $.statement, $.type],

  word: ($) => $.identifier,

  conflicts: ($) => [
    [$.type, $._match_binding],
    [$._name, $.scoped_type_identifier],
    // `@symbol(...)` may precede a global or a function.
    [$.function_attribute, $.global_declaration],
    // `static f();` as a statement of its own, or as an expression statement.
    [$._static_expression, $.expression],
  ],

  rules: {
    module: ($) => seq(optional($.imports), optional($.declarations)),

    imports: ($) => repeat1($.use_statement),

    use_statement: ($) =>
      seq(
        "use",
        choice(seq($.identifier, "=", $._name, optional($._use_members)), seq($._name, optional($._use_members))),
        ";",
      ),

    _use_members: ($) =>
      seq(
        "::",
        choice(seq("{", commaSepTrailing1(choice($.identifier, seq($.identifier, "=", $.identifier))), "}"), "*"),
      ),

    _name: ($) => choice($.identifier, $.scoped_type_identifier),

    declarations: ($) => repeat1(choice(seq(optional("export"), $.declaration, ";"), $.static_operation)),

    declaration: ($) =>
      choice($.global_declaration, $.constant_declaration, $.type_declaration, $.function_declaration),

    global_declaration: ($) =>
      seq(
        repeat(choice("@threadlocal", $.declaration_attribute)),
        choice("const", "let"),
        commaSepTrailing1($.global_binding),
      ),

    global_binding: ($) =>
      seq(
        repeat(choice("@threadlocal", $.declaration_attribute)),
        $._name,
        choice(seq(":", $.type, optional(seq("=", $.expression))), seq("=", $.expression)),
      ),

    declaration_attribute: ($) => seq("@symbol", "(", choice($.string, $.concatenated_string), ")"),

    constant_declaration: ($) =>
      seq("def", commaSepTrailing1(seq($._name, optional(seq(":", $.type)), "=", $.expression))),

    type_declaration: ($) => seq("type", commaSepTrailing1(seq($._name, "=", $.type))),

    function_declaration: ($) =>
      seq(
        repeat($.function_attribute),
        "fn",
        field("name", $._name),
        $._parameters,
        field("returns", optional($.type)),
        optional(seq("=", field("body", $.expression))),
      ),

    _parameters: ($) => seq("(", optional(seq(commaSepTrailing1(choice($.parameter, "...")))), ")"),

    function_attribute: ($) => choice("@fini", "@init", "@test", "@noreturn", $.declaration_attribute),

    parameter: ($) =>
      prec.right(
        seq(choice(seq($.identifier, ":", $.type), $.type), optional("..."), optional(seq("=", $.expression))),
      ),

    type: ($) =>
      choice(
        $.identifier,
        $.scoped_type_identifier,
        $.builtin_type,
        $.pointer_type,
        $.const_type,
        $.error_type,
        $.array_type,
        $.enum_type,
        $.slice_type,
        $.struct_type,
        $.tuple_type,
        $.union_type,
        $.tagged_union_type,
        $.function_type,
        $.unwrapped_type,
      ),

    builtin_type: (_) => choice(...BUILTIN_TYPES),

    pointer_type: ($) => prec.right(seq(optional("nullable"), "*", $.type)),

    const_type: ($) => prec.right(seq("const", $.type)),

    error_type: ($) => prec.right(seq("!", $.type)),

    array_type: ($) => prec.right(seq("[", "]", $.type)),

    enum_type: ($) => seq("enum", optional(choice($.builtin_type, $._name)), "{", commaSepTrailing($.enum_field), "}"),

    slice_type: ($) => prec.right(seq("[", field("size", choice("_", "*", $.expression)), "]", $.type)),

    struct_type: ($) => seq("struct", optional("@packed"), "{", commaSepTrailing($.field), "}"),

    tuple_type: ($) => seq("(", commaSepTrailing1($.type), ")"),

    union_type: ($) => seq("union", "{", commaSepTrailing($.field), "}"),

    tagged_union_type: ($) => seq("(", $.type, repeat1(seq("|", $.type)), optional("|"), ")"),

    function_type: ($) =>
      prec.right(seq(optional($.function_attribute), "fn", $._parameters, field("returns", optional($.type)))),

    unwrapped_type: ($) => prec.right(seq("...", $.type)),

    enum_field: ($) => seq($.identifier, optional(seq("=", $.expression))),

    field: ($) =>
      seq(
        optional($.offset_specifier),
        choice(seq($.identifier, ":", $.type), $.struct_type, $.union_type, $.identifier, $.scoped_type_identifier),
      ),

    offset_specifier: ($) => seq("@offset", "(", $.expression, ")"),

    statement: ($) =>
      choice(
        $.break_statement,
        $.continue_statement,
        $.defer_statement,
        $.yield_statement,
        $.static_operation,
        $.let_declaration,
        $.const_declaration,
        $.definition_statement,
        $.expression_statement,
      ),

    expression_statement: ($) => seq($.expression, ";"),

    // `def` and `type` inside a block.
    definition_statement: ($) => seq(choice($.constant_declaration, $.type_declaration), ";"),

    block: ($) => seq(optional($.label), "{", repeat($.statement), "}"),

    if_statement: ($) =>
      prec.right(
        seq(
          "if",
          "(",
          field("condition", choice($.expression, $.let_expression)),
          ")",
          field("consequence", $.expression),
          optional($.else_statement),
        ),
      ),

    else_statement: ($) => prec.right(seq("else", field("alternative", $.expression))),

    for_statement: ($) =>
      prec.right(
        seq(
          "for",
          optional($.label),
          "(",
          choice(
            $.for_each_clause,
            seq(
              optional(seq($.let_expression, ";")),
              field("condition", $.expression),
              optional(seq(";", field("afterthought", $.expression))),
            ),
          ),
          ")",
          field("body", $.expression),
          optional($.else_statement),
        ),
      ),

    for_each_clause: ($) =>
      seq(
        choice("let", "const"),
        field("left", choice($.identifier, $.tuple_literal)),
        optional(seq(":", field("type", $.type))),
        field("operator", choice("..", "&..", "=>")),
        field("right", $.expression),
      ),

    label: ($) => seq(":", field("label", $.identifier)),

    break_statement: ($) => seq("break", optional($._jump_value), ";"),

    continue_statement: ($) => seq("continue", optional($.label), ";"),

    defer_statement: ($) => seq("defer", $.statement),

    return_statement: ($) => prec.right(PREC.ASSIGNMENT - 1, seq("return", optional($.expression))),

    yield_statement: ($) => seq("yield", optional($._jump_value), ";"),

    _jump_value: ($) =>
      prec.right(PREC.ASSIGNMENT - 1, choice(seq($.label, optional(seq(",", $.expression))), $.expression)),

    // `break`, `continue` and `yield` where an expression is expected, as in `if (done) break;`.
    _break_expression: ($) => prec.right(PREC.ASSIGNMENT - 1, seq("break", optional($._jump_value))),

    _continue_expression: ($) => prec.right(PREC.ASSIGNMENT - 1, seq("continue", optional($.label))),

    _yield_expression: ($) => prec.right(PREC.ASSIGNMENT - 1, seq("yield", optional($._jump_value))),

    static_operation: ($) => seq("static", $.expression, ";"),

    // `static append(..)!` and the like where an expression is expected.
    _static_expression: ($) => prec.dynamic(-1, seq("static", $.call_expression)),

    let_declaration: ($) =>
      seq(
        optional("static"),
        "let",
        commaSepTrailing1(
          seq(choice($.identifier, $.tuple_literal), optional(seq(":", $.type)), optional(seq("=", $.expression))),
        ),
        ";",
      ),

    const_declaration: ($) =>
      seq(
        optional("static"),
        "const",
        commaSepTrailing1(seq(choice($.identifier, $.tuple_literal), optional(seq(":", $.type)), "=", $.expression)),
        ";",
      ),

    expression: ($) =>
      choice(
        $.assignment_expression,
        $.update_expression,
        $.unary_expression,
        $.binary_expression,
        $.size_expression,
        $.align_expression,
        $.vaarg_expression,
        $.call_expression,
        $.error_assertion_expression,
        $.cast_expression,
        $.index_expression,
        $.range_expression,
        $.member_expression,
        $.try_expression,
        $.parenthesis_expression,
        $.if_statement,
        $.for_statement,
        $.return_statement,
        alias($._break_expression, $.break_statement),
        alias($._continue_expression, $.continue_statement),
        alias($._yield_expression, $.yield_statement),
        alias($._static_expression, $.static_operation),
        $.switch_expression,
        $.match_expression,
        $.block,
        $.identifier,
        $.scoped_type_identifier,
        $.literal,
      ),

    assignment_expression: ($) => prec.right(PREC.ASSIGNMENT, seq($.expression, "=", $.expression)),

    update_expression: ($) =>
      prec.right(
        PREC.ASSIGNMENT,
        seq(
          $.expression,
          choice("+=", "-=", "*=", "/=", "%=", "<<=", ">>=", "|=", "&=", "^=", "||=", "&&=", "^^="),
          $.expression,
        ),
      ),

    unary_expression: ($) =>
      choice(
        prec.right(
          PREC.UNARY,
          seq(field("operator", choice("+", "-", "~", "!", "*")), field("argument", $.expression)),
        ),
        prec.right(PREC.UNARY, seq(field("address", "&"), field("argument", $.expression))),
      ),

    binary_expression: ($) => {
      const table = [
        ["+", PREC.ADD],
        ["-", PREC.ADD],
        ["*", PREC.MULTIPLY],
        ["/", PREC.MULTIPLY],
        ["%", PREC.MULTIPLY],
        ["||", PREC.LOGICAL_OR],
        ["&&", PREC.LOGICAL_AND],
        ["^^", PREC.LOGICAL_XOR],
        ["|", PREC.BITWISE_OR],
        ["&", PREC.BITWISE_AND],
        ["^", PREC.BITWISE_XOR],
        ["==", PREC.EQUALITY],
        ["!=", PREC.EQUALITY],
        [">", PREC.COMPARE],
        [">=", PREC.COMPARE],
        ["<=", PREC.COMPARE],
        ["<", PREC.COMPARE],
        ["<<", PREC.SHIFT],
        [">>", PREC.SHIFT],
      ];

      return choice(
        ...table.map(([operator, precedence]) => {
          return prec.left(
            precedence,
            seq(
              field("left", $.expression),
              // @ts-ignore
              field("operator", operator),
              field("right", $.expression),
            ),
          );
        }),
      );
    },

    error_assertion_expression: ($) => prec(PREC.POSTFIX, seq($.expression, "!")),

    cast_expression: ($) =>
      prec.left(
        PREC.CAST,
        choice(
          field("type_cast", seq($.expression, ":", $.type)),
          field("as_cast", seq($.expression, "as", choice($.type, $.null))),
          field("is_cast", seq($.expression, "is", choice($.type, $.null))),
        ),
      ),

    size_expression: ($) => seq("size", "(", $.type, ")"),

    align_expression: ($) => seq("align", "(", $.type, ")"),

    vaarg_expression: ($) => seq("vaarg", "(", $.expression, ",", $.type, ")"),

    call_expression: ($) =>
      prec(
        PREC.POSTFIX,
        seq(field("callee", $.expression), "(", commaSepTrailing(choice($.expression, $.variadic_argument)), ")"),
      ),

    variadic_argument: ($) => seq($.expression, "..."),

    index_expression: ($) => prec(PREC.POSTFIX, seq($.expression, "[", $.expression, "]")),

    range_expression: ($) =>
      prec(PREC.POSTFIX, seq($.expression, "[", optional($.expression), "..", optional($.expression), "]")),

    member_expression: ($) => prec(PREC.POSTFIX, seq($.expression, ".", choice($.identifier, $.number))),

    try_expression: ($) => prec(PREC.POSTFIX, seq($.expression, "?")),

    parenthesis_expression: ($) => seq("(", $.expression, ")"),

    let_expression: ($) =>
      seq(
        choice("let", "const", "def"),
        commaSepTrailing1(
          seq(choice($.identifier, $.tuple_literal), optional(seq(":", $.type)), optional(seq("=", $.expression))),
        ),
      ),

    switch_expression: ($) => seq("switch", optional($.label), "(", $.expression, ")", "{", repeat($.case), "}"),

    match_expression: ($) =>
      seq("match", optional($.label), "(", $.expression, ")", "{", repeat(alias($._match_case, $.case)), "}"),

    case: ($) => seq("case", optional(commaSepTrailing1($.expression)), "=>", repeat1($.statement)),

    _match_case: ($) =>
      seq(
        "case",
        optional(choice(alias($._match_binding, $.let_expression), $.type, $.null)),
        "=>",
        repeat1($.statement),
      ),

    _match_binding: ($) => prec.dynamic(1, seq(choice("let", "const"), $.identifier, optional(seq(":", $.type)))),

    literal: ($) =>
      choice(
        $.array_literal,
        $.struct_literal,
        $.tuple_literal,
        $.number,
        $.float,
        $.string,
        $.raw_string,
        $.concatenated_string,
        $.rune,
        $.boolean,
        $.void,
        $.done,
        $.nomem,
        $.null,
        $.undefined,
      ),

    array_literal: ($) => seq("[", commaSepTrailing(seq($.expression, optional("..."))), "]"),

    struct_literal: ($) =>
      seq(
        choice("struct", $.identifier, $.scoped_type_identifier),
        "{",
        choice(
          seq(commaSep1($.field_assignment), optional(seq(",", optional("...")))),
          optional(seq(optional($.undefined), "...")),
        ),
        "}",
      ),

    field_assignment: ($) =>
      choice(seq($.identifier, "=", $.expression), seq($.identifier, ":", $.type, "=", $.expression), $.struct_literal),

    tuple_literal: ($) => seq("(", $.expression, ",", commaSepTrailing($.expression), ")"),

    number: ($) =>
      seq(
        token(
          choice(
            /0x[0-9a-fA-F]+(_[0-9a-fA-F]+)*/,
            /0o[0-7]+(_[0-7]+)*/,
            /0b[01]+(_[01]+)*/,
            /[0-9]+(_[0-9]+)*([eE]\+?[0-9]+)?/,
          ),
        ),
        optional(alias($._integer_suffix, $.integer_suffix)),
      ),

    _integer_suffix: (_) =>
      token.immediate(choice("i", "u", "z", "i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64")),

    float: (_) => {
      const decimal = /[0-9]+(_[0-9]+)*/;
      const hex = /[0-9a-fA-F]+(_[0-9a-fA-F]+)*/;
      const exponent = /[eE][+-]?[0-9]+/;
      const suffix = choice("f32", "f64");
      return token(
        choice(
          seq(decimal, ".", decimal, optional(exponent), optional(suffix)),
          seq(decimal, optional(exponent), suffix),
          seq(decimal, /[eE]-[0-9]+/),
          seq("0x", hex, optional(seq(".", hex)), /[pP][+-]?[0-9]+/, optional(suffix)),
        ),
      );
    },

    string: ($) => seq('"', repeat(choice($.string_content, $.escape_sequence)), token.immediate('"')),

    raw_string: ($) => seq("`", optional($.raw_string_content), token.immediate("`")),

    concatenated_string: ($) =>
      prec.right(seq(choice($.string, $.raw_string), repeat1(choice($.string, $.raw_string)))),

    string_content: (_) => token.immediate(prec(1, /[^"\\]+/)),

    raw_string_content: (_) => token.immediate(prec(1, /[^`]+/)),

    rune: ($) => seq("'", choice(token.immediate(prec(1, /[^'\\\n]/)), $.escape_sequence), token.immediate("'")),

    escape_sequence: (_) =>
      token.immediate(seq("\\", choice(/[^xuU\n]/, /x[0-9a-fA-F]{2}/, /u[0-9a-fA-F]{4}/, /U[0-9a-fA-F]{8}/))),

    boolean: (_) => choice("true", "false"),

    void: (_) => "void",

    done: (_) => "done",

    nomem: (_) => "nomem",

    null: (_) => "null",

    undefined: (_) => "@undefined",

    scoped_type_identifier: ($) =>
      seq(field("path", choice($.identifier, $.scoped_type_identifier)), "::", field("name", $.identifier)),

    identifier: (_) => /[a-zA-Z_][a-zA-Z0-9_]*/,

    comment: (_) => token(seq("//", /[^\n]*/)),

    // `#[name(..)]`, whose arguments are any tokens with balanced brackets.
    annotation: ($) => seq("#[", $._name, optional(seq("(", repeat($._annotation_token), ")")), "]"),

    _annotation_token: ($) =>
      choice(
        seq("(", repeat($._annotation_token), ")"),
        seq("[", repeat($._annotation_token), "]"),
        seq("{", repeat($._annotation_token), "}"),
        $.string,
        $.raw_string,
        $.rune,
        /[^()\[\]{}"'`\s\/]+/,
        "/",
      ),
  },
});

/**
 * One or more rules separated by commas.
 *
 * @param {RuleOrLiteral} rule
 *
 * @returns {SeqRule}
 */
function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)));
}

/**
 * One or more rules separated by commas, with an optional trailing comma.
 *
 * @param {RuleOrLiteral} rule
 *
 * @returns {SeqRule}
 */
function commaSepTrailing1(rule) {
  return seq(commaSep1(rule), optional(","));
}

/**
 * Zero or more rules separated by commas, with an optional trailing comma.
 *
 * @param {RuleOrLiteral} rule
 *
 * @returns {ChoiceRule}
 */
function commaSepTrailing(rule) {
  return optional(commaSepTrailing1(rule));
}
