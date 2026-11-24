/**
 * ============================================================
 * SCOREUP TOEIC - ZERO-DEPENDENCY LOCAL STORAGE & MEMORY DB
 * Replaces direct Firebase Firestore SDK dependencies (FE-50)
 * ============================================================
 */

export type DocumentData = { [field: string]: any };

export interface DocRef {
  collectionName: string;
  id: string;
}

export interface ColRef {
  collectionName: string;
}

export interface QueryConstraint {
  type: "where" | "orderBy" | "limit";
  field?: string;
  op?: string;
  value?: unknown;
}

export interface QueryRef {
  collectionName: string;
  constraints: QueryConstraint[];
}

export interface DocumentSnapshot<T = DocumentData> {
  id: string;
  exists: () => boolean;
  data: () => T;
}

export interface QuerySnapshot<T = DocumentData> {
  empty: boolean;
  size: number;
  docs: DocumentSnapshot<T>[];
  forEach: (callback: (doc: DocumentSnapshot<T>) => void) => void;
}

class LocalDB {
  private memory = new Map<string, DocumentData>();

  private getKey(collectionName: string, id: string): string {
    return `scoreup_db_${collectionName}_${id}`;
  }

  getDoc(collectionName: string, id: string): DocumentData | null {
    if (this.memory.has(this.getKey(collectionName, id))) {
      return this.memory.get(this.getKey(collectionName, id))!;
    }
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        const raw = localStorage.getItem(this.getKey(collectionName, id));
        if (raw) {
          const parsed = JSON.parse(raw);
          this.memory.set(this.getKey(collectionName, id), parsed);
          return parsed;
        }
      } catch {
        // ignore
      }
    }
    return null;
  }

  setDoc(collectionName: string, id: string, data: DocumentData, merge = false): void {
    let finalData = data;
    if (merge) {
      const existing = this.getDoc(collectionName, id) || {};
      finalData = { ...existing, ...data };
    }
    this.memory.set(this.getKey(collectionName, id), finalData);
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        localStorage.setItem(this.getKey(collectionName, id), JSON.stringify(finalData));
      } catch {
        // ignore
      }
    }
  }

  deleteDoc(collectionName: string, id: string): void {
    this.memory.delete(this.getKey(collectionName, id));
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        localStorage.removeItem(this.getKey(collectionName, id));
      } catch {
        // ignore
      }
    }
  }

  getCollectionDocs(collectionName: string): Array<{ id: string; data: DocumentData }> {
    const results: Array<{ id: string; data: DocumentData }> = [];
    const seenIds = new Set<string>();

    // From memory
    for (const [key, value] of this.memory.entries()) {
      if (key.startsWith(`scoreup_db_${collectionName}_`)) {
        const id = key.replace(`scoreup_db_${collectionName}_`, "");
        seenIds.add(id);
        results.push({ id, data: value });
      }
    }

    // From localStorage
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        const prefix = `scoreup_db_${collectionName}_`;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(prefix)) {
            const id = key.replace(prefix, "");
            if (!seenIds.has(id)) {
              seenIds.add(id);
              const raw = localStorage.getItem(key);
              if (raw) {
                const data = JSON.parse(raw);
                this.memory.set(key, data);
                results.push({ id, data });
              }
            }
          }
        }
      } catch {
        // ignore
      }
    }

    return results;
  }
}

export const localDB = new LocalDB();
export const db = localDB;

export const auth = {
  get currentUser() {
    if (typeof window === "undefined") return null;
    try {
      const savedUser = localStorage.getItem("scoreup_auth_user");
      if (savedUser) return JSON.parse(savedUser);
    } catch {
      // ignore
    }
    return null;
  },
};

export function collection(_db: unknown, collectionName: string): ColRef {
  return { collectionName };
}

export function doc(_db: unknown, collectionName: string, id?: string): DocRef {
  return { collectionName, id: id || `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` };
}

export async function getDoc<T = DocumentData>(docRef: DocRef): Promise<DocumentSnapshot<T>> {
  const data = localDB.getDoc(docRef.collectionName, docRef.id);
  return {
    id: docRef.id,
    exists: () => data !== null,
    data: () => (data || {}) as T,
  };
}

export async function setDoc(
  docRef: DocRef,
  data: DocumentData,
  options?: { merge?: boolean }
): Promise<void> {
  localDB.setDoc(docRef.collectionName, docRef.id, data, options?.merge);
}

export async function updateDoc(docRef: DocRef, data: DocumentData): Promise<void> {
  localDB.setDoc(docRef.collectionName, docRef.id, data, true);
}

export async function deleteDoc(docRef: DocRef): Promise<void> {
  localDB.deleteDoc(docRef.collectionName, docRef.id);
}

export async function addDoc(colRef: ColRef, data: DocumentData): Promise<DocRef> {
  const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  localDB.setDoc(colRef.collectionName, id, data);
  return { collectionName: colRef.collectionName, id };
}

export function query(colRef: ColRef, ...constraints: QueryConstraint[]): QueryRef {
  return { collectionName: colRef.collectionName, constraints };
}

export function where(field: string, op: string, value: unknown): QueryConstraint {
  return { type: "where", field, op, value };
}

export function orderBy(field: string, direction: "asc" | "desc" = "asc"): QueryConstraint {
  return { type: "orderBy", field, value: direction };
}

export function limit(limitCount: number): QueryConstraint {
  return { type: "limit", value: limitCount };
}

export async function getDocs<T = DocumentData>(
  queryOrCol: ColRef | QueryRef
): Promise<QuerySnapshot<T>> {
  const collectionName = queryOrCol.collectionName;
  let items = localDB.getCollectionDocs(collectionName);

  if ("constraints" in queryOrCol && Array.isArray(queryOrCol.constraints)) {
    for (const c of queryOrCol.constraints) {
      if (c.type === "where" && c.field) {
        items = items.filter((item) => {
          const val = item.data[c.field!];
          if (c.op === "==") return val === c.value;
          if (c.op === "!=") return val !== c.value;
          if (c.op === ">") return Number(val) > Number(c.value);
          if (c.op === ">=") return Number(val) >= Number(c.value);
          if (c.op === "<") return Number(val) < Number(c.value);
          if (c.op === "<=") return Number(val) <= Number(c.value);
          if (c.op === "array-contains") return Array.isArray(val) && val.includes(c.value);
          return true;
        });
      } else if (c.type === "orderBy" && c.field) {
        const dir = c.value === "desc" ? -1 : 1;
        items.sort((a, b) => {
          const valA = a.data[c.field!];
          const valB = b.data[c.field!];
          if (valA === valB) return 0;
          return valA > valB ? dir : -dir;
        });
      } else if (c.type === "limit" && typeof c.value === "number") {
        items = items.slice(0, c.value);
      }
    }
  }

  const docs: DocumentSnapshot<T>[] = items.map((item) => ({
    id: item.id,
    exists: () => true,
    data: () => item.data as T,
  }));

  return {
    empty: docs.length === 0,
    size: docs.length,
    docs,
    forEach: (cb) => docs.forEach(cb),
  };
}
