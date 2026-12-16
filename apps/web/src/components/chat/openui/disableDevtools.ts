// @openuidev/react-lang mounts its inspector widget over the page in development unless this
// flag is already set. Import this module before it.
(globalThis as Record<symbol, unknown>)[Symbol.for("openui.devtools.autoMount")] = true;

export {};
