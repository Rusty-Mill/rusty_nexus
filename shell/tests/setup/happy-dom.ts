// Test-suite-wide DOM shim. Registered globally so any `node --test`
// run that imports this file gets `window`, `document`, and friends as
// real globals before user test files load.
//
// We use happy-dom (not jsdom) for install/startup cost — see
// `src/plugins/nexus/editor/cm/livePreview.runtime.test.ts` for the
// motivating CM6 mount-time check.

import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (!(globalThis as { __nexusHappyDomRegistered?: boolean }).__nexusHappyDomRegistered) {
  GlobalRegistrator.register()
  ;(globalThis as { __nexusHappyDomRegistered?: boolean }).__nexusHappyDomRegistered = true
}

// happy-dom's `Node.prototype.nodeName` getter returns "" and each subclass
// (Element, Text, ...) overrides it, whereas browsers expose one polymorphic
// getter. DOMPurify >= 3.4 captures the `Node.prototype` getter up front and
// would read "" for every element, stripping all top-level tags and skipping
// attribute checks. Make the base getter dispatch to the nearest subclass
// getter so DOMPurify sees real node names. Must run before DOMPurify loads.
{
  const nodeProto = Node.prototype
  const base = Object.getOwnPropertyDescriptor(nodeProto, 'nodeName')
  if (base?.get) {
    const baseGet = base.get
    Object.defineProperty(nodeProto, 'nodeName', {
      ...base,
      get(this: Node): string {
        for (let o = Object.getPrototypeOf(this); o && o !== nodeProto; o = Object.getPrototypeOf(o)) {
          const own = Object.getOwnPropertyDescriptor(o, 'nodeName')
          if (own?.get) return own.get.call(this)
        }
        return baseGet.call(this)
      },
    })
  }
}
