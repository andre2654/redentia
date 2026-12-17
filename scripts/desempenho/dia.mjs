const D = Date
globalThis.Date = class extends D {
  constructor(...args) {
    super(...(args.length ? args : [D.parse('2026-12-17T14:30:00.000Z')]))
  }
  static now() {
    return D.parse('2026-12-17T14:30:00.000Z')
  }
}
