export const metadata = {
  title: "Night Street Walker",
  description: "Generate a video of a man walking on a night street"
};

import "../styles/globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
