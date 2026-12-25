/// <reference types="vite/client" />
import type { GearState, SimState, TurnIndicatorState } from '../types/spec';

export interface HilRelayStatus {
  active: boolean;
  connected: boolean;
  transport: 'idle' | 'electron_udp' | 'vite_ws_udp';
  targetPort: number;
  listenPort: number;
  txCount: number;
  rxCount: number;
}

const GEAR_TO_SHORT: Record<GearState, string> = {
  PARK: 'P',
  REVERSE: 'R',
  NEUTRAL: 'N',
  DRIVE: 'D',
};

export function simToHilPayload(sim: SimState): Record<string, unknown> {
  return {
    speed: Number(sim.speed.toFixed(2)),
    gear: GEAR_TO_SHORT[sim.gear] || 'P',
    steer: Number(sim.steering.toFixed(1)),
    turn: sim.indicator,
    door_fl: sim.doorOpen,
    early_rvc: sim.early,
    cam_fault: {
      front: sim.faults[0],
      rear: sim.faults[1],
      left: sim.faults[2],
      right: sim.faults[3],
    },
  };
}

function parseGear(val: unknown, fallback: GearState): GearState {
  if (typeof val === 'number') {
    return (['PARK', 'REVERSE', 'NEUTRAL', 'DRIVE'][Math.max(0, Math.min(3, Math.round(val)))] as GearState) || fallback;
  }
  if (typeof val === 'string') {
    const u = val.trim().toUpperCase();
    if (u.startsWith('P')) return 'PARK';
    if (u.startsWith('R')) return 'REVERSE';
    if (u.startsWith('N')) return 'NEUTRAL';
    if (u.startsWith('D')) return 'DRIVE';
  }
  return fallback;
}

function parseTurn(val: unknown, fallback: TurnIndicatorState): TurnIndicatorState {
  if (typeof val === 'number') {
    return (['OFF', 'LEFT', 'RIGHT'][Math.max(0, Math.min(2, Math.round(val)))] as TurnIndicatorState) || fallback;
  }
  if (typeof val === 'string') {
    const u = val.trim().toUpperCase();
    if (u.startsWith('L')) return 'LEFT';
    if (u.startsWith('R')) return 'RIGHT';
    return 'OFF';
  }
  return fallback;
}

export function applyHilPacketToSim(prev: SimState, pkt: Record<string, unknown>): SimState {
  const next: SimState = { ...prev, playing: false };
  if (typeof pkt.speed === 'number' && Number.isFinite(pkt.speed)) {
    next.speed = Math.max(0, Math.min(240, pkt.speed));
  }
  if ('gear' in pkt) {
    next.gear = parseGear(pkt.gear, prev.gear);
  }
  if (typeof pkt.steer === 'number' && Number.isFinite(pkt.steer)) {
    next.steering = Math.max(-540, Math.min(540, pkt.steer));
  }
  if ('turn' in pkt) {
    next.indicator = parseTurn(pkt.turn, prev.indicator);
  }
  if (typeof pkt.door_fl === 'boolean') {
    next.doorOpen = pkt.door_fl;
  } else if (Array.isArray(pkt.doors) && typeof pkt.doors[0] === 'boolean') {
    next.doorOpen = pkt.doors[0];
  }
  if (typeof pkt.early_rvc === 'boolean') {
    next.early = pkt.early_rvc;
  }
  if (pkt.cam_fault && typeof pkt.cam_fault === 'object') {
    const cf = pkt.cam_fault as Record<string, unknown>;
    next.faults = [
      typeof cf.front === 'boolean' ? cf.front : prev.faults[0],
      typeof cf.rear === 'boolean' ? cf.rear : prev.faults[1],
      typeof cf.left === 'boolean' ? cf.left : prev.faults[2],
      typeof cf.right === 'boolean' ? cf.right : prev.faults[3],
    ];
  }
  return next;
}

export class HilRelayClient {
  private status: HilRelayStatus = {
    active: false,
    connected: false,
    transport: 'idle',
    targetPort: 45770,
    listenPort: 45771,
    txCount: 0,
    rxCount: 0,
  };

  private unsubElectron: (() => void) | null = null;
  private unsubHot: (() => void) | null = null;
  private lastTxAt = 0;
  private pendingTimer: number | null = null;
  private pendingPayload: Record<string, unknown> | null = null;
  private readonly onStatus: (status: HilRelayStatus) => void;
  private readonly onPacket: (pkt: Record<string, unknown>) => void;

  constructor(
    onStatus: (status: HilRelayStatus) => void,
    onPacket: (pkt: Record<string, unknown>) => void
  ) {
    this.onStatus = onStatus;
    this.onPacket = onPacket;
  }

  private emit(): void {
    this.onStatus({ ...this.status });
  }

  async start(listenPort = 45771, targetPort = 45770): Promise<boolean> {
    await this.stop();
    this.status = {
      active: true,
      connected: false,
      transport: 'idle',
      targetPort,
      listenPort,
      txCount: 0,
      rxCount: 0,
    };
    this.emit();

    const desktop = window.svsDesktop;
    if (desktop?.isElectron && desktop.hilStart && desktop.onHilPacket) {
      const res = await desktop.hilStart(listenPort);
      this.status.transport = 'electron_udp';
      this.status.connected = res.ok;
      if (res.boundPort) this.status.listenPort = res.boundPort;
      this.unsubElectron = desktop.onHilPacket((raw) => {
        try {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          this.handleParsedPacket(parsed);
        } catch {
          // ignore malformed UDP text
        }
      });
      this.emit();
      return res.ok;
    }

    if (import.meta.hot) {
      const hot = import.meta.hot;
      this.status.transport = 'vite_ws_udp';
      this.status.connected = true;
      const onMeta = (raw: { boundPort?: number; targetPort?: number }) => {
        if (!this.status.active || !raw || typeof raw !== 'object') return;
        if (typeof raw.boundPort === 'number') this.status.listenPort = raw.boundPort;
        if (typeof raw.targetPort === 'number') this.status.targetPort = raw.targetPort;
        this.status.connected = true;
        this.emit();
      };
      const onAck = () => {
        if (!this.status.active) return;
        this.status.txCount++;
        this.status.connected = true;
        this.emit();
      };
      const onRx = (raw: Record<string, unknown>) => {
        if (!this.status.active || !raw || typeof raw !== 'object') return;
        this.handleParsedPacket(raw);
      };
      hot.on('svs:hil-meta', onMeta);
      hot.on('svs:hil-tx-ack', onAck);
      hot.on('svs:hil-rx', onRx);
      this.unsubHot = () => {
        hot.off('svs:hil-meta', onMeta);
        hot.off('svs:hil-tx-ack', onAck);
        hot.off('svs:hil-rx', onRx);
      };
      hot.send('svs:hil-start', { listenPort, targetPort });
      this.emit();
      return true;
    }

    this.status.active = false;
    this.emit();
    return false;
  }

  async stop(): Promise<void> {
    if (this.pendingTimer !== null) {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.pendingPayload = null;
    if (this.unsubHot) {
      this.unsubHot();
      this.unsubHot = null;
    }
    if (this.unsubElectron) {
      this.unsubElectron();
      this.unsubElectron = null;
    }
    if (window.svsDesktop?.isElectron && window.svsDesktop.hilStop) {
      await window.svsDesktop.hilStop().catch(() => {});
    }
    this.status = {
      ...this.status,
      active: false,
      connected: false,
      transport: 'idle',
    };
    this.emit();
  }

  sendTelemetry(payload: Record<string, unknown>): void {
    if (!this.status.active) return;
    const now = performance.now();
    const elapsed = now - this.lastTxAt;
    if (elapsed >= 32) {
      this.lastTxAt = now;
      void this.flushPayload(payload);
    } else {
      this.pendingPayload = payload;
      if (this.pendingTimer === null) {
        this.pendingTimer = window.setTimeout(() => {
          this.pendingTimer = null;
          if (this.pendingPayload) {
            const p = this.pendingPayload;
            this.pendingPayload = null;
            this.lastTxAt = performance.now();
            void this.flushPayload(p);
          }
        }, Math.max(8, 33 - elapsed));
      }
    }
  }

  private async flushPayload(payload: Record<string, unknown>): Promise<void> {
    if (!this.status.active) return;
    const desktop = window.svsDesktop;
    if (desktop?.isElectron && desktop.hilSend) {
      const res = await desktop.hilSend(JSON.stringify(payload), this.status.targetPort).catch(() => ({ ok: false, bytes: 0 }));
      if (res.ok) {
        this.status.txCount++;
        this.emit();
      }
      return;
    }

    if (import.meta.hot) {
      import.meta.hot.send('svs:hil-tx', { port: this.status.targetPort, payload });
    }
  }

  private handleParsedPacket(parsed: Record<string, unknown>): void {
    if (!parsed || typeof parsed !== 'object') return;
    this.status.rxCount++;
    this.emit();
    this.onPacket(parsed);
  }
}
