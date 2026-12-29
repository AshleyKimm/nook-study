// Browsers slow page timers to about once a minute in background tabs, which
// would make the chime late. Timers inside a worker keep their pace.
setInterval(() => postMessage(null), 250)
