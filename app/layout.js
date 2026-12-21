import "./styles.css";
export const metadata = {
  title: "Foundry · Campus Lost & Found",
  description: "Browse, report and return lost items on campus.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
