import React, { useState } from 'react';
import { Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useData, type NotificationTemplate } from '@/src/contexts/DataContext';
import { usePermissions } from '@/src/hooks/usePermissions';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Textarea } from '@/src/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { StatusIndicator } from '@/src/components/shared/StatusIndicator';
import { formatDateTime, formatNumber } from '@/src/utils/format';
import type { BroadcastNotification } from '@/src/types';

export function NotificationsPage() {
  const {
    notifications,
    notificationTemplates,
    sendBroadcastNotification,
    saveNotificationTemplate,
    deleteNotificationTemplate,
  } = useData();
  const { can } = usePermissions();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<BroadcastNotification['audience']>('drivers');
  const [channel, setChannel] = useState<BroadcastNotification['channel']>('push');

  // Template editor state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [tplEventKey, setTplEventKey] = useState('');
  const [tplTarget, setTplTarget] = useState<'rider' | 'driver'>('rider');
  const [tplTitle, setTplTitle] = useState('');
  const [tplBody, setTplBody] = useState('');
  const [tplActive, setTplActive] = useState(true);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await sendBroadcastNotification({
      title: title.trim(),
      message: message.trim(),
      audience,
      channel,
    });
    setTitle('');
    setMessage('');
  };

  const startEditTemplate = (tpl: NotificationTemplate) => {
    setEditingId(tpl.id);
    setTplEventKey(tpl.event_key);
    setTplTarget(tpl.target);
    setTplTitle(tpl.title);
    setTplBody(tpl.body);
    setTplActive(tpl.is_active);
  };

  const resetTemplateForm = () => {
    setEditingId(undefined);
    setTplEventKey('');
    setTplTarget('rider');
    setTplTitle('');
    setTplBody('');
    setTplActive(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplEventKey.trim() || !tplTitle.trim() || !tplBody.trim()) return;
    await saveNotificationTemplate({
      id: editingId,
      event_key: tplEventKey.trim(),
      target: tplTarget,
      title: tplTitle.trim(),
      body: tplBody.trim(),
      is_active: tplActive,
    });
    resetTemplateForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#202035]">
          Notifications &amp; Templates
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Send live Firebase FCM push broadcasts and manage Rider &amp; Driver app notification templates
        </p>
      </div>

      <Tabs defaultValue="broadcast" className="space-y-4">
        <TabsList>
          <TabsTrigger value="broadcast">Push Broadcasts</TabsTrigger>
          <TabsTrigger value="templates">Notification Templates ({notificationTemplates.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="broadcast">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Composer */}
            <form
              onSubmit={(e) => void handleDispatch(e)}
              className="rounded-xl border border-[#E4DEFF] bg-white p-5 space-y-4 lg:col-span-5 h-fit"
            >
              <div>
                <h3 className="text-sm font-semibold text-[#202035]">Compose Broadcast</h3>
                <p className="text-xs text-neutral-500">Delivered via VEYRA Backend &amp; Firebase Cloud Messaging</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Target Audience</Label>
                  <Select
                    value={audience}
                    onValueChange={(v) => setAudience(v as BroadcastNotification['audience'])}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Users (Riders + Drivers)</SelectItem>
                      <SelectItem value="customers">Riders (User App)</SelectItem>
                      <SelectItem value="drivers">Captains (Driver App)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Channel</Label>
                  <Select
                    value={channel}
                    onValueChange={(v) => setChannel(v as BroadcastNotification['channel'])}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="push">FCM Push + In-App</SelectItem>
                      <SelectItem value="in_app">In-App Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ntf-title">Title</Label>
                <Input
                  id="ntf-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekend Peak Surge Bonus Active"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ntf-body">Message Body</Label>
                <Textarea
                  id="ntf-body"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a clear notification message..."
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={!can('send_notifications')}>
                <Send className="h-3.5 w-3.5" />
                <span>Dispatch Broadcast</span>
              </Button>
            </form>

            {/* Sent History */}
            <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden lg:col-span-7">
              <div className="border-b border-[#E4DEFF] px-5 py-4">
                <h3 className="text-sm font-semibold text-[#202035]">Broadcast History</h3>
                <p className="text-xs text-neutral-500">{notifications.length} dispatches recorded</p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Notification</TableHead>
                    <TableHead>Audience</TableHead>
                    <TableHead className="text-right">Recipients</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notifications.map((ntf) => (
                    <TableRow key={ntf.id}>
                      <TableCell className="max-w-xs">
                        <div className="text-xs font-semibold text-[#202035]">{ntf.title}</div>
                        <div className="text-[11px] text-neutral-500 line-clamp-2">{ntf.message}</div>
                      </TableCell>
                      <TableCell className="text-xs capitalize text-neutral-600">
                        {ntf.audience} · {ntf.channel.replace('_', '-')}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatNumber(ntf.recipientCount)}
                      </TableCell>
                      <TableCell>
                        <StatusIndicator status={ntf.status} />
                      </TableCell>
                      <TableCell className="text-right text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(ntf.sentAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="templates">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Template Editor */}
            <form
              onSubmit={(e) => void handleSaveTemplate(e)}
              className="rounded-xl border border-[#E4DEFF] bg-white p-5 space-y-4 lg:col-span-5 h-fit"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#202035]">
                    {editingId ? 'Edit Notification Template' : 'Add Notification Template'}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Supports dynamic placeholders like {'{{tripId}}'}, {'{{fare}}'}
                  </p>
                </div>
                {editingId && (
                  <Button type="button" variant="ghost" size="sm" onClick={resetTemplateForm}>
                    Cancel
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tpl-key">Event Key</Label>
                  <Input
                    id="tpl-key"
                    value={tplEventKey}
                    onChange={(e) => setTplEventKey(e.target.value)}
                    placeholder="e.g. trip_accepted"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Target App</Label>
                  <Select value={tplTarget} onValueChange={(v) => setTplTarget(v as 'rider' | 'driver')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rider">Rider App</SelectItem>
                      <SelectItem value="driver">Driver App</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tpl-title">Template Title</Label>
                <Input
                  id="tpl-title"
                  value={tplTitle}
                  onChange={(e) => setTplTitle(e.target.value)}
                  placeholder="e.g. Captain is on the way!"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tpl-body">Template Body</Label>
                <Textarea
                  id="tpl-body"
                  value={tplBody}
                  onChange={(e) => setTplBody(e.target.value)}
                  placeholder="Write notification body text..."
                  required
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="tpl-active">Template Active</Label>
                <Switch id="tpl-active" checked={tplActive} onCheckedChange={setTplActive} />
              </div>

              <Button type="submit" className="w-full" disabled={!can('send_notifications')}>
                <Plus className="h-3.5 w-3.5" />
                <span>{editingId ? 'Save Changes' : 'Create Template'}</span>
              </Button>
            </form>

            {/* Templates List */}
            <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden lg:col-span-7">
              <div className="border-b border-[#E4DEFF] px-5 py-4">
                <h3 className="text-sm font-semibold text-[#202035]">Saved Templates</h3>
                <p className="text-xs text-neutral-500">
                  Editable templates stored in Supabase notification_templates
                </p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event Key</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Content</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notificationTemplates.map((tpl) => (
                    <TableRow key={tpl.id}>
                      <TableCell className="font-mono text-xs font-semibold text-[#202035]">
                        {tpl.event_key}
                      </TableCell>
                      <TableCell className="text-xs capitalize text-neutral-600">
                        {tpl.target}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="text-xs font-semibold text-[#202035]">{tpl.title}</div>
                        <div className="text-[11px] text-neutral-500 line-clamp-2">{tpl.body}</div>
                      </TableCell>
                      <TableCell>
                        <StatusIndicator status={tpl.is_active ? 'active' : 'inactive'} />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditTemplate(tpl)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void deleteNotificationTemplate(tpl.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {notificationTemplates.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-xs text-neutral-400 py-8">
                        No notification templates yet. Create one on the left.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
