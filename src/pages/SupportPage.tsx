import React, { useMemo, useState } from 'react';
import { MessageSquare, Send, Star } from 'lucide-react';
import { useData } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { formatDateTime, formatRelativeTime } from '@/src/utils/format';
import type { CustomerComplaint, TicketStatus } from '@/src/types';

interface SupportPageProps {
  mode: 'complaints' | 'support-tickets' | 'reviews';
}

export function SupportPage({ mode }: SupportPageProps) {
  const {
    complaints,
    tickets,
    reviews,
    updateComplaintStatus,
    replyToTicket,
    moderateReview,
  } = useData();
  const { can } = usePermissions();

  // Complaints state
  const [resolvingComplaint, setResolvingComplaint] = useState<CustomerComplaint | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');

  // Support tickets state
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');

  // Reviews filter
  const [reviewFilter, setReviewFilter] = useState<'all' | 'published' | 'flagged' | 'hidden'>('all');

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId]
  );

  const filteredReviews = useMemo(
    () => reviews.filter((r) => reviewFilter === 'all' || r.status === reviewFilter),
    [reviews, reviewFilter]
  );

  const handleResolveComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingComplaint) return;
    await updateComplaintStatus(resolvingComplaint.id, 'resolved', resolutionNote.trim());
    setResolvingComplaint(null);
    setResolutionNote('');
  };

  const handleSendReply = async (e: React.FormEvent, nextStatus?: TicketStatus) => {
    e.preventDefault();
    if (!selectedTicket || !replyBody.trim()) return;
    await replyToTicket(selectedTicket.id, replyBody.trim(), nextStatus);
    setReplyBody('');
  };

  if (mode === 'complaints') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Customer Complaints
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Triage delivery incidents, missing items, and food quality escalations across orders
          </p>
        </div>

        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order / Category</TableHead>
                <TableHead>Customer & Vendor</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {complaints.map((cmp) => (
                <TableRow key={cmp.id}>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold">{cmp.orderNumber}</div>
                    <div className="text-[11px] text-neutral-500 capitalize">
                      {cmp.category.replace(/_/g, ' ')}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium">{cmp.customerName}</div>
                    <div className="text-[11px] text-neutral-500">{cmp.vendorName}</div>
                  </TableCell>
                  <TableCell className="text-xs text-neutral-600 max-w-md">
                    <p>{cmp.summary}</p>
                    {cmp.resolutionNote && (
                      <p className="mt-1 text-[11px] text-[#6957F5]">
                        Resolution: {cmp.resolutionNote}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={cmp.severity} />
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={cmp.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    {can('manage_support') && cmp.status !== 'resolved' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setResolvingComplaint(cmp);
                          setResolutionNote(cmp.resolutionNote ?? '');
                        }}
                      >
                        Resolve
                      </Button>
                    ) : (
                      <span className="text-xs text-neutral-400">Closed</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <Dialog
          open={Boolean(resolvingComplaint)}
          onOpenChange={(open) => !open && setResolvingComplaint(null)}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Resolve Complaint — {resolvingComplaint?.orderNumber}</DialogTitle>
              <DialogDescription>
                Document the action taken (credit, vendor feedback, or courier coaching).
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleResolveComplaint(e)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cmp-note">Resolution Note</Label>
                <Textarea
                  id="cmp-note"
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Issued partial refund and alerted kitchen manager..."
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setResolvingComplaint(null)}>
                  Cancel
                </Button>
                <Button type="submit">Mark Resolved</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (mode === 'support-tickets') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
            Support Tickets
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Respond to customer, partner vendor, and courier help desk requests
          </p>
        </div>

        <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Requester</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Updated</TableHead>
                <TableHead className="text-right">Thread</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((tkt) => (
                <TableRow key={tkt.id}>
                  <TableCell className="font-mono text-xs font-semibold">{tkt.ticketNumber}</TableCell>
                  <TableCell>
                    <div className="text-xs font-medium">{tkt.requesterName}</div>
                    <div className="text-[11px] text-neutral-500 capitalize">
                      {tkt.requesterType} · {tkt.assignedTo}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-neutral-700 max-w-md">{tkt.subject}</TableCell>
                  <TableCell>
                    <StatusIndicator status={tkt.priority} />
                  </TableCell>
                  <TableCell>
                    <StatusIndicator status={tkt.status} />
                  </TableCell>
                  <TableCell className="text-right text-xs text-neutral-500 tabular-nums">
                    {formatRelativeTime(tkt.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedTicketId(tkt.id)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Open ({tkt.messages.length})</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <Sheet open={Boolean(selectedTicket)} onOpenChange={(open) => !open && setSelectedTicketId(null)}>
          <SheetContent className="flex flex-col">
            {selectedTicket && (
              <>
                <SheetHeader>
                  <div className="flex items-center gap-3">
                    <SheetTitle className="font-mono">{selectedTicket.ticketNumber}</SheetTitle>
                    <StatusIndicator status={selectedTicket.status} />
                  </div>
                  <SheetDescription>{selectedTicket.subject}</SheetDescription>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {selectedTicket.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg border p-3.5 text-xs space-y-1 ${
                        msg.role === 'admin'
                          ? 'border-[#6957F5]/30 bg-[#F0ECFF]/60 ml-6'
                          : 'border-[#E4DEFF] bg-neutral-50/70 mr-6'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#202035]">{msg.sender}</span>
                        <span className="text-neutral-400 tabular-nums">
                          {formatDateTime(msg.timestamp)}
                        </span>
                      </div>
                      <p className="text-neutral-700 leading-relaxed">{msg.body}</p>
                    </div>
                  ))}
                </div>

                {can('manage_support') && (
                  <form
                    onSubmit={(e) => void handleSendReply(e, 'in_progress')}
                    className="border-t border-[#E4DEFF] p-4 space-y-3 bg-white"
                  >
                    <Textarea
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write a response to the requester..."
                      required
                    />
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!replyBody.trim()}
                        onClick={(e) => void handleSendReply(e, 'resolved')}
                      >
                        Send & Mark Resolved
                      </Button>
                      <Button type="submit" size="sm" disabled={!replyBody.trim()}>
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Reply</span>
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  // Reviews & Ratings
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
          Reviews & Ratings Moderation
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Inspect customer ratings for vendors and drivers and moderate flagged submissions
        </p>
      </div>

      <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 p-1">
        {(['all', 'published', 'flagged', 'hidden'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setReviewFilter(tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
              reviewFilter === tab
                ? 'bg-white text-[#202035] shadow-xs'
                : 'text-neutral-600 hover:text-[#202035]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order / Customer</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Comment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Moderation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredReviews.map((rev) => (
              <TableRow key={rev.id}>
                <TableCell>
                  <div className="font-mono text-xs font-semibold">{rev.orderNumber}</div>
                  <div className="text-[11px] text-neutral-500">{rev.customerName}</div>
                </TableCell>
                <TableCell>
                  <div className="text-xs font-medium">{rev.targetName}</div>
                  <div className="text-[11px] text-neutral-500 capitalize">{rev.targetType}</div>
                </TableCell>
                <TableCell className="font-mono text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-[#B45309] fill-[#B45309]" />
                    {rev.rating}.0
                  </span>
                </TableCell>
                <TableCell className="text-xs text-neutral-600 max-w-md">{rev.comment}</TableCell>
                <TableCell>
                  <StatusIndicator status={rev.status} />
                </TableCell>
                <TableCell className="text-right">
                  {can('manage_support') && (
                    <div className="inline-flex items-center gap-1">
                      {rev.status !== 'published' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void moderateReview(rev.id, 'published')}
                        >
                          Publish
                        </Button>
                      )}
                      {rev.status !== 'hidden' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-[#DC2626]"
                          onClick={() => void moderateReview(rev.id, 'hidden')}
                        >
                          Hide
                        </Button>
                      )}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
