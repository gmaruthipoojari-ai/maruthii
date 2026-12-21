import { CalendarDays, MapPin, Package } from "lucide-react";

export function noteFor(item, matches) {
  if (item.status === "Returned") return "Returned";
  if (item.mine) {
    const waiting = item.claims.filter((c) => c.status === "Pending").length;
    if (item.status === "Matched") return "Matched: arrange the return";
    if (waiting) return waiting + (waiting > 1 ? " responses" : " response");
    if (matches?.length) return "Possible match";
    return "";
  }
  if (item.myClaim)
    return {
      Pending: "Waiting for reply",
      Accepted: "Accepted: see contact",
      Declined: "Response declined",
    }[item.myClaim.status];
  return item.status === "Matched" ? "Return in progress" : "";
}
export function Item({ item, note }) {
  const { i, photo, type, title, place, date } = item;
  const style =
    i != null
      ? {
          backgroundPosition:
            0.17 + (i % 4) * 33.22 + "% " + (i < 4 ? 11 : 89) + "%",
        }
      : photo
        ? { backgroundImage: "url(" + photo + ")" }
        : {};
  return (
    <>
      <span className={"pic " + (i != null ? "demo" : "")} style={style}>
        {i == null && !photo && <Package />}
        <span className={"tag " + type}>{type}</span>
      </span>
      <span className="info">
        <strong>{title}</strong>
        <span>
          <MapPin />
          {place}
        </span>
        <span>
          <CalendarDays />
          {new Date(date + "T12:00").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          {i != null && <small>Sample</small>}
        </span>
        {note && <em className="note">{note}</em>}
      </span>
    </>
  );
}
