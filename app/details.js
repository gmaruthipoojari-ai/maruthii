"use client";
import { useState } from "react";
import { send } from "./api";
import { Respond } from "./forms";
import { Item, noteFor } from "./item";

function Contact({ name, value }) {
  return (
    <p className="contact">
      Contact {name}:{" "}
      {/^\S+@\S+\.\S+$/.test(value) ? (
        <a href={"mailto:" + value}>{value}</a>
      ) : (
        <b>{value}</b>
      )}
    </p>
  );
}
export function Details({ item, user, matches, onOpen, onSignIn, refresh }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(method, data) {
    setBusy(true);
    setError("");
    try {
      await send("/items/" + item.id, method, data);
    } catch (problem) {
      setError(problem.message);
    }
    await refresh();
    setBusy(false);
  }
  const act = (action, claimId) => run("PATCH", { action, claimId });
  const lost = item.type === "Lost";
  const claims = (item.claims || []).filter((c) => c.status !== "Declined");
  const mayRespond =
    item.i == null &&
    !item.mine &&
    item.status === "Open" &&
    (!item.myClaim || item.myClaim.status === "Declined");
  return (
    <>
      <h2>{item.type} item</h2>
      <Item item={item} note={noteFor(item, matches)} />
      <b>{item.category}</b>
      <p>
        {item.i != null
          ? "This is a sample listing. Samples disappear once someone posts a real report."
          : item.description}
      </p>
      {item.i == null && !item.mine && <p>Reported by {item.reporter}</p>}

      {item.mine && item.status !== "Returned" && (
        <>
          <h3>Responses</h3>
          {!claims.length && (
            <p>None yet. New responses appear here as soon as they are sent.</p>
          )}
          {claims.map((c) => (
            <div className="claim" key={c.id}>
              <b>
                {c.name} {lost ? "says they found it" : "says it is theirs"}
              </b>
              <p>{c.message}</p>
              <Contact name={c.name} value={c.contact} />
              {c.status === "Pending" && item.status === "Open" && (
                <div className="actions">
                  <button
                    className="dark"
                    disabled={busy}
                    onClick={() => act("accept", c.id)}
                  >
                    Accept
                  </button>
                  <button
                    className="border"
                    disabled={busy}
                    onClick={() => act("decline", c.id)}
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))}
          {matches.length > 0 && (
            <>
              <h3>Possible matches</h3>
              {matches.map((m) => (
                <button
                  className="match"
                  key={m.id}
                  onClick={() => onOpen(m.id)}
                >
                  {m.title}
                  <small>
                    {m.type} · {m.place}
                  </small>
                </button>
              ))}
            </>
          )}
        </>
      )}

      {item.myClaim && (
        <>
          <h3>Your response: {item.myClaim.status.toLowerCase()}</h3>
          <p>{item.myClaim.message}</p>
          {item.contact && (
            <Contact name={item.reporter} value={item.contact} />
          )}
          {item.status !== "Returned" && item.myClaim.status !== "Declined" && (
            <button
              className="border"
              disabled={busy}
              onClick={() => act("withdraw")}
            >
              Withdraw response
            </button>
          )}
        </>
      )}
      {mayRespond &&
        (user ? (
          <Respond item={item} user={user} done={refresh} />
        ) : (
          <button className="dark" onClick={onSignIn}>
            {lost ? "Sign in to say you found this" : "Sign in to claim this"}
          </button>
        ))}

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {item.mine && (
        <div className="actions">
          {item.status !== "Returned" && (
            <button
              className="dark"
              disabled={busy}
              onClick={() => act("return")}
            >
              Mark returned
            </button>
          )}
          {item.status === "Matched" && (
            <button
              className="border"
              disabled={busy}
              onClick={() => act("reopen")}
            >
              Wrong match, reopen
            </button>
          )}
          <button
            className="border"
            disabled={busy}
            onClick={() => {
              if (confirm("Delete this report permanently?")) run("DELETE");
            }}
          >
            Delete report
          </button>
        </div>
      )}
    </>
  );
}
