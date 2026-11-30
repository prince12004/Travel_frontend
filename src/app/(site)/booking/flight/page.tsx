import { redirect } from "next/navigation";

/** Online flight booking returns when a flight supplier is connected; until then flights go through an enquiry. */
export default function FlightBookingPage() {
  redirect("/flights");
}
