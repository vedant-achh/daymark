import { notFound } from "next/navigation";
import { ListCheck } from "./list-check";

// Browser tests check AnimatedList here: three rows on the first paint, and a button that adds two more. The
// production build has no such page.
export default function AnimatedListTest() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ListCheck />;
}
