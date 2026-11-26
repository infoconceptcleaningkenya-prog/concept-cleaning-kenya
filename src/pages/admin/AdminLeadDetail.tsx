import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, MessageSquare, Phone, Plus, RefreshCw, UserPlus, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/integrations/supabase/types";

type Lead = Tables<"leads">;
type Activity = Tables<"crm_activities">;
type CrmTask = Tables<"crm_tasks">;

const ACTIVITY_TYPES = ["call", "whatsapp", "sms", "email", "meeting", "note", "quotation", "booking", "follow_up", "complaint", "other"] as const;
const TASK_TYPES = ["follow_up", "call", "whatsapp", "email", "meeting", "quotation", "booking", "payment", "complaint", "other"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"] as const;

const LeadDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tasks, setTasks] = useState<CrmTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [activitySaving, setActivitySaving] = useState(false);
  const [taskSaving, setTaskSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [activityForm, setActivityForm] = useState({ activity_type: "call", subject: "", description: "", outcome: "" });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", task_type: "follow_up", priority: "normal", due_at: "" });

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const [leadResult, activityResult, taskResult] = await Promise.all([
      supabase.from("leads").select("*").eq("id", id).maybeSingle(),
      supabase.from("crm_activities").select("*").eq("lead_id", id).order("activity_date", { ascending: false }),
      supabase.from("crm_tasks").select("*").eq("lead_id", id).order("due_at", { ascending: true, nullsFirst: false }),
    ]);
    if (leadResult.error || activityResult.error || taskResult.error) {
      const error = leadResult.error || activityResult.error || taskResult.error;
      toast.error("Unable to load lead details", { description: error?.message });
    }
    setLead(leadResult.data ?? null);
    setActivities(activityResult.data ?? []);
    setTasks(taskResult.data ?? []);
    setLoading(false);
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  const openTasks = useMemo(() => tasks.filter((task) => task.status === "pending" || task.status === "in_progress"), [tasks]);

  const updateStatus = async (status: string) => {
    if (!lead) return;
    const { error } = await supabase.from("leads").update({ status }).eq("id", lead.id);
    if (error) {
      toast.error("Unable to update lead status", { description: error.message });
      return;
    }
    setLead({ ...lead, status });
    toast.success("Lead status updated.");
  };

  const convertToClient = async () => {
    if (!lead || lead.status === "converted") return;
    if (!lead.phone?.trim() && !lead.whatsapp_number?.trim() && !lead.email?.trim()) {
      toast.error("Add a phone number, WhatsApp number or email before converting this lead.");
      return;
    }
    setConverting(true);
    const { data, error } = await supabase.rpc("convert_lead_to_client", { p_lead_id: lead.id });
    setConverting(false);
    if (error) {
      toast.error("Lead conversion failed", { description: error.message });
      return;
    }
    const conversion = Array.isArray(data) ? data[0] : data;
    toast.success(conversion?.client_created ? "New client created and linked." : "Existing client matched and linked.");
    await load();
  };

  const addActivity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || !activityForm.subject.trim()) return;
    setActivitySaving(true);
    const { error } = await supabase.from("crm_activities").insert({
      lead_id: id,
      activity_type: activityForm.activity_type,
      subject: activityForm.subject.trim(),
      description: activityForm.description.trim() || null,
      outcome: activityForm.outcome.trim() || null,
      created_by: user?.id ?? null,
    });
    setActivitySaving(false);
    if (error) {
      toast.error("Unable to save contact history", { description: error.message });
      return;
    }
    setActivityForm({ activity_type: "call", subject: "", description: "", outcome: "" });
    toast.success("Contact activity recorded.");
    await load();
  };

  const addTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || !taskForm.title.trim()) return;
    setTaskSaving(true);
    const { error } = await supabase.from("crm_tasks").insert({
      lead_id: id,
      title: taskForm.title.trim(),
      description: taskForm.description.trim() || null,
      task_type: taskForm.task_type,
      priority: taskForm.priority,
      due_at: taskForm.due_at ? new Date(taskForm.due_at).toISOString() : null,
      assigned_to: user?.id ?? null,
      created_by: user?.id ?? null,
    });
    setTaskSaving(false);
    if (error) {
      toast.error("Unable to create follow-up", { description: error.message });
      return;
    }
    setTaskForm({ title: "", description: "", task_type: "follow_up", priority: "normal", due_at: "" });
    toast.success("Follow-up task created.");
    await load();
  };

  const updateTask = async (task: CrmTask, status: "pending" | "in_progress" | "completed" | "cancelled") => {
    const { error } = await supabase.from("crm_tasks").update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    }).eq("id", task.id);
    if (error) {
      toast.error("Unable to update task", { description: error.message });
      return;
    }
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status, completed_at: status === "completed" ? new Date().toISOString() : null } : item));
    toast.success(status === "completed" ? "Follow-up completed." : "Task updated.");
  };

  if (!id) return <Navigate to="/admin/leads" replace />;
  if (loading) return <div className="py-16 text-center text-sm text-muted-foreground">Loading lead record…</div>;
  if (!lead) return <div className="space-y-4"><Button asChild variant="outline"><Link to="/admin/leads"><ArrowLeft className="mr-2 h-4 w-4" />Back to leads</Link></Button><p className="text-sm text-muted-foreground">This lead could not be found or you do not have permission to view it.</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Button asChild variant="ghost" size="sm"><Link to="/admin/leads"><ArrowLeft className="mr-2 h-4 w-4" />All leads</Link></Button>
          <div><p className="text-xs text-muted-foreground">{lead.lead_code}</p><h1 className="text-2xl font-bold">{lead.full_name}</h1><p className="text-sm text-muted-foreground">Created {new Date(lead.created_at).toLocaleString()}</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="capitalize">{lead.priority} priority</Badge>{lead.status === "converted" ? <Badge className="bg-green-100 text-green-700">Converted</Badge> : <><select aria-label="Lead status" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={lead.status} onChange={(event) => void updateStatus(event.target.value)}>{STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select><Button size="sm" onClick={() => void convertToClient()} disabled={converting}><UserPlus className="mr-2 h-4 w-4" />{converting ? "Converting…" : "Convert to client"}</Button></>}</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><UserRound className="h-4 w-4" />Lead information</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Phone</p><p className="font-medium">{lead.phone || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">WhatsApp</p><p className="font-medium">{lead.whatsapp_number || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium break-all">{lead.email || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">Location</p><p className="font-medium">{lead.location || "Not provided"}</p></div>
            <div><p className="text-xs text-muted-foreground">Service interest</p><p className="font-medium">{lead.service_interest || "Not specified"}</p></div>
            <div><p className="text-xs text-muted-foreground">Lead source</p><p className="font-medium capitalize">{lead.source.replaceAll("_", " ")}</p></div>
            <div><p className="text-xs text-muted-foreground">Estimated value</p><p className="font-semibold tabular-nums">{Number(lead.estimated_value).toLocaleString("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 })}</p></div>
            <div><p className="text-xs text-muted-foreground">Assigned to</p><p className="font-medium">{lead.assigned_to === user?.id ? "You" : lead.assigned_to || "Unassigned"}</p></div>
            {lead.converted_client_id && <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Linked client record</p><p className="font-medium break-all">{lead.converted_client_id}</p></div>}
            {lead.notes && <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Initial notes</p><p className="whitespace-pre-wrap text-sm">{lead.notes}</p></div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" />Record a contact</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addActivity} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <select aria-label="Contact type" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={activityForm.activity_type} onChange={(event) => setActivityForm({ ...activityForm, activity_type: event.target.value })}>{ACTIVITY_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select>
                <Input value={activityForm.subject} onChange={(event) => setActivityForm({ ...activityForm, subject: event.target.value })} placeholder="Subject / outcome title" required />
              </div>
              <Textarea value={activityForm.description} onChange={(event) => setActivityForm({ ...activityForm, description: event.target.value })} placeholder="What was discussed?" rows={3} />
              <Input value={activityForm.outcome} onChange={(event) => setActivityForm({ ...activityForm, outcome: event.target.value })} placeholder="Outcome / next step" />
              <Button type="submit" disabled={activitySaving || !activityForm.subject.trim()} className="w-full">{activitySaving ? "Saving…" : "Save contact history"}</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-4 w-4" />Create follow-up task</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addTask} className="space-y-3">
              <Input value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="e.g. Call client to confirm quotation" required />
              <Textarea value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Task details" rows={2} />
              <div className="grid gap-3 sm:grid-cols-2">
                <select aria-label="Task type" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={taskForm.task_type} onChange={(event) => setTaskForm({ ...taskForm, task_type: event.target.value })}>{TASK_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select>
                <select aria-label="Task priority" className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize" value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>{PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select>
                <Input aria-label="Follow-up due date" type="datetime-local" value={taskForm.due_at} onChange={(event) => setTaskForm({ ...taskForm, due_at: event.target.value })} className="sm:col-span-2" />
              </div>
              <Button type="submit" disabled={taskSaving || !taskForm.title.trim()} className="w-full">{taskSaving ? "Saving…" : "Create follow-up"}</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center justify-between text-base"><span className="flex items-center gap-2"><Clock3 className="h-4 w-4" />Follow-up tasks</span><Badge variant="secondary">{openTasks.length} open</Badge></CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No follow-up tasks recorded yet.</p> : tasks.map((task) => (
              <div key={task.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{task.title}</p><p className="text-xs text-muted-foreground capitalize">{task.task_type.replaceAll("_", " ")} · {task.priority} priority</p></div><Badge variant={task.status === "completed" ? "default" : "outline"} className="capitalize">{task.status.replaceAll("_", " ")}</Badge></div>
                {task.description && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{task.description}</p>}
                {task.due_at && <p className="mt-2 text-xs text-muted-foreground">Due {new Date(task.due_at).toLocaleString()}</p>}
                {task.status !== "completed" && task.status !== "cancelled" && <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => void updateTask(task, task.status === "pending" ? "in_progress" : "pending")}>{task.status === "pending" ? "Start task" : "Reopen"}</Button><Button size="sm" onClick={() => void updateTask(task, "completed")}><CheckCircle2 className="mr-1 h-3.5 w-3.5" />Complete</Button></div>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center justify-between text-base"><span className="flex items-center gap-2"><MessageSquare className="h-4 w-4" />Contact history</span><Button size="sm" variant="ghost" onClick={() => void load()}><RefreshCw className="mr-1 h-3.5 w-3.5" />Refresh</Button></CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {activities.length === 0 ? <p className="text-sm text-muted-foreground">No contact activity has been recorded yet.</p> : activities.map((activity) => (
            <div key={activity.id} className="flex gap-3 border-b pb-3 last:border-0 last:pb-0">
              <div className="mt-0.5 rounded-full bg-muted p-2">{activity.activity_type === "call" ? <Phone className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}</div>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{activity.subject}</p><p className="text-xs text-muted-foreground">{new Date(activity.activity_date).toLocaleString()}</p></div><p className="text-xs capitalize text-muted-foreground">{activity.activity_type.replaceAll("_", " ")}</p>{activity.description && <p className="mt-1 whitespace-pre-wrap text-sm">{activity.description}</p>}{activity.outcome && <p className="mt-1 text-sm text-muted-foreground">Outcome: {activity.outcome}</p>}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default LeadDetail;
