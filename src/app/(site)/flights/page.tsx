import { Clock, PhoneCall, Ticket } from "lucide-react";
import type { Metadata } from "next";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Section } from "@/components/site/section";
import { TRAVEL_CLASSES } from "@/lib/flights";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Flights", description: "Tell us your route and dates and our travel experts will find you the best fares on domestic and international flights.", path: "/flights" });

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Flight enquiries. Online fare search and booking return once a flight
 * supplier (GDS or airline API) is connected; until then staff quote by hand
 * from the enquiry, which lands in Admin → Leads.
 */
export default async function FlightsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const travelClass = one(query.class);
  const count = (value: string, fallback: number) => { const parsed = Number.parseInt(value, 10); return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback; };
  const defaults = {
    from: one(query.from).slice(0, 80),
    to: one(query.to).slice(0, 80),
    departDate: ISO.test(one(query.date)) ? one(query.date) : "",
    returnDate: "",
    adults: Math.max(1, count(one(query.adults), 1)),
    children: count(one(query.children), 0),
    travelClass: (TRAVEL_CLASSES as readonly string[]).includes(travelClass) ? travelClass : "Economy",
  };

  return (
    <>
      <section className="bg-brand-deep pb-10 pt-6">
        <div className="container-page">
          <Breadcrumbs items={[{ label: "Flights" }]} tone="dark" />
          <h1 className="mt-3 font-display text-3xl font-semibold text-on-dark md:text-4xl">{defaults.from && defaults.to ? `${defaults.from} to ${defaults.to}` : "Book Flights"}</h1>
          <p className="mt-2 max-w-2xl text-on-dark/85">Tell us where and when you&apos;re flying. A travel expert compares fares across airlines and calls you back with the best options.</p>
        </div>
      </section>
      <Section className="py-8 md:py-12">
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div id="flight-enquiry" className="scroll-mt-28 rounded-lg border border-line bg-canvas p-5 shadow-card md:p-7">
            <h2 className="font-display text-2xl font-semibold">Request a flight quote</h2>
            <LeadForm
              className="mt-5"
              type="flight"
              schema="flight"
              source="flights-page"
              topic={defaults.from && defaults.to ? `Flight ${defaults.from} → ${defaults.to}` : "Flight enquiry"}
              defaults={defaults}
              fields={[
                ...contactFields, emailField,
                { name: "from", label: "From (city or airport)" },
                { name: "to", label: "To (city or airport)" },
                { name: "departDate", label: "Departure date", type: "date" },
                { name: "returnDate", label: "Return date (optional)", type: "date" },
                { name: "adults", label: "Adults", type: "number", min: 1 },
                { name: "children", label: "Children", type: "number", min: 0 },
                { name: "travelClass", label: "Class", type: "select", options: [...TRAVEL_CLASSES] },
                messageField,
              ]}
              submitLabel="Request quote"
            />
          </div>
          <ul className="space-y-4 self-start">
            {[
              { icon: Ticket, title: "Fares across airlines", text: "We compare options for your dates, including flexible and refundable fares." },
              { icon: PhoneCall, title: "A call back from an expert", text: "We confirm the itinerary, baggage and fare rules with you before you pay." },
              { icon: Clock, title: "Quick turnaround", text: "Most quotes go out the same working day." },
            ].map((item) => (
              <li key={item.title} className="flex gap-3 rounded-lg border border-line p-4">
                <item.icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                <span><span className="block font-bold">{item.title}</span><span className="text-sm text-ink-muted">{item.text}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
