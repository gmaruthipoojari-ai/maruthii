"use client";
import { useEffect, useState, useRef } from "react";
import { MapPinSearch, Plus, Search, X } from "lucide-react";
import { matchesFor } from "../lib/matches.mjs";
import { send } from "./api";
import { Details } from "./details";
import { Account, Report } from "./forms";
import { Item, noteFor } from "./item";
import { categories, samples } from "./samples";

export default function Home() {
  const [items, setItems] = useState(null);
  const [user, setUser] = useState(null);
  const [mine, setMine] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("All items");
  const [order, setOrder] = useState("Newest first");
  // "post", "help", "account" or the id of the open report.
  const [modal, setModal] = useState(null);
  const [afterSignIn, setAfterSignIn] = useState(null);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const latest = useRef(0);
  async function refresh() {
    const turn = ++latest.current;
    try {
      const res = await fetch("/items", { cache: "no-store" });
      if (!res.ok) throw Error();
      const data = await res.json();
      // Ignore a slow reply if a newer one was already requested.
      if (turn !== latest.current) return;
      setUser(data.user);
      setItems(data.items.length ? data.items : samples());
      setError("");
    } catch {
      if (turn === latest.current)
        setError("Could not load reports. Refresh to retry.");
    }
  }
  useEffect(() => {
    refresh();
    // The server announces every change. Opening also covers reconnecting.
    const events = new EventSource("/events");
    events.onopen = refresh;
    events.onmessage = refresh;
    return () => events.close();
  }, []);
  useEffect(() => {
    if (modal && !dialog.current.open) dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }, [modal]);
  function changeView(own) {
    setMine(own);
    setQuery("");
    setCategory("");
    setType("All items");
    setOrder("Newest first");
  }
  function needUser(next) {
    setAfterSignIn(next);
    setModal(user && next ? next : "account");
  }
  async function signedIn() {
    await refresh();
    if (afterSignIn === "mine") changeView(true);
    if (afterSignIn && afterSignIn !== "mine") setModal(afterSignIn);
    else dialog.current.close();
  }
  async function signOut() {
    try {
      await send("/account", "DELETE");
      changeView(false);
      await refresh();
    } catch (problem) {
      setError(problem.message);
    }
  }
  async function posted(id) {
    changeView(true);
    await refresh();
    setModal(id);
  }
  const all = items || [];
  const involved = all.filter((x) => x.mine || x.myClaim);
  const waiting = involved.filter(
    (x) =>
      x.status !== "Returned" &&
      (x.mine
        ? x.claims.some((c) => c.status === "Pending")
        : x.myClaim.status === "Accepted"),
  ).length;
  const open = all.find((x) => x.id === modal);
  const list = (mine ? involved : all)
    .filter(
      (x) =>
        (type === "Returned"
          ? x.status === "Returned"
          : (mine && type === "All items") || x.status !== "Returned") &&
        (["All items", "Returned"].includes(type) || type === x.type) &&
        (!category || category === x.category) &&
        [x.title, x.place, x.category, x.description]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) * (order === "Newest first" ? -1 : 1),
    );
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <MapPinSearch /> Foundry
          </div>
          <nav>
            <button
              className={!mine ? "on" : ""}
              onClick={() => changeView(false)}
            >
              Browse items
            </button>
            <button
              className={mine ? "on" : ""}
              onClick={() => (user ? changeView(true) : needUser("mine"))}
            >
              My reports
              {waiting > 0 && (
                <span
                  className="count"
                  aria-label={waiting + " need attention"}
                >
                  {waiting}
                </span>
              )}
            </button>
            <button onClick={() => setModal("help")}>How it works</button>
          </nav>
          <div className="account">
            {user ? (
              <>
                <span className="who">{user.name}</span>
                <button onClick={signOut}>Sign out</button>
              </>
            ) : (
              <button onClick={() => needUser(null)}>Sign in</button>
            )}
          </div>
          <button className="yellow" onClick={() => needUser("post")}>
            <Plus /> Report item
          </button>
        </div>
      </header>
      <section className="hero">
        <div className="wrap">
          <img alt="" className="art" src="/campus.svg" />
          <h1>Campus Lost &amp; Found</h1>
          <p>Lost something? Found something? Start here.</p>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              document
                .querySelector(".bar")
                .scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Search />
            <input
              type="search"
              placeholder="Search items or locations..."
              aria-label="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="dark">Search</button>
          </form>
        </div>
      </section>
      <main className="wrap">
        <div className="bar">
          <div className="tabs">
            {["All items", "Lost", "Found", "Returned"].map((t) => (
              <button
                key={t}
                className={type === t ? "on" : ""}
                onClick={() => setType(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="row">
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Sort by date"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            >
              <option>Newest first</option>
              <option>Oldest first</option>
            </select>
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="grid">
          {list.map((x) => (
            <button className="card" key={x.id} onClick={() => setModal(x.id)}>
              <Item item={x} note={noteFor(x, x.mine && matchesFor(x, all))} />
            </button>
          ))}
          {!list.length && !error && (
            <div className="empty">
              {!items
                ? "Loading reports…"
                : mine && !involved.length
                  ? "You have not reported or responded to anything yet."
                  : "No matching items. Try another search or filter."}
            </div>
          )}
        </div>
      </main>
      <dialog ref={dialog} onClose={() => setModal(null)}>
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        {modal === "account" ? (
          <Account done={signedIn} />
        ) : modal === "post" && user ? (
          <Report user={user} done={posted} />
        ) : modal === "help" ? (
          <>
            <h2>How it works</h2>
            <p>
              Report what you lost or found. Reports with the same category and
              similar details are suggested to you as possible matches.
            </p>
            <p>
              Open a report to say you found it, or that it is yours. The
              reporter reads your message and accepts or declines it. Once
              accepted, you can both see each other&apos;s contact details.
            </p>
            <p>
              Meet in a public campus space, then the reporter marks the item as
              returned. Keep one distinctive detail out of a found report so you
              can check the owner is genuine.
            </p>
          </>
        ) : open ? (
          <Details
            key={open.id}
            item={open}
            user={user}
            matches={open.mine ? matchesFor(open, all) : []}
            onOpen={setModal}
            onSignIn={() => needUser(open.id)}
            refresh={refresh}
          />
        ) : (
          modal && <p>This report is no longer available.</p>
        )}
      </dialog>
    </>
  );
}
