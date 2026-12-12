#!/usr/bin/env node
// Hook PreToolUse de los agentes: bloquea Edit/Write fuera de las carpetas del agente.
// Uso: node guard-scope.mjs <Agente> <carpeta> [carpeta...]   (carpetas relativas a la raíz del repo)
import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'

const [agent, ...allowed] = process.argv.slice(2)
const input = JSON.parse(readFileSync(0, 'utf8'))
const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path
if (!file) process.exit(0)

const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd
const rel = relative(root, resolve(input.cwd ?? root, file))
const ok = allowed.some((dir) => rel === dir || rel.startsWith(dir + '/'))

if (!ok) {
  // exit 2 = bloquear; stderr le llega al agente como motivo.
  console.error(
    `${agent} no puede modificar "${rel}": solo trabaja en ${allowed.join(', ')}. ` +
      'Pide el cambio al agente dueño de esa carpeta con una SOLICITUD.'
  )
  process.exit(2)
}
