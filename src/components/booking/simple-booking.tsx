"use client";

import type { BookingQuoteRequest, PriceBreakdown, Traveller } from "@travel/types";
import Image from "next/image";
import { api } from "@/lib/api";
import { BookingForm } from "./booking-form";

interface Props {
  quote: BookingQuoteRequest;
  title: string;
  subtitle: string;
  image: string;
  price: PriceBreakdown;
  slots: Traveller["type"][];
  leadOnly?: boolean;
}

export function SimpleBooking({ quote, title, subtitle, image, price, slots, leadOnly }: Props) {
  return (
    <BookingForm
      slots={slots}
      price={price}
      leadOnly={leadOnly}
      summary={
        <div className="flex gap-3">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-md"><Image src={image} alt="" fill sizes="64px" className="object-cover" /></div>
          <div className="min-w-0 text-sm"><p className="font-bold">{title}</p><p className="text-ink-muted">{subtitle}</p></div>
        </div>
      }
      quote={quote}
      onSubmit={async (travellers, contact, couponCode) => (await api.bookings.create({ quote, travellers, contact, couponCode })).reference}
    />
  );
}
