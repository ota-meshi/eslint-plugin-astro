import type { AST } from "astro-eslint-parser"
import { AST_NODE_TYPES } from "@typescript-eslint/types"
import { createRule } from "../utils/index.ts"
import { getAttributeName } from "../utils/ast-utils.ts"
import type { RuleModule } from "../types.ts"

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- Avoid isolatedDeclarations error
export default createRule("no-set-text-directive", {
  meta: {
    docs: {
      description: "disallow use of `set:text`",
      category: "Best Practices",
      recommended: false,
    },
    schema: [],
    messages: {
      disallow: "Don't use `set:text`.",
    },
    type: "suggestion",
    fixable: "code",
  },
  create(context) {
    const sourceCode = context.sourceCode
    if (!sourceCode.parserServices?.isAstro) {
      return {}
    }

    /** Verify */
    function verifyName(
      attr: AST.JSXAttribute | AST.AstroTemplateLiteralAttribute,
    ) {
      if (getAttributeName(attr) !== "set:text") {
        return
      }
      context.report({
        node: attr.name,
        messageId: "disallow",
        *fix(fixer) {
          const element = attr.parent!.parent!
          if (!attr.value || !element || element.type !== "JSXElement") {
            return
          }
          if (
            element.children.some(
              (child) => child.type !== "JSXText" || child.value.trim(),
            )
          ) {
            return
          }

          let valueText = sourceCode.getText(attr.value)
          if (attr.type === "AstroTemplateLiteralAttribute") {
            valueText = `{${valueText}}`
          } else if (attr.value.type === AST_NODE_TYPES.Literal) {
            valueText = `{${JSON.stringify(attr.value.value)}}`
          }
          if (element.openingElement.selfClosing) {
            if (
              sourceCode.text.slice(
                element.openingElement.range[1] - 2,
                element.openingElement.range[1],
              ) !== "/>"
            ) {
              return
            }
            yield fixer.remove(attr)
            yield fixer.removeRange([
              element.openingElement.range[1] - 2,
              element.openingElement.range[1] - 1,
            ])
            yield fixer.insertTextAfter(
              element.openingElement,
              `${valueText}</${sourceCode.getText(
                element.openingElement.name,
              )}>`,
            )
          } else {
            yield fixer.remove(attr)
            yield* element.children.map((child) => fixer.remove(child))
            yield fixer.insertTextAfter(element.openingElement, valueText)
          }
        },
      })
    }

    return {
      JSXAttribute: verifyName,
      AstroTemplateLiteralAttribute: verifyName,
    }
  },
}) as RuleModule
