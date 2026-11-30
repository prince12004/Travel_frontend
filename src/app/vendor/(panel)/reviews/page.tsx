"use client";

import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import Link from "next/link";
import { Card, ErrorState, PageHeader, Spinner } from "@/components/admin/ui";
import { partnerApi } from "@/lib/partner-api";
import { formatDate } from "@/lib/format";

interface VendorReviews {
  listings: { name: string; href: string; rating: number; reviewCount: number }[];
  reviews: { id: string; listing: string; name: string; city: string; rating: number; text: string; visitedOn: string }[];
}

const Stars = ({ value }: { value: number }) => <span className="flex gap-0.5" aria-label={`${value} out of 5`}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} className={star <= Math.round(value) ? "size-4 fill-accent text-accent" : "size-4 text-line"} aria-hidden />)}</span>;

export default function VendorReviewsPage() {
  const { data, error, refetch } = useQuery({ queryKey: ["vendor-reviews"], queryFn: () => partnerApi<VendorReviews>("/vendor/reviews") });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  return (
    <>
      <PageHeader title="Guest reviews" description="Reviews of your stays, published after our team checks them. Ratings are calculated from these reviews." />
      {data.listings.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.listings.map((listing) => (
            <Card key={listing.href}>
              <Link href={listing.href} target="_blank" className="font-bold hover:text-brand">{listing.name}</Link>
              <div className="mt-2 flex items-center gap-2 text-sm">{listing.reviewCount ? <><Stars value={listing.rating} /> <strong>{listing.rating}</strong> <span className="text-ink-muted">({listing.reviewCount})</span></> : <span className="text-ink-muted">No reviews yet</span>}</div>
            </Card>
          ))}
        </div>
      )}
      {data.reviews.length === 0 ? <Card><p className="py-6 text-center text-sm text-ink-muted">No published reviews yet.</p></Card> : (
        <ul className="space-y-3">
          {data.reviews.map((review) => (
            <li key={review.id}><Card>
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold">{review.listing}</p><Stars value={review.rating} /></div>
              <p className="mt-2 text-sm">{review.text}</p>
              <p className="mt-2 text-xs text-ink-muted">{review.name}{review.city && `, ${review.city}`} · stayed {formatDate(review.visitedOn, "MMM yyyy")}</p>
            </Card></li>
          ))}
        </ul>
      )}
    </>
  );
}
