import { notFound } from "next/navigation";

// Browser tests reach the error screen here: a page that fails as it renders. The production build has no such page.
export default function Throw() {
  if (process.env.NODE_ENV === "production") notFound();
  throw new Error("This test page always fails.");
}
