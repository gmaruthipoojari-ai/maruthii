export const categories = [
  "Electronics",
  "Bottles",
  "Keys",
  "Bags",
  "Clothing",
  "Wallets",
  "Books",
  "Other",
];
export function today(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return new Date(date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function samples() {
  return [
    "Black Headphones",
    "Sage Green Bottle",
    "Keys with Blue Lanyard",
    "Navy Backpack",
    "Wireless Earbuds",
    "College Sweatshirt",
    "Leather Wallet",
    "Pink Notebook",
  ].map((title, i) => ({
    id: "sample-" + i,
    title,
    i,
    status: "Open",
    description: "",
    place: [
      "Central Library",
      "Student Center",
      "Science Building",
      "Main Quad",
      "Dining Hall",
      "Sports Center",
      "Lecture Hall A",
      "Arts Building",
    ][i],
    category: categories[[0, 1, 2, 3, 0, 4, 5, 6][i]],
    date: today(Math.floor(i / 2)),
    type: i % 2 ? "Found" : "Lost",
  }));
}
