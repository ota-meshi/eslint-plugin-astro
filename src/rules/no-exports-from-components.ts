import type { TSESTree } from "@typescript-eslint/types"
import { createRule } from "../utils/index.ts"
import type { RuleModule } from "../types.ts"

const ALLOWED_EXPORTS = new Set(["getStaticPaths", "partial", "prerender"])

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- Avoid isolatedDeclarations error
export default createRule("no-exports-from-components", {
  meta: {
    docs: {
      description: "disallow value export",
      category: "Possible Errors",
      recommended: true,
    },
    schema: [
      {
        type: "object",
        properties: {
          allowExportNames: {
            type: "array",
            items: { type: "string" },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      disallowExport: "Exporting values from components is not allowed.",
    },
    type: "problem",
  },
  create(context) {
    const sourceCode = context.sourceCode
    if (!sourceCode.parserServices?.isAstro) {
      return {}
    }

    const options = context.options[0] as
      { allowExportNames?: string[] } | undefined
    const customNames = new Set(options?.allowExportNames)
    const allowedNamedExports = new Set([...ALLOWED_EXPORTS, ...customNames])

    /**
     * Verify for export declarations
     */
    function verifyDeclaration(
      node:
        | TSESTree.ExportDefaultDeclaration["declaration"]
        | TSESTree.ExportNamedDeclaration["declaration"],
      allowedNames: ReadonlySet<string> = ALLOWED_EXPORTS,
    ) {
      if (!node) return
      if (node.type.startsWith("TS") && !node.type.endsWith("Expression")) {
        return
      }
      if (
        (node.type === "FunctionDeclaration" &&
          node.id &&
          allowedNames.has(node.id.name)) ||
        (node.type === "VariableDeclaration" &&
          node.declarations.every(
            (decl) =>
              decl.id.type === "Identifier" && allowedNames.has(decl.id.name),
          ))
      ) {
        // Allow specific named exports
        return
      }
      context.report({ node, messageId: "disallowExport" })
    }

    return {
      ExportAllDeclaration(node) {
        if (node.exportKind === "type") return
        context.report({ node, messageId: "disallowExport" })
      },
      ExportDefaultDeclaration(node) {
        if ((node.exportKind as "value" | "type") === "type") return
        verifyDeclaration(node.declaration)
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === "type") return
        const declaration = node.declaration
        if (
          customNames.size > 0 &&
          (declaration?.type === "ClassDeclaration" ||
            declaration?.type === "VariableDeclaration")
        ) {
          // Preserve the built-in exceptions when no configured name is exported.
          const variables = sourceCode.getDeclaredVariables(declaration)
          if (
            variables.some(({ name }) => customNames.has(name)) &&
            variables.every(({ name }) => allowedNamedExports.has(name))
          ) {
            return
          }
        }
        verifyDeclaration(declaration, allowedNamedExports)
        for (const spec of node.specifiers) {
          if (spec.exportKind === "type" || spec.exported.type !== "Identifier")
            continue
          if (
            spec.exported.name !== "default" &&
            allowedNamedExports.has(spec.exported.name)
          ) {
            // Allow specific named exports
            continue
          }
          context.report({ node: spec, messageId: "disallowExport" })
        }
      },
    }
  },
}) as RuleModule
