import { redirect } from "next/navigation";

export default function TrackingRedirectPage(): never {
  redirect("/home");
}
