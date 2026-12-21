import { randomUUID } from "node:crypto";
import { read, update } from "./db.mjs";

export class Problem extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
function text(value, max, label) {
  if (typeof value !== "string" || !value.trim())
    throw new Problem(label + " is required.");
  if (value.trim().length > max) throw new Problem(label + " is too long.");
  return value.trim();
}

// ---- Accounts ----
// Demo sign-in: any values are accepted. The password is neither checked nor
// saved, so anyone who types an account's email gets into that account.
export function signIn({ name, email } = {}) {
  const login = text(email, 150, "Email or username");
  const key = login.toLowerCase();
  return update((db) => {
    let user = db.users.find((u) => u.key === key);
    if (!user) {
      const given = typeof name === "string" ? name.trim().slice(0, 60) : "";
      user = {
        id: randomUUID(),
        key,
        email: login,
        name: given || login.split("@")[0] || login,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
    }
    const token = randomUUID();
    db.sessions.push({ token, userId: user.id });
    return token;
  });
}
export function signOut(token) {
  if (!token) return;
  update((db) => {
    db.sessions = db.sessions.filter((s) => s.token !== token);
  });
}
export function userFor(token) {
  if (!token) return null;
  const db = read();
  const found = db.sessions.find((s) => s.token === token);
  const user = found && db.users.find((u) => u.id === found.userId);
  return user ? { id: user.id, name: user.name, email: user.email } : null;
}

// ---- Reports ----
function view(report, userId, names) {
  const mine = report.owner === userId;
  const { owner, photo, contact, claims, ...rest } = report;
  const own = !mine && userId && claims.find((c) => c.userId === userId);
  const result = {
    ...rest,
    mine,
    reporter: names.get(owner) || "Someone",
    photo: photo ? "/items/" + report.id + "/photo" : null,
  };
  // Contact details are only shared with the person the reporter accepted.
  if (mine || own?.status === "Accepted") result.contact = contact;
  if (mine)
    result.claims = claims.map(({ userId: from, ...claim }) => ({
      ...claim,
      name: names.get(from) || "Someone",
    }));
  if (own) result.myClaim = { status: own.status, message: own.message };
  return result;
}
export function list(userId) {
  const db = read();
  const names = new Map(db.users.map((u) => [u.id, u.name]));
  return db.reports.map((r) => view(r, userId, names)).reverse();
}
export function photo(id) {
  return read().reports.find((r) => r.id === id)?.photo || null;
}
export function add(userId, input) {
  const record = {
    type: input?.type,
    title: text(input?.title, 65, "Item name"),
    category: text(input?.category, 40, "Category"),
    place: text(input?.place, 80, "Campus location"),
    date: input?.date,
    description: text(input?.description, 600, "Description"),
    contact: text(input?.contact, 150, "Contact"),
  };
  if (!["Lost", "Found"].includes(record.type))
    throw new Problem("Choose Lost or Found.");
  const time = Date.parse(record.date);
  if (
    typeof record.date !== "string" ||
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== record.date
  )
    throw new Problem("Enter a valid date.");
  if (input.photo) {
    if (
      typeof input.photo !== "string" ||
      input.photo.length > 550000 ||
      !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(input.photo)
    )
      throw new Problem("That photo could not be used.");
    record.photo = input.photo;
  }
  const id = randomUUID();
  update((db) => {
    db.reports.push({
      id,
      owner: userId,
      ...record,
      status: "Open",
      createdAt: new Date().toISOString(),
      claims: [],
    });
  });
  return id;
}
export function remove(userId, id) {
  update((db) => {
    const index = db.reports.findIndex((r) => r.id === id);
    if (index < 0) throw new Problem("This report no longer exists.", 404);
    if (db.reports[index].owner !== userId)
      throw new Problem("Only the reporter can do that.", 403);
    db.reports.splice(index, 1);
  });
}

// ---- Responses: Open -> Matched -> Returned ----
const steps = {
  // Someone found a lost item, or recognises a found one as theirs.
  claim(report, userId, input) {
    if (report.owner === userId)
      throw new Problem("This is your own report.", 403);
    if (report.status !== "Open")
      throw new Problem("This item is no longer open.", 409);
    const previous = report.claims.find((c) => c.userId === userId);
    if (previous?.status === "Pending")
      throw new Problem("You have already responded.", 409);
    const claim = {
      id: randomUUID(),
      userId,
      message: text(input.message, 600, "Message"),
      contact: text(input.contact, 150, "Contact"),
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    report.claims = report.claims.filter((c) => c !== previous).concat(claim);
  },
  withdraw(report, userId) {
    const claim = report.claims.find((c) => c.userId === userId);
    if (!claim || report.status === "Returned")
      throw new Problem("There is no response to withdraw.", 409);
    if (claim.status === "Accepted") report.status = "Open";
    report.claims = report.claims.filter((c) => c !== claim);
  },
  accept(report, userId, input) {
    const claim = pending(report, input.claimId);
    claim.status = "Accepted";
    report.status = "Matched";
  },
  decline(report, userId, input) {
    pending(report, input.claimId).status = "Declined";
  },
  // The match turned out to be wrong, so the item goes back on the board.
  reopen(report) {
    if (report.status !== "Matched")
      throw new Problem("This item is not matched.", 409);
    for (const claim of report.claims)
      if (claim.status === "Accepted") claim.status = "Declined";
    report.status = "Open";
  },
  return(report) {
    if (report.status === "Returned")
      throw new Problem("This item is already returned.", 409);
    report.status = "Returned";
    report.returnedAt = new Date().toISOString();
    for (const claim of report.claims)
      if (claim.status === "Pending") claim.status = "Declined";
  },
};
function pending(report, claimId) {
  if (report.status !== "Open")
    throw new Problem("This item is no longer open.", 409);
  const claim = report.claims.find((c) => c.id === claimId);
  if (claim?.status !== "Pending")
    throw new Problem("That response is no longer waiting.", 409);
  return claim;
}
export function act(userId, id, input) {
  const action = input?.action;
  if (!Object.hasOwn(steps, action)) throw new Problem("Unknown action.");
  update((db) => {
    const report = db.reports.find((r) => r.id === id);
    if (!report) throw new Problem("This report no longer exists.", 404);
    if (!["claim", "withdraw"].includes(action) && report.owner !== userId)
      throw new Problem("Only the reporter can do that.", 403);
    steps[action](report, userId, input);
  });
}
