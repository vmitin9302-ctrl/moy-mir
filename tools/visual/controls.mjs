// Static complement to the per-role browser passes. Counts JSX declarations,
// not a claim that every runtime option and hardware dialog was activated.
import { parseSync } from 'vite'
import { globSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const count = { components: 0, buttons: 0, click: 0, submit: 0, spread: 0, links: 0 }
const broken = [],
  indirect = []
for (const path of globSync(['apps/web/*.tsx', 'packages/**/*.tsx'], {
  exclude: ['**/node_modules/**', '**/*.test.tsx'],
})) {
  const source = readFileSync(path, 'utf8')
  const tree = parseSync(path, source)
  assert.equal(tree.errors.length, 0, path)
  count.components++
  function visit(node, submit = false) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'JSXElement') {
      const { name, attributes, start } = node.openingElement
      const label = () => [path, source.slice(0, start).split('\n').length].join(':')
      const attrs = Object.fromEntries(
        attributes.filter((p) => p.name).map((p) => [p.name.name, p.value ?? true]),
      )
      const spread = attributes.some((p) => p.type === 'JSXSpreadAttribute')
      if (name.name === 'form') submit = !!attrs.onSubmit || attrs.method?.value === 'dialog'
      if (name.name === 'a') {
        count.links++
        if (!attrs.href || ['', '#'].includes(attrs.href.value)) broken.push(label() + ' link')
      }
      if (name.name === 'button') {
        count.buttons++
        if (attrs.onClick) {
          count.click++
          const v = attrs.onClick.expression
          if (
            v?.type === 'ArrowFunctionExpression' &&
            v.body.type === 'BlockStatement' &&
            v.body.body.length === 0
          )
            broken.push(label() + ' empty handler')
        } else if ((submit || attrs.form) && (!attrs.type || attrs.type.value === 'submit'))
          count.submit++
        else if (spread) {
          count.spread++
          indirect.push(label())
        } else broken.push(label() + ' action')
        if (
          !attrs['aria-label'] &&
          !attrs['aria-labelledby'] &&
          !attrs.title &&
          !spread &&
          !node.children.some(
            (c) =>
              c.type === 'JSXExpressionContainer' ||
              (c.type === 'JSXText' && c.value.trim()) ||
              (c.type === 'JSXElement' &&
                ['span', 'strong', 'p', 'div', 'img', 'b', 'small', 'label'].includes(
                  c.openingElement.name.name,
                )),
          )
        )
          broken.push(label() + ' label')
      }
    }
    for (const field of Object.values(node)) visit(field, submit)
  }
  visit(tree.program)
}
console.log(count, 'Spread attributes', indirect)
assert.deepEqual(broken, [])
