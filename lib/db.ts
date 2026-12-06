import { Redis } from "@upstash/redis";

export type Participant = { name: string; email: string; createdAt: string };
export type MailStatus = "sent" | "failed";

const K = {
  participants: "participants",
  drawDone: "draw:done",
  assignments: "assignments",
  mailStatus: "mail:status",
};

// --- Speicher-Backend: Upstash Redis in Produktion, In-Memory lokal ---------
interface Store {
  hgetall<T>(key: string): Promise<Record<string, T>>;
  hsetnx(key: string, field: string, value: unknown): Promise<boolean>;
  hset(key: string, values: Record<string, unknown>): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
  setnx(key: string): Promise<boolean>;
  exists(key: string): Promise<boolean>;
  del(...keys: string[]): Promise<void>;
}

function redisStore(redis: Redis): Store {
  return {
    async hgetall<T>(key: string) {
      return ((await redis.hgetall<Record<string, T>>(key)) ?? {}) as Record<string, T>;
    },
    async hsetnx(key, field, value) {
      return (await redis.hsetnx(key, field, value)) === 1;
    },
    async hset(key, values) {
      if (Object.keys(values).length) await redis.hset(key, values);
    },
    async hdel(key, field) {
      await redis.hdel(key, field);
    },
    async setnx(key) {
      return (await redis.set(key, "1", { nx: true })) === "OK";
    },
    async exists(key) {
      return (await redis.exists(key)) === 1;
    },
    async del(...keys) {
      await redis.del(...keys);
    },
  };
}

function memoryStore(): Store {
  const g = globalThis as unknown as { __wichtelMem?: Map<string, Map<string, unknown>> };
  const mem = (g.__wichtelMem ??= new Map());
  const hash = (k: string) => {
    if (!mem.has(k)) mem.set(k, new Map());
    return mem.get(k)!;
  };
  return {
    async hgetall<T>(key: string) {
      return Object.fromEntries(hash(key)) as Record<string, T>;
    },
    async hsetnx(key, field, value) {
      const h = hash(key);
      if (h.has(field)) return false;
      h.set(field, value);
      return true;
    },
    async hset(key, values) {
      const h = hash(key);
      for (const [f, v] of Object.entries(values)) h.set(f, v);
    },
    async hdel(key, field) {
      hash(key).delete(field);
    },
    async setnx(key) {
      if (mem.has(key)) return false;
      mem.set(key, new Map());
      return true;
    },
    async exists(key) {
      return mem.has(key);
    },
    async del(...keys) {
      for (const k of keys) mem.delete(k);
    },
  };
}

let store: Store | undefined;
function db(): Store {
  if (store) return store;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    store = redisStore(new Redis({ url, token }));
  } else {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Keine Datenbank konfiguriert (KV_REST_API_URL / KV_REST_API_TOKEN fehlen).");
    }
    console.warn("[db] Keine Upstash-Variablen gefunden – nutze In-Memory-Speicher.");
    store = memoryStore();
  }
  return store;
}

// --- Fachliche Funktionen ---------------------------------------------------
export async function listParticipants(): Promise<Participant[]> {
  const all = await db().hgetall<Participant>(K.participants);
  return Object.values(all).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Gibt false zurück, wenn die E-Mail schon registriert ist. */
export async function addParticipant(p: Participant): Promise<boolean> {
  return db().hsetnx(K.participants, p.email, p);
}

export async function removeParticipant(email: string): Promise<void> {
  await db().hdel(K.participants, email);
}

export async function isDrawn(): Promise<boolean> {
  return db().exists(K.drawDone);
}

/** Setzt das Auslosungs-Flag atomar. true = wir dürfen auslosen. */
export async function claimDraw(): Promise<boolean> {
  return db().setnx(K.drawDone);
}

export async function saveAssignments(a: Record<string, string>): Promise<void> {
  await db().hset(K.assignments, a);
}

export async function getAssignments(): Promise<Record<string, string>> {
  return db().hgetall<string>(K.assignments);
}

export async function setMailStatus(email: string, status: MailStatus): Promise<void> {
  await db().hset(K.mailStatus, { [email]: status });
}

export async function getMailStatus(): Promise<Record<string, MailStatus>> {
  return db().hgetall<MailStatus>(K.mailStatus);
}

/** Löscht alles (Teilnehmer, Auslosung, Versandstatus). */
export async function resetAll(): Promise<void> {
  await db().del(K.participants, K.drawDone, K.assignments, K.mailStatus);
}
