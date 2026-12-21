"use client";
import { useState } from "react";
import { send } from "./api";
import { categories, today } from "./samples";

async function resize(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 650 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.76);
}
// Runs a form's request, showing progress and any error the server sends back.
function useSubmit(work) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function onSubmit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await work(data);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }
  const alert = error && (
    <p role="alert" className="error">
      {error}
    </p>
  );
  return { busy, alert, onSubmit };
}
export function Account({ done }) {
  const [creating, setCreating] = useState(false);
  const { busy, alert, onSubmit } = useSubmit(async (data) => {
    await send("/account", "POST", { name: data.name, email: data.email });
    await done();
  });
  return (
    <form onSubmit={onSubmit}>
      <h2>{creating ? "Create account" : "Sign in"}</h2>
      {creating && (
        <label>
          Name
          <input name="name" required maxLength={60} autoComplete="name" />
        </label>
      )}
      <label>
        Email or username
        <input name="email" required maxLength={150} autoComplete="username" />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          required
          autoComplete="off"
          aria-describedby="demo"
        />
      </label>
      <p id="demo" className="hint">
        Demo sign-in: any values work. Your password is not checked or saved, so
        do not use a real one.
      </p>
      {alert}
      <button className="dark" disabled={busy}>
        {busy ? "One moment…" : creating ? "Create account" : "Sign in"}
      </button>
      <button
        type="button"
        className="link"
        onClick={() => setCreating(!creating)}
      >
        {creating ? "I have an account" : "Create an account"}
      </button>
    </form>
  );
}
export function Report({ user, done }) {
  const { busy, alert, onSubmit } = useSubmit(async ({ photo, ...data }) => {
    if (photo.size)
      data.photo = await resize(photo).catch(() => {
        throw Error("That photo could not be read. Try a JPG or PNG.");
      });
    const { id } = await send("/items", "POST", data);
    await done(id);
  });
  return (
    <form onSubmit={onSubmit}>
      <h2>Report item</h2>
      <label>
        Report type
        <select name="type">
          <option>Lost</option>
          <option>Found</option>
        </select>
      </label>
      <label>
        Item name
        <input name="title" required maxLength={65} />
      </label>
      <label>
        Category
        <select name="category">
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Campus location
        <input name="place" required maxLength={80} />
      </label>
      <label>
        Date
        <input
          type="date"
          name="date"
          required
          max={today()}
          defaultValue={today()}
        />
      </label>
      <label>
        Description
        <textarea name="description" required maxLength={600} />
      </label>
      <label>
        Photo (optional)
        <input type="file" accept="image/*" name="photo" />
      </label>
      <label>
        Contact · shared only with the person you accept
        <input
          required
          name="contact"
          maxLength={150}
          defaultValue={user.email}
        />
      </label>
      {alert}
      <button className="dark" disabled={busy}>
        {busy ? "Posting…" : "Post report"}
      </button>
    </form>
  );
}
export function Respond({ item, user, done }) {
  const lost = item.type === "Lost";
  const { busy, alert, onSubmit } = useSubmit(async (data) => {
    await send("/items/" + item.id, "PATCH", { action: "claim", ...data });
    await done();
  });
  return (
    <form onSubmit={onSubmit}>
      <h3>{lost ? "Did you find this?" : "Is this yours?"}</h3>
      <label>
        {lost
          ? "Where did you find it, and where is it now?"
          : "Describe something only the owner would know"}
        <textarea name="message" required maxLength={600} />
      </label>
      <label>
        Your contact · shared with {item.reporter}
        <input
          name="contact"
          required
          maxLength={150}
          defaultValue={user.email}
        />
      </label>
      {alert}
      <button className="dark" disabled={busy}>
        {busy ? "Sending…" : lost ? "I found this" : "This is mine"}
      </button>
    </form>
  );
}
