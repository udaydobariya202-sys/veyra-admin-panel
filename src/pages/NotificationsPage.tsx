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
  const [tplStatusLabel, setTplStatusLabel] = useState('');
  const [tplTarget, setTplTarget] = useState<'rider' | 'driver'>('rider');
  const [tplTitle, setTplTitle] = useState('');
  const [tplBody, setTplBody] = useState('');
  const [tplChannelId, setTplChannelId] = useState('veyra_rider_alerts');
  const [tplSound, setTplSound] = useState('default');
  const [tplIconUrl, setTplIconUrl] = useState('');
  const [tplActive, setTplActive] = useState(true);
  const [tplLocked, setTplLocked] = useState(false);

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
    setTplStatusLabel(tpl.status_label || tpl.event_key);
    setTplTarget(tpl.target);
    setTplTitle(tpl.title);
    setTplBody(tpl.body);
    setTplChannelId(tpl.channel_id || (tpl.target === 'driver' ? 'veyra_driver_alerts' : 'veyra_rider_alerts'));
    setTplSound(tpl.sound || 'default');
    setTplIconUrl(tpl.icon_url || '');
    setTplActive(tpl.is_active);
    setTplLocked(Boolean(tpl.locked));
  };

  const resetTemplateForm = () => {
    setEditingId(undefined);
    setTplEventKey('');
    setTplStatusLabel('');
    setTplTarget('rider');
    setTplTitle('');
    setTplBody('');
    setTplChannelId('veyra_rider_alerts');
    setTplSound('default');
    setTplIconUrl('');
    setTplActive(true);
    setTplLocked(false);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplEventKey.trim() || !tplTitle.trim() || !tplBody.trim()) return;
    await saveNotificationTemplate({
      id: editingId,
      event_key: tplEventKey.trim(),
      status_label: tplStatusLabel || tplEventKey.trim(),
      target: tplTarget,
      title: tplTitle.trim(),
      body: tplBody.trim(),
      channel_id: tplChannelId.trim() || (tplTarget === 'driver' ? 'veyra_driver_alerts' : 'veyra_rider_alerts'),
      sound: tplSound,
      icon_url: tplIconUrl.trim(),
      is_active: tplActive,
      locked: tplLocked,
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
                    {editingId
                      ? `Edit: ${tplStatusLabel || tplEventKey}`
                      : 'Select a Status Template to Edit'}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Status key is locked; customize title, body, channel, sound &amp; icon URL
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
                  <Label htmlFor="tpl-key">Status / Event Key {tplLocked ? '(Locked)' : ''}</Label>
                  <Input
                    id="tpl-key"
                    value={tplEventKey}
                    onChange={(e) => setTplEventKey(e.target.value)}
                    placeholder="Select a row on the right"
                    disabled={tplLocked}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Target App {tplLocked ? '(Locked)' : ''}</Label>
                  <Select
                    value={tplTarget}
                    onValueChange={(v) => setTplTarget(v as 'rider' | 'driver')}
                    disabled={tplLocked}
                  >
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
                <Label htmlFor="tpl-title">Notification Title</Label>
                <Input
                  id="tpl-title"
                  value={tplTitle}
                  onChange={(e) => setTplTitle(e.target.value)}
                  placeholder="e.g. Captain is on the way!"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tpl-body">Notification Message Value</Label>
                <Textarea
                  id="tpl-body"
                  value={tplBody}
                  onChange={(e) => setTplBody(e.target.value)}
                  placeholder="Supports {{pickup_location}}, {{dropoff_location}}, {{fare}}, {{otp}}"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tpl-channel">Android Channel ID</Label>
                  <Input
                    id="tpl-channel"
                    value={tplChannelId}
                    onChange={(e) => setTplChannelId(e.target.value)}
                    placeholder="e.g. veyra_driver_alerts"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Notification Sound</Label>
                  <Select value={tplSound} onValueChange={setTplSound}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default Sound</SelectItem>
                      <SelectItem value="urgent">Urgent Alert</SelectItem>
                      <SelectItem value="silent">Silent (No Sound)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tpl-icon">Notification Large Icon URL (Optional)</Label>
                <Input
                  id="tpl-icon"
                  value={tplIconUrl}
                  onChange={(e) => setTplIconUrl(e.target.value)}
                  placeholder="https://... (PNG/JPG shown as notification icon)"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="tpl-active">Template Active</Label>
                <Switch id="tpl-active" checked={tplActive} onCheckedChange={setTplActive} />
              </div>

              <Button type="submit" className="w-full" disabled={!can('send_notifications') || !tplEventKey.trim()}>
                <Plus className="h-3.5 w-3.5" />
                <span>{editingId ? 'Save Notification Settings' : 'Create Template'}</span>
              </Button>
            </form>

            {/* Templates List */}
            <div className="rounded-xl border border-[#E4DEFF] bg-white overflow-hidden lg:col-span-7">
              <div className="border-b border-[#E4DEFF] px-5 py-4">
                <h3 className="text-sm font-semibold text-[#202035]">Lifecycle Notification Statuses</h3>
                <p className="text-xs text-neutral-500">
                  All ride &amp; payment statuses (keys locked; click Edit to customize text, channel, sound &amp; icon)
                </p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Channel / Sound</TableHead>
                    <TableHead>Message Value</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Edit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notificationTemplates.map((tpl) => (
                    <TableRow key={tpl.id}>
                      <TableCell>
                        <div className="text-xs font-semibold text-[#202035]">
                          {tpl.status_label || tpl.event_key}
                        </div>
                        <div className="font-mono text-[10px] text-neutral-400">
                          {tpl.event_key} · {tpl.target}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-[11px] text-[#202035]">
                          {tpl.channel_id || (tpl.target === 'driver' ? 'veyra_driver_alerts' : 'veyra_rider_alerts')}
                        </div>
                        <div className="text-[10px] capitalize text-neutral-500">
                          {tpl.sound || 'default'}
                          {tpl.icon_url ? ' · icon set' : ''}
                        </div>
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
                        {!tpl.locked && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void deleteNotificationTemplate(tpl.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        )}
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
