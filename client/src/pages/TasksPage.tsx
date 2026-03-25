import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Pencil, Trash2, CheckSquare, Calendar, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { type Task, type InsertTask, insertTaskSchema, TASK_STATUSES, TASK_PRIORITIES } from "@shared/schema";
import { format, isAfter, parseISO } from "date-fns";
import { ru } from "date-fns/locale";

const STATUS_LABELS: Record<string, string> = {
  pending: "Ожидает",
  in_progress: "В работе",
  done: "Выполнено",
  cancelled: "Отменено",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/50 dark:text-slate-300 dark:border-slate-700",
  in_progress: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800",
  done: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800",
  cancelled: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Низкий",
  normal: "Обычный",
  high: "Высокий",
  urgent: "Срочно",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "text-slate-400",
  normal: "text-muted-foreground",
  high: "text-orange-500",
  urgent: "text-red-500",
};

function formatDeadline(d: string | null | undefined) {
  if (!d) return null;
  try {
    const date = parseISO(d);
    const overdue = isAfter(new Date(), date);
    return { label: format(date, "d MMM yyyy", { locale: ru }), overdue };
  } catch { return null; }
}

type FilterStatus = "all" | typeof TASK_STATUSES[number];

export default function TasksPage() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterPriority, setFilterPriority] = useState<"all" | string>("all");
  const [search, setSearch] = useState("");

  const { data: tasks = [], isLoading } = useQuery<Task[]>({ queryKey: ["/api/tasks"] });

  const form = useForm<InsertTask>({
    resolver: zodResolver(insertTaskSchema),
    defaultValues: { description: "", deadline: "", status: "pending", priority: "normal", notes: "" },
  });

  const createMut = useMutation({
    mutationFn: (data: InsertTask) => apiRequest("POST", "/api/tasks", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/tasks"] }); closeDialog(); toast({ title: "Задача добавлена" }); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertTask> }) => apiRequest("PATCH", `/api/tasks/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/tasks"] }); closeDialog(); toast({ title: "Задача обновлена" }); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/tasks/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/tasks"] }); toast({ title: "Задача удалена" }); },
  });

  // Quick status update inline
  const quickStatus = (task: Task, status: string) => {
    updateMut.mutate({ id: task.id, data: { status } });
  };

  function openNew() {
    setEditing(null);
    form.reset({ description: "", deadline: "", status: "pending", priority: "normal", notes: "" });
    setOpen(true);
  }

  function openEdit(t: Task) {
    setEditing(t);
    form.reset({ description: t.description, deadline: t.deadline || "", status: t.status, priority: t.priority, notes: t.notes || "" });
    setOpen(true);
  }

  function closeDialog() { setOpen(false); setEditing(null); }

  function onSubmit(data: InsertTask) {
    const cleaned = { ...data, deadline: data.deadline || null };
    if (editing) updateMut.mutate({ id: editing.id, data: cleaned });
    else createMut.mutate(cleaned as InsertTask);
  }

  const filtered = tasks.filter(t => {
    const matchStatus = filterStatus === "all" || t.status === filterStatus;
    const matchPriority = filterPriority === "all" || t.priority === filterPriority;
    const q = search.toLowerCase();
    const matchSearch = !q || t.description.toLowerCase().includes(q);
    return matchStatus && matchPriority && matchSearch;
  });

  const counts = TASK_STATUSES.reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="p-6 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <CheckSquare size={20} className="text-primary" />
          <div>
            <h1 className="text-lg font-semibold text-foreground">Мои задачи</h1>
            <p className="text-xs text-muted-foreground">{tasks.length} задач в базе</p>
          </div>
        </div>
        <Button onClick={openNew} size="sm" data-testid="button-add-task">
          <Plus size={15} className="mr-1.5" /> Добавить
        </Button>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-4 gap-2 mb-5">
        {TASK_STATUSES.map(s => (
          <div
            key={s}
            onClick={() => setFilterStatus(filterStatus === s ? "all" : s)}
            className={`rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
              filterStatus === s
                ? "border-primary bg-primary/10"
                : "border-border bg-card hover:bg-muted/50"
            }`}
            data-testid={`card-status-${s}`}
          >
            <p className="text-xl font-semibold tabular-nums text-foreground">{counts[s] ?? 0}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{STATUS_LABELS[s]}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Input
          placeholder="Поиск по описанию..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-64 h-8 text-sm"
          data-testid="input-search-tasks"
        />
        <Select value={filterStatus} onValueChange={v => setFilterStatus(v as FilterStatus)}>
          <SelectTrigger className="w-44 h-8 text-sm" data-testid="select-filter-task-status">
            <SelectValue placeholder="Все статусы" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            {TASK_STATUSES.map(s => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-44 h-8 text-sm" data-testid="select-filter-priority">
            <SelectValue placeholder="Все приоритеты" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все приоритеты</SelectItem>
            {TASK_PRIORITIES.map(p => <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Task list */}
      <div className="space-y-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border p-4">
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-border p-10 text-center text-muted-foreground text-sm">
            {tasks.length === 0 ? "Нет задач. Добавьте первую." : "Ничего не найдено по фильтрам."}
          </div>
        ) : (
          filtered.map(t => {
            const dl = formatDeadline(t.deadline);
            return (
              <div
                key={t.id}
                className={`rounded-lg border bg-card px-4 py-3.5 transition-colors hover:bg-muted/20 ${
                  t.status === "done" ? "opacity-60" : ""
                }`}
                data-testid={`card-task-${t.id}`}
              >
                <div className="flex items-start gap-3">
                  {/* Priority indicator */}
                  <Flag size={13} className={`mt-1 flex-shrink-0 ${PRIORITY_COLORS[t.priority]}`} />

                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium text-foreground leading-snug ${t.status === "done" ? "line-through text-muted-foreground" : ""}`}>
                      {t.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      {/* Deadline */}
                      {dl && (
                        <span className={`inline-flex items-center gap-1 text-xs ${dl.overdue && t.status !== "done" ? "text-red-500" : "text-muted-foreground"}`}>
                          <Calendar size={11} />
                          {dl.label}
                          {dl.overdue && t.status !== "done" && " — просрочено"}
                        </span>
                      )}
                      {/* Priority label */}
                      <span className={`text-xs ${PRIORITY_COLORS[t.priority]}`}>
                        {PRIORITY_LABELS[t.priority]}
                      </span>
                    </div>
                    {t.notes && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{t.notes}</p>
                    )}
                  </div>

                  {/* Status selector */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Select value={t.status} onValueChange={v => quickStatus(t, v)}>
                      <SelectTrigger className={`h-7 text-xs w-36 border ${STATUS_COLORS[t.status]}`} data-testid={`select-task-status-${t.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TASK_STATUSES.map(s => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(t)} data-testid={`button-edit-task-${t.id}`}>
                      <Pencil size={13} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteMut.mutate(t.id)} data-testid={`button-delete-task-${t.id}`}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Редактировать задачу" : "Новая задача"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Описание задачи</FormLabel>
                  <FormControl><Textarea placeholder="Что нужно сделать..." {...field} rows={3} data-testid="input-task-description" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="status" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Статус</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-task-status-form">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TASK_STATUSES.map(s => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="priority" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Приоритет</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-task-priority-form">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TASK_PRIORITIES.map(p => <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="deadline" render={({ field }) => (
                <FormItem>
                  <FormLabel>Дедлайн</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} value={field.value ?? ""} data-testid="input-deadline" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Примечания</FormLabel>
                  <FormControl><Textarea placeholder="Дополнительные сведения..." {...field} value={field.value ?? ""} rows={2} data-testid="textarea-task-notes" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeDialog}>Отмена</Button>
                <Button type="submit" disabled={createMut.isPending || updateMut.isPending} data-testid="button-submit-task">
                  {editing ? "Сохранить" : "Добавить"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
