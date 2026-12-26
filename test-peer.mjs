// Test-only transport for browser contexts in CI without usable WebRTC interfaces.
// Playwright routes PeerJS imports here only when SIMULATE_PEERS=1.
class Events {
  listeners = {};
  on(key, fn) {
    (this.listeners[key] ??= []).push(fn);
  }
  emit(key, value) {
    for (const fn of this.listeners[key] || []) fn(value);
  }
}
class Link extends Events {
  constructor(peer, remote, metadata) {
    super();
    this.peer = peer;
    this.remote = remote;
    this.metadata = metadata;
    peer.links.set(remote, this);
  }
  send(data) {
    this.peer.post(this.remote, "data", data);
  }
  close() {
    if (this.open) {
      this.open = false;
      this.peer.post(this.remote, "close");
      this.emit("close");
    }
  }
}
export default class Peer extends Events {
  links = new Map();
  bus = new BroadcastChannel("test-prism");
  constructor(id) {
    super();
    this.id = id;
    this.bus.onmessage = ({ data: { to, from, type, data } }) => {
      if (to !== id) return;
      if (type === "connect") {
        const l = new Link(this, from, data);
        this.emit("connection", l);
        l.open = true;
        l.emit("open");
        this.post(from, "open");
        return;
      }
      const l = this.links.get(from);
      if (!l) return;
      if (type === "open") l.open = true;
      if (type === "close") l.open = false;
      l.emit(type, data);
    };
    navigator.locks.request(id, { ifAvailable: true }, (lock) => {
      if (!lock) return this.emit("error", { type: "unavailable-id" });
      return new Promise((release) => {
        this.release = release;
        this.emit("open");
      });
    });
  }
  post(to, type, data) {
    this.bus.postMessage({ to, from: this.id, type, data });
  }
  connect(to, { metadata }) {
    const l = new Link(this, to, metadata);
    this.post(to, "connect", metadata);
    return l;
  }
  destroy() {
    for (const l of this.links.values()) l.close();
    this.bus.close();
    this.release?.();
  }
}
