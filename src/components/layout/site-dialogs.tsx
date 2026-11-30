"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields } from "@/components/site/lead-fields";
import { useExperience } from "./experience-provider";

export function SiteDialogs() {
  const { dialog, setDialog } = useExperience();
  return (
    <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog(null)}>
      <DialogContent className="p-6 sm:p-8">
        {dialog?.kind === "callback" && (
          <>
            <div className="mb-5 pr-8">
              <DialogTitle className="font-display text-2xl font-semibold">Request a callback</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-ink-muted">About: {dialog.topic}</DialogDescription>
            </div>
            <LeadForm type="callback" schema="callback" source="callback-dialog" topic={dialog.topic} columns={1} submitLabel="Request a callback" fields={[...contactFields, { name: "message", label: "How can we help?", type: "textarea" }]} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
