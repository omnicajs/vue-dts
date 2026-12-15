import ts from 'typescript'

function identifiers(node: ts.Node): Set<string> {
  const names = new Set<string>()
  function collect(child: ts.Node) {
    if (ts.isIdentifier(child)) names.add(child.text)
    ts.forEachChild(child, collect)
  }
  collect(node)
  return names
}

function reference(node: ts.TypeNode) {
  if (ts.isTypeReferenceNode(node)) return node.typeName
  if (ts.isImportTypeNode(node)) return node.qualifier
}

function typeName(node: ts.TypeNode) {
  const ref = reference(node)
  return ref && (ts.isIdentifier(ref) ? ref.text : ref.right.text)
}

/**
 * Read the compiler's default export, following local typeof indirections.
 * Only transform Vue component constructors. A generic SFC's call signature
 * must keep its own type parameters and inference relationships.
 */
export function componentDeclaration(source: string, name: string): string {
  const file = ts.createSourceFile(name + '.vue.d.ts', source, ts.ScriptTarget.Latest, true)
  const variables = new Map<string, ts.TypeNode>()
  const publicNames = new Set<string>()
  const constructors = new Set<string>()
  let target: string | undefined
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)
        && statement.moduleSpecifier.text === 'vue') {
      const imports = statement.importClause?.namedBindings
      if (imports && ts.isNamedImports(imports)) {
        for (const spec of imports.elements) {
          if ((spec.propertyName ?? spec.name).text === 'DefineComponent') constructors.add(spec.name.text)
        }
      }
    }
    if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      for (const spec of statement.exportClause.elements) publicNames.add(spec.name.text)
    }
    if ((ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isClassDeclaration(statement))
        && statement.name && statement.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      publicNames.add(statement.name.text)
    }
    if (ts.isExportAssignment(statement) && ts.isIdentifier(statement.expression)) {
      target = statement.expression.text
    }
    if (!ts.isVariableStatement(statement)) continue
    for (const item of statement.declarationList.declarations) {
      if (ts.isIdentifier(item.name) && item.type) variables.set(item.name.text, item.type)
    }
  }
  if (!target) return source
  let node = variables.get(target)
  const seen = new Set<ts.Node>()
  let slots: ts.TypeNode | undefined
  while (node && !seen.has(node)) {
    seen.add(node)
    if (ts.isTypeQueryNode(node)) {
      node = variables.get(node.exprName.getText(file))
    } else if (ts.isTypeReferenceNode(node) && typeName(node) === '__VLS_WithSlots') {
      slots = node.typeArguments?.[1]
      node = node.typeArguments?.[0]
    } else {
      break
    }
  }
  if (!node) return source
  if (ts.isImportTypeNode(node)) {
    if (!ts.isLiteralTypeNode(node.argument) || !ts.isStringLiteral(node.argument.literal)
        || node.argument.literal.text !== 'vue' || typeName(node) !== 'DefineComponent') return source
  } else if (!ts.isTypeReferenceNode(node) || !constructors.has(node.typeName.getText(file))) {
    return source
  }

  const args = node.typeArguments
  if (!args || args.length < 8) return source
  const prefix = name.replace(/[^A-Za-z0-9_$]/g, '_').replace(/^([0-9])/, '_$1')
  // A component often imports a type named after itself. Keep that binding
  // local and export the generated contract under a separate alias.
  const used = identifiers(file)
  const aliases: string[] = []
  function local(suffix: string) {
    const exported = prefix + suffix
    let id = exported
    while (used.has(id)) id = '_' + id
    if (!publicNames.has(exported)) aliases.push(id === exported ? id : id + ' as ' + exported)
    return id
  }
  const props = local('Props')
  const exposed = local('Exposed')
  const emits = local('Emits')
  const slotMap = local('Slots')

  // Keep Vue's actual props/defaults and event overloads. Local components,
  // directives and template refs belong to the implementation (Vue 3.5).
  const params = args.map((arg, index) => {
    if ([13, 14, 18].includes(index)) return '{}'
    if (index === 1) return exposed
    if (index === 7) return emits
    return arg.getText(file)
  })
  const base = source.slice(node.getStart(file), args.pos) + params.join(', ') + '>'
  const publicTypes = [
    `type ${exposed} = ${args[1]!.getText(file)};`,
    `type ${emits} = ${args[7]!.getText(file)};`,
    `type ${slotMap} = ${slots?.getText(file) ?? '{}'};`,
    `declare const ${target}: ${base}` + (slots ? ` & { new(): { $slots: ${slotMap} } }` : '') + ';',
    `type ${props} = InstanceType<typeof ${target}>['$props'];`,
    `export type { ${aliases.join(', ')} };`,
    `export default ${target};`,
  ].join('\n')

  // One var statement can hold both a private child instance and public
  // slot bindings. Keep the individual declarations reached by the API.
  const helpers = new Map<string, string>()
  const retained: string[] = []
  for (const st of file.statements) {
    if (ts.isExportAssignment(st)) continue
    if (ts.isVariableStatement(st) && !st.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      for (const decl of st.declarationList.declarations) {
        const id = decl.name.getText(file)
        if (id !== target) helpers.set(id, 'declare const ' + decl.getText(file) + ';')
      }
    } else if ((ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isFunctionDeclaration(st))
        && st.name?.text.startsWith('__VLS_')) {
      const id = st.name.text
      helpers.set(id, (helpers.get(id) ?? '') + st.getFullText(file))
    } else {
      retained.push(st.getFullText(file))
    }
  }

  const output = [...retained, publicTypes]
  for (const text of output) {
    const part = ts.createSourceFile('public.d.ts', text, ts.ScriptTarget.Latest)
    for (const id of identifiers(part)) {
      const dependency = helpers.get(id)
      if (dependency) {
        helpers.delete(id)
        output.push(dependency)
      }
    }
  }
  return output.join('\n') + '\n'
}
